import React from 'react';
import { motion } from 'framer-motion';
import { Trash2, FileText, Clock } from 'lucide-react';
import { TimeSlot, TextDisplayMode } from '../types';
import { PRIORITIES } from '../constants';

interface TimeSlotListProps {
  slots: TimeSlot[];
  onSlotClick: (slot: TimeSlot) => void;
  onClearSlot: (ids: string[]) => void;
  textDisplayMode: TextDisplayMode;
}

const TimeSlotList: React.FC<TimeSlotListProps> = ({ slots, onSlotClick, onClearSlot, textDisplayMode }) => {
  
  // Helper to determine if two slots are effectively the same task
  const isSameTask = (a: TimeSlot, b: TimeSlot) => {
    if (!a || !b) return false;
    // Empty slots are never "same"
    if (!a.content || !b.content) return false; 
    return (
      a.content === b.content &&
      a.details === b.details &&
      a.priority === b.priority
    );
  };

  return (
    <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
      {slots.length > 0 ? (
        <div className="flex flex-col">
          {slots.map((slot, index) => {
            const prevSlot = slots[index - 1];
            const nextSlot = slots[index + 1];

            const isContinuation = isSameTask(prevSlot, slot);
            const isStart = !isContinuation;
            const isEnd = !isSameTask(slot, nextSlot);

            // Calculate Span for Centering and Stats
            let span = 1;
            if (isStart && slot.content) {
                for (let i = index + 1; i < slots.length; i++) {
                    const next = slots[i];
                    if (isSameTask(slot, next)) {
                        span++;
                    } else {
                        break;
                    }
                }
            }

            // Duration Calculation for Display
            let durationLabel = '';
            if (isStart && slot.content) { 
                // Always show stats for valid tasks, regardless of span
                const endSlot = slots[index + span - 1];
                const [h1, m1] = slot.start.split(':').map(Number);
                const [h2, m2] = endSlot.end.split(':').map(Number);
                let diff = (h2 * 60 + m2) - (h1 * 60 + m1);
                if (diff < 0) diff += 24 * 60;
                const hrs = diff / 60;
                const hrsStr = Number.isInteger(hrs) ? hrs.toString() : hrs.toFixed(1);
                // Updated: Shortened text from '个时间段' to '个'
                durationLabel = `${hrsStr}h · ${span}个`;
            }

            const priorityConfig = slot.priority ? PRIORITIES[slot.priority] : null;
            
            // Visual Styles for Merging
            const borderClass = isContinuation ? 'border-t-0' : 'border-t border-slate-100';
            
            // Background Color Logic
            const bgClass = priorityConfig ? priorityConfig.bgSoft : 'bg-white hover:bg-slate-50';

            // Priority Bar Styles
            const barColor = priorityConfig
              ? priorityConfig.color
              : slot.content
              ? 'bg-indigo-500'
              : 'bg-transparent';
            
            const barRadiusClass = `
                ${isStart ? 'rounded-tl-none' : ''} 
                ${isEnd ? 'rounded-bl-none' : ''}
            `;

            return (
              <motion.div
                key={slot.id}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                onClick={() => onSlotClick(slot)}
                className={`group flex items-stretch h-12 cursor-pointer transition-colors relative ${borderClass} ${bgClass}`}
              >
                {/* Priority Color Bar - Continuous vertical line effect */}
                <div className={`w-1.5 flex-shrink-0 transition-colors duration-300 ${barColor} ${barRadiusClass}`} />

                {/* Time Display */}
                <div className={`w-20 flex-shrink-0 relative flex flex-col items-center justify-center p-1 border-r border-slate-100 ${priorityConfig ? '' : 'bg-slate-50/50'}`}>
                  {slot.content ? (
                      // Occupied Slot Time Logic
                      <>
                        {isStart && (
                            <span className="text-xs font-bold text-slate-700 absolute top-1">{slot.start}</span>
                        )}
                        {isEnd && (
                            <span className="text-xs font-bold text-slate-700 absolute bottom-1">{slot.end}</span>
                        )}
                      </>
                  ) : (
                      // Empty Slot Default
                      <>
                        <span className="text-xs font-bold text-slate-700">{slot.start}</span>
                        <span className="text-[10px] text-slate-400 mt-0.5">{slot.end}</span>
                      </>
                  )}
                </div>

                {/* Content Area */}
                <div className="flex-grow relative min-w-0">
                  {/* 
                     Render Centered Content Overlay 
                     Only render on the start block, spanning down 
                  */}
                  {isStart && slot.content && (
                      <div 
                        className="absolute top-0 left-0 w-full z-10 flex flex-col justify-center px-4 pointer-events-none"
                        style={{ height: `${span * 3}rem` }} // 3rem per slot (h-12)
                      >
                        <div className="flex flex-col min-w-0 w-full">
                            <div className="flex items-center justify-between w-full">
                                <div className="flex items-center gap-2 min-w-0 flex-shrink">
                                    <span className={`font-medium text-sm text-slate-800 ${textDisplayMode === 'truncated' ? 'truncate' : 'break-words'}`}>
                                        {slot.content}
                                    </span>
                                    {priorityConfig && (
                                        <span
                                        className={`flex-shrink-0 text-[10px] px-1.5 py-0 rounded border bg-white/50 ${priorityConfig.text} ${priorityConfig.border} opacity-90`}
                                        >
                                        {priorityConfig.label}
                                        </span>
                                    )}
                                </div>

                                {/* Duration Stats - Right Aligned on Same Line */}
                                {durationLabel && (
                                    <div className="flex items-center gap-1 text-[10px] opacity-70 font-medium text-slate-600 flex-shrink-0 ml-2">
                                        <Clock className="w-3 h-3" />
                                        {durationLabel}
                                    </div>
                                )}
                            </div>

                            {slot.details && (
                              <div className="text-[10px] text-slate-500 mt-0.5 flex items-start gap-1">
                                <FileText className="w-3 h-3 text-slate-400 flex-shrink-0 mt-0.5" />
                                <span className={textDisplayMode === 'truncated' ? 'truncate' : 'break-all whitespace-pre-wrap line-clamp-1'}>
                                  {slot.details}
                                </span>
                              </div>
                            )}
                          </div>
                      </div>
                  )}

                  {/* Placeholder for empty slots (rendered in flow) */}
                  {!slot.content && (
                     <div className="w-full h-full flex items-center px-4">
                        <span className="text-slate-300 text-xs italic group-hover:text-slate-400 transition-colors">
                          点击登记...
                        </span>
                     </div>
                  )}

                  {/* Clear Button (Hover) */}
                  {slot.content && (
                    <div className="absolute right-4 top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 transition-opacity bg-white/80 backdrop-blur-sm rounded-full z-20 shadow-sm">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onClearSlot([slot.id]);
                        }}
                        className="p-1.5 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-full transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </div>
              </motion.div>
            );
          })}
          {/* Reduced Spacer */}
          <div className="h-4 w-full bg-transparent" />
        </div>
      ) : (
        <div className="p-12 text-center text-slate-400">列表为空</div>
      )}
    </div>
  );
};

export default TimeSlotList;