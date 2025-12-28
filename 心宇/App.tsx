import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Home, User as UserIcon, CalendarDays, LayoutList, CalendarRange, BarChart3, PenLine, ChevronLeft, ChevronRight, ChevronDown } from 'lucide-react';
import Dashboard from './components/Dashboard';
import TimeSlotList from './components/TimeSlotList';
import Analytics from './components/Analytics';
import EditModal from './components/EditModal';
import MePage from './components/MePage';
import LoginPage from './components/LoginPage';
import ReminderModal from './components/ReminderModal';
import HistoryViews from './components/HistoryViews';
import StatsView from './components/StatsView';
import NotePage from './components/NotePage';
import { generateTimeSlots } from './utils';
import { Tag, TimeSlot, PriorityId, TextDisplayMode, TemplateData, User, Note } from './types';
import { DEFAULT_TAGS } from './constants';

const generateMockHistory = (interval: number): Record<string, TimeSlot[]> => {
  const history: Record<string, TimeSlot[]> = {};
  const today = new Date();
  for (let i = 1; i <= 30; i++) {
    const d = new Date();
    d.setDate(today.getDate() - i);
    const dateKey = d.toISOString().split('T')[0];
    const slots = generateTimeSlots(interval);
    const tasks = ['睡觉', '工作', '吃饭', '学习', '刷剧'];
    const priorities = [PriorityId.UrgentImportant, PriorityId.UrgentImportant, PriorityId.UrgentUnimportant, PriorityId.ImportantNotUrgent, PriorityId.UnimportantNotUrgent];
    const sleepSlots = Math.floor(7 * 60 / interval); 
    for(let j=0; j<sleepSlots; j++) { if(slots[j]) { slots[j].content = '睡觉'; slots[j].priority = PriorityId.UrgentImportant; slots[j].details = '自动生成的历史记录'; } }
    for (let j = sleepSlots; j < slots.length; j++) {
        if (Math.random() > 0.6) {
            const randIdx = Math.floor(Math.random() * tasks.length);
            const duration = Math.floor(Math.random() * 3) + 1;
            for(let k=0; k<duration && j+k < slots.length; k++) { slots[j+k].content = tasks[randIdx]; slots[j+k].priority = priorities[randIdx]; }
            j += duration;
        }
    }
    history[dateKey] = slots;
  }
  return history;
};

