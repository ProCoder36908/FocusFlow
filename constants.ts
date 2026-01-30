
import { AppSettings, TimerMode, UserProfile, Category } from './types';

export const DEFAULT_SETTINGS: AppSettings = {
  durations: {
    [TimerMode.WORK]: 25,
    [TimerMode.SHORT_BREAK]: 5,
    [TimerMode.LONG_BREAK]: 15,
  },
  autoStartBreaks: true,
  autoStartPomodoros: false,
  allowOverrun: true,
  longBreakInterval: 4,
  dailyGoalMinutes: 240, 
  ambientSound: 'None',
  volume: 50,
  theme: 'midnight',
  accentColor: '#11d4c4',
  lowPowerMode: false,
};

export const DEFAULT_PROFILE: UserProfile = {
  name: 'Executive Architect',
  avatarUrl: 'https://api.dicebear.com/7.x/avataaars/svg?seed=FocusFlow'
};

export const CATEGORIES: Category[] = ['Strategic', 'Engineering', 'Design', 'Deep Work', 'Admin', 'Meeting'];

export const AMBIENT_SOUND_URLS = {
  'Rain': 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3',
  'Cafe': 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3',
  'White Noise': 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3',
  'Brown Noise': 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-4.mp3'
};
