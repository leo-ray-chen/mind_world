import React, { useState, useMemo, useRef } from 'react';
import { User as UserIcon, Settings, HelpCircle, Layout, BellRing, Tag as TagIcon, ChevronRight, ArrowLeft, Calendar, FileText, Download, LogOut, Camera, Clock, MessageSquare, Database, AlignJustify, AlignLeft, Plus, Trash2, Edit3 } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { TextDisplayMode, Tag, PriorityId, TemplateData, TimeSlot, User, Note } from '../types';
import { PRIORITIES } from '../constants';
import TimeSlotList from './TimeSlotList';
import EditModal from './EditModal';
import { generateTimeSlots, getTaskForTime } from '../utils';
import * as XLSX from 'xlsx';

interface MePageProps {
  user: User;
  onLogout: () => void;
  onUpdateUser: (user: User) => void;
  textDisplayMode: TextDisplayMode;
  setTextDisplayMode: (mode: TextDisplayMode) => void;
  reminderEnabled: boolean;
  setReminderEnabled: (enabled: boolean) => void;
  currentInterval: number;
  onApplyInterval: (val: number) => void;
  tags: Tag[];
  onAddTag: (name: string, priority: PriorityId) => void;
  onDeleteTag: (name: string) => void;
  templateEnabled: boolean;
  setTemplateEnabled: (enabled: boolean) => void;
  templateData: TemplateData;
  onUpdateTemplate: (data: TemplateData) => void;
  historyData: Record<string, TimeSlot[]>;
  notes?: Note[]; 
  onAddNote?: (title: string, content: string, isMindNote?: boolean, isTodo?: boolean, todoTime?: string, linkedTaskContext?: any) => void;
}

const MenuRow: React.FC<{ 
    icon: React.ReactNode, 
    title: string, 
    desc: string, 
    onClick: () => void,
    rightContent?: React.ReactNode 
}> = ({ icon, title, desc, onClick, rightContent }) => (
    <button onClick={onClick} className="w-full flex items-center justify-between p-4 bg-white hover:bg-slate-50 transition-colors border-b border-slate-100 last:border-b-0">
        <div className="flex items-center gap-3">
            <div className="text-slate-500">{icon}</div>
            <div className="text-left">
                <div className="text-sm font-bold text-slate-800">{title}</div>
                <div className="text-xs text-slate-400 mt-0.5">{desc}</div>
            </div>
        </div>
        <div className="flex items-center gap-2">
            {rightContent}
            <ChevronRight className="w-4 h-4 text-slate-300" />
        </div>
    </button>
);