const App: React.FC = () => {
  const [user, setUser] = useState<User | null>(null);
  const [currentView, setCurrentView] = useState<'home' | 'note' | 'me'>('home');
  const [calendarView, setCalendarView] = useState<'day' | 'week' | 'month' | 'stats'>('day');
  
  // Navigation
  const [navDate, setNavDate] = useState(new Date());
  
  // Day View specific date (can be different from navDate which controls calendar)
  const [currentDayViewDate, setCurrentDayViewDate] = useState(new Date());
  
  // Date Picker Ref
  const dateInputRef = useRef<HTMLInputElement>(null);

  const [textDisplayMode, setTextDisplayMode] = useState<TextDisplayMode>('full');
  const [reminderEnabled, setReminderEnabled] = useState(false);
  const [templateEnabled, setTemplateEnabled] = useState(false);
  const [templateData, setTemplateData] = useState<TemplateData>({});
  const [currentInterval, setCurrentInterval] = useState(30);
  
  // Live Slots (Today)
  const [slots, setSlots] = useState<TimeSlot[]>([]);
  // History
  const [historyData, setHistoryData] = useState<Record<string, TimeSlot[]>>({});
  const [notes, setNotes] = useState<Note[]>([]);
  const [tags, setTags] = useState<Tag[]>(DEFAULT_TAGS);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedSlot, setSelectedSlot] = useState<TimeSlot | null>(null);
  const [editingSlots, setEditingSlots] = useState<TimeSlot[]>([]);
  const [editingDateKey, setEditingDateKey] = useState<string | null>(null);
  const [isReminderOpen, setIsReminderOpen] = useState(false);

  // Computed slots for Day View (Today or History)
  const displayedSlots = useMemo(() => {
      const todayKey = new Date().toISOString().split('T')[0];
      const viewKey = currentDayViewDate.toISOString().split('T')[0];
      
      if (viewKey === todayKey) {
          return slots;
      } else {
          return historyData[viewKey] || [];
      }
  }, [currentDayViewDate, slots, historyData]);

  // --- INIT LOGIC ---
  useEffect(() => {
    const storedUser = localStorage.getItem('app_current_user');
    if (storedUser) setUser(JSON.parse(storedUser));
  }, []);

  useEffect(() => {
    if (!user) { setHistoryData({}); setSlots([]); setNotes([]); return; }
    const prefix = `data_${user.phone}_`;
    const savedInterval = localStorage.getItem(prefix + 'interval');
    if (savedInterval) setCurrentInterval(parseInt(savedInterval));
    const savedTags = localStorage.getItem(prefix + 'tags');
    if (savedTags) setTags(JSON.parse(savedTags)); else setTags(DEFAULT_TAGS);
    
    const savedHistory = localStorage.getItem(prefix + 'history');
    const todayKey = new Date().toISOString().split('T')[0];
    
    if (savedHistory) {
        const parsedHistory = JSON.parse(savedHistory);
        setHistoryData(parsedHistory);
        if (parsedHistory[todayKey]) {
            setSlots(parsedHistory[todayKey]);
        } else {
            const newSlots = generateTimeSlots(parseInt(savedInterval || '30'));
            setSlots(newSlots);
            setHistoryData(prev => ({...prev, [todayKey]: newSlots}));
        }
    } else {
        const initialInterval = parseInt(savedInterval || '30');
        const mock = generateMockHistory(initialInterval);
        const newSlots = generateTimeSlots(initialInterval);
        mock[todayKey] = newSlots;
        setHistoryData(mock);
        setSlots(newSlots);
    }

    const savedTemplate = localStorage.getItem(prefix + 'template');
    if (savedTemplate) { const { enabled, data } = JSON.parse(savedTemplate); setTemplateEnabled(enabled); setTemplateData(data); }
    const savedNotes = localStorage.getItem(prefix + 'notes');
    if (savedNotes) setNotes(JSON.parse(savedNotes)); else setNotes([]);
  }, [user]);

  // Persist Data
  useEffect(() => { if (user) localStorage.setItem(`data_${user.phone}_interval`, currentInterval.toString()); }, [user, currentInterval]);
  useEffect(() => { if (user) localStorage.setItem(`data_${user.phone}_tags`, JSON.stringify(tags)); }, [user, tags]);
  useEffect(() => { if (user) localStorage.setItem(`data_${user.phone}_history`, JSON.stringify(historyData)); }, [user, historyData]);
  useEffect(() => { if (user) localStorage.setItem(`data_${user.phone}_template`, JSON.stringify({ enabled: templateEnabled, data: templateData })); }, [user, templateEnabled, templateData]);
  useEffect(() => { if (user) localStorage.setItem(`data_${user.phone}_notes`, JSON.stringify(notes)); }, [user, notes]);

  // Sync slots to history
  useEffect(() => {
      if (slots.length === 0) return;
      const todayKey = new Date().toISOString().split('T')[0];
      setHistoryData(prev => ({ ...prev, [todayKey]: slots }));
  }, [slots]);

  // Backfill Check
  useEffect(() => {
    const checkBackfill = () => {
        if (!reminderEnabled) return;
        const now = new Date();
        const hasEmptyPastSlots = slots.some(s => {
            const [hours, minutes] = s.end.split(':').map(Number);
            const slotDate = new Date();
            if (hours === 0 && minutes === 0) slotDate.setHours(24, 0, 0, 0); else slotDate.setHours(hours, minutes, 0, 0);
            return !s.content && slotDate < now;
        });
        if (hasEmptyPastSlots) {
            setIsReminderOpen(true);
            if ("Notification" in window && Notification.permission === "granted") {
                new Notification("补录提醒", { body: "您有过去的时间段未登记，请及时补录以完善时间统计。", icon: "/favicon.ico" });
            }
        }
    };
    if (slots.length > 0) checkBackfill();
    const handleVisibilityChange = () => { if (document.visibilityState === 'visible') checkBackfill(); };
    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
  }, [reminderEnabled, slots]); 

  // Todo Reminder Check
  useEffect(() => {
      const checkReminders = () => {
          const now = new Date();
          notes.forEach(note => {
              if (note.isTodo && !note.isDone && note.todoTime && !note.deletedAt) {
                  const reminderTime = new Date(note.todoTime);
                  const diff = now.getTime() - reminderTime.getTime();
                  if (diff >= 0 && diff < 60000) {
                      if ("Notification" in window && Notification.permission === "granted") {
                          new Notification("待办事项提醒", { body: note.content });
                      }
                  }
              }
          });
      };
      const timer = setInterval(checkReminders, 30000);
      return () => clearInterval(timer);
  }, [notes]);

  const handleLogin = (newUser: User) => { localStorage.setItem('app_current_user', JSON.stringify(newUser)); setUser(newUser); };
  const handleUpdateUser = (updatedUser: User) => { localStorage.setItem('app_current_user', JSON.stringify(updatedUser)); setUser(updatedUser); };
  const handleLogout = () => { localStorage.removeItem('app_current_user'); setUser(null); setCurrentView('home'); };

  const handleApplyInterval = (newInterval: number) => {
    if (newInterval > 0) {
        setCurrentInterval(newInterval);
        const newSlots = generateTimeSlots(newInterval);
        setSlots(newSlots);
    }
  };

  const handleAddTag = (name: string, priority: PriorityId) => { if (!tags.find((t) => t.name === name)) setTags([...tags, { name, priority }]); };
  const handleDeleteTag = (tagName: string) => { setTags(tags.filter((t) => t.name !== tagName)); };

  const handleSlotClick = (slot: TimeSlot) => {
    setSelectedSlot(slot);
    // If viewing history, pass history slots
    const todayKey = new Date().toISOString().split('T')[0];
    const viewKey = currentDayViewDate.toISOString().split('T')[0];
    
    if (viewKey === todayKey) {
        setEditingSlots(slots);
        setEditingDateKey(null);
    } else {
        setEditingSlots(historyData[viewKey] || []);
        setEditingDateKey(viewKey);
    }
    setIsModalOpen(true);
  };

  const handleHistorySlotClick = (slot: TimeSlot, daySlots: TimeSlot[], dateKey: string) => {
      setSelectedSlot(slot);
      setEditingSlots(daySlots);
      setEditingDateKey(dateKey);
      setIsModalOpen(true);
  };

  const handleClearSlots = (ids: string[]) => {
    setSlots((prevSlots) => prevSlots.map((s) => ids.includes(s.id) ? { ...s, content: '', details: '', priority: null } : s));
  };

  const handleBatchSaveSlot = (ids: string[], content: string, details: string, priority: PriorityId) => {
    if (editingDateKey) {
        setHistoryData(prev => ({
            ...prev,
            [editingDateKey]: prev[editingDateKey].map(s => ids.includes(s.id) ? { ...s, content, details, priority } : s)
        }));
        // Check if we edited "today" via history navigation
        const todayKey = new Date().toISOString().split('T')[0];
        if (editingDateKey === todayKey) {
            setSlots(prev => prev.map(s => ids.includes(s.id) ? { ...s, content, details, priority } : s));
        }
    } else {
        setSlots((prevSlots) => prevSlots.map((s) => ids.includes(s.id) ? { ...s, content, details, priority } : s));
    }
    setIsModalOpen(false);
  };

  const handleUpdateTemplate = (newData: TemplateData) => { setTemplateData(newData); };
  const handleDateChange = (delta: number) => {
      const newDate = new Date(navDate);
      if (calendarView === 'month') newDate.setMonth(newDate.getMonth() + delta); else newDate.setDate(newDate.getDate() + (delta * 7));
      setNavDate(newDate);
  };

  // Day Navigation Handlers
  const changeDayViewDate = (days: number) => {
      const nextDate = new Date(currentDayViewDate);
      nextDate.setDate(nextDate.getDate() + days);
      setCurrentDayViewDate(nextDate);
  };
  const goToToday = () => setCurrentDayViewDate(new Date());
  
  const handleDateInput = (e: React.ChangeEvent<HTMLInputElement>) => {
      if (e.target.value) {
          setCurrentDayViewDate(new Date(e.target.value));
      }
  };

  const handleAddNote = (title: string, content: string, isMindNote: boolean = false, isTodo: boolean = false, todoTime?: string, linkedTaskContext?: any) => {
    const newNote: Note = { 
        id: crypto.randomUUID(), 
        title, 
        content, 
        createdAt: new Date().toISOString(), 
        isMindNote, 
        isTodo, 
        todoTime, 
        isDone: false,
        linkedTaskContext // Save the passed context
    };
    setNotes(prev => [newNote, ...prev]);
  };

  const handleUpdateNote = (id: string, newContent: string, newTitle?: string, isTodo?: boolean, todoTime?: string, isDone?: boolean) => {
    setNotes(prev => {
        const updatedNotes = prev.map(n => n.id === id ? { ...n, content: newContent, title: newTitle || n.title, createdAt: new Date().toISOString(), isTodo: isTodo !== undefined ? isTodo : n.isTodo, todoTime: todoTime !== undefined ? todoTime : n.todoTime, isDone: isDone !== undefined ? isDone : n.isDone } : n);
        return updatedNotes.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    });
  };
  
  const handleDeleteNote = (id: string) => { setNotes(prev => prev.map(n => n.id === id ? { ...n, deletedAt: new Date().toISOString() } : n)); };
  const handleRestoreNote = (id: string) => { setNotes(prev => prev.map(n => n.id === id ? { ...n, deletedAt: undefined } : n)); };
  const handlePermanentDeleteNote = (id: string) => { setNotes(prev => prev.filter(n => n.id !== id)); };

  if (!user) return <LoginPage onLogin={handleLogin} />;

  return (
    <div className="fixed inset-0 bg-slate-50 font-sans text-slate-800 flex flex-col overflow-hidden">
      {currentView === 'home' ? (
          <>
             <div className="flex-none z-10 bg-slate-50 border-b border-slate-100 shadow-sm relative">
                 <div className="px-4 pt-4 pb-2">
                    {/* View Switcher Tabs - Now at Top */}
                    <div className="flex justify-center mb-4">
                        <div className="bg-white p-1 rounded-lg border border-slate-200 flex gap-1 shadow-sm overflow-x-auto">
                            <button onClick={() => setCalendarView('day')} className={`flex items-center gap-1 px-4 py-1.5 rounded-md text-sm font-medium transition-all flex-shrink-0 ${calendarView === 'day' ? 'bg-indigo-50 text-indigo-600 shadow-sm' : 'text-slate-500 hover:bg-slate-50'}`}><LayoutList className="w-4 h-4" /><span className="hidden md:inline">日</span></button>
                            <button onClick={() => setCalendarView('week')} className={`flex items-center gap-1 px-4 py-1.5 rounded-md text-sm font-medium transition-all flex-shrink-0 ${calendarView === 'week' ? 'bg-indigo-50 text-indigo-600 shadow-sm' : 'text-slate-500 hover:bg-slate-50'}`}><CalendarRange className="w-4 h-4" /><span className="hidden md:inline">周</span></button>
                            <button onClick={() => setCalendarView('month')} className={`flex items-center gap-1 px-4 py-1.5 rounded-md text-sm font-medium transition-all flex-shrink-0 ${calendarView === 'month' ? 'bg-indigo-50 text-indigo-600 shadow-sm' : 'text-slate-500 hover:bg-slate-50'}`}><CalendarDays className="w-4 h-4" /><span className="hidden md:inline">月</span></button>
                            <button onClick={() => setCalendarView('stats')} className={`flex items-center gap-1 px-4 py-1.5 rounded-md text-sm font-medium transition-all flex-shrink-0 ${calendarView === 'stats' ? 'bg-indigo-50 text-indigo-600 shadow-sm' : 'text-slate-500 hover:bg-slate-50'}`}><BarChart3 className="w-4 h-4" /><span className="hidden md:inline">统计</span></button>
                        </div>
                    </div>

                    {/* Always show Dashboard in Day View regardless of date */}
                    {calendarView === 'day' && (
                        <Dashboard currentInterval={currentInterval} />
                    )}
                 </div>
             </div>

             <div className="flex-1 overflow-y-auto px-4 pb-24 pt-4 relative">
                 <div className="max-w-3xl mx-auto w-full">
                    {calendarView === 'day' ? (
                        <>
                            {/* Sticky Date Navigation - Full Width Look with High Z-Index */}
                            <div className="sticky top-0 z-40 bg-slate-50 -mx-4 px-4 pb-4">
                                <div className="flex items-center justify-between bg-white p-2 rounded-lg border border-slate-200 shadow-sm relative">
                                    <button onClick={() => changeDayViewDate(-1)} className="p-2 hover:bg-slate-50 rounded-lg text-slate-500 relative z-20"><ChevronLeft className="w-5 h-5"/></button>
                                    <div className="flex-1 flex justify-center items-center relative cursor-pointer" onClick={() => dateInputRef.current?.showPicker()}>
                                        <div className="flex items-center gap-1">
                                            <span className="font-bold text-lg text-slate-700 select-none pointer-events-none">
                                                {currentDayViewDate.toLocaleDateString('zh-CN', {year:'numeric', month:'long', day:'numeric', weekday:'short'})}
                                            </span>
                                            <ChevronDown className="w-5 h-5 text-slate-400" />
                                        </div>
                                        {/* Invisible full-cover input for picking date */}
                                        <input 
                                            ref={dateInputRef}
                                            type="date" 
                                            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                                            value={currentDayViewDate.toISOString().split('T')[0]}
                                            onChange={handleDateInput}
                                        />
                                    </div>
                                    <div className="flex items-center relative z-20">
                                        {currentDayViewDate.toDateString() !== new Date().toDateString() && (
                                            <button 
                                                onClick={goToToday} 
                                                className="px-3 py-1 text-xs bg-indigo-50 text-indigo-600 rounded-full font-bold mr-2"
                                            >
                                                回到今天
                                            </button>
                                        )}
                                        <button onClick={() => changeDayViewDate(1)} className="p-2 hover:bg-slate-50 rounded-lg text-slate-500"><ChevronRight className="w-5 h-5"/></button>
                                    </div>
                                </div>
                            </div>

                            <TimeSlotList slots={displayedSlots} onSlotClick={handleSlotClick} onClearSlot={handleClearSlots} textDisplayMode={textDisplayMode} />
                            <Analytics slots={displayedSlots} currentInterval={currentInterval} />
                        </>
                    ) : calendarView === 'stats' ? (
                        <StatsView historyData={historyData} />
                    ) : (
                        <HistoryViews viewMode={calendarView} currentDate={navDate} historyData={historyData} onChangeDate={handleDateChange} onSlotClick={handleHistorySlotClick} />
                    )}
                 </div>
             </div>
          </>
      ) : (
          <div className="flex-1 overflow-y-auto p-4 md:p-8 pb-24">
             <div className="max-w-3xl mx-auto w-full h-full">
                {currentView === 'note' ? (
                    <NotePage 
                        notes={notes}
                        onAddNote={handleAddNote}
                        onUpdateNote={handleUpdateNote}
                        onDeleteNote={handleDeleteNote}
                        onRestoreNote={handleRestoreNote}
                        onPermanentDeleteNote={handlePermanentDeleteNote}
                        historyData={historyData}
                    />
                ) : (
                    <MePage 
                        user={user}
                        onLogout={handleLogout}
                        onUpdateUser={handleUpdateUser}
                        textDisplayMode={textDisplayMode}
                        setTextDisplayMode={setTextDisplayMode}
                        reminderEnabled={reminderEnabled}
                        setReminderEnabled={setReminderEnabled}
                        currentInterval={currentInterval}
                        onApplyInterval={handleApplyInterval}
                        tags={tags}
                        onAddTag={handleAddTag}
                        onDeleteTag={handleDeleteTag}
                        templateEnabled={templateEnabled}
                        setTemplateEnabled={setTemplateEnabled}
                        templateData={templateData}
                        onUpdateTemplate={handleUpdateTemplate}
                        historyData={historyData} 
                        notes={notes}
                        onAddNote={handleAddNote}
                    />
                )}
             </div>
          </div>
      )}

      <div className="flex-none bg-white border-t border-slate-200 z-40 pb-safe shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.05)]">
        <div className="max-w-3xl mx-auto flex justify-around items-center h-16">
          <button onClick={() => setCurrentView('home')} className={`flex flex-col items-center justify-center w-full h-full space-y-1 ${currentView === 'home' ? 'text-indigo-600' : 'text-slate-400 hover:text-slate-600'}`}><Home className="w-6 h-6" /><span className="text-[10px] font-medium">日程</span></button>
          <button onClick={() => setCurrentView('note')} className={`flex flex-col items-center justify-center w-full h-full space-y-1 ${currentView === 'note' ? 'text-indigo-600' : 'text-slate-400 hover:text-slate-600'}`}><PenLine className="w-6 h-6" /><span className="text-[10px] font-medium">随心记</span></button>
          <button onClick={() => setCurrentView('me')} className={`flex flex-col items-center justify-center w-full h-full space-y-1 ${currentView === 'me' ? 'text-indigo-600' : 'text-slate-400 hover:text-slate-600'}`}><UserIcon className="w-6 h-6" /><span className="text-[10px] font-medium">我的</span></button>
        </div>
      </div>

      <EditModal 
        isOpen={isModalOpen} 
        onClose={() => setIsModalOpen(false)} 
        slot={selectedSlot} 
        slots={editingSlots} 
        tags={tags} 
        dateKey={editingDateKey || new Date().toISOString().split('T')[0]} // Pass current view date
        onSave={handleBatchSaveSlot} 
        onAddNote={handleAddNote} 
      />
      <ReminderModal isOpen={isReminderOpen} onClose={() => setIsReminderOpen(false)} slots={slots} tags={tags} onBatchSave={(ids, c, d, p) => handleBatchSaveSlot(ids, c, d, p)} />
    </div>
  );
};

export default App;