import React, { useState, useEffect } from 'react';
import { CalendarEvent } from '../types';
import { Icons } from './Icons';

interface EventModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (event: CalendarEvent) => void;
  initialDate?: Date;
  existingEvent?: CalendarEvent | null;
}

export const EventModal: React.FC<EventModalProps> = ({ isOpen, onClose, onSave, initialDate, existingEvent }) => {
  const [title, setTitle] = useState('');
  const [date, setDate] = useState('');
  const [time, setTime] = useState('09:00');
  const [description, setDescription] = useState('');
  const [location, setLocation] = useState('');
  const [priority, setPriority] = useState<'high' | 'medium' | 'low'>('medium');

  useEffect(() => {
    if (isOpen) {
      if (existingEvent) {
        setTitle(existingEvent.title);
        const start = new Date(existingEvent.startTime);
        setDate(start.toISOString().split('T')[0]);
        setTime(start.toTimeString().slice(0, 5));
        setDescription(existingEvent.description || '');
        setLocation(existingEvent.location || '');
        setPriority(existingEvent.priority || 'medium');
      } else {
        // Reset for new event
        setTitle('');
        const d = initialDate || new Date();
        setDate(d.toISOString().split('T')[0]);
        setTime('09:00');
        setDescription('');
        setLocation('');
        setPriority('medium');
      }
    }
  }, [isOpen, initialDate, existingEvent]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const startDateTime = new Date(`${date}T${time}`);
    const endDateTime = new Date(startDateTime.getTime() + 60 * 60 * 1000); // Default 1 hour

    // Assign color based on priority
    let color = '#3182F7'; // Medium default
    if (priority === 'high') color = '#EF4444'; // Red
    if (priority === 'low') color = '#9CA3AF'; // Gray

    const newEvent: CalendarEvent = {
      id: existingEvent?.id || crypto.randomUUID(),
      title,
      startTime: startDateTime.toISOString(),
      endTime: endDateTime.toISOString(),
      description,
      location,
      color,
      priority
    };

    onSave(newEvent);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/20 dark:bg-black/60 backdrop-blur-sm p-4 animate-in fade-in duration-200">
      <div className="bg-white dark:bg-[#1E1E1E] rounded-3xl shadow-2xl w-full max-w-md overflow-hidden relative transform transition-all scale-100 p-6">
        <button 
          onClick={onClose}
          className="absolute top-4 right-4 p-2 rounded-full hover:bg-gray-100 dark:hover:bg-zinc-700 transition-colors text-gray-400"
        >
          <Icons.X size={20} />
        </button>
        
        <h2 className="text-2xl font-bold text-gray-800 dark:text-white mb-6">
          {existingEvent ? '이벤트 수정' : '새 이벤트'}
        </h2>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <input
              type="text"
              placeholder="제목을 입력하세요"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full text-xl font-medium text-gray-800 dark:text-white placeholder-gray-300 dark:placeholder-zinc-600 border-b-2 border-gray-100 dark:border-zinc-800 focus:border-[#3182F7] outline-none py-2 transition-colors bg-transparent"
              autoFocus
              required
            />
          </div>

          {/* Priority Selector */}
          <div className="flex gap-2 mb-2">
            {[
              { value: 'high', label: '높음', color: 'bg-red-500', darkColor: 'bg-red-600' },
              { value: 'medium', label: '보통', color: 'bg-[#3182F7]', darkColor: 'bg-[#3182F7]' },
              { value: 'low', label: '낮음', color: 'bg-gray-400', darkColor: 'bg-zinc-500' }
            ].map((p) => (
              <button
                key={p.value}
                type="button"
                onClick={() => setPriority(p.value as any)}
                className={`
                  flex-1 py-2 rounded-xl text-sm font-semibold transition-all
                  ${priority === p.value 
                    ? `${p.color} text-white shadow-md transform scale-105` 
                    : 'bg-gray-100 dark:bg-zinc-800 text-gray-500 dark:text-zinc-400 hover:bg-gray-200 dark:hover:bg-zinc-700'}
                `}
              >
                {p.label}
              </button>
            ))}
          </div>

          <div className="flex gap-4">
            <div className="flex-1 space-y-1">
              <label className="text-xs font-semibold text-gray-400 uppercase tracking-wide">날짜</label>
              <div className="flex items-center gap-2 bg-gray-50 dark:bg-[#27272A] p-3 rounded-2xl">
                <Icons.Calendar size={18} className="text-[#3182F7]" />
                <input
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="bg-transparent outline-none text-gray-700 dark:text-zinc-200 text-sm w-full dark:[color-scheme:dark]"
                  required
                />
              </div>
            </div>
            <div className="flex-1 space-y-1">
              <label className="text-xs font-semibold text-gray-400 uppercase tracking-wide">시간</label>
              <div className="flex items-center gap-2 bg-gray-50 dark:bg-[#27272A] p-3 rounded-2xl">
                <Icons.Clock size={18} className="text-[#3182F7]" />
                <input
                  type="time"
                  value={time}
                  onChange={(e) => setTime(e.target.value)}
                  className="bg-transparent outline-none text-gray-700 dark:text-zinc-200 text-sm w-full dark:[color-scheme:dark]"
                  required
                />
              </div>
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-gray-400 uppercase tracking-wide">위치</label>
            <div className="flex items-center gap-2 bg-gray-50 dark:bg-[#27272A] p-3 rounded-2xl">
              <Icons.MapPin size={18} className="text-gray-400 dark:text-zinc-500" />
              <input
                type="text"
                placeholder="위치 추가"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                className="bg-transparent outline-none text-gray-700 dark:text-zinc-200 text-sm w-full placeholder-gray-400 dark:placeholder-zinc-600"
              />
            </div>
          </div>

          <div className="space-y-1">
             <label className="text-xs font-semibold text-gray-400 uppercase tracking-wide">메모</label>
             <div className="flex items-start gap-2 bg-gray-50 dark:bg-[#27272A] p-3 rounded-2xl">
              <Icons.AlignLeft size={18} className="text-gray-400 dark:text-zinc-500 mt-1" />
              <textarea
                placeholder="설명 추가"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="bg-transparent outline-none text-gray-700 dark:text-zinc-200 text-sm w-full resize-none h-20 placeholder-gray-400 dark:placeholder-zinc-600"
              />
            </div>
          </div>

          <div className="pt-4 flex justify-end">
            <button
              type="submit"
              className="bg-[#3182F7] hover:bg-[#256bcf] text-white px-8 py-3 rounded-2xl font-semibold shadow-lg shadow-blue-200/50 dark:shadow-none transition-all active:scale-95"
            >
              저장하기
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};