import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, CalendarClock, ArrowRight, Info, Check } from 'lucide-react';
import { TimeSlot, Tag, PriorityId } from '../types';
import { PRIORITIES } from '../constants';

interface ReminderModalProps {
  isOpen: boolean;
  onClose: () => void;
  slots: TimeSlot[];
  tags: Tag[];
  onBatchSave: (slotIds: string[], content: string, details: string, priority: PriorityId) => void;
}

const ReminderModal: React.FC<ReminderModalProps> = ({ isOpen, onClose, slots, tags, onBatchSave }) => {
  // Logic to find empty past slots
  const emptyPastSlots = useMemo(() => {
    const now = new Date();
    // Helper to compare time strings "HH:MM" with now
    const isPast = (endTimeStr: string) => {
      const [hours, minutes] = endTimeStr.split(':').map(Number);
      const slotDate = new Date();
      
      // If end time is 00:00, it denotes the end of the day (24:00), effectively tomorrow 00:00
      if (hours === 0 && minutes === 0) {
        slotDate.setHours(24, 0, 0, 0);
      } else {
        slotDate.setHours(hours, minutes, 0, 0);
      }
      
      return slotDate < now;
    };

    // Filter empty slots that are in the past
    // Sort reverse chronological (newest first)
    return slots
      .filter(s => !s.content && isPast(s.end))
      .sort((a, b) => {
        // Handle sorting 00:00 as the latest time
        if (a.end === '00:00') return -1;
        if (b.end === '00:00') return 1;
        return b.end.localeCompare(a.end);
      }); 
  }, [slots, isOpen]);

  // Form State
  const [selectedTag, setSelectedTag] = useState<Tag | null>(null);
  const [details, setDetails] = useState('');
  
  // Range Selection State
  // We identify range by startId and endId from the filtered list
  const [startSlotId, setStartSlotId] = useState<string>('');
  const [endSlotId, setEndSlotId] = useState<string>('');

  // Reset state when modal opens or slots change
  useEffect(() => {
    if (isOpen && emptyPastSlots.length > 0) {
      // Default: Select the most recent empty slot as both start and end
      setStartSlotId(emptyPastSlots[0].id);
      setEndSlotId(emptyPastSlots[0].id);
      setSelectedTag(null);
      setDetails('');
    } else if (isOpen && emptyPastSlots.length === 0) {
      onClose(); // Auto close if nothing to do
    }
  }, [isOpen, emptyPastSlots.length]); 

  const handleSave = () => {
    if (!selectedTag || !startSlotId || !endSlotId) return;
    
    // Robust way: Find all slots in the main list that are empty AND fall within the selected time range
    const startIdx = slots.findIndex(s => s.id === startSlotId);
    const endIdx = slots.findIndex(s => s.id === endSlotId);
    
    if (startIdx === -1 || endIdx === -1) return;

    const minIdx = Math.min(startIdx, endIdx);
    const maxIdx = Math.max(startIdx, endIdx);

    const targetIds: string[] = [];
    for (let i = minIdx; i <= maxIdx; i++) {
        // Only fill if it's currently empty (don't overwrite)
        if (!slots[i].content) {
            targetIds.push(slots[i].id);
        }
    }

    onBatchSave(targetIds, selectedTag.name, details, selectedTag.priority);
  };

  // Dropdown Options
  const chronologicalEmptySlots = useMemo(() => {
      return [...emptyPastSlots].sort((a, b) => {
          if (a.start === '00:00') return -1;
          if (b.start === '00:00') return 1;
          return a.start.localeCompare(b.start);
      });
  }, [emptyPastSlots]);

  if (emptyPastSlots.length === 0) return null;

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
            className="bg-white rounded-xl shadow-2xl w-full max-w-md overflow-hidden flex flex-col max-h-[90vh]"
          >
            {/* Header */}
            <div className="p-4 bg-indigo-600 text-white flex justify-between items-center">
              <div className="flex items-center gap-2">
                <CalendarClock className="w-5 h-5" />
                <div>
                    <h3 className="font-bold text-lg leading-tight">补录日程</h3>
                    <p className="text-xs text-indigo-100 opacity-80">您有 {emptyPastSlots.length} 个已过时段未登记</p>
                </div>
              </div>
              <button onClick={onClose} className="text-white/70 hover:text-white">
                <X className="w-6 h-6" />
              </button>
            </div>

            <div className="p-5 space-y-6 overflow-y-auto">
              
              {/* Range Selector */}
              <div className="bg-slate-50 p-4 rounded-lg border border-slate-200">
                <label className="text-xs font-bold text-slate-500 uppercase mb-3 block">选择补录时间段 (连续)</label>
                
                <div className="flex items-center gap-2">
                    <div className="flex-1">
                        <label className="text-[10px] text-slate-400 mb-1 block">开始时间</label>
                        <select 
                            value={startSlotId}
                            onChange={(e) => setStartSlotId(e.target.value)}
                            className="w-full text-sm p-2 rounded border border-slate-300 bg-white focus:border-indigo-500 outline-none"
                        >
                            {chronologicalEmptySlots.map(s => (
                                <option key={s.id} value={s.id}>{s.start}</option>
                            ))}
                        </select>
                    </div>
                    
                    <ArrowRight className="w-4 h-4 text-slate-400 mt-4" />

                    <div className="flex-1">
                        <label className="text-[10px] text-slate-400 mb-1 block">结束时间</label>
                        <select 
                             value={endSlotId}
                             onChange={(e) => setEndSlotId(e.target.value)}
                             className="w-full text-sm p-2 rounded border border-slate-300 bg-white focus:border-indigo-500 outline-none"
                        >
                            {chronologicalEmptySlots.map(s => (
                                <option key={s.id} value={s.id}>{s.end}</option>
                            ))}
                        </select>
                    </div>
                </div>
              </div>

              {/* Tag Selection */}
              <div>
                <div className="flex justify-between items-center mb-2">
                   <label className="text-xs font-semibold text-slate-500 uppercase">做了什么？</label>
                   <div className="text-[10px] text-slate-400">
                     若无选项请去“我的”添加
                   </div>
                </div>
                
                {/* Grouped Tags */}
                <div className="space-y-3">
                  {Object.values(PRIORITIES).map((priorityConfig) => {
                    const priorityTags = tags.filter((t) => t.priority === priorityConfig.id);
                    if (priorityTags.length === 0) return null;

                    return (
                      <div key={priorityConfig.id} className="bg-slate-50 rounded-lg p-2 border border-slate-100">
                         <div className={`text-[10px] font-bold mb-2 px-1 flex items-center gap-1.5 ${priorityConfig.text}`}>
                            <div className={`w-1.5 h-1.5 rounded-full ${priorityConfig.color}`} />
                            {priorityConfig.label}
                        </div>
                        <div className="grid grid-cols-3 gap-2">
                          {priorityTags.map((tag) => {
                            const isSelected = selectedTag?.name === tag.name;
                            return (
                              <button
                                key={tag.name}
                                onClick={() => setSelectedTag(tag)}
                                className={`relative px-2 py-1.5 rounded-md text-sm border transition-all text-center ${
                                  isSelected
                                    ? 'bg-white border-indigo-500 ring-1 ring-indigo-500 shadow-sm font-bold text-indigo-700'
                                    : 'bg-white border-slate-200 text-slate-600 hover:border-indigo-300'
                                }`}
                              >
                                {tag.name}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

               {/* Details */}
               <div>
                  <label className="block text-xs font-semibold text-slate-500 uppercase mb-2">
                    备注 (可选)
                  </label>
                  <textarea
                    value={details}
                    onChange={(e) => setDetails(e.target.value)}
                    placeholder="批量添加备注..."
                    rows={2}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none resize-none text-sm text-slate-700"
                  />
               </div>

            </div>

            <div className="p-4 bg-slate-50 border-t border-slate-100 flex justify-between items-center">
                <button 
                    onClick={onClose}
                    className="text-sm text-slate-500 hover:text-slate-700 underline"
                >
                    暂不补录
                </button>
                <button
                    onClick={handleSave}
                    disabled={!selectedTag}
                    className={`px-6 py-2 rounded-lg text-white text-sm font-bold flex items-center gap-2 shadow-md transition-all ${
                        selectedTag ? 'bg-indigo-600 hover:bg-indigo-700 transform hover:scale-105' : 'bg-slate-300 cursor-not-allowed'
                    }`}
                >
                    <Check className="w-4 h-4" />
                    确认登记
                </button>
            </div>

          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};

export default ReminderModal;