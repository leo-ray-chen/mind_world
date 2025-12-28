import React, { useState, useRef, useEffect } from 'react';
import { PenLine, Trash2, Clock, Plus, Mic, Search, Brain, Loader2, Edit3, X, Save, BookOpen, ChevronLeft, RotateCcw, AlertTriangle, CalendarClock, CheckCircle2, ListTodo, Tag as TagIcon, ChevronDown, ChevronRight, Calendar } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { Note, TimeSlot } from '../types';
import { MindMapEditor } from './MindMapEditor';
import { getTaskForTime } from '../utils';

interface NotePageProps {
  notes: Note[];
  onAddNote: (title: string, content: string, isMindNote?: boolean, isTodo?: boolean, todoTime?: string) => void;
  onUpdateNote: (id: string, content: string, title?: string, isTodo?: boolean, todoTime?: string, isDone?: boolean) => void;
  onDeleteNote: (id: string) => void;
  onRestoreNote: (id: string) => void;
  onPermanentDeleteNote: (id: string) => void;
  historyData?: Record<string, TimeSlot[]>; // Added for task association
}

// Reusable Note Card Component 
const NoteCard: React.FC<{ 
    note: Note; 
    onClick?: () => void; 
    actionButton?: React.ReactNode;
    isTrash?: boolean;
    onToggleDone?: (e: React.MouseEvent) => void;
    linkedTask?: string | null;
}> = ({ note, onClick, actionButton, isTrash, onToggleDone, linkedTask }) => {
    const displayTitle = note.title || note.content.split('\n')[0] || '无标题笔记';
    const isTodo = note.isTodo;
    const isDone = note.isDone;
    const isOverdue = isTodo && !isDone && note.todoTime && new Date(note.todoTime) < new Date();
    
    // Determine linked task label: Use explicit context if available, otherwise passed linkedTask (which is time-based lookup)
    const taskLabel = note.linkedTaskContext?.content || linkedTask;

    return (
        <motion.div
            layout
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            onClick={onClick}
            className={`group p-4 rounded-xl border shadow-sm relative transition-all h-32 overflow-hidden flex flex-col justify-between ${
                onClick ? 'cursor-pointer hover:shadow-md' : ''
            } ${
                note.isMindNote 
                ? 'bg-gradient-to-br from-white to-purple-50 border-purple-200 hover:border-purple-300' 
                : 'bg-white border-slate-200 hover:border-indigo-200'
            } ${isTrash ? 'opacity-80 grayscale-[0.3] bg-slate-50' : ''} ${isDone ? 'opacity-70 bg-slate-50' : ''}`}
        >
            <div className="flex-1 overflow-hidden relative">
                <div className="flex items-center gap-1.5 mb-1.5">
                    {isTodo && (
                        <div 
                            onClick={onToggleDone}
                            className={`w-4 h-4 rounded border flex items-center justify-center cursor-pointer flex-shrink-0 z-20 ${isDone ? 'bg-indigo-500 border-indigo-500 text-white' : 'border-slate-300 hover:border-indigo-500 bg-white'}`}
                        >
                            {isDone && <CheckCircle2 className="w-3 h-3" />}
                        </div>
                    )}
                    <div className={`font-bold text-sm text-slate-800 truncate flex-1 flex items-center gap-1.5 ${isDone ? 'line-through text-slate-400' : ''}`}>
                        {note.isMindNote && <Brain className="w-3 h-3 text-purple-500 flex-shrink-0" />}
                        {displayTitle}
                    </div>
                </div>
                
                {taskLabel && (
                    <div className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-slate-100 text-[10px] text-slate-500 mb-1.5 font-medium">
                        <TagIcon className="w-3 h-3" />
                        {taskLabel}
                    </div>
                )}

                {note.isMindNote ? (
                    <div className="h-full overflow-hidden opacity-80 text-xs transform scale-95 origin-top-left pointer-events-none">
                        <MindMapEditor initialContent={note.content} onChange={()=>{}} readOnly={true} />
                    </div>
                ) : (
                    <div className={`text-xs text-slate-600 leading-relaxed whitespace-pre-wrap line-clamp-2 ${isDone ? 'line-through opacity-60' : ''}`}>
                        {note.content}
                    </div>
                )}
                <div className="absolute bottom-0 left-0 right-0 h-6 bg-gradient-to-t from-white to-transparent pointer-events-none"></div>
            </div>
            
            {actionButton && <div className="absolute right-2 top-2 z-20">{actionButton}</div>}
            
            <div className="absolute bottom-2 left-4 text-[10px] text-slate-400 flex items-center gap-2">
                <span className="flex items-center gap-1">
                    <Clock className="w-3 h-3" />
                    {new Date(note.createdAt).toLocaleString('zh-CN', {month:'numeric', day:'numeric', hour:'2-digit', minute:'2-digit'})}
                </span>
                {isTodo && note.todoTime && (
                    <span className={`flex items-center gap-1 px-1.5 py-0.5 rounded ${isOverdue ? 'bg-red-50 text-red-500 font-bold' : 'bg-indigo-50 text-indigo-500'}`}>
                        <CalendarClock className="w-3 h-3" />
                        {new Date(note.todoTime).toLocaleString('zh-CN', {month:'numeric', day:'numeric', hour:'2-digit', minute:'2-digit'})}
                    </span>
                )}
                {isTrash && note.deletedAt && <span className="text-red-400">已删除</span>}
            </div>
        </motion.div>
    );
}

