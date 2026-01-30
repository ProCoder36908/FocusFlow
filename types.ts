
export enum TimerMode {
  WORK = 'WORK',
  SHORT_BREAK = 'SHORT_BREAK',
  LONG_BREAK = 'LONG_BREAK'
}

export enum Priority {
  LOW = 'LOW',
  MEDIUM = 'MEDIUM',
  HIGH = 'HIGH'
}

export type Category = 'Engineering' | 'Design' | 'Admin' | 'Meeting' | 'Deep Work' | 'Strategic';

export interface SubTask {
  id: string;
  text: string;
  completed: boolean;
}

export interface Task {
  id: string;
  text: string;
  completed: boolean;
  isPinned: boolean;
  priority: Priority;
  category: Category;
  estimatedSessions: number;
  actualSessions: number;
  subTasks: SubTask[];
}

export interface FocusSession {
  id: string;
  timestamp: number;
  durationSeconds: number;
  overrunSeconds: number;
  mode: TimerMode;
  taskId?: string;
  intent?: string;
  category?: Category;
  distractions?: string[];
  qualityRating?: number; // 1-5
}

export interface UserProfile {
  name: string;
  avatarUrl: string;
}

export interface AppSettings {
  durations: {
    [TimerMode.WORK]: number;
    [TimerMode.SHORT_BREAK]: number;
    [TimerMode.LONG_BREAK]: number;
  };
  autoStartBreaks: boolean;
  autoStartPomodoros: boolean;
  allowOverrun: boolean;
  longBreakInterval: number;
  dailyGoalMinutes: number;
  ambientSound: 'None' | 'Rain' | 'Cafe' | 'White Noise' | 'Brown Noise';
  volume: number;
  theme: 'midnight' | 'nordic' | 'ocean' | 'solar';
  accentColor: string;
  lowPowerMode: boolean;
}
