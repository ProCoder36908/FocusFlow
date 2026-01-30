
import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { TimerMode, AppSettings, FocusSession, Task, UserProfile, Priority, Category } from './types';
import { DEFAULT_SETTINGS, DEFAULT_PROFILE } from './constants';
import TimerView from './components/TimerView';
import SettingsDrawer from './components/SettingsDrawer';
import TasksView from './components/TasksView';
import StatsView from './components/StatsView';

const generateId = () => Math.random().toString(36).substring(2, 15) + Date.now().toString(36);

const getStored = <T,>(key: string, fallback: T): T => {
  try {
    const item = localStorage.getItem(key);
    return item ? JSON.parse(item) : fallback;
  } catch (e) { return fallback; }
};

const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'timer' | 'tasks' | 'insights'>('timer');
  const [showSettings, setShowSettings] = useState(false);
  const [isZenMode, setIsZenMode] = useState(false);
  const [isShieldActive, setIsShieldActive] = useState(false);

  const [settings, setSettings] = useState<AppSettings>(() => getStored('ff_settings', DEFAULT_SETTINGS));
  const [profile, setProfile] = useState<UserProfile>(() => getStored('ff_profile', DEFAULT_PROFILE));
  const [tasks, setTasks] = useState<Task[]>(() => getStored('ff_tasks', []));
  const [sessions, setSessions] = useState<FocusSession[]>(() => getStored('ff_sessions', []));
  const [activeTaskId, setActiveTaskId] = useState<string | null>(() => localStorage.getItem('ff_active_task_id'));

  // Ghost Timer Protection (Broadcast Channel)
  const broadcastChannel = useRef(new BroadcastChannel('ff_timer_sync'));

  useEffect(() => {
    document.documentElement.style.setProperty('--accent', settings.accentColor);
    const hex = settings.accentColor.replace('#', '');
    if (hex.length === 6) {
      const r = parseInt(hex.substring(0, 2), 16);
      const g = parseInt(hex.substring(2, 4), 16);
      const b = parseInt(hex.substring(4, 6), 16);
      document.documentElement.style.setProperty('--accent-rgb', `${r}, ${g}, ${b}`);
    }
    document.documentElement.className = settings.theme === 'nordic' ? '' : 'dark';
  }, [settings.accentColor, settings.theme]);

  useEffect(() => {
    localStorage.setItem('ff_settings', JSON.stringify(settings));
    localStorage.setItem('ff_profile', JSON.stringify(profile));
    localStorage.setItem('ff_tasks', JSON.stringify(tasks));
    localStorage.setItem('ff_sessions', JSON.stringify(sessions));
    if (activeTaskId) localStorage.setItem('ff_active_task_id', activeTaskId);
    else localStorage.removeItem('ff_active_task_id');
  }, [settings, profile, tasks, sessions, activeTaskId]);

  const activeTask = useMemo(() => tasks.find(t => t.id === activeTaskId) || null, [tasks, activeTaskId]);

  const addSession = useCallback((session: Omit<FocusSession, 'id'>) => {
    const newSession: FocusSession = { ...session, id: generateId() };
    setSessions(prev => [...prev, newSession]);
    
    if (session.mode === TimerMode.WORK && activeTaskId) {
      setTasks(prev => prev.map(t => t.id === activeTaskId ? { ...t, actualSessions: t.actualSessions + 1 } : t));
    }
  }, [activeTaskId]);

  const exportData = useCallback(() => {
    const data = { settings, profile, tasks, sessions, exportedAt: new Date().toISOString() };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `focusflow-executive-ledger-${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    window.URL.revokeObjectURL(url);
  }, [settings, profile, tasks, sessions]);

  // Global Keybindings
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      
      if (e.code === 'Space') {
        e.preventDefault();
        window.dispatchEvent(new CustomEvent('ff-toggle-timer'));
      }
      if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
        e.preventDefault();
        window.dispatchEvent(new CustomEvent('ff-toggle-timer'));
      }
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        setActiveTab('tasks');
      }
      if (e.key === 'Escape') {
        setShowSettings(false);
        setIsZenMode(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const totalFocusedToday = useMemo(() => {
    const today = new Date().toDateString();
    return sessions
      .filter(s => s.mode === TimerMode.WORK && new Date(s.timestamp).toDateString() === today)
      .reduce((acc, s) => acc + s.durationSeconds + s.overrunSeconds, 0);
  }, [sessions]);

  const dailyProgressPercent = Math.min(100, (totalFocusedToday / (settings.dailyGoalMinutes * 60)) * 100);

  return (
    <div className={`flex h-screen transition-all duration-700 font-display selection:bg-primary/30 ${settings.theme === 'nordic' ? 'bg-slate-50 text-slate-900' : 'bg-[#0a0f0e] text-slate-100'}`}>
      <div className="fixed inset-0 bg-mesh opacity-20 pointer-events-none"></div>

      {/* Nav Sidebar - Collapsible */}
      {!isZenMode && (
        <motion.aside 
          initial={{ x: -80 }} animate={{ x: 0 }}
          className="w-20 md:w-64 border-r border-white/5 bg-black/40 backdrop-blur-3xl flex flex-col z-50 overflow-hidden"
        >
          <div className="p-6 md:p-8 flex items-center gap-3">
            <div className="size-10 rounded-xl bg-primary flex items-center justify-center text-background-dark shadow-xl shadow-primary/20">
              <span className="material-symbols-outlined fill-icon text-2xl">diamond</span>
            </div>
            <h1 className="text-xl font-black tracking-tighter hidden md:block">FocusFlow</h1>
          </div>

          <nav className="flex-1 px-4 space-y-2 mt-4">
            {(['timer', 'tasks', 'insights'] as const).map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`w-full flex items-center gap-4 px-4 py-3.5 rounded-2xl transition-all relative group ${
                  activeTab === tab ? 'bg-primary/10 text-primary' : 'text-slate-500 hover:text-white hover:bg-white/5'
                }`}
              >
                <span className={`material-symbols-outlined ${activeTab === tab ? 'fill-icon' : ''}`}>
                  {tab === 'timer' ? 'timer' : tab === 'tasks' ? 'table_chart' : 'analytics'}
                </span>
                <span className="text-sm font-bold capitalize hidden md:block">{tab}</span>
                {activeTab === tab && (
                  <motion.div layoutId="nav-indicator" className="absolute left-0 w-1 h-6 bg-primary rounded-full" />
                )}
              </button>
            ))}
          </nav>

          <div className="p-4 md:p-8 space-y-8">
            <div className="hidden md:block">
              <div className="flex justify-between text-[10px] font-black uppercase tracking-widest text-slate-500 mb-2">
                <span>Daily Quota</span>
                <span>{Math.round(totalFocusedToday / 60)} / {settings.dailyGoalMinutes}m</span>
              </div>
              <div className="h-1 w-full bg-white/5 rounded-full overflow-hidden">
                <motion.div 
                  initial={{ width: 0 }}
                  animate={{ width: `${dailyProgressPercent}%` }}
                  className="h-full bg-primary shadow-[0_0_10px_var(--accent)]"
                />
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <button 
                onClick={() => setIsShieldActive(!isShieldActive)}
                className={`w-full flex items-center gap-4 px-4 py-3.5 rounded-2xl transition-all ${isShieldActive ? 'bg-red-500/10 text-red-500 border border-red-500/20' : 'text-slate-500 hover:text-white hover:bg-white/5'}`}
              >
                <span className="material-symbols-outlined">{isShieldActive ? 'shield_with_heart' : 'shield'}</span>
                <span className="text-sm font-bold hidden md:block">{isShieldActive ? 'Shielded' : 'Shield'}</span>
              </button>
              <button 
                onClick={() => setShowSettings(true)}
                className="w-full flex items-center gap-4 px-4 py-3.5 rounded-2xl text-slate-500 hover:text-white hover:bg-white/5 transition-all"
              >
                <span className="material-symbols-outlined">settings_suggest</span>
                <span className="text-sm font-bold hidden md:block">Console</span>
              </button>
            </div>
          </div>

          <div className="p-4 md:p-6 border-t border-white/5 bg-black/20 flex items-center gap-3">
             <img src={profile.avatarUrl} className="size-10 rounded-full border-2 border-primary/20" alt="avatar" />
             <div className="hidden md:block overflow-hidden">
               <p className="text-sm font-black truncate">{profile.name}</p>
               <p className="text-[10px] text-primary font-bold uppercase tracking-tighter">Executive</p>
             </div>
          </div>
        </motion.aside>
      )}

      {/* Main Container */}
      <div className="flex-1 flex flex-col relative overflow-hidden">
        {isShieldActive && (
          <div className="absolute top-0 left-0 right-0 h-1 bg-red-500 z-[100] animate-pulse shadow-[0_0_15px_rgba(239,68,68,0.5)]"></div>
        )}

        <main className="flex-1 relative overflow-hidden">
          <AnimatePresence mode="wait">
            {activeTab === 'timer' && (
              <motion.div key="timer" initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.98 }} className="h-full overflow-y-auto no-scrollbar">
                <TimerView 
                  settings={settings} 
                  sessions={sessions} 
                  activeTask={activeTask}
                  isShieldActive={isShieldActive}
                  onCompleteSession={addSession}
                  onOpenTasks={() => setActiveTab('tasks')}
                />
              </motion.div>
            )}
            {activeTab === 'tasks' && (
              <motion.div key="tasks" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} className="h-full overflow-y-auto no-scrollbar">
                <TasksView 
                  tasks={tasks} 
                  activeTaskId={activeTaskId}
                  onAddTask={(text, priority, est, cat) => {
                    const newTask: Task = {
                      id: generateId(), text, completed: false, isPinned: false, priority, category: cat, estimatedSessions: est, actualSessions: 0, subTasks: []
                    };
                    setTasks(prev => [...prev, newTask]);
                    if (!activeTaskId) setActiveTaskId(newTask.id);
                  }}
                  onToggleTask={(id) => setTasks(prev => prev.map(t => t.id === id ? { ...t, completed: !t.completed } : t))}
                  onDeleteTask={(id) => { setTasks(prev => prev.filter(t => t.id !== id)); if(activeTaskId === id) setActiveTaskId(null); }}
                  onSelectTask={setActiveTaskId}
                  onUpdateTask={(updated) => setTasks(prev => prev.map(t => t.id === updated.id ? updated : t))}
                />
              </motion.div>
            )}
            {activeTab === 'insights' && (
              <motion.div key="insights" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} className="h-full overflow-y-auto no-scrollbar">
                <StatsView 
                  sessions={sessions} 
                  tasks={tasks} 
                  dailyGoalMinutes={settings.dailyGoalMinutes}
                  onDeleteSession={(id) => setSessions(prev => prev.filter(s => s.id !== id))}
                  onExport={exportData}
                  onReset={() => confirm("Wipe all performance data?") && setSessions([])}
                />
              </motion.div>
            )}
          </AnimatePresence>
        </main>
      </div>

      <SettingsDrawer 
        isOpen={showSettings} 
        onClose={() => setShowSettings(false)} 
        currentSettings={settings} 
        profile={profile}
        onApply={setSettings} 
        onUpdateProfile={setProfile}
        onReset={() => { localStorage.clear(); window.location.reload(); }}
        onExport={exportData}
      />
    </div>
  );
};

export default App;
