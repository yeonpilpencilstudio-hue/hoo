import React, { useState, useEffect, useRef } from 'react';
import { Icons } from './Icons';
import { parseNaturalLanguageEvent, modifyNaturalLanguageEvent } from '../services/geminiService';
import { CalendarEvent } from '../types';

interface SmartInputProps {
  events: CalendarEvent[]; // Add events prop for context
  onEventCreated: (event: CalendarEvent) => void;
  onEventUpdated: (event: CalendarEvent) => void;
  onEventDeleted: (eventId: string) => void;
  onOpenManualModal: () => void;
  isDarkMode: boolean;
  onToggleTheme: () => void;
}

type AIState = 'idle' | 'input' | 'loading' | 'success';
type InputMode = 'create' | 'edit';

export const SmartInput: React.FC<SmartInputProps> = ({ 
  events,
  onEventCreated, 
  onEventUpdated,
  onEventDeleted,
  onOpenManualModal,
  isDarkMode, 
  onToggleTheme 
}) => {
  const [input, setInput] = useState('');
  const [aiState, setAiState] = useState<AIState>('idle');
  const [mode, setMode] = useState<InputMode>('create');
  const [feedbackMessage, setFeedbackMessage] = useState('');
  
  const inputRef = useRef<HTMLInputElement>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Clear timer on unmount
  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const handleAiModeToggle = () => {
    if (aiState === 'idle') {
      setAiState('input');
      setTimeout(() => inputRef.current?.focus(), 100);
    } else {
      setAiState('idle');
      setMode('create'); // Reset mode on close
      setInput('');
    }
  };

  const toggleInputMode = () => {
    setMode(prev => prev === 'create' ? 'edit' : 'create');
    inputRef.current?.focus();
  };

  const handleMouseLeave = () => {
    // Collapse if user leaves the area and hasn't typed anything (and not loading/success)
    if (aiState === 'input' && !input.trim()) {
      setAiState('idle');
      setMode('create');
      inputRef.current?.blur();
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || aiState === 'loading') return;

    setAiState('loading');
    
    try {
      if (mode === 'create') {
        const parsedDataArray = await parseNaturalLanguageEvent(input, new Date());
        
        if (parsedDataArray && parsedDataArray.length > 0) {
          let count = 0;
          parsedDataArray.forEach((parsedData) => {
            const newEvent = createEventFromData(parsedData);
            onEventCreated(newEvent);
            count++;
          });
          
          setFeedbackMessage(count > 1 ? `${count}개의 일정 생성됨` : `"${parsedDataArray[0].title}" 생성됨`);
          handleSuccess();
        } else {
          throw new Error("Failed to parse");
        }
      } else {
        // Edit Mode
        const results = await modifyNaturalLanguageEvent(input, events, new Date());
        
        if (results && results.length > 0) {
          let created = 0;
          let updated = 0;
          let deleted = 0;

          results.forEach(result => {
             if (result.action === 'delete' && result.targetEventId) {
                onEventDeleted(result.targetEventId);
                deleted++;
             } else if (result.action === 'update' && result.targetEventId && result.eventData) {
                const oldEvent = events.find(e => e.id === result.targetEventId);
                if (oldEvent) {
                  const updatedEvent = {
                    ...oldEvent,
                    title: result.eventData.title || oldEvent.title,
                    description: result.eventData.description || oldEvent.description,
                    location: result.eventData.location || oldEvent.location,
                    startTime: result.eventData.startDate 
                       ? `${result.eventData.startDate}T${result.eventData.startTime || '00:00'}:00` 
                       : oldEvent.startTime,
                    endTime: result.eventData.startDate
                       ? calculateEndTime(result.eventData)
                       : oldEvent.endTime,
                  };
                  onEventUpdated(updatedEvent);
                  updated++;
                }
             } else if (result.action === 'create' && result.eventData) {
                const newEvent = createEventFromData(result.eventData);
                onEventCreated(newEvent);
                created++;
             }
          });
          
          const msgs = [];
          if (created) msgs.push(`${created}개 생성`);
          if (updated) msgs.push(`${updated}개 수정`);
          if (deleted) msgs.push(`${deleted}개 삭제`);
          
          setFeedbackMessage(msgs.join(', ') + ' 완료');
          handleSuccess();

        } else {
          alert("이해하지 못했습니다.");
          setAiState('input');
        }
      }
    } catch (error) {
      console.error(error);
      alert("오류가 발생했습니다.");
      setAiState('input');
    }
  };

  const createEventFromData = (data: any): CalendarEvent => {
    const startDateTimeStr = `${data.startDate}T${data.startTime || '00:00'}:00`;
    const start = new Date(startDateTimeStr);
    const duration = data.durationMinutes || 60;
    const end = new Date(start.getTime() + duration * 60000);

    return {
      id: crypto.randomUUID(),
      title: data.title,
      description: data.description,
      startTime: start.toISOString(),
      endTime: end.toISOString(),
      location: data.location,
      color: '#3182F7',
      priority: 'medium'
    };
  };

  const calculateEndTime = (data: any): string => {
    const startDateTimeStr = `${data.startDate}T${data.startTime || '00:00'}:00`;
    const start = new Date(startDateTimeStr);
    const duration = data.durationMinutes || 60;
    return new Date(start.getTime() + duration * 60000).toISOString();
  }

  const handleSuccess = () => {
    setAiState('success');
    setInput('');
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      setAiState('idle');
      setFeedbackMessage('');
      setMode('create'); // Reset mode
    }, 3000);
  };

  const isExpanded = aiState === 'input' || aiState === 'loading';
  
  // Dynamic Styles based on Mode
  const modeColorClass = mode === 'create' ? 'text-[#3182F7]' : 'text-purple-500';
  const modeRingClass = mode === 'create' ? 'ring-[#3182F7]' : 'ring-purple-500';
  const modeBgHoverClass = mode === 'create' ? 'hover:bg-blue-50 dark:hover:bg-zinc-700' : 'hover:bg-purple-50 dark:hover:bg-zinc-700';
  const modeShadowClass = mode === 'create' ? 'shadow-[0_20px_50px_rgba(49,130,247,0.25)]' : 'shadow-[0_20px_50px_rgba(168,85,247,0.25)]';
  const buttonBgClass = mode === 'create' ? 'bg-[#3182F7] hover:bg-[#256bcf]' : 'bg-purple-500 hover:bg-purple-600';

  return (
    <div className="fixed bottom-5 md:bottom-8 left-1/2 -translate-x-1/2 z-40 w-full max-w-3xl px-3 md:px-4 pointer-events-none">
      <div 
        onMouseLeave={handleMouseLeave}
        className={`
          flex items-center justify-center transition-all duration-500 cubic-bezier(0.34, 1.56, 0.64, 1) pointer-events-auto
          ${isExpanded ? 'gap-6' : 'gap-3 sm:gap-4'}
        `}
      >
        
        {/* 1. Dark Mode Toggle */}
        <button
          type="button"
          onClick={onToggleTheme}
          className={`
            group relative flex items-center justify-center w-12 h-12 sm:w-14 sm:h-14 rounded-full 
            bg-white dark:bg-[#1E1E1E] shadow-[0_8px_30px_rgb(0,0,0,0.12)] dark:shadow-[0_8px_30px_rgba(255,255,255,0.1)]
            transition-all duration-500 cubic-bezier(0.34, 1.56, 0.64, 1) text-gray-500 dark:text-zinc-400
            ${isExpanded ? 'scale-110 shadow-[0_12px_40px_rgba(0,0,0,0.15)]' : 'hover:scale-110 hover:shadow-[0_8px_30px_rgba(49,130,247,0.4)] active:scale-95'}
          `}
        >
          {isDarkMode ? <Icons.Sun size={22} /> : <Icons.Moon size={22} />}
        </button>

        {/* 2. Main AI Input (Center Pill) */}
        <div className={`
          relative flex-1 rounded-[2rem] bg-white/95 dark:bg-[#1E1E1E]/95 backdrop-blur-xl
          shadow-[0_8px_30px_rgb(0,0,0,0.12)] dark:shadow-[0_8px_30px_rgba(255,255,255,0.1)] border border-white/20 dark:border-zinc-800
          transition-all duration-500 cubic-bezier(0.34, 1.56, 0.64, 1) overflow-hidden
          ${isExpanded ? `h-16 sm:h-20 ring-2 ${modeRingClass} scale-105 ${modeShadowClass}` : 'h-14 sm:h-16'}
          ${aiState === 'success' ? 'bg-green-50 dark:bg-green-900/20 ring-2 ring-green-500 scale-100' : ''}
        `}>
          <form onSubmit={handleSubmit} className="w-full h-full flex items-center px-2">
            
            {/* Left Action Icon (Back / Mode Status) */}
            <button
              type="button"
              onClick={handleAiModeToggle}
              disabled={aiState === 'loading' || aiState === 'success'}
              className={`
                rounded-full flex items-center justify-center transition-all duration-500 shrink-0
                ${isExpanded ? 'w-12 h-12 sm:w-14 sm:h-14' : 'w-10 h-10 sm:w-12 sm:h-12'}
                ${aiState === 'input' ? `bg-gray-100 dark:bg-zinc-800` : ''}
                ${aiState === 'loading' ? 'bg-transparent cursor-default' : `${modeBgHoverClass} cursor-pointer`}
                ${aiState === 'success' ? 'bg-green-100 text-green-600 dark:bg-green-800 dark:text-green-200 scale-110' : ''}
              `}
              title={aiState === 'input' ? (mode === 'create' ? "생성 모드로 전환" : "편집 모드로 전환") : "Hoo AI 도구"}
            >
              {aiState === 'input' ? (
                <Icons.ArrowLeft size={24} className="text-gray-500 dark:text-zinc-400" />
              ) : aiState === 'loading' ? (
                <div className={`w-6 h-6 border-2 ${mode === 'create' ? 'border-[#3182F7]' : 'border-purple-500'} border-t-transparent rounded-full animate-spin`} />
              ) : aiState === 'success' ? (
                <Icons.Check size={26} />
              ) : (
                // Collapsed State Icon
                <Icons.Sparkles size={isExpanded ? 24 : 22} className={modeColorClass} />
              )}
            </button>

            {/* Input Area */}
            <div className="flex-1 px-3 overflow-hidden h-full flex items-center relative gap-2">
              
              {/* Mode Toggle Button (Visible only when Expanded and Input) */}
              {aiState === 'input' && (
                <button
                  type="button"
                  onClick={toggleInputMode}
                  className={`
                    p-2 rounded-full transition-colors shrink-0
                    ${mode === 'create' ? 'bg-blue-100 text-blue-600 hover:bg-blue-200' : 'bg-purple-100 text-purple-600 hover:bg-purple-200'}
                  `}
                  title={mode === 'create' ? "편집 모드로 전환" : "생성 모드로 전환"}
                >
                  {mode === 'create' ? <Icons.Sparkles size={18} /> : <Icons.FilePenLine size={18} />}
                </button>
              )}

              {aiState === 'success' ? (
                <div className="flex flex-col justify-center animate-in fade-in slide-in-from-bottom-2 duration-300 w-full">
                  <span className="text-sm sm:text-base font-bold text-gray-800 dark:text-white truncate">{feedbackMessage}</span>
                </div>
              ) : aiState === 'loading' ? (
                <div className="flex items-center gap-2 animate-pulse w-full">
                   <span className="text-gray-500 dark:text-zinc-400 font-medium text-sm sm:text-base truncate">
                     {mode === 'create' ? 'Hoo AI가 일정을 생성하고 있습니다...' : 'Hoo AI가 일정을 변경하고 있습니다...'}
                   </span>
                </div>
              ) : (
                <input
                  ref={inputRef}
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onFocus={() => setAiState('input')}
                  placeholder={
                    aiState === 'input' 
                      ? (mode === 'create' ? "예: 내일 점심 약속 생성, 금요일 저녁 회식" : "예: 내일 점심 약속 취소하고 3시로 변경") 
                      : "Hoo AI 일정 생성 (클릭하여 시작)"
                  }
                  className={`
                    w-full bg-transparent border-none outline-none text-gray-800 dark:text-zinc-100 placeholder-gray-400 dark:placeholder-zinc-500 font-medium transition-all duration-300
                    ${isExpanded ? 'text-lg sm:text-xl' : 'text-base sm:text-lg'}
                  `}
                />
              )}
            </div>

            {/* Right Action / Submit / Close */}
            {aiState === 'success' ? (
               <button
               type="button"
               onClick={() => {
                 setAiState('idle'); 
                 setMode('create');
                 if (timerRef.current) clearTimeout(timerRef.current);
               }}
               className="px-4 py-2 text-sm font-bold text-gray-500 hover:text-gray-800 dark:text-zinc-400 dark:hover:text-white transition-colors flex items-center gap-1"
             >
               <Icons.X size={18} />
             </button>
            ) : (
              aiState === 'input' && input.trim() && (
                <button
                  type="submit"
                  className={`p-3 text-white rounded-full transition-all duration-300 shadow-md animate-in zoom-in ${buttonBgClass}`}
                >
                  <Icons.ArrowLeft size={22} className="rotate-180" />
                </button>
              )
            )}
            
          </form>
        </div>

        {/* 3. Manual Add (Right Bubble) */}
        <button
          type="button"
          onClick={onOpenManualModal}
          className={`
            group flex items-center justify-center w-12 h-12 sm:w-14 sm:h-14 rounded-full 
            shadow-[0_8px_30px_rgba(49,130,247,0.4)] dark:shadow-[0_8px_30px_rgba(255,255,255,0.1)] transition-all duration-500 cubic-bezier(0.34, 1.56, 0.64, 1) text-white
            ${buttonBgClass}
            ${isExpanded ? 'scale-110 shadow-[0_12px_40px_rgba(49,130,247,0.6)]' : 'hover:scale-110 active:scale-95'}
          `}
          title="새 일정 만들기"
        >
          <Icons.Plus size={26} className="transition-transform group-hover:rotate-90" />
        </button>

      </div>
    </div>
  );
};