const MePage: React.FC<MePageProps> = ({ 
  user, onLogout, onUpdateUser,
  textDisplayMode, setTextDisplayMode,
  reminderEnabled, setReminderEnabled,
  currentInterval, onApplyInterval,
  tags, onAddTag, onDeleteTag,
  templateEnabled, setTemplateEnabled,
  templateData, onUpdateTemplate,
  historyData,
  notes = [],
  onAddNote
}) => {
  const [activeModal, setActiveModal] = useState<
    'profile' | 'interval' | 'template' | 'tags' | 'display' | 'reminder' | 'export_menu' | 'export_schedule' | 'export_notes' | 'help' | null
  >(null);

  const [intervalInput, setIntervalInput] = useState(currentInterval);
  const [newTagName, setNewTagName] = useState('');
  const [newTagPriority, setNewTagPriority] = useState<PriorityId>(PriorityId.ImportantNotUrgent);
  const [templateEditSlot, setTemplateEditSlot] = useState<TimeSlot | null>(null);
  const [isTemplateEditModalOpen, setIsTemplateEditModalOpen] = useState(false);
  const [editName, setEditName] = useState(user.name || '');
  const [editMotto, setEditMotto] = useState(user.motto || '');
  const [editAvatar, setEditAvatar] = useState(user.avatar || '');
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Export Date Range (Shared initial state)
  const [exportStartDate, setExportStartDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() - 7);
    return d.toISOString().split('T')[0];
  });
  const [exportEndDate, setExportEndDate] = useState(() => new Date().toISOString().split('T')[0]);

  const templateSlots = useMemo(() => {
     const slots = generateTimeSlots(currentInterval);
     return slots.map(s => {
         const t = templateData[s.start];
         if (t) {
             return { ...s, content: t.content, details: t.details, priority: t.priority };
         }
         return s;
     });
  }, [currentInterval, templateData]);

  const closeModal = () => setActiveModal(null);

  const requestNotificationPermission = () => {
      if (!("Notification" in window)) {
          alert("该浏览器不支持消息提醒");
          return;
      }
      Notification.requestPermission().then((permission) => {
          if (permission === "granted") {
              alert("已开启消息提醒权限");
          } else {
              alert("权限被拒绝，请在浏览器设置中开启");
          }
      });
  };

  const handleSaveProfile = () => {
      onUpdateUser({ ...user, name: editName, motto: editMotto, avatar: editAvatar });
      closeModal();
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 2 * 1024 * 1024) { alert('图片大小不能超过 2MB'); return; }
      const reader = new FileReader();
      reader.onloadend = () => setEditAvatar(reader.result as string);
      reader.readAsDataURL(file);
    }
  };

  const handleTemplateSaveSlot = (ids: string[], content: string, details: string, priority: PriorityId) => {
      const newTemplateData = { ...templateData };
      ids.forEach(id => {
          const slot = templateSlots.find(s => s.id === id);
          if (slot) newTemplateData[slot.start] = { content, details, priority };
      });
      onUpdateTemplate(newTemplateData);
      setIsTemplateEditModalOpen(false);
  };

  const getExportTimestamp = () => {
      const now = new Date();
      return now.toLocaleTimeString('en-GB', { hour12: false }).replace(/:/g, '-');
  };

  const handleExportSchedule = () => {
     if (!XLSX) { alert('导出库加载失败'); return; }
     const dataToExport: any[] = [];
     const start = new Date(exportStartDate);
     const end = new Date(exportEndDate);
     
     const getMinutes = (s: string, e: string) => {
        const [h1, m1] = s.split(':').map(Number);
        const [h2, m2] = e.split(':').map(Number);
        let diff = (h2 * 60 + m2) - (h1 * 60 + m1);
        if (diff < 0) diff += 24 * 60;
        return diff;
     };

     for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
        const dateKey = d.toISOString().split('T')[0];
        const slots = historyData[dateKey] || [];
        let i = 0;
        while (i < slots.length) {
            const currentSlot = slots[i];
            if (!currentSlot.content) { i++; continue; }

            const startTime = currentSlot.start;
            let endTime = currentSlot.end;
            let totalMinutes = getMinutes(currentSlot.start, currentSlot.end);
            
            let j = i + 1;
            while (j < slots.length) {
                const nextSlot = slots[j];
                if (nextSlot.content === currentSlot.content && 
                    nextSlot.details === currentSlot.details && 
                    nextSlot.priority === currentSlot.priority &&
                    nextSlot.start === endTime 
                ) {
                    endTime = nextSlot.end;
                    totalMinutes += getMinutes(nextSlot.start, nextSlot.end);
                    j++;
                } else {
                    break;
                }
            }

            // Find associated notes for this schedule item
            // Matches notes that have specific linkedTaskContext OR fallback timestamp match
            const matchNotes = notes.filter(n => {
                // Check explicit link context first
                if (n.linkedTaskContext) {
                    return n.linkedTaskContext.dateKey === dateKey && 
                           n.linkedTaskContext.start === startTime;
                }
                
                // Fallback: Check timestamp overlap
                const noteTime = new Date(n.createdAt);
                const noteDateKey = noteTime.toISOString().split('T')[0];
                if (noteDateKey !== dateKey) return false;
                
                const noteMinutes = noteTime.getHours() * 60 + noteTime.getMinutes();
                const [h1, m1] = startTime.split(':').map(Number);
                const [h2, m2] = endTime.split(':').map(Number);
                let startMins = h1 * 60 + m1;
                let endMins = h2 * 60 + m2;
                if (endMins === 0) endMins = 24 * 60;
                
                // Note created within task duration
                return noteMinutes >= startMins && noteMinutes < endMins && (!n.isTodo); // Exclude pure todos unless they are also notes? Usually logs are notes.
            });

            // Format matched notes text (Double newline separator)
            const notesText = matchNotes.map(n => {
                const title = n.title || (n.content ? n.content.split('\n')[0] : '无标题');
                const cleanContent = n.content.replace(title, '').trim();
                return `【${title}】\n${cleanContent || n.content}`; // Use full content if title removal makes it empty (case where title was just first line)
            }).join('\n\n');

            dataToExport.push({
                '日期': dateKey,
                '开始时间': startTime,
                '结束时间': endTime,
                '持续时间(h)': parseFloat((totalMinutes / 60).toFixed(2)),
                '事项内容': currentSlot.content,
                '详细内容': currentSlot.details || '',
                '优先级': currentSlot.priority ? PRIORITIES[currentSlot.priority].label : '无',
                '关联随心记': notesText // New Column for Associated Notes
            });
            i = j;
        }
     }

     if (dataToExport.length === 0) { alert('该时间段内无数据'); return; }
     const ws = XLSX.utils.json_to_sheet(dataToExport);
     const wb = XLSX.utils.book_new();
     XLSX.utils.book_append_sheet(wb, ws, "日程记录");
     
     const timestamp = getExportTimestamp();
     XLSX.writeFile(wb, `日程记录_${exportStartDate}_${exportEndDate}_${timestamp}.xlsx`);
  };

  const handleExportNotes = () => {
      if (!notes || notes.length === 0) { alert('暂无记录可导出'); return; }
      
      // Filter notes by date range
      const start = new Date(exportStartDate);
      start.setHours(0,0,0,0);
      const end = new Date(exportEndDate);
      end.setHours(23,59,59,999);

      const filteredNotes = notes.filter(n => {
          const d = new Date(n.createdAt);
          return d >= start && d <= end;
      });

      if (filteredNotes.length === 0) { alert('该日期范围内无记录'); return; }

      const noteData = filteredNotes.map(n => {
          // Determine Task Context
          let taskContext = n.linkedTaskContext;
          
          // If no explicit context (created via NotePage), try to look up from history
          if (!taskContext) {
              const taskName = getTaskForTime(n.createdAt, historyData);
              if (taskName) {
                  const d = new Date(n.createdAt);
                  const dateKey = d.toISOString().split('T')[0];
                  const slots = historyData[dateKey] || [];
                  const timeVal = d.getHours() * 60 + d.getMinutes();
                  
                  const foundSlot = slots.find(s => {
                      const [h1, m1] = s.start.split(':').map(Number);
                      const [h2, m2] = s.end.split(':').map(Number);
                      let startMins = h1 * 60 + m1;
                      let endMins = h2 * 60 + m2;
                      if(endMins === 0) endMins = 24*60;
                      return timeVal >= startMins && timeVal < endMins && s.content;
                  });

                  if (foundSlot) {
                      taskContext = {
                          dateKey: dateKey,
                          start: foundSlot.start,
                          end: foundSlot.end,
                          duration: '', 
                          content: foundSlot.content,
                          details: foundSlot.details,
                          priority: foundSlot.priority ? PRIORITIES[foundSlot.priority].label : ''
                      };
                  }
              }
          }

          return {
            '创建时间': new Date(n.createdAt).toLocaleString(),
            '标题': n.title || (n.content ? n.content.split('\n')[0] : '无标题'),
            '内容': n.content,
            '类型': n.isMindNote ? '思维笔记' : '文本',
            '状态': n.deletedAt ? '已删除' : (n.isTodo ? (n.isDone ? '已完成' : '待办') : '普通记录'),
            '待办提醒时间': n.todoTime ? new Date(n.todoTime).toLocaleString() : '-',
            // Extended Task Fields - Ensure date is present
            '关联事项': taskContext?.content || '无',
            '事项日期': taskContext?.dateKey || '-',
            '事项开始': taskContext?.start || '-',
            '事项结束': taskContext?.end || '-',
            '事项详情': taskContext?.details || '-',
            '事项优先级': taskContext?.priority || '-'
          };
      });

      const ws = XLSX.utils.json_to_sheet(noteData);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, "随心记与待办");
      
      const timestamp = getExportTimestamp();
      XLSX.writeFile(wb, `随心记备份_${exportStartDate}_${exportEndDate}_${timestamp}.xlsx`);
  };

  return (
    <div className="pb-24 space-y-6">
      {/* ... (MenuRows and other UI components remain unchanged) ... */}
      <div onClick={() => { setEditName(user.name || ''); setEditMotto(user.motto || ''); setEditAvatar(user.avatar || ''); setActiveModal('profile'); }} className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 flex justify-between items-center cursor-pointer hover:bg-slate-50 transition-colors">
        <div className="flex items-center gap-4">
            <div className="w-16 h-16 bg-indigo-100 rounded-full flex items-center justify-center text-indigo-600 flex-shrink-0 overflow-hidden border border-indigo-50">
                {user.avatar ? <img src={user.avatar} alt="Avatar" className="w-full h-full object-cover" /> : <UserIcon className="w-8 h-8" />}
            </div>
            <div>
                <h1 className="text-xl font-bold text-slate-900">{user.name || `User ${user.phone.slice(-4)}`}</h1>
                <p className="text-sm text-slate-500 mt-1 line-clamp-1">{user.motto || '点击编辑个人资料'}</p>
            </div>
        </div>
        <ChevronRight className="w-5 h-5 text-slate-300" />
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
         <MenuRow icon={<Clock className="w-5 h-5" />} title="时间切片间隔" desc={`当前设置：${currentInterval}分钟`} onClick={() => { setIntervalInput(currentInterval); setActiveModal('interval'); }} />
         <MenuRow icon={<Calendar className="w-5 h-5" />} title="默认日程模板" desc={templateEnabled ? '已开启' : '已关闭'} onClick={() => setActiveModal('template')} />
         <MenuRow icon={<TagIcon className="w-5 h-5" />} title="常用事项与分类管理" desc={`已添加 ${tags.length} 个分类`} onClick={() => setActiveModal('tags')} />
         <MenuRow icon={<Layout className="w-5 h-5" />} title="列表文字显示模式" desc={textDisplayMode === 'full' ? '全部展示' : '单行省略'} onClick={() => setActiveModal('display')} />
         <MenuRow icon={<BellRing className="w-5 h-5" />} title="提醒与通知设置" desc={reminderEnabled ? '补录提醒开启' : '设置提醒与权限'} onClick={() => setActiveModal('reminder')} />
         <MenuRow icon={<Database className="w-5 h-5" />} title="数据导出" desc="日程、记录与待办" onClick={() => setActiveModal('export_menu')} />
         <MenuRow icon={<HelpCircle className="w-5 h-5" />} title="帮助与支持" desc="FAQ 与使用说明" onClick={() => setActiveModal('help')} />
      </div>

      <div className="flex justify-center pt-4">
        <button onClick={onLogout} className="text-red-500 text-sm font-medium flex items-center gap-2 px-4 py-2 hover:bg-red-50 rounded-lg transition-colors">
            <LogOut className="w-4 h-4" /> 退出登录
        </button>
      </div>

      {/* --- MODALS --- */}
      <AnimatePresence>
        {activeModal === 'profile' && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm">
                <motion.div initial={{scale:0.95, opacity:0}} animate={{scale:1, opacity:1}} exit={{scale:0.95, opacity:0}} className="bg-white rounded-xl shadow-2xl w-full max-w-sm p-6">
                    <h3 className="font-bold text-lg mb-6 text-center">编辑资料</h3>
                     <div className="flex flex-col items-center gap-3 mb-6">
                        <div className="w-20 h-20 rounded-full bg-slate-100 overflow-hidden relative group cursor-pointer" onClick={() => fileInputRef.current?.click()}>
                            {editAvatar ? <img src={editAvatar} className="w-full h-full object-cover"/> : <UserIcon className="w-8 h-8 text-slate-300 m-auto mt-6"/>}
                            <div className="absolute inset-0 bg-black/30 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"><Camera className="w-6 h-6 text-white" /></div>
                        </div>
                        <input ref={fileInputRef} type="file" accept="image/*" onChange={handleFileChange} className="hidden" />
                    </div>
                    <input type="text" value={editName} onChange={e => setEditName(e.target.value)} placeholder="昵称" className="w-full p-3 border rounded-lg mb-3 outline-none focus:border-indigo-500" />
                    <textarea value={editMotto} onChange={e => setEditMotto(e.target.value)} placeholder="签名" rows={3} className="w-full p-3 border rounded-lg mb-6 outline-none focus:border-indigo-500 resize-none" />
                    <div className="flex gap-2">
                        <button onClick={closeModal} className="flex-1 py-2 text-slate-500 bg-slate-100 rounded-lg">取消</button>
                        <button onClick={handleSaveProfile} className="flex-1 py-2 text-white bg-indigo-600 rounded-lg">保存</button>
                    </div>
                </motion.div>
            </div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {activeModal === 'interval' && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm">
                <motion.div initial={{y:20, opacity:0}} animate={{y:0, opacity:1}} exit={{y:20, opacity:0}} className="bg-white rounded-xl w-full max-w-sm p-6">
                    <h3 className="font-bold text-lg mb-2">时间切片间隔</h3>
                    <p className="text-xs text-slate-500 mb-6">设置每日日程的基础时间单位（分钟）。修改将重置今日列表。</p>
                    <div className="flex items-center gap-4 justify-center mb-6">
                        <button onClick={() => setIntervalInput(Math.max(5, intervalInput - 5))} className="p-2 bg-slate-100 rounded">-</button>
                        <input type="number" value={intervalInput} onChange={e => setIntervalInput(parseInt(e.target.value)||30)} className="w-20 text-center text-xl font-bold outline-none" />
                        <button onClick={() => setIntervalInput(intervalInput + 5)} className="p-2 bg-slate-100 rounded">+</button>
                    </div>
                    <div className="flex gap-2">
                        <button onClick={closeModal} className="flex-1 py-2 text-slate-500">取消</button>
                        <button onClick={() => { onApplyInterval(intervalInput); closeModal(); }} className="flex-1 py-2 bg-indigo-600 text-white rounded-lg">确认修改</button>
                    </div>
                </motion.div>
            </div>
        )}
      </AnimatePresence>

      {/* --- TEMPLATE SETTINGS MODAL (Added missing modal) --- */}
      <AnimatePresence>
        {activeModal === 'template' && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm">
                <motion.div initial={{y:20, opacity:0}} animate={{y:0, opacity:1}} exit={{y:20, opacity:0}} className="bg-white rounded-xl w-full max-w-sm p-6">
                    <h3 className="font-bold text-lg mb-4">默认日程模板</h3>
                    <div className="space-y-4">
                        <div className="flex items-center justify-between p-4 bg-slate-50 rounded-lg border border-slate-100">
                            <div>
                                <div className="font-bold text-slate-800">启用自动填充</div>
                                <div className="text-xs text-slate-500">新的一天开始时自动应用</div>
                            </div>
                            <button onClick={() => setTemplateEnabled(!templateEnabled)} className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${templateEnabled ? 'bg-indigo-600' : 'bg-slate-200'}`}>
                                <span className={`${templateEnabled ? 'translate-x-6' : 'translate-x-1'} inline-block h-4 w-4 transform rounded-full bg-white transition-transform`} />
                            </button>
                        </div>
                        
                        <button 
                            onClick={() => { setIsTemplateEditModalOpen(true); closeModal(); }}
                            className="w-full py-3 bg-white border border-slate-200 text-indigo-600 font-bold rounded-lg hover:bg-slate-50 flex items-center justify-center gap-2"
                        >
                            <Edit3 className="w-4 h-4" />
                            编辑模板内容
                        </button>
                    </div>
                    <button onClick={closeModal} className="w-full mt-6 py-2 bg-indigo-600 text-white rounded-lg font-bold">完成</button>
                </motion.div>
            </div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {activeModal === 'reminder' && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm">
                <motion.div initial={{y:20, opacity:0}} animate={{y:0, opacity:1}} exit={{y:20, opacity:0}} className="bg-white rounded-xl w-full max-w-sm p-6">
                    <h3 className="font-bold text-lg mb-6">提醒与通知</h3>
                    <div className="space-y-4">
                        <div className="flex items-center justify-between p-4 bg-slate-50 rounded-lg border border-slate-100">
                            <div>
                                <div className="font-bold text-slate-800">未登记事项补录提醒</div>
                                <div className="text-xs text-slate-500">App内弹窗提示 + 消息通知</div>
                            </div>
                            <button onClick={() => setReminderEnabled(!reminderEnabled)} className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${reminderEnabled ? 'bg-indigo-600' : 'bg-slate-200'}`}>
                                <span className={`${reminderEnabled ? 'translate-x-6' : 'translate-x-1'} inline-block h-4 w-4 transform rounded-full bg-white transition-transform`} />
                            </button>
                        </div>
                        <div className="p-4 bg-white border border-slate-200 rounded-lg shadow-sm">
                            <div className="text-sm font-bold text-slate-800 mb-2 flex items-center gap-2"><MessageSquare className="w-4 h-4 text-indigo-500" /> 消息通知权限</div>
                            <p className="text-xs text-slate-500 mb-3">开启后，补录提醒和待办事项提醒将通过系统通知发送到手机消息中心。</p>
                            <button onClick={requestNotificationPermission} className="w-full py-2 bg-slate-100 text-slate-700 font-bold text-xs rounded hover:bg-slate-200">申请开启通知权限</button>
                        </div>
                    </div>
                    <button onClick={closeModal} className="w-full mt-6 py-2 bg-indigo-600 text-white rounded-lg font-bold">完成</button>
                </motion.div>
            </div>
        )}
      </AnimatePresence>

      {/* NEW EXPORT MENU MODAL */}
      <AnimatePresence>
        {activeModal === 'export_menu' && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm">
                <motion.div initial={{y:20, opacity:0}} animate={{y:0, opacity:1}} exit={{y:20, opacity:0}} className="bg-white rounded-xl w-full max-w-sm p-6">
                    <h3 className="font-bold text-lg mb-4 text-slate-800">选择导出类型</h3>
                    <div className="space-y-3 mb-6">
                        <button 
                            onClick={() => setActiveModal('export_schedule')}
                            className="w-full p-4 border border-slate-200 rounded-xl hover:bg-slate-50 flex items-center justify-between group"
                        >
                            <div className="flex items-center gap-3">
                                <div className="p-2 bg-indigo-50 rounded-lg text-indigo-600"><Download className="w-5 h-5"/></div>
                                <div className="text-left">
                                    <div className="font-bold text-slate-800">数据导出 (日程)</div>
                                    <div className="text-xs text-slate-500">导出日程为 Excel 表格</div>
                                </div>
                            </div>
                            <ChevronRight className="w-4 h-4 text-slate-300 group-hover:text-slate-500" />
                        </button>

                        <button 
                            onClick={() => setActiveModal('export_notes')}
                            className="w-full p-4 border border-slate-200 rounded-xl hover:bg-slate-50 flex items-center justify-between group"
                        >
                            <div className="flex items-center gap-3">
                                <div className="p-2 bg-purple-50 rounded-lg text-purple-600"><FileText className="w-5 h-5"/></div>
                                <div className="text-left">
                                    <div className="font-bold text-slate-800">数据导出 (随心记)</div>
                                    <div className="text-xs text-slate-500">导出笔记与待办为 Excel</div>
                                </div>
                            </div>
                            <ChevronRight className="w-4 h-4 text-slate-300 group-hover:text-slate-500" />
                        </button>
                    </div>
                    <button onClick={closeModal} className="w-full py-2 text-slate-500">关闭</button>
                </motion.div>
            </div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {activeModal === 'export_schedule' && (
            <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm">
                <motion.div initial={{y:20, opacity:0}} animate={{y:0, opacity:1}} exit={{y:20, opacity:0}} className="bg-white rounded-xl w-full max-w-sm p-6">
                    {/* Simplified Title as requested: No "Data Export" repetition if redundant, but here it acts as Header */}
                    <h3 className="font-bold text-lg mb-6">日程记录</h3> 
                    <div className="space-y-4 mb-6">
                        <div>
                            <label className="text-xs font-bold text-slate-500 block mb-1">开始日期</label>
                            <input type="date" value={exportStartDate} onChange={e => setExportStartDate(e.target.value)} className="w-full border p-2 rounded" />
                        </div>
                        <div>
                            <label className="text-xs font-bold text-slate-500 block mb-1">结束日期</label>
                            <input type="date" value={exportEndDate} onChange={e => setExportEndDate(e.target.value)} className="w-full border p-2 rounded" />
                        </div>
                    </div>
                    <div className="flex gap-2">
                        <button onClick={() => setActiveModal('export_menu')} className="flex-1 py-2 text-slate-500">返回</button>
                        <button onClick={handleExportSchedule} className="flex-1 py-2 bg-indigo-600 text-white rounded-lg font-bold">导出 Excel</button>
                    </div>
                </motion.div>
            </div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {activeModal === 'export_notes' && (
            <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm">
                <motion.div initial={{y:20, opacity:0}} animate={{y:0, opacity:1}} exit={{y:20, opacity:0}} className="bg-white rounded-xl w-full max-w-sm p-6">
                    <h3 className="font-bold text-lg mb-6">随心记</h3>
                    <div className="space-y-4 mb-6">
                        <div>
                            <label className="text-xs font-bold text-slate-500 block mb-1">开始日期</label>
                            <input type="date" value={exportStartDate} onChange={e => setExportStartDate(e.target.value)} className="w-full border p-2 rounded" />
                        </div>
                        <div>
                            <label className="text-xs font-bold text-slate-500 block mb-1">结束日期</label>
                            <input type="date" value={exportEndDate} onChange={e => setExportEndDate(e.target.value)} className="w-full border p-2 rounded" />
                        </div>
                    </div>
                    <div className="flex gap-2">
                        <button onClick={() => setActiveModal('export_menu')} className="flex-1 py-2 text-slate-500">返回</button>
                        <button onClick={handleExportNotes} className="flex-1 py-2 bg-purple-600 text-white rounded-lg font-bold">导出 Excel</button>
                    </div>
                </motion.div>
            </div>
        )}
      </AnimatePresence>

       {/* Help Modal */}
       <AnimatePresence>
        {activeModal === 'help' && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm">
                <motion.div initial={{scale:0.95, opacity:0}} animate={{scale:1, opacity:1}} exit={{scale:0.95, opacity:0}} className="bg-white rounded-xl w-full max-w-md p-6 max-h-[80vh] overflow-y-auto">
                    <h3 className="font-bold text-lg mb-4">帮助与支持</h3>
                    <div className="space-y-4 text-sm text-slate-700">
                        <div className="p-3 bg-slate-50 rounded-lg"><div className="font-bold mb-1">什么是四象限时间管理？</div><p className="opacity-80">根据重要性和紧急程度将任务分类，优先处理“紧急重要”和“重要不紧急”的任务。</p></div>
                         <div className="p-3 bg-slate-50 rounded-lg"><div className="font-bold mb-1">数据会丢失吗？</div><p className="opacity-80">数据存储在本地浏览器中。建议定期使用“数据导出”功能备份您的记录。</p></div>
                    </div>
                    <button onClick={closeModal} className="w-full mt-6 py-2 bg-slate-100 text-slate-600 rounded-lg font-bold hover:bg-slate-200">关闭</button>
                </motion.div>
            </div>
        )}
      </AnimatePresence>

      {/* Display Mode Modal */}
      <AnimatePresence>
        {activeModal === 'display' && (
             <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm">
                <motion.div initial={{y:20, opacity:0}} animate={{y:0, opacity:1}} exit={{y:20, opacity:0}} className="bg-white rounded-xl w-full max-w-sm p-6">
                     <h3 className="font-bold text-lg mb-6">列表显示模式</h3>
                     <div className="space-y-3 mb-6">
                         <button onClick={() => setTextDisplayMode('full')} className={`w-full p-4 rounded-lg border text-left flex items-center gap-3 ${textDisplayMode === 'full' ? 'border-indigo-500 bg-indigo-50 text-indigo-700' : 'border-slate-200'}`}><AlignJustify className="w-5 h-5" /><div><div className="font-bold">全部展示</div><div className="text-xs opacity-70">显示完整的备注内容，自动换行</div></div></button>
                         <button onClick={() => setTextDisplayMode('truncated')} className={`w-full p-4 rounded-lg border text-left flex items-center gap-3 ${textDisplayMode === 'truncated' ? 'border-indigo-500 bg-indigo-50 text-indigo-700' : 'border-slate-200'}`}><AlignLeft className="w-5 h-5" /><div><div className="font-bold">单行省略</div><div className="text-xs opacity-70">仅显示第一行，保持列表整洁</div></div></button>
                     </div>
                     <button onClick={closeModal} className="w-full py-2 text-slate-500">关闭</button>
                </motion.div>
             </div>
        )}
      </AnimatePresence>

      {/* Tags Manager */}
      <AnimatePresence>
        {activeModal === 'tags' && (
             <div className="fixed inset-0 z-50 bg-slate-50 flex flex-col">
                <div className="bg-white px-4 py-4 border-b border-slate-200 flex items-center gap-4 shadow-sm z-10">
                    <button onClick={closeModal} className="p-2 -ml-2 hover:bg-slate-100 rounded-full text-slate-600"><ArrowLeft className="w-6 h-6" /></button>
                    <h2 className="text-lg font-bold text-slate-900">常用事项管理</h2>
                </div>
                <div className="flex-1 overflow-y-auto p-4 md:p-8">
                     <div className="max-w-xl mx-auto space-y-6">
                         <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
                             <h3 className="font-bold text-slate-800 mb-4 flex items-center gap-2"><Plus className="w-5 h-5 text-indigo-600"/> 添加新分类</h3>
                             <div className="flex flex-col gap-4">
                                <input type="text" value={newTagName} onChange={e => setNewTagName(e.target.value)} placeholder="输入名称..." className="w-full px-4 py-3 border border-slate-300 rounded-lg outline-none focus:border-indigo-500" />
                                <div className="grid grid-cols-2 gap-2">
                                    {Object.values(PRIORITIES).map(p => (
                                        <button key={p.id} onClick={() => setNewTagPriority(p.id)} className={`p-2 rounded border text-xs text-left ${newTagPriority === p.id ? `${p.bgSoft} ${p.border} ring-1 ring-current` : 'bg-white'}`}><div className="font-bold">{p.label}</div><div className="opacity-60">{p.desc}</div></button>
                                    ))}
                                </div>
                                <button onClick={() => { if(newTagName){ onAddTag(newTagName, newTagPriority); setNewTagName(''); } }} disabled={!newTagName} className="w-full py-3 bg-indigo-600 text-white rounded-lg font-bold disabled:opacity-50">确认添加</button>
                             </div>
                         </div>
                         <div className="space-y-4">
                             {Object.values(PRIORITIES).map(p => {
                                 const pTags = tags.filter(t => t.priority === p.id);
                                 if (pTags.length === 0) return null;
                                 return (
                                     <div key={p.id}>
                                         <div className={`text-xs font-bold mb-2 ${p.text}`}>{p.label}</div>
                                         <div className="grid grid-cols-2 gap-2">
                                             {pTags.map(tag => (
                                                 <div key={tag.name} className="flex justify-between items-center p-3 bg-white border rounded-lg shadow-sm"><span className="font-bold text-sm text-slate-700">{tag.name}</span><button onClick={() => onDeleteTag(tag.name)} className="text-slate-300 hover:text-red-500"><Trash2 className="w-4 h-4" /></button></div>
                                             ))}
                                         </div>
                                     </div>
                                 )
                             })}
                         </div>
                     </div>
                </div>
             </div>
        )}
      </AnimatePresence>

      <EditModal 
        isOpen={isTemplateEditModalOpen}
        onClose={() => setIsTemplateEditModalOpen(false)}
        slot={templateEditSlot}
        slots={templateSlots}
        tags={tags}
        dateKey={new Date().toISOString().split('T')[0]} // Template uses current layout context
        onSave={handleTemplateSaveSlot}
      />
    </div>
  );
};

export default MePage;