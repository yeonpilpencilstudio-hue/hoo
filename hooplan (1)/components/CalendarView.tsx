import React, { useMemo } from 'react';
import { CalendarEvent } from '../types';
import { Icons } from './Icons';

interface CalendarViewProps {
  currentDate: Date;
  events: CalendarEvent[];
  onDateClick: (date: Date) => void;
  onEventClick: (event: CalendarEvent) => void;
  highlightedEventId?: string | null;
}

const DAYS = ['일', '월', '화', '수', '목', '금', '토'];

export const CalendarView: React.FC<CalendarViewProps> = ({ currentDate, events, onDateClick, onEventClick, highlightedEventId }) => {
  // Optimization: Pre-process events into a Map keyed by date string (YYYY-MM-DD)
  // This avoids filtering the entire event array for every single day cell (O(1) lookup vs O(N)).
  const eventsByDate = useMemo(() => {
    const map = new Map<string, CalendarEvent[]>();
    
    events.forEach(event => {
      const dateStr = new Date(event.startTime).toDateString(); // Uses local time date string as key
      if (!map.has(dateStr)) {
        map.set(dateStr, []);
      }
      map.get(dateStr)!.push(event);
    });

    // Sort events within each bucket
    map.forEach(dayEvents => {
      dayEvents.sort((a, b) => {
        const priorityMap = { high: 3, medium: 2, low: 1 };
        const pA = priorityMap[a.priority || 'medium'];
        const pB = priorityMap[b.priority || 'medium'];
        
        if (pA !== pB) return pB - pA; // Higher priority first
        return new Date(a.startTime).getTime() - new Date(b.startTime).getTime();
      });
    });

    return map;
  }, [events]);

  const calendarDays = useMemo(() => {
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();
    
    const firstDayOfMonth = new Date(year, month, 1);
    const lastDayOfMonth = new Date(year, month + 1, 0);
    
    const startingDayIndex = firstDayOfMonth.getDay(); 
    const endingDayIndex = lastDayOfMonth.getDay();

    const days = [];

    // Prev month
    const prevMonthLastDate = new Date(year, month, 0).getDate();
    for (let i = startingDayIndex - 1; i >= 0; i--) {
      days.push({
        date: new Date(year, month - 1, prevMonthLastDate - i),
        isCurrentMonth: false
      });
    }

    // Current month
    const daysInMonth = lastDayOfMonth.getDate();
    for (let i = 1; i <= daysInMonth; i++) {
      days.push({
        date: new Date(year, month, i),
        isCurrentMonth: true
      });
    }

    // Next month (fill row)
    const daysNeededForNextMonth = 6 - endingDayIndex;
    for (let i = 1; i <= daysNeededForNextMonth; i++) {
      days.push({
        date: new Date(year, month + 1, i),
        isCurrentMonth: false
      });
    }

    return days;
  }, [currentDate]);

  const isToday = (date: Date) => {
    const today = new Date();
    return date.getDate() === today.getDate() &&
           date.getMonth() === today.getMonth() &&
           date.getFullYear() === today.getFullYear();
  };

  return (
    <div className="w-full h-full flex flex-col">
      {/* Weekday Headers */}
      <div className="grid grid-cols-7 mb-2">
        {DAYS.map((day, i) => (
          <div key={day} className={`text-center text-xs sm:text-sm font-bold opacity-80 ${i === 0 ? 'text-red-400' : 'text-gray-400 dark:text-zinc-500'}`}>
            {day}
          </div>
        ))}
      </div>

      {/* Days Grid */}
      <div className="grid grid-cols-7 gap-1 md:gap-3 flex-1 auto-rows-fr pb-4">
        {calendarDays.map((dayObj, index) => {
          // O(1) Lookup
          const dayEvents = eventsByDate.get(dayObj.date.toDateString()) || [];
          const isCurrentDay = isToday(dayObj.date);
          
          return (
            <div
              key={index}
              onClick={() => onDateClick(dayObj.date)}
              className={`
                group relative flex flex-col items-start justify-start p-1 md:p-2 rounded-xl md:rounded-2xl cursor-pointer
                transition-all duration-300 cubic-bezier(0.34, 1.56, 0.64, 1)
                border border-transparent
                min-h-[80px] md:min-h-[100px]
                ${dayObj.isCurrentMonth 
                  ? 'bg-white dark:bg-[#1E1E1E] shadow-[0_2px_8px_rgba(0,0,0,0.04)] hover:shadow-2xl hover:shadow-blue-500/10 dark:hover:shadow-black/50 hover:-translate-y-1.5 hover:scale-[1.02] hover:z-10 hover:border-gray-200 dark:hover:border-zinc-600' 
                  : 'bg-gray-50/30 dark:bg-[#1E1E1E]/20 opacity-40 hover:opacity-80 hover:-translate-y-0.5'}
                ${isCurrentDay ? 'ring-1 ring-[#3182F7] ring-offset-1 dark:ring-offset-[#121212]' : ''}
              `}
            >
              {/* Date Number */}
              <span className={`
                text-[10px] sm:text-sm font-bold w-5 h-5 sm:w-6 sm:h-6 flex items-center justify-center rounded-full mb-1 transition-all duration-300
                ${isCurrentDay 
                  ? 'bg-[#3182F7] text-white shadow-sm group-hover:scale-110' 
                  : dayObj.isCurrentMonth 
                    ? 'text-gray-600 dark:text-zinc-400 group-hover:text-[#3182F7] group-hover:bg-blue-50 dark:group-hover:bg-blue-900/30' 
                    : 'text-gray-400 dark:text-zinc-600'}
                ${index % 7 === 0 && !isCurrentDay && dayObj.isCurrentMonth ? 'text-red-400 dark:text-red-400' : ''}
              `}>
                {dayObj.date.getDate()}
              </span>

              {/* Event Dots/Pills */}
              <div className="w-full space-y-0.5 sm:space-y-1 overflow-hidden">
                {dayEvents.slice(0, 3).map(event => (
                  <div 
                    key={event.id}
                    onClick={(e) => { e.stopPropagation(); onEventClick(event); }}
                    className={`
                      flex items-center gap-1.5 px-1 sm:px-1.5 py-0.5 rounded-md transition-all duration-200
                      hover:bg-gray-50 dark:hover:bg-white/5
                      ${highlightedEventId === event.id ? 'ring-1 ring-[#3182F7] bg-blue-50/80 dark:bg-blue-500/20 shadow-sm scale-[1.02]' : ''}
                    `}
                  >
                    <div 
                      className="w-1 h-1 sm:w-1.5 sm:h-1.5 rounded-full shrink-0 shadow-sm" 
                      style={{ backgroundColor: event.color || '#3182F7' }} 
                    />
                    <span className={`
                      text-[9px] sm:text-[11px] font-medium truncate leading-tight
                      ${event.priority === 'high' ? 'text-gray-900 dark:text-zinc-200 font-semibold' : 'text-gray-500 dark:text-zinc-400'}
                    `}>
                      {event.title}
                    </span>
                  </div>
                ))}
                {dayEvents.length > 3 && (
                  <div className="text-[9px] sm:text-[10px] text-gray-400 dark:text-zinc-600 pl-2 font-medium">
                    +{dayEvents.length - 3}
                  </div>
                )}
              </div>
              
              {/* Add button on hover - More subtle */}
              <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-all duration-300 transform translate-y-1 group-hover:translate-y-0 hidden sm:block">
                 <div className="p-1 hover:bg-gray-100 dark:hover:bg-zinc-700 rounded-full text-gray-300 hover:text-[#3182F7] transition-colors shadow-sm">
                   <Icons.Plus size={12} />
                 </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};