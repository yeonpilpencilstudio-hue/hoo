
export interface CalendarEvent {
  id: string;
  title: string;
  description?: string;
  startTime: string; // ISO string
  endTime: string; // ISO string
  color?: string;
  location?: string;
  priority?: 'high' | 'medium' | 'low';
}

export interface DayCell {
  date: Date;
  isCurrentMonth: boolean;
  isToday: boolean;
  events: CalendarEvent[];
}

export enum ViewMode {
  MONTH = 'MONTH',
  LIST = 'LIST'
}
