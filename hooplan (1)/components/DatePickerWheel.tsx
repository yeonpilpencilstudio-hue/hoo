import React, { useEffect, useRef, useState } from 'react';

interface DatePickerWheelProps {
  isOpen: boolean;
  onClose: () => void;
  currentDate: Date;
  onDateChange: (date: Date) => void;
}

const ITEM_HEIGHT = 48; // h-12
const VISIBLE_COUNT = 5; // Usually 5 items visible
const CONTAINER_HEIGHT = 192; // 48 * 4 is approx visible area, but we use fixed 192px (h-48 tailwind)
const PADDING_Y = (CONTAINER_HEIGHT - ITEM_HEIGHT) / 2; // (192 - 48) / 2 = 72px

export const DatePickerWheel: React.FC<DatePickerWheelProps> = ({ isOpen, onClose, currentDate, onDateChange }) => {
  if (!isOpen) return null;

  // Generate Data
  const years = Array.from({ length: 201 }, (_, i) => 1900 + i);
  const months = Array.from({ length: 12 }, (_, i) => i);

  // States
  const [selectedYear, setSelectedYear] = useState(currentDate.getFullYear());
  const [selectedMonth, setSelectedMonth] = useState(currentDate.getMonth());

  // Refs
  const yearContainerRef = useRef<HTMLDivElement>(null);
  const monthContainerRef = useRef<HTMLDivElement>(null);
  const isDragging = useRef(false);
  const startY = useRef(0);
  const startScrollTop = useRef(0);

  // Initialize Scroll Position
  useEffect(() => {
    if (isOpen) {
      // Use setTimeout to ensure DOM is rendered
      setTimeout(() => {
        if (yearContainerRef.current) {
          const yearIndex = years.indexOf(currentDate.getFullYear());
          yearContainerRef.current.scrollTop = yearIndex * ITEM_HEIGHT;
        }
        if (monthContainerRef.current) {
          const monthIndex = currentDate.getMonth();
          monthContainerRef.current.scrollTop = monthIndex * ITEM_HEIGHT;
        }
      }, 0);
    }
  }, [isOpen]);

  // Handle Scroll to update state
  const handleScroll = (e: React.UIEvent<HTMLDivElement>, type: 'year' | 'month') => {
    // Only update state if NOT dragging (to prevent jitter) or update purely based on math
    const target = e.currentTarget;
    const index = Math.round(target.scrollTop / ITEM_HEIGHT);
    
    if (type === 'year') {
      const clampedIndex = Math.max(0, Math.min(index, years.length - 1));
      if (years[clampedIndex] !== selectedYear) setSelectedYear(years[clampedIndex]);
    } else {
      const clampedIndex = Math.max(0, Math.min(index, months.length - 1));
      if (months[clampedIndex] !== selectedMonth) setSelectedMonth(months[clampedIndex]);
    }
  };

  // --- Pointer Event Logic for Dragging ---

  const handlePointerDown = (e: React.PointerEvent, ref: React.RefObject<HTMLDivElement>) => {
    if (!ref.current) return;
    isDragging.current = true;
    startY.current = e.clientY;
    startScrollTop.current = ref.current.scrollTop;
    
    // Capture pointer to track movement outside element
    ref.current.setPointerCapture(e.pointerId);
    
    // Disable smooth scroll during drag
    ref.current.style.scrollBehavior = 'auto';
    ref.current.style.cursor = 'grabbing';
  };

  const handlePointerMove = (e: React.PointerEvent, ref: React.RefObject<HTMLDivElement>) => {
    if (!isDragging.current || !ref.current) return;
    e.preventDefault();
    
    const deltaY = e.clientY - startY.current;
    ref.current.scrollTop = startScrollTop.current - deltaY;
  };

  const handlePointerUp = (e: React.PointerEvent, ref: React.RefObject<HTMLDivElement>) => {
    if (!ref.current) return;
    isDragging.current = false;
    ref.current.releasePointerCapture(e.pointerId);
    ref.current.style.cursor = 'grab';

    // Snap to nearest item
    const currentScroll = ref.current.scrollTop;
    const index = Math.round(currentScroll / ITEM_HEIGHT);
    const targetScroll = index * ITEM_HEIGHT;

    ref.current.style.scrollBehavior = 'smooth';
    ref.current.scrollTop = targetScroll;
  };

  const handleSave = () => {
    const newDate = new Date(selectedYear, selectedMonth, 1);
    onDateChange(newDate);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/40 backdrop-blur-sm animate-in fade-in duration-200">
        <div className="bg-white dark:bg-[#1E1E1E] w-80 rounded-3xl shadow-2xl overflow-hidden p-6 relative transform transition-all scale-100 select-none">
            <h3 className="text-center font-bold text-lg text-gray-800 dark:text-white mb-6">
                날짜 이동
            </h3>

            {/* Wheel Container */}
            <div className="flex justify-center gap-4 h-[192px] relative mb-6 group">
                 
                 {/* Highlight Bar (Center) */}
                 <div className="absolute top-[72px] w-full h-[48px] bg-blue-50 dark:bg-blue-900/20 border-y border-[#3182F7] rounded-lg pointer-events-none z-0" />
                 
                 {/* Gradients */}
                 <div className="absolute top-0 left-0 right-0 h-[72px] bg-gradient-to-b from-white via-white/90 to-transparent dark:from-[#1E1E1E] dark:via-[#1E1E1E]/90 dark:to-transparent z-10 pointer-events-none"/>
                 <div className="absolute bottom-0 left-0 right-0 h-[72px] bg-gradient-to-t from-white via-white/90 to-transparent dark:from-[#1E1E1E] dark:via-[#1E1E1E]/90 dark:to-transparent z-10 pointer-events-none"/>

                 <div className="flex w-full h-full relative z-20">
                    
                    {/* Year Column */}
                    <div 
                        ref={yearContainerRef}
                        className="flex-1 h-full overflow-y-auto no-scrollbar cursor-grab active:cursor-grabbing touch-none"
                        onScroll={(e) => handleScroll(e, 'year')}
                        onPointerDown={(e) => handlePointerDown(e, yearContainerRef)}
                        onPointerMove={(e) => handlePointerMove(e, yearContainerRef)}
                        onPointerUp={(e) => handlePointerUp(e, yearContainerRef)}
                        onPointerLeave={(e) => handlePointerUp(e, yearContainerRef)}
                    >
                        <div style={{ height: `${PADDING_Y}px` }} />
                        {years.map(year => (
                            <div key={year} className="h-[48px] flex items-center justify-center">
                                <span className={`text-xl transition-all duration-100 ${year === selectedYear ? 'text-[#3182F7] font-bold scale-110' : 'text-gray-300 dark:text-zinc-600 font-medium'}`}>
                                    {year}
                                </span>
                            </div>
                        ))}
                        <div style={{ height: `${PADDING_Y}px` }} />
                    </div>

                    {/* Month Column */}
                    <div 
                        ref={monthContainerRef}
                        className="flex-1 h-full overflow-y-auto no-scrollbar cursor-grab active:cursor-grabbing touch-none"
                        onScroll={(e) => handleScroll(e, 'month')}
                        onPointerDown={(e) => handlePointerDown(e, monthContainerRef)}
                        onPointerMove={(e) => handlePointerMove(e, monthContainerRef)}
                        onPointerUp={(e) => handlePointerUp(e, monthContainerRef)}
                        onPointerLeave={(e) => handlePointerUp(e, monthContainerRef)}
                    >
                        <div style={{ height: `${PADDING_Y}px` }} />
                        {months.map(month => (
                            <div key={month} className="h-[48px] flex items-center justify-center">
                                <span className={`text-xl transition-all duration-100 ${month === selectedMonth ? 'text-[#3182F7] font-bold scale-110' : 'text-gray-300 dark:text-zinc-600 font-medium'}`}>
                                    {month + 1}월
                                </span>
                            </div>
                        ))}
                        <div style={{ height: `${PADDING_Y}px` }} />
                    </div>

                 </div>
            </div>

            <div className="flex gap-3">
                 <button onClick={onClose} className="flex-1 py-3 bg-gray-100 hover:bg-gray-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 rounded-2xl font-semibold text-gray-600 dark:text-zinc-300 transition-colors">
                    취소
                 </button>
                 <button onClick={handleSave} className="flex-1 py-3 bg-[#3182F7] hover:bg-[#256bcf] rounded-2xl font-semibold text-white shadow-lg shadow-blue-200/50 dark:shadow-none transition-all active:scale-95">
                    확인
                 </button>
            </div>
            
            <style>{`
                .no-scrollbar::-webkit-scrollbar {
                    display: none;
                }
                .no-scrollbar {
                    -ms-overflow-style: none;
                    scrollbar-width: none;
                }
            `}</style>
        </div>
    </div>
  );
};