const NotePage: React.FC<NotePageProps> = ({ notes, onAddNote, onUpdateNote, onDeleteNote, onRestoreNote, onPermanentDeleteNote, historyData }) => {
  const [viewMode, setViewMode] = useState<'create' | 'list' | 'trash' | 'todo'>('create');
  const [previousViewMode, setPreviousViewMode] = useState<'create' | 'list' | 'todo'>('create'); // Track history for Back button
  
  // Create Mode State
  const [inputTitle, setInputTitle] = useState('');
  const [inputContent, setInputContent] = useState('');
  const [isMindMode, setIsMindMode] = useState(false);
  const [isTodoMode, setIsTodoMode] = useState(false);
  const [inputTodoTime, setInputTodoTime] = useState('');

  const [isRecording, setIsRecording] = useState(false);
  const [editorKey, setEditorKey] = useState(0);

  // List/Trash Mode State
  const [searchQuery, setSearchQuery] = useState('');
  const [filterDate, setFilterDate] = useState('');

  // Detail Modal State
  const [selectedNote, setSelectedNote] = useState<Note | null>(null);
  const [isEditingInModal, setIsEditingInModal] = useState(false);
  const [isViewingTrash, setIsViewingTrash] = useState(false);
  const [editContent, setEditContent] = useState('');
  const [editTitle, setEditTitle] = useState('');
  const [editIsTodo, setEditIsTodo] = useState(false);
  const [editTodoTime, setEditTodoTime] = useState('');
  const [editIsDone, setEditIsDone] = useState(false);

  // Todo View Group State
  const [collapsedDates, setCollapsedDates] = useState<Record<string, boolean>>({});

  // Confirmation State
  const [confirmDelete, setConfirmDelete] = useState<{
      isOpen: boolean;
      noteId: string | null;
      type: 'soft' | 'permanent' | 'restore';
  }>({ isOpen: false, noteId: null, type: 'soft' });

  const recognitionRef = useRef<any>(null);

  useEffect(() => {
    if (typeof window !== 'undefined') {
        const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
        if (SpeechRecognition) {
            recognitionRef.current = new SpeechRecognition();
            recognitionRef.current.continuous = true;
            recognitionRef.current.interimResults = false;
            recognitionRef.current.lang = 'zh-CN';
            recognitionRef.current.onresult = (event: any) => {
                // Fix: Explicitly cast event results to avoid 'unknown' type errors
                const results = event.results as any;
                const transcript = results[results.length - 1][0].transcript;
                setInputContent(prev => prev + (prev ? (isMindMode ? '\n' : ' ') : '') + transcript);
            };
            recognitionRef.current.onend = () => setIsRecording(false);
        }
    }
  }, [isMindMode]);

  const toggleRecording = () => {
      if (!recognitionRef.current) { alert('您的浏览器不支持语音识别'); return; }
      if (isRecording) {
          recognitionRef.current.stop();
          setIsRecording(false);
      } else {
          try { recognitionRef.current.start(); setIsRecording(true); } catch (e) { console.error(e); }
      }
  };

  const handleSubmit = () => {
    if (!inputContent.trim()) return;
    onAddNote(inputTitle.trim(), inputContent.trim(), isMindMode, isTodoMode, isTodoMode ? inputTodoTime : undefined);
    setInputContent('');
    setInputTitle('');
    setInputTodoTime('');
    setIsTodoMode(false);
    setEditorKey(prev => prev + 1); 
  };

  const handleStandardKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
      if (e.key === 'Enter' && e.ctrlKey) {
          e.preventDefault();
          handleSubmit();
      }
  };

  const activeNotes = notes.filter(n => !n.deletedAt);
  const trashNotes = notes.filter(n => n.deletedAt);
  const latestNote = activeNotes.length > 0 ? activeNotes[0] : null;

  let currentList = activeNotes;
  if (viewMode === 'trash') currentList = trashNotes;
  else if (viewMode === 'todo') currentList = activeNotes.filter(n => n.isTodo);

  const filteredNotes = currentList.filter(note => {
      const matchesSearch = note.content.toLowerCase().includes(searchQuery.toLowerCase()) || 
                            (note.title && note.title.toLowerCase().includes(searchQuery.toLowerCase()));
      const matchesDate = filterDate 
          ? new Date(note.createdAt).toLocaleDateString('zh-CN') === new Date(filterDate).toLocaleDateString('zh-CN')
          : true;
      return matchesSearch && matchesDate;
  });

  const toggleDateCollapse = (date: string) => {
      setCollapsedDates(prev => ({...prev, [date]: !prev[date]}));
  };

  // Group Todos by Date
  const groupedTodos = React.useMemo<Record<string, Note[]>>(() => {
      if (viewMode !== 'todo') return {};
      
      const groups: Record<string, Note[]> = {};
      
      filteredNotes.forEach(note => {
          // Use todoTime for grouping if available, else createdAt
          const targetDate = note.todoTime ? new Date(note.todoTime) : new Date(note.createdAt);
          const today = new Date();
          const tomorrow = new Date();
          tomorrow.setDate(today.getDate() + 1);
          
          let dateKey = targetDate.toLocaleDateString('zh-CN', { year: 'numeric', month: '2-digit', day: '2-digit' });
          
          // Special labels
          if (targetDate.toDateString() === today.toDateString()) dateKey = '今天';
          else if (targetDate.toDateString() === tomorrow.toDateString()) dateKey = '明天';
          
          if (!groups[dateKey]) groups[dateKey] = [];
          groups[dateKey].push(note);
      });
      
      return groups;
  }, [filteredNotes, viewMode]);

  const handleOpenDetail = (note: Note, isTrash: boolean = false) => {
      setSelectedNote(note);
      setEditContent(note.content);
      setEditTitle(note.title || '');
      setEditIsTodo(note.isTodo || false);
      setEditTodoTime(note.todoTime || '');
      setEditIsDone(note.isDone || false);
      setIsEditingInModal(false);
      setIsViewingTrash(isTrash);
  };

  const handleSaveDetail = () => {
      if (selectedNote && editContent.trim() && !isViewingTrash) {
          onUpdateNote(selectedNote.id, editContent, editTitle, editIsTodo, editIsTodo ? editTodoTime : undefined, editIsDone);
          setIsEditingInModal(false);
          setSelectedNote(null);
      }
  };

  const handleToggleDone = (id: string, currentDone: boolean, e: React.MouseEvent) => {
      e.stopPropagation();
      const note = notes.find(n => n.id === id);
      if (note) onUpdateNote(id, note.content, note.title, note.isTodo, note.todoTime, !currentDone);
  };

  const triggerConfirm = (id: string, type: 'soft' | 'permanent' | 'restore') => {
      setConfirmDelete({ isOpen: true, noteId: id, type });
  };

  const handleConfirmAction = () => {
      const { noteId, type } = confirmDelete;
      if (!noteId) return;
      if (type === 'soft') {
          onDeleteNote(noteId);
          if (selectedNote?.id === noteId) setSelectedNote(null);
      } else if (type === 'permanent') {
          onPermanentDeleteNote(noteId);
          if (selectedNote?.id === noteId) setSelectedNote(null);
      } else if (type === 'restore') {
          onRestoreNote(noteId);
          if (selectedNote?.id === noteId) setSelectedNote(null);
      }
      setConfirmDelete({ isOpen: false, noteId: null, type: 'soft' });
  };

  const handleDeleteFromModal = () => {
      if (selectedNote) {
          triggerConfirm(selectedNote.id, 'soft');
      }
  };

  // View Navigation Handlers
  const handleViewChange = (newView: 'create' | 'list' | 'todo') => {
      setViewMode(newView);
  };

  const handleGoToTrash = () => {
      setPreviousViewMode(viewMode === 'trash' ? 'list' : (viewMode as any));
      setViewMode('trash');
  };

  const handleBackFromTrash = () => {
      setViewMode(previousViewMode);
  };

  return (
    <div className="space-y-6 pb-4 relative min-h-full">
      {/* Header */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden sticky top-0 z-20">
         <div className="p-4 border-b border-slate-100 flex items-center justify-between">
             <div className="flex items-center gap-2">
                 {viewMode !== 'create' ? (
                     <button 
                        onClick={() => { 
                            if (viewMode === 'trash') handleBackFromTrash(); 
                            else setViewMode('create'); 
                        }} 
                        className="mr-1"
                     >
                         <ChevronLeft className="w-5 h-5 text-slate-500" />
                     </button>
                 ) : null}
                 {viewMode === 'trash' ? (
                     <><Trash2 className="w-5 h-5 text-red-500" /><h2 className="font-bold text-slate-700">回收站</h2></>
                 ) : viewMode === 'todo' ? (
                    <><ListTodo className="w-5 h-5 text-indigo-600" /><h2 className="font-bold text-slate-700">待办事项</h2></>
                 ) : (
                     <><PenLine className="w-5 h-5 text-indigo-600" /><h2 className="font-bold text-slate-700">{viewMode === 'create' ? '随心记' : '现有记录'}</h2></>
                 )}
             </div>
             
             <div className="flex items-center gap-3">
                 {viewMode === 'create' ? (
                     <>
                        <button onClick={() => handleViewChange('todo')} className="flex items-center gap-1.5 px-3 py-1.5 bg-white border border-slate-200 text-slate-600 rounded-full text-xs font-bold hover:bg-slate-50 transition-colors">
                            <ListTodo className="w-4 h-4" /> 待办
                        </button>
                        <button onClick={() => handleViewChange('list')} className="flex items-center gap-1.5 px-3 py-1.5 bg-indigo-50 text-indigo-600 rounded-full text-xs font-bold hover:bg-indigo-100 transition-colors">
                            <BookOpen className="w-4 h-4" /> 记录
                        </button>
                     </>
                 ) : viewMode === 'list' || viewMode === 'todo' ? (
                    <button onClick={handleGoToTrash} className="p-2 text-slate-400 hover:text-red-500 rounded-full hover:bg-red-50 transition-colors" title="回收站">
                        <Trash2 className="w-5 h-5" />
                    </button>
                 ) : null}
             </div>
         </div>
         
         {(viewMode === 'list' || viewMode === 'trash' || viewMode === 'todo') && (
             <div className="p-4 bg-slate-50 flex items-center gap-2 animate-in slide-in-from-top-2">
                <div className="relative flex-1">
                    <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input type="text" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} placeholder="搜索关键词..." className="w-full pl-9 pr-3 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-indigo-500" />
                </div>
                <input type="date" value={filterDate} onChange={(e) => setFilterDate(e.target.value)} className="w-32 px-2 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-indigo-500" />
             </div>
         )}
      </div>

      <AnimatePresence mode="wait">
        {viewMode === 'create' ? (
            /* ... Create Mode content unchanged ... */
            <motion.div key="create" initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="flex flex-col gap-4">
                <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden flex flex-col h-[50vh]">
                    <div className="p-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
                        <div className="flex gap-4">
                            <label className="flex items-center gap-2 cursor-pointer select-none">
                                <div className={`w-8 h-5 rounded-full p-0.5 transition-colors ${isMindMode ? 'bg-purple-600' : 'bg-slate-300'}`} onClick={() => setIsMindMode(!isMindMode)}>
                                    <div className={`w-4 h-4 rounded-full bg-white shadow-sm transform transition-transform ${isMindMode ? 'translate-x-3' : 'translate-x-0'}`} />
                                </div>
                                <div className="flex items-center gap-1.5">
                                    <Brain className={`w-4 h-4 ${isMindMode ? 'text-purple-600' : 'text-slate-400'}`} />
                                    <span className={`text-xs font-bold ${isMindMode ? 'text-purple-700' : 'text-slate-500'}`}>思维笔记</span>
                                </div>
                            </label>
                            <label className="flex items-center gap-2 cursor-pointer select-none border-l border-slate-200 pl-4">
                                <div className={`w-8 h-5 rounded-full p-0.5 transition-colors ${isTodoMode ? 'bg-indigo-600' : 'bg-slate-300'}`} onClick={() => setIsTodoMode(!isTodoMode)}>
                                    <div className={`w-4 h-4 rounded-full bg-white shadow-sm transform transition-transform ${isTodoMode ? 'translate-x-3' : 'translate-x-0'}`} />
                                </div>
                                <div className="flex items-center gap-1.5">
                                    <CalendarClock className={`w-4 h-4 ${isTodoMode ? 'text-indigo-600' : 'text-slate-400'}`} />
                                    <span className={`text-xs font-bold ${isTodoMode ? 'text-indigo-700' : 'text-slate-500'}`}>设为代办</span>
                                </div>
                            </label>
                        </div>
                        {isRecording && <div className="flex items-center gap-2 text-red-500 text-xs font-bold animate-pulse"><span className="w-2 h-2 rounded-full bg-red-500"></span> 听写中...</div>}
                    </div>

                    {isTodoMode && (
                        <div className="px-4 py-2 bg-indigo-50 border-b border-indigo-100 animate-in slide-in-from-top-2">
                             <div className="flex items-center gap-2">
                                <span className="text-xs font-bold text-indigo-700">提醒时间:</span>
                                <input type="datetime-local" value={inputTodoTime} onChange={(e) => setInputTodoTime(e.target.value)} className="text-xs p-1 rounded border border-indigo-200 outline-none focus:border-indigo-500 text-slate-600" />
                             </div>
                        </div>
                    )}
                    
                    <div className="flex-1 flex flex-col relative bg-slate-50/30">
                         <div className="px-4 pt-4">
                             <input type="text" value={inputTitle} onChange={(e) => setInputTitle(e.target.value)} placeholder="标题 (可选，默认为首行内容)" className="w-full bg-transparent border-b border-slate-200 py-1 text-sm font-bold text-slate-800 focus:border-indigo-500 focus:outline-none placeholder:font-normal placeholder:text-slate-400" />
                         </div>
                         <div className="flex-1 relative p-0 overflow-hidden">
                             {isMindMode ? (
                                <div className="absolute inset-0 p-4 pb-2">
                                     <MindMapEditor key={editorKey} initialContent={inputContent} onChange={setInputContent} onSubmit={handleSubmit} placeholder="输入思维节点 (回车同级)..." />
                                </div>
                            ) : (
                                <textarea value={inputContent} onChange={(e) => setInputContent(e.target.value)} onKeyDown={handleStandardKeyDown} placeholder="此刻你在想什么？..." className="w-full h-full p-4 bg-transparent outline-none text-sm resize-none" />
                            )}
                         </div>
                    </div>

                    <div className="p-3 border-t border-slate-100 flex justify-end items-center gap-3 bg-white">
                         <button onClick={toggleRecording} className={`p-2 rounded-lg border shadow-sm transition-colors ${isRecording ? 'bg-red-50 border-red-200' : 'bg-white border-slate-200 hover:bg-slate-50'}`}>
                            {isRecording ? <Loader2 className="w-5 h-5 animate-spin text-red-500" /> : <Mic className="w-5 h-5 text-slate-500" />}
                        </button>
                        <button onClick={handleSubmit} disabled={!inputContent.trim()} className="px-6 py-2 text-white rounded-lg bg-indigo-600 disabled:bg-slate-300 shadow-sm font-bold flex items-center gap-2 hover:bg-indigo-700 transition-colors">
                            <Plus className="w-5 h-5" /> 保存笔记
                        </button>
                    </div>
                </div>

                {latestNote && (
                    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-2">
                        <div className="text-xs font-semibold text-slate-400 pl-1 uppercase">最新记录</div>
                        <NoteCard 
                            note={latestNote}
                            linkedTask={historyData ? getTaskForTime(latestNote.createdAt, historyData) : null}
                            onClick={() => handleOpenDetail(latestNote)}
                            onToggleDone={(e) => handleToggleDone(latestNote.id, latestNote.isDone || false, e)}
                            actionButton={<button onClick={(e) => { e.stopPropagation(); triggerConfirm(latestNote.id, 'soft'); }} className="p-2 text-slate-300 hover:text-red-500 hover:bg-red-50 rounded-full transition-colors opacity-0 group-hover:opacity-100"><Trash2 className="w-4 h-4" /></button>}
                        />
                    </motion.div>
                )}
            </motion.div>
        ) : (
            <motion.div key={viewMode} initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 20 }} className="flex flex-col gap-4">
                
                {viewMode === 'todo' && Object.keys(groupedTodos).length > 0 ? (
                    Object.entries(groupedTodos).sort().map(([dateKey, todos]: [string, Note[]]) => (
                        <div key={dateKey} className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
                            <button 
                                onClick={() => toggleDateCollapse(dateKey)}
                                className="w-full flex items-center justify-between p-3 bg-slate-50 hover:bg-slate-100 transition-colors border-b border-slate-100"
                            >
                                <div className="flex items-center gap-2">
                                    <Calendar className="w-4 h-4 text-indigo-500" />
                                    <span className="font-bold text-sm text-slate-700">{dateKey}</span>
                                    <span className="text-xs text-slate-400 bg-white px-1.5 py-0.5 rounded-full border border-slate-200">{todos.length}</span>
                                </div>
                                {collapsedDates[dateKey] ? <ChevronRight className="w-4 h-4 text-slate-400" /> : <ChevronDown className="w-4 h-4 text-slate-400" />}
                            </button>
                            
                            <AnimatePresence>
                                {!collapsedDates[dateKey] && (
                                    <motion.div 
                                        initial={{ height: 0, opacity: 0 }}
                                        animate={{ height: 'auto', opacity: 1 }}
                                        exit={{ height: 0, opacity: 0 }}
                                        className="overflow-hidden"
                                    >
                                        <div className="p-3 grid grid-cols-1 gap-3">
                                            {todos.map(note => (
                                                <NoteCard 
                                                    key={note.id}
                                                    note={note}
                                                    linkedTask={historyData ? getTaskForTime(note.createdAt, historyData) : null}
                                                    onClick={() => handleOpenDetail(note)}
                                                    onToggleDone={(e) => handleToggleDone(note.id, note.isDone || false, e)}
                                                    actionButton={
                                                        <button onClick={(e) => { e.stopPropagation(); triggerConfirm(note.id, 'soft'); }} className="p-2 text-slate-300 hover:text-red-500 hover:bg-red-50 rounded-full transition-colors opacity-0 group-hover:opacity-100"><Trash2 className="w-4 h-4" /></button>
                                                    }
                                                />
                                            ))}
                                        </div>
                                    </motion.div>
                                )}
                            </AnimatePresence>
                        </div>
                    ))
                ) : filteredNotes.length > 0 ? (
                    <div className="grid grid-cols-1 gap-4">
                        {filteredNotes.map((note) => (
                            <NoteCard 
                                key={note.id}
                                note={note}
                                isTrash={viewMode === 'trash'}
                                linkedTask={historyData ? getTaskForTime(note.createdAt, historyData) : null}
                                onClick={() => handleOpenDetail(note, viewMode === 'trash')}
                                onToggleDone={(e) => handleToggleDone(note.id, note.isDone || false, e)}
                                actionButton={
                                    viewMode === 'trash' ? (
                                        <div className="flex gap-1 bg-white/80 rounded-full p-1 shadow-sm">
                                            <button onClick={(e) => { e.stopPropagation(); triggerConfirm(note.id, 'restore'); }} className="p-1.5 text-emerald-500 hover:bg-emerald-50 rounded-full transition-colors"><RotateCcw className="w-3.5 h-3.5" /></button>
                                            <button onClick={(e) => { e.stopPropagation(); triggerConfirm(note.id, 'permanent'); }} className="p-1.5 text-red-500 hover:bg-red-50 rounded-full transition-colors"><AlertTriangle className="w-3.5 h-3.5" /></button>
                                        </div>
                                    ) : (
                                        <button onClick={(e) => { e.stopPropagation(); triggerConfirm(note.id, 'soft'); }} className="p-2 text-slate-300 hover:text-red-500 hover:bg-red-50 rounded-full transition-colors opacity-0 group-hover:opacity-100"><Trash2 className="w-4 h-4" /></button>
                                    )
                                }
                            />
                        ))}
                    </div>
                ) : (
                    <div className="text-center py-20 text-slate-400 text-sm">
                        {viewMode === 'trash' ? '回收站为空' : viewMode === 'todo' ? '暂无待办事项' : '暂无符合条件的记录'}
                    </div>
                )}
            </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {selectedNote && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm">
                <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }} className="bg-white w-full max-w-2xl h-[80vh] rounded-2xl shadow-2xl flex flex-col overflow-hidden">
                    <div className="p-4 border-b border-slate-100 flex justify-between items-center bg-slate-50">
                        <div className="flex items-center gap-2 text-sm text-slate-500">
                             <Clock className="w-4 h-4" />
                             {new Date(selectedNote.createdAt).toLocaleString('zh-CN')}
                             {selectedNote.isMindNote && <span className="bg-purple-100 text-purple-600 px-2 py-0.5 rounded text-xs font-bold">思维笔记</span>}
                             {/* Display Linked Task in Header */}
                             {(selectedNote.linkedTaskContext?.content || (historyData && getTaskForTime(selectedNote.createdAt, historyData))) && 
                                <span className="bg-indigo-100 text-indigo-600 px-2 py-0.5 rounded text-xs font-bold">
                                    #{selectedNote.linkedTaskContext?.content || getTaskForTime(selectedNote.createdAt, historyData!)}
                                </span>
                             }
                        </div>
                        <div className="flex gap-2">
                             {!isViewingTrash && <button onClick={handleDeleteFromModal} className="p-2 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-full"><Trash2 className="w-5 h-5" /></button>}
                             <button onClick={() => setSelectedNote(null)} className="p-2 text-slate-400 hover:text-slate-600 rounded-full"><X className="w-5 h-5" /></button>
                        </div>
                    </div>
                    <div className="flex-1 overflow-y-auto p-6 flex flex-col">
                        {isEditingInModal ? (
                            <>
                                <input type="text" value={editTitle} onChange={(e) => setEditTitle(e.target.value)} placeholder="标题..." className="w-full text-lg font-bold border-b border-slate-200 pb-2 mb-4 outline-none focus:border-indigo-500" />
                                <div className="flex-1 relative">
                                    {selectedNote.isMindNote ? (
                                        <div className="absolute inset-0">
                                            <MindMapEditor initialContent={editContent} onChange={setEditContent} />
                                        </div>
                                    ) : (
                                        <textarea value={editContent} onChange={(e) => setEditContent(e.target.value)} className="w-full h-full resize-none outline-none text-slate-700 leading-relaxed text-base" placeholder="输入内容..." />
                                    )}
                                </div>
                            </>
                        ) : (
                             <>
                                <div className="flex justify-between items-start mb-4 pb-2 border-b border-slate-100">
                                    <div className="text-lg font-bold text-slate-900">
                                        {/* Updated Title Display Logic */}
                                        {selectedNote.title || selectedNote.content.split('\n')[0] || <span className="text-slate-400 italic font-normal text-sm">无标题</span>}
                                    </div>
                                    {selectedNote.isTodo && <div className="flex flex-col items-end"><span className={`text-xs font-bold px-2 py-1 rounded ${selectedNote.isDone ? 'bg-indigo-100 text-indigo-700' : 'bg-orange-100 text-orange-700'}`}>{selectedNote.isDone ? '已完成' : '待办'}</span></div>}
                                </div>
                                <div className="flex-1">
                                    {selectedNote.isMindNote ? (
                                        <MindMapEditor initialContent={selectedNote.content} onChange={()=>{}} readOnly={true} />
                                    ) : (
                                        <div className="text-slate-700 leading-relaxed text-base whitespace-pre-wrap">{selectedNote.content}</div>
                                    )}
                                </div>
                             </>
                        )}
                    </div>
                    <div className="p-4 border-t border-slate-100 bg-slate-50 flex justify-end gap-3">
                         {isViewingTrash ? (
                             <>
                                <button onClick={() => triggerConfirm(selectedNote.id, 'restore')} className="px-4 py-2 text-emerald-600 bg-emerald-50 hover:bg-emerald-100 rounded-lg text-sm font-bold flex items-center gap-2"><RotateCcw className="w-4 h-4" /> 恢复笔记</button>
                                <button onClick={() => triggerConfirm(selectedNote.id, 'permanent')} className="px-4 py-2 text-red-600 bg-red-50 hover:bg-red-100 rounded-lg text-sm font-bold flex items-center gap-2"><AlertTriangle className="w-4 h-4" /> 彻底删除</button>
                             </>
                         ) : (
                             isEditingInModal ? (
                                 <>
                                    <button onClick={() => setIsEditingInModal(false)} className="px-4 py-2 text-slate-600 text-sm">取消</button>
                                    <button onClick={handleSaveDetail} className="px-4 py-2 bg-indigo-600 text-white rounded-lg text-sm font-bold flex items-center gap-2"><Save className="w-4 h-4" /> 保存并关闭</button>
                                 </>
                             ) : (
                                 <button onClick={() => setIsEditingInModal(true)} className="px-4 py-2 bg-white border border-slate-300 text-slate-700 rounded-lg text-sm font-bold flex items-center gap-2 shadow-sm hover:bg-slate-50"><Edit3 className="w-4 h-4" /> 编辑</button>
                             )
                         )}
                    </div>
                </motion.div>
            </div>
        )}
      </AnimatePresence>
      <AnimatePresence>
        {confirmDelete.isOpen && (
            <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm">
                <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }} className="bg-white w-full max-w-sm rounded-xl shadow-2xl p-6">
                    <div className="flex flex-col items-center text-center gap-4">
                        <div className={`p-4 rounded-full ${confirmDelete.type === 'restore' ? 'bg-emerald-100 text-emerald-600' : 'bg-red-100 text-red-600'}`}>
                            {confirmDelete.type === 'restore' ? <RotateCcw className="w-8 h-8" /> : <AlertTriangle className="w-8 h-8" />}
                        </div>
                        <h3 className="text-lg font-bold text-slate-800">{confirmDelete.type === 'soft' ? '确认删除？' : confirmDelete.type === 'permanent' ? '彻底删除？' : '确认恢复？'}</h3>
                        <div className="flex gap-3 w-full mt-2">
                            <button onClick={() => setConfirmDelete({ ...confirmDelete, isOpen: false })} className="flex-1 py-2.5 border border-slate-200 rounded-lg text-slate-600 font-medium hover:bg-slate-50">取消</button>
                            <button onClick={handleConfirmAction} className={`flex-1 py-2.5 rounded-lg text-white font-bold shadow-sm ${confirmDelete.type === 'restore' ? 'bg-emerald-500 hover:bg-emerald-600' : 'bg-red-500 hover:bg-red-600'}`}>确认</button>
                        </div>
                    </div>
                </motion.div>
            </div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default NotePage;