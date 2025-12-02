import React, { useState, useEffect } from 'react';
import { CalendarView } from './components/CalendarView';
import { SmartInput } from './components/SmartInput';
import { EventModal } from './components/EventModal';
import { DatePickerWheel } from './components/DatePickerWheel';
import { WeatherWidget } from './components/WeatherWidget';
import { Icons } from './components/Icons';
import { CalendarEvent } from './types';

// Initial Mock Data (Fallback if storage is empty)
const INITIAL_EVENTS: CalendarEvent[] = [
  {
    id: '1',
    title: '디자인 회의',
    startTime: new Date().toISOString(),
    endTime: new Date(new Date().getTime() + 3600000).toISOString(),
    color: '#EF4444',
    description: 'UI/UX 개편 관련 논의',
    location: '회의실 A',
    priority: 'high'
  }
];

const App: React.FC = () => {
  const [currentDate, setCurrentDate] = useState(new Date());
  
  // Initialize state from LocalStorage
  const [events, setEvents] = useState<CalendarEvent[]>(() => {
    try {
      const savedEvents = localStorage.getItem('HOOPLAN_EVENTS');
      return savedEvents ? JSON.parse(savedEvents) : INITIAL_EVENTS;
    } catch (e) {
      console.error("Failed to load events from storage", e);
      return INITIAL_EVENTS;
    }
  });

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isDatePickerOpen, setIsDatePickerOpen] = useState(false);
  const [selectedDate, setSelectedDate] = useState<Date | undefined>(undefined);
  const [selectedEvent, setSelectedEvent] = useState<CalendarEvent | null>(null);
  
  // Highlighting Animation State
  const [highlightedEventId, setHighlightedEventId] = useState<string | null>(null);
  
  // Theme State
  const [isDarkMode, setIsDarkMode] = useState(false);

  // Persistence Effect
  useEffect(() => {
    localStorage.setItem('HOOPLAN_EVENTS', JSON.stringify(events));
  }, [events]);

  // Month Navigation
  const nextMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1));
  };

  const prevMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1));
  };

  const handleDateClick = (date: Date) => {
    setSelectedDate(date);
    setSelectedEvent(null);
    setIsModalOpen(true);
  };

  const handleEventClick = (event: CalendarEvent) => {
    setSelectedEvent(event);
    setSelectedDate(undefined);
    setIsModalOpen(true);
  };

  const handleSaveEvent = (event: CalendarEvent) => {
    if (selectedEvent) {
      setEvents(prev => prev.map(e => e.id === event.id ? event : e));
    } else {
      setEvents(prev => [...prev, event]);
    }
  };

  // Functional update to support multiple calls in rapid succession (e.g. loops)
  const handleEventCreated = (event: CalendarEvent) => {
    setEvents(prev => [...prev, event]);
    // Only switch date for the first/last event to avoid jumping around too much
    setCurrentDate(new Date(event.startTime));
    triggerHighlight(event.id);
  };

  const handleEventUpdated = (updatedEvent: CalendarEvent) => {
    setEvents(prev => prev.map(e => e.id === updatedEvent.id ? updatedEvent : e));
    setCurrentDate(new Date(updatedEvent.startTime));
    triggerHighlight(updatedEvent.id);
  };

  const handleEventDeleted = (eventId: string) => {
    setEvents(prev => prev.filter(e => e.id !== eventId));
  };

  const triggerHighlight = (id: string) => {
    setHighlightedEventId(id);
    setTimeout(() => setHighlightedEventId(null), 2000);
  };

  const handleWheelDateChange = (newDate: Date) => {
    setCurrentDate(newDate);
  };

  return (
    <div className={isDarkMode ? 'dark' : ''}>
      <div className="min-h-screen bg-[#F5F7FA] dark:bg-[#121212] text-gray-800 dark:text-zinc-200 font-sans transition-colors duration-500">
        
        {/* Background Decorative Blobs - Optimized opacity for better contrast */}
        <div className="fixed top-[-10%] right-[-5%] w-[500px] h-[500px] bg-blue-100 dark:bg-zinc-800/20 rounded-full mix-blend-multiply dark:mix-blend-overlay filter blur-3xl opacity-40 dark:opacity-20 animate-blob pointer-events-none"></div>
        <div className="fixed top-[20%] left-[-10%] w-[400px] h-[400px] bg-purple-100 dark:bg-zinc-800/20 rounded-full mix-blend-multiply dark:mix-blend-overlay filter blur-3xl opacity-40 dark:opacity-20 animate-blob animation-delay-2000 pointer-events-none"></div>

        <main className="relative z-10 container mx-auto px-2 md:px-4 py-4 md:py-8 h-screen flex flex-col max-w-6xl">
          
          {/* Header */}
          <header className="flex flex-col md:flex-row items-center justify-between mb-4 md:mb-8 pt-2 md:pt-4 gap-4 md:gap-0 relative shrink-0">
            
            {/* Logo */}
            <div className="flex items-center gap-4 z-20">
              <h1 className="text-2xl md:text-4xl font-extrabold text-gray-900 dark:text-white tracking-tight flex items-center gap-2">
                <span className="text-[#3182F7]">Hoo</span>Plan.
              </h1>
            </div>

            {/* Center Weather Widget */}
            <div className="md:absolute md:left-1/2 md:-translate-x-1/2 z-10 scale-90 md:scale-100">
              <WeatherWidget />
            </div>

            {/* Date Nav */}
            <div className="flex items-center gap-3 md:gap-4 bg-white/80 dark:bg-[#1E1E1E]/80 backdrop-blur-md p-1.5 md:p-2 pr-4 md:pr-6 rounded-full shadow-sm border border-white/50 dark:border-zinc-800 transition-colors z-20">
              <div className="flex items-center gap-1">
                <button onClick={prevMonth} className="p-1.5 md:p-2 hover:bg-gray-100 dark:hover:bg-zinc-700 rounded-full text-gray-600 dark:text-zinc-400 transition-colors">
                  <Icons.ChevronLeft size={18} className="md:w-5 md:h-5" />
                </button>
                <button onClick={nextMonth} className="p-1.5 md:p-2 hover:bg-gray-100 dark:hover:bg-zinc-700 rounded-full text-gray-600 dark:text-zinc-400 transition-colors">
                  <Icons.ChevronRight size={18} className="md:w-5 md:h-5" />
                </button>
              </div>
              <button 
                onClick={() => setIsDatePickerOpen(true)}
                className="text-sm md:text-xl font-bold text-gray-800 dark:text-zinc-100 min-w-[100px] md:min-w-[140px] text-center hover:bg-gray-50 dark:hover:bg-zinc-700 rounded-xl px-2 py-1 transition-colors"
              >
                {currentDate.toLocaleString('ko-KR', { month: 'long', year: 'numeric' })}
              </button>
            </div>
          </header>

          {/* Calendar Grid Container with Scroll Blur Mask */}
          <div className="flex-1 overflow-y-auto overflow-x-hidden pb-24 md:pb-32 scrollbar-hide [mask-image:linear-gradient(to_bottom,transparent,black_2%,black_98%,transparent)]">
             <CalendarView 
                currentDate={currentDate} 
                events={events} 
                onDateClick={handleDateClick} 
                onEventClick={handleEventClick}
                highlightedEventId={highlightedEventId}
             />
          </div>

          {/* Floating Actions */}
          <SmartInput 
            events={events}
            onEventCreated={handleEventCreated}
            onEventUpdated={handleEventUpdated}
            onEventDeleted={handleEventDeleted}
            onOpenManualModal={() => {
              setSelectedEvent(null);
              setSelectedDate(new Date());
              setIsModalOpen(true);
            }}
            isDarkMode={isDarkMode}
            onToggleTheme={() => setIsDarkMode(!isDarkMode)}
          />
          
          {/* Modals */}
          <EventModal
            isOpen={isModalOpen}
            onClose={() => setIsModalOpen(false)}
            onSave={handleSaveEvent}
            initialDate={selectedDate}
            existingEvent={selectedEvent}
          />

          <DatePickerWheel 
            isOpen={isDatePickerOpen}
            onClose={() => setIsDatePickerOpen(false)}
            currentDate={currentDate}
            onDateChange={handleWheelDateChange}
          />
          
        </main>

        <style>{`
          .scrollbar-hide::-webkit-scrollbar {
              display: none;
          }
          .scrollbar-hide {
              -ms-overflow-style: none;
              scrollbar-width: none;
          }
          @keyframes blob {
            0% { transform: translate(0px, 0px) scale(1); }
            33% { transform: translate(30px, -50px) scale(1.05); }
            66% { transform: translate(-20px, 20px) scale(0.95); }
            100% { transform: translate(0px, 0px) scale(1); }
          }
          .animate-blob {
            animation: blob 10s infinite ease-in-out;
          }
          .animation-delay-2000 {
            animation-delay: 2s;
          }
        `}</style>
      </div>
    </div>
  );
};

export default App;