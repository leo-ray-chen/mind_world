import React, { useState, useEffect, useMemo, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Info, Save, Edit3, ArrowRight, Clock, CalendarClock, Brain, Mic, Loader2, ChevronDown, ChevronUp, Check } from 'lucide-react';
import { TimeSlot, Tag, PriorityId } from '../types';
import { PRIORITIES } from '../constants';
import { MindMapEditor } from './MindMapEditor';

interface EditModalProps {
  isOpen: boolean;
  onClose: () => void;
  slot: TimeSlot | null;
  slots: TimeSlot[]; 
  tags: Tag[];
  dateKey: string; // New prop: The date of the schedule being edited
  onSave: (ids: string[], content: string, details: string, priority: PriorityId) => void;
  onAddNote?: (
      title: string, 
      content: string, 
      isMindNote?: boolean, 
      isTodo?: boolean, 
      todoTime?: string, 
      linkedTaskContext?: any
  ) => void;
}

const EditModal: React.FC<EditModalProps> = ({ isOpen, onClose, slot, slots, tags, dateKey, onSave, onAddNote }) => {
  const [content, setContent] = useState('');
  const [details, setDetails] = useState(''); // This is "Task Detailed Content"
  const [noteTitle, setNoteTitle] = useState(''); // New: Note Title
  const [noteContent, setNoteContent] = useState(''); // This is "Sync/Note Content"
  const [priority, setPriority] = useState<PriorityId | null>(null);
  const [mode, setMode] = useState<'view' | 'edit'>('edit');
  
  // Advanced Features State
  const [isMindMode, setIsMindMode] = useState(false);
  const [isTodoMode, setIsTodoMode] = useState(false);
  const [todoTime, setTodoTime] = useState('');
  const [showTodoPicker, setShowTodoPicker] = useState(false);
  const [isNoteSectionOpen, setIsNoteSectionOpen] = useState(false); // Collapsed by default

  // Range selection state
  const [startTime, setStartTime] = useState<string>('');
  const [endTime, setEndTime] = useState<string>('');
  
  // Voice for Details Box
  const [isRecordingDetails, setIsRecordingDetails] = useState(false);
  
  const recognitionRef = useRef<any>(null);

  // Initialize Speech
  useEffect(() => {
    if (typeof window !== 'undefined') {
        const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
        if (SpeechRecognition) {
            recognitionRef.current = new SpeechRecognition();
            recognitionRef.current.continuous = true;
            recognitionRef.current.interimResults = false;
            recognitionRef.current.lang = 'zh-CN';
            // We assign onresult dynamically based on which box calls it
        }
    }
  }, []);

  const toggleRecording = (target: 'details' | 'note') => {
      if (!recognitionRef.current) { alert('浏览器不支持语音'); return; }
      
      if (isRecordingDetails) {
          recognitionRef.current.stop();
          setIsRecordingDetails(false);
          return;
      }

      recognitionRef.current.onresult = (event: any) => {
          const transcript = event.results[event.results.length - 1][0].transcript;
          if (target === 'details') {
              setDetails(prev => prev + (prev ? ' ' : '') + transcript);
          } else {
              setNoteContent(prev => prev + (prev ? '\n' : '') + transcript);
          }
      };
      
      recognitionRef.current.onend = () => {
          setIsRecordingDetails(false);
      };

      if (target === 'details') setIsRecordingDetails(true);
      recognitionRef.current.start();
  };

  // Calculate the actual continuous time block
  useEffect(() => {
    if (isOpen && slot) {
      setContent(slot.content || '');
      setDetails(slot.details || '');
      setNoteTitle('');
      setNoteContent(''); // Reset sync note content
      setPriority(slot.priority);
      
      // Reset Advanced States
      setIsMindMode(false);
      setIsTodoMode(false);
      setTodoTime('');
      setShowTodoPicker(false);
      setIsNoteSectionOpen(false); // Reset collapse
      
      const startIndex = slots.findIndex(s => s.id === slot.id);
      
      if (startIndex === -1) return;

      if (slot.content) {
        setMode('view');
        
        // 1. Look Backwards for Start
        let effectiveStartIndex = startIndex;
        for (let i = startIndex - 1; i >= 0; i--) {
            const prev = slots[i];
            if (prev.content === slot.content && 
                prev.details === slot.details && 
                prev.priority === slot.priority) {
                effectiveStartIndex = i;
            } else {
                break;
            }
        }

        // 2. Look Forwards for End
        let effectiveEndIndex = startIndex;
        for (let i = startIndex + 1; i < slots.length; i++) {
            const next = slots[i];
            if (next.content === slot.content && 
                next.details === slot.details && 
                next.priority === slot.priority) {
                effectiveEndIndex = i;
            } else {
                break;
            }
        }
        
        setStartTime(slots[effectiveStartIndex].start);
        setEndTime(slots[effectiveEndIndex].end);

      } else {
        setMode('edit');
        setStartTime(slot.start);
        setEndTime(slot.end);
      }
    }
  }, [isOpen, slot, slots]);

  const endTimeOptions = useMemo(() => {
    if (!startTime) return [];
    const startIndex = slots.findIndex(s => s.start === startTime);
    if (startIndex === -1) return [];
    return slots.slice(startIndex).map(s => s.end);
  }, [startTime, slots]);

  const handleTagSelect = (tag: Tag) => {
    setContent(tag.name);
    setPriority(tag.priority);
  };

  const handleSave = () => {
    if (content && priority && startTime && endTime) {
        const startIndex = slots.findIndex(s => s.start === startTime);
        const endIndex = slots.findIndex(s => s.end === endTime);
        
        if (startIndex === -1 || endIndex === -1) return;

        const targetIds: string[] = [];
        for (let i = startIndex; i <= endIndex; i++) {
            targetIds.push(slots[i].id);
        }

        // 1. Save Schedule (With Details)
        onSave(targetIds, content, details, priority);

        // 2. Sync to Notes (With separate Note Content)
        if (onAddNote && noteContent.trim()) {
            
            // Construct Link Context
            const [h1, m1] = startTime.split(':').map(Number);
            const [h2, m2] = endTime.split(':').map(Number);
            let diff = (h2 * 60 + m2) - (h1 * 60 + m1);
            if (diff < 0) diff += 24 * 60;
            const hrs = (diff / 60).toFixed(1);

            const linkedContext = {
                dateKey: dateKey, // Use the prop passed from App
                start: startTime,
                end: endTime,
                duration: hrs,
                content: content,
                details: details,
                priority: PRIORITIES[priority].label
            };

            onAddNote(
                noteTitle,
                noteContent, // Content
                isMindMode,
                isTodoMode,
                isTodoMode ? todoTime : undefined,
                linkedContext
            );
        }
    }
  };

  const stats = useMemo(() => {
      if (!startTime || !endTime) return null;
      const startIdx = slots.findIndex(s => s.start === startTime);
      const endIdx = slots.findIndex(s => s.end === endTime);
      if (startIdx === -1 || endIdx === -1 || endIdx < startIdx) return null;
      
      const count = endIdx - startIdx + 1;
      const [h1, m1] = startTime.split(':').map(Number);
      const [h2, m2] = endTime.split(':').map(Number);
      let diff = (h2 * 60 + m2) - (h1 * 60 + m1);
      if (diff < 0) diff += 24 * 60;
      const hours = diff / 60;
      return { count, hours: Number.isInteger(hours) ? hours.toString() : hours.toFixed(1) };
  }, [startTime, endTime, slots]);

  return (
    <AnimatePresence>
      {isOpen && slot && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-slate-900/20 backdrop-blur-sm">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="bg-white rounded-xl shadow-2xl w-full max-w-md overflow-hidden flex flex-col max-h-[90vh]"
          >
            {/* Header */}
            <div className="p-4 border-b border-slate-100 flex justify-between items-start bg-slate-50 flex-shrink-0">
              <div className="flex flex-col gap-1">
                  <h3 className="font-bold text-slate-700 flex items-center gap-2 text-lg">
                    <span>{startTime}</span>
                    <ArrowRight className="w-5 h-5 text-slate-400" />
                    {mode === 'view' ? (
                        <span>{endTime}</span>
                    ) : (
                        <div className="relative">
                            <select 
                                value={endTime}
                                onChange={(e) => setEndTime(e.target.value)}
                                className="bg-white border border-slate-300 text-slate-700 text-lg rounded py-1 px-2 pr-8 focus:ring-2 focus:ring-indigo-500 outline-none cursor-pointer appearance-none font-bold"
                                style={{ backgroundImage: 'none' }} 
                            >
                                {endTimeOptions.map(t => <option key={t} value={t}>{t}</option>)}
                            </select>
                        </div>
                    )}
                  </h3>
                  {stats && (
                      <div className="text-xs text-indigo-600 font-bold flex items-center gap-1.5 opacity-90">
                          <Clock className="w-3.5 h-3.5" />
                          <span>{stats.hours}h</span>
                          <span className="w-1 h-1 rounded-full bg-indigo-300"></span>
                          <span>{stats.count}个</span>
                      </div>
                  )}
              </div>
              <button onClick={onClose} className="text-slate-400 hover:text-slate-600 mt-1">
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Content Body */}
            <div className="p-5 space-y-5 overflow-y-auto flex-1">
              {mode === 'view' ? (
                /* VIEW MODE */
                <div className="space-y-6">
                  <div className="flex justify-center">
                       {priority && (
                         <div className={`relative px-8 py-4 rounded-xl border-2 transition-all flex flex-col items-center gap-2 w-full ${PRIORITIES[priority].bgSoft} ${PRIORITIES[priority].border} ${PRIORITIES[priority].text}`}>
                            <span className="text-xl font-bold">{content}</span>
                            <div className={`w-2 h-2 rounded-full ${PRIORITIES[priority].color}`}></div>
                         </div>
                       )}
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-500 uppercase mb-2">详细内容</label>
                    <div className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-lg text-sm text-slate-700 whitespace-pre-wrap leading-relaxed max-h-40 overflow-y-auto">
                      {details ? details : <span className="text-slate-400 italic">无</span>}
                    </div>
                  </div>
                </div>
              ) : (
                /* EDIT MODE */
                <>
                  {/* Task Selection */}
                  <div className="space-y-3">
                        {Object.values(PRIORITIES).map(priorityConfig => {
                            const priorityTags = tags.filter(t => t.priority === priorityConfig.id);
                            if (priorityTags.length === 0) return null;
                            return (
                                <div key={priorityConfig.id} className="bg-slate-50 rounded-lg p-2 border border-slate-100">
                                    <div className={`text-[10px] font-bold mb-2 px-1 flex items-center gap-1.5 ${priorityConfig.text}`}>
                                        <div className={`w-1.5 h-1.5 rounded-full ${priorityConfig.color}`} />
                                        {priorityConfig.label}
                                    </div>
                                    <div className="grid grid-cols-3 gap-2">
                                        {priorityTags.map((tag) => (
                                            <button
                                                key={tag.name}
                                                onClick={() => handleTagSelect(tag)}
                                                className={`px-2 py-1.5 rounded-md text-xs border transition-all text-center ${content === tag.name ? 'bg-white border-indigo-500 ring-1 ring-indigo-500 text-indigo-700 font-bold shadow-sm' : 'bg-white border-slate-200 text-slate-600 hover:border-indigo-300'}`}
                                            >
                                                {tag.name}
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            )
                        })}
                  </div>

                  {/* Detailed Content Input (Mapped to TimeSlot.details) */}
                  <div>
                      <div className="flex justify-between items-center mb-1">
                        <label className="text-xs font-semibold text-slate-500 uppercase">事项详细内容</label>
                        <span className="text-[10px] text-slate-400">显示在日视图</span>
                      </div>
                      <div className="relative">
                          <textarea
                            value={details}
                            onChange={(e) => setDetails(e.target.value)}
                            placeholder="例如：学习了第一章，做了一个App..."
                            className="w-full h-16 p-3 pr-8 bg-slate-50 border border-slate-200 rounded-lg outline-none text-sm resize-none focus:border-indigo-500"
                          />
                          <button onClick={() => toggleRecording('details')} className={`absolute bottom-2 right-2 p-1.5 rounded-full ${isRecordingDetails ? 'bg-red-500 text-white animate-pulse' : 'text-slate-400 hover:bg-slate-200'}`}>
                              {isRecordingDetails ? <Loader2 className="w-3 h-3 animate-spin"/> : <Mic className="w-3 h-3"/>}
                          </button>
                      </div>
                  </div>

                  {/* Collapsible Note Sync Section */}
                  <div className="border border-slate-200 rounded-lg overflow-hidden">
                      <button 
                        onClick={() => setIsNoteSectionOpen(!isNoteSectionOpen)}
                        className="w-full flex items-center justify-between p-3 bg-indigo-50/50 hover:bg-indigo-50 transition-colors"
                      >
                          <div className="flex items-center gap-2">
                              <span className="text-xs font-bold text-indigo-700">备注记录 (自动同步到随心记)</span>
                          </div>
                          {isNoteSectionOpen ? <ChevronUp className="w-4 h-4 text-indigo-400"/> : <ChevronDown className="w-4 h-4 text-indigo-400"/>}
                      </button>
                      
                      <AnimatePresence>
                          {isNoteSectionOpen && (
                              <motion.div initial={{height: 0}} animate={{height: 'auto'}} exit={{height: 0}} className="overflow-hidden bg-white">
                                  <div className="p-3 border-t border-indigo-100 space-y-3">
                                      <div className="flex justify-between items-center">
                                          <div className="flex gap-2">
                                              <button onClick={() => setIsMindMode(!isMindMode)} className={`px-2 py-1 rounded text-[10px] border flex items-center gap-1 transition-colors ${isMindMode ? 'bg-purple-100 text-purple-700 border-purple-200 font-bold' : 'text-slate-500 border-slate-200'}`}>
                                                  <Brain className="w-3 h-3" /> 思维模式
                                              </button>
                                              <button onClick={() => { setIsTodoMode(!isTodoMode); if(!isTodoMode) setShowTodoPicker(true); }} className={`px-2 py-1 rounded text-[10px] border flex items-center gap-1 transition-colors ${isTodoMode ? 'bg-indigo-100 text-indigo-700 border-indigo-200 font-bold' : 'text-slate-500 border-slate-200'}`}>
                                                  <CalendarClock className="w-3 h-3" /> 设为待办
                                              </button>
                                          </div>
                                      </div>
                                      
                                      {/* Note Title Input */}
                                      <input 
                                        type="text" 
                                        value={noteTitle} 
                                        onChange={(e) => setNoteTitle(e.target.value)} 
                                        placeholder="标题 (可选，默认首行)" 
                                        className="w-full p-2 text-sm border-b border-slate-100 focus:border-indigo-200 outline-none"
                                      />

                                      <div className="h-40 border border-slate-200 rounded-lg overflow-hidden relative">
                                          {isMindMode ? (
                                              <MindMapEditor initialContent={noteContent} onChange={setNoteContent} placeholder="输入思维节点..." />
                                          ) : (
                                              <textarea
                                                  value={noteContent}
                                                  onChange={(e) => setNoteContent(e.target.value)}
                                                  placeholder="输入笔记内容..."
                                                  className="w-full h-full p-3 resize-none outline-none text-sm"
                                              />
                                          )}
                                      </div>
                                      {isTodoMode && (
                                          <div className="flex items-center gap-2 text-xs bg-indigo-50 p-2 rounded text-indigo-700">
                                              <Clock className="w-3 h-3" />
                                              <span>提醒：{todoTime ? new Date(todoTime).toLocaleString() : '未设置'}</span>
                                              <button onClick={() => setShowTodoPicker(true)} className="underline ml-auto font-bold">修改</button>
                                          </div>
                                      )}
                                  </div>
                              </motion.div>
                          )}
                      </AnimatePresence>
                  </div>
                </>
              )}
            </div>

            {/* Footer */}
            <div className="p-4 bg-slate-50 flex justify-end gap-2 flex-shrink-0 border-t border-slate-100">
              {mode === 'view' ? (
                <>
                  <button onClick={onClose} className="px-4 py-2 text-sm text-slate-600 hover:text-slate-800 font-medium">关闭</button>
                  <button onClick={() => setMode('edit')} className="px-4 py-2 text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg shadow-sm flex items-center gap-2">
                    <Edit3 className="w-4 h-4" /> 修改内容
                  </button>
                </>
              ) : (
                <>
                  <button onClick={onClose} className="px-3 py-1.5 text-sm text-slate-600 hover:text-slate-800">取消</button>
                  <button onClick={handleSave} disabled={!content || !priority} className={`px-3 py-1.5 text-sm font-medium text-white rounded-lg shadow-sm flex items-center gap-1.5 ${!content || !priority ? 'bg-slate-300 cursor-not-allowed' : 'bg-indigo-600 hover:bg-indigo-700'}`}>
                    <Save className="w-3.5 h-3.5" /> 保存
                  </button>
                </>
              )}
            </div>

            {/* Todo Picker */}
            <AnimatePresence>
                {showTodoPicker && (
                    <motion.div initial={{y:100}} animate={{y:0}} exit={{y:100}} className="absolute inset-x-0 bottom-0 bg-white shadow-2xl z-50 rounded-t-xl p-4 border-t border-slate-200">
                         <div className="flex justify-between items-center mb-4">
                             <h4 className="font-bold text-slate-700">设置提醒时间</h4>
                             <button onClick={() => setShowTodoPicker(false)} className="text-slate-400"><X className="w-5 h-5"/></button>
                         </div>
                         <input type="datetime-local" value={todoTime} onChange={(e) => setTodoTime(e.target.value)} className="w-full p-3 border border-slate-300 rounded-lg mb-4 text-lg" />
                         <button onClick={() => setShowTodoPicker(false)} className="w-full py-3 bg-indigo-600 text-white rounded-lg font-bold flex items-center justify-center gap-2"><Check className="w-5 h-5" /> 确认时间</button>
                    </motion.div>
                )}
            </AnimatePresence>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};

export default EditModal;