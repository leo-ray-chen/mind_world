import React, { useMemo, useState, useEffect, useRef } from 'react';
import { ChevronLeft, ChevronRight, Calendar, Search, X, ArrowUp, ArrowDown, Move, Maximize2, Minimize2, Filter } from 'lucide-react';
import { TimeSlot, PriorityId } from '../types';
import { PRIORITIES } from '../constants';
import { motion, AnimatePresence } from 'framer-motion';

interface HistoryViewsProps {
  viewMode: 'week' | 'month';
  currentDate: Date;
  historyData: Record<string, TimeSlot[]>;
  onChangeDate: (delta: number) => void;
  onSlotClick: (slot: TimeSlot, daySlots: TimeSlot[], dateKey: string) => void;
}

interface SearchResult {
    dateKey: string;
    slotIds: string[]; // Store all IDs in this merged block
    start: string;
    end: string;
    content: string;
    details: string;
    dateLabel: string; // "12月22日"
}

const HistoryViews: React.FC<HistoryViewsProps> = ({ viewMode, currentDate, historyData, onChangeDate, onSlotClick }) => {
  // Search State
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchScope, setSearchScope] = useState<'content' | 'details' | 'both'>('content');
  
  // Search Date Range
  const [searchStartDate, setSearchStartDate] = useState(() => {
      const d = new Date();
      d.setDate(d.getDate() - 7); // Default to last week
      return d.toISOString().split('T')[0];
  });
  const [searchEndDate, setSearchEndDate] = useState(() => new Date().toISOString().split('T')[0]);

  const [searchResults, setSearchResults] = useState<SearchResult[]>([]);
  const [currentResultIndex, setCurrentResultIndex] = useState<number>(-1);
  
  // Draggable State
  const [position, setPosition] = useState({ x: 20, y: 80 }); // Initial position
  const [isDragging, setIsDragging] = useState(false);
  const dragRef = useRef<HTMLDivElement>(null);
  const dragOffset = useRef({ x: 0, y: 0 });

  // Handle Dragging
  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (!isDragging) return;
      setPosition({
        x: e.clientX - dragOffset.current.x,
        y: e.clientY - dragOffset.current.y
      });
    };

    const handleMouseUp = () => {
      setIsDragging(false);
    };

    if (isDragging) {
      document.addEventListener('mousemove', handleMouseMove);
      document.addEventListener('mouseup', handleMouseUp);
    }

    return () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isDragging]);

  // Scroll to active match - Moved to top level to avoid React Error #300
  useEffect(() => {
    if (viewMode === 'week' && searchResults.length > 0 && currentResultIndex >= 0) {
        const match = searchResults[currentResultIndex];
        if (match && match.slotIds.length > 0) {
             const targetId = `slot-${match.dateKey}-${match.slotIds[0]}`;
             // Small timeout to ensure DOM is ready/stable
             setTimeout(() => {
                 const el = document.getElementById(targetId);
                 if (el) {
                     el.scrollIntoView({ behavior: 'smooth', block: 'center' });
                 }
             }, 50);
        }
    }
  }, [currentResultIndex, searchResults, viewMode]);

  const startDrag = (e: React.MouseEvent) => {
    if (dragRef.current) {
        const rect = dragRef.current.getBoundingClientRect();
        dragOffset.current = {
            x: e.clientX - rect.left,
            y: e.clientY - rect.top
        };
        setIsDragging(true);
    }
  };
  
  // Helper: Get formatted date string YYYY-MM-DD
  const getDateKey = (d: Date) => {
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  // Helper: Get dominant task for a day
  const getDayDominantTask = (slots: TimeSlot[] | undefined) => {
    if (!slots || slots.length === 0) return null;
    
    const durationMap: Record<string, { count: number, priority: PriorityId, name: string }> = {};
    
    slots.forEach(slot => {
      if (slot.content) {
        if (!durationMap[slot.content]) {
          durationMap[slot.content] = { count: 0, priority: slot.priority || PriorityId.UnimportantNotUrgent, name: slot.content };
        }
        durationMap[slot.content].count += 1;
      }
    });

    let maxEntry = null;
    let maxCount = 0;

    Object.values(durationMap).forEach(entry => {
      if (entry.count > maxCount) {
        maxCount = entry.count;
        maxEntry = entry;
      }
    });

    return maxEntry;
  };

  // --- MONTH VIEW LOGIC ---
  const renderMonthView = () => {
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();
    
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const daysInMonth = lastDay.getDate();
    const startDayOfWeek = firstDay.getDay(); // 0 = Sunday

    const days = [];
    // Empty slots for previous month
    for (let i = 0; i < startDayOfWeek; i++) {
      days.push(null);
    }
    // Days
    for (let i = 1; i <= daysInMonth; i++) {
      days.push(new Date(year, month, i));
    }

    return (
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-4 min-h-[500px] flex flex-col">
        <div className="flex justify-between items-center mb-4 px-2 flex-shrink-0">
            <button onClick={() => onChangeDate(-1)} className="p-1 hover:bg-slate-100 rounded">
                <ChevronLeft className="w-5 h-5 text-slate-500" />
            </button>
            <h2 className="text-lg font-bold text-slate-800">
                {currentDate.toLocaleDateString('zh-CN', { year: 'numeric', month: 'long' })}
            </h2>
            <button onClick={() => onChangeDate(1)} className="p-1 hover:bg-slate-100 rounded">
                <ChevronRight className="w-5 h-5 text-slate-500" />
            </button>
        </div>

        <div className="grid grid-cols-7 gap-1 md:gap-2 text-center mb-2 flex-shrink-0">
           {['日', '一', '二', '三', '四', '五', '六'].map(d => (
               <div key={d} className="text-xs font-semibold text-slate-400 py-2">{d}</div>
           ))}
        </div>

        <div className="grid grid-cols-7 gap-1 md:gap-2">
            {days.map((date, idx) => {
                if (!date) return <div key={`empty-${idx}`} className="bg-transparent aspect-square" />;
                
                const dateKey = getDateKey(date);
                const daySlots = historyData[dateKey];
                const dominant = getDayDominantTask(daySlots);
                const isToday = getDateKey(new Date()) === dateKey;

                return (
                    <div 
                        key={dateKey} 
                        className={`aspect-square rounded-lg border flex flex-col items-center justify-start pt-1 md:pt-2 overflow-hidden relative transition-all ${isToday ? 'border-indigo-500 bg-indigo-50' : 'border-slate-100 bg-white hover:border-slate-300'}`}
                    >
                        <span className={`text-xs md:text-sm font-medium ${isToday ? 'text-indigo-700' : 'text-slate-700'}`}>
                            {date.getDate()}
                        </span>

                        {dominant ? (
                            <div className="mt-1 md:mt-2 w-full px-1">
                                <div className={`text-[10px] md:text-xs truncate px-1 py-0.5 rounded text-center text-white ${PRIORITIES[dominant.priority].color}`}>
                                    {dominant.name}
                                </div>
                                <div className="text-[9px] text-slate-400 mt-0.5 hidden md:block text-center scale-90">
                                   约 {((dominant.count * 30) / 60).toFixed(1)}h
                                </div>
                            </div>
                        ) : (
                            <div className="mt-2 md:mt-4 w-1 h-1 bg-slate-200 rounded-full"></div>
                        )}
                    </div>
                );
            })}
        </div>
        <div className="mt-4 text-xs text-center text-slate-400 flex items-center justify-center gap-1 flex-shrink-0">
            <Calendar className="w-3 h-3" />
            月视图仅显示每日占用最长的事项
        </div>
      </div>
    );
  };

  // --- WEEK VIEW LOGIC ---
  const renderWeekView = () => {
      // Calculate start of week (Sunday)
      const getSunday = (d: Date) => {
        const d2 = new Date(d);
        const day = d2.getDay();
        const diff = d2.getDate() - day; 
        const sunday = new Date(d2.setDate(diff));
        return sunday;
      }
      
      const sunday = getSunday(currentDate);
      const weekDays = [];
      for(let i=0; i<7; i++) {
          const d = new Date(sunday);
          d.setDate(sunday.getDate() + i);
          weekDays.push(d);
      }

      // --- SEARCH LOGIC ---
      const performSearch = () => {
          if (!searchQuery.trim()) {
              setSearchResults([]);
              setCurrentResultIndex(-1);
              return;
          }

          const results: SearchResult[] = [];
          const lowerQuery = searchQuery.toLowerCase();

          // Calculate range loop
          const start = new Date(searchStartDate);
          const end = new Date(searchEndDate);
          
          for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
              const dateKey = getDateKey(d);
              const slots = historyData[dateKey] || [];
              const dateLabel = `${d.getMonth() + 1}月${d.getDate()}日`;

              let currentMergedResult: SearchResult | null = null;

              slots.forEach(slot => {
                  if (slot.content) {
                      const matchContent = slot.content.toLowerCase().includes(lowerQuery);
                      const matchDetails = slot.details && slot.details.toLowerCase().includes(lowerQuery);
                      
                      let isMatch = false;
                      if (searchScope === 'content' && matchContent) isMatch = true;
                      else if (searchScope === 'details' && matchDetails) isMatch = true;
                      else if (searchScope === 'both' && (matchContent || matchDetails)) isMatch = true;

                      if (isMatch) {
                          // Check if we can merge with the running result
                          if (currentMergedResult && 
                              currentMergedResult.content === slot.content && 
                              currentMergedResult.details === (slot.details || '') &&
                              // Verify continuity
                              currentMergedResult.end === slot.start
                          ) {
                              // Merge
                              currentMergedResult.end = slot.end;
                              currentMergedResult.slotIds.push(slot.id);
                          } else {
                              // Push previous if exists
                              if (currentMergedResult) {
                                  results.push(currentMergedResult);
                              }
                              // Start new
                              currentMergedResult = {
                                  dateKey,
                                  slotIds: [slot.id],
                                  start: slot.start,
                                  end: slot.end,
                                  content: slot.content,
                                  details: slot.details || '',
                                  dateLabel
                              };
                          }
                      } else {
                          // Current slot doesn't match, push any pending merged result
                          if (currentMergedResult) {
                              results.push(currentMergedResult);
                              currentMergedResult = null;
                          }
                      }
                  } else {
                       // Empty slot, break continuity
                       if (currentMergedResult) {
                          results.push(currentMergedResult);
                          currentMergedResult = null;
                       }
                  }
              });

              // End of day, push pending
              if (currentMergedResult) {
                  results.push(currentMergedResult);
              }
          }

          setSearchResults(results);
          if (results.length > 0) {
              setCurrentResultIndex(0);
          } else {
              setCurrentResultIndex(-1);
          }
      };

      const handleNextResult = () => {
          if (searchResults.length === 0) return;
          setCurrentResultIndex((prev) => (prev + 1) % searchResults.length);
      };

      const handlePrevResult = () => {
          if (searchResults.length === 0) return;
          setCurrentResultIndex((prev) => (prev - 1 + searchResults.length) % searchResults.length);
      };

      const currentMatch = searchResults[currentResultIndex];

      return (
        // Changed container to remove fixed height and overflow restrictions
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 flex flex-col min-h-[500px] relative">
            
            {/* Draggable Search Modal */}
            <AnimatePresence>
                {isSearchOpen && (
                    <motion.div 
                        ref={dragRef}
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.95 }}
                        style={{ 
                            position: 'fixed', 
                            left: position.x, 
                            top: position.y,
                            zIndex: 100 
                        }}
                        className="w-80 md:w-96 bg-white rounded-lg shadow-2xl border border-slate-200 overflow-hidden ring-1 ring-slate-900/5 flex flex-col"
                    >
                        {/* Header Handle */}
                        <div 
                            onMouseDown={startDrag}
                            className="bg-slate-50 border-b border-slate-200 p-2 px-3 flex items-center justify-between cursor-move select-none flex-shrink-0"
                        >
                             <div className="flex items-center gap-2 text-slate-700 font-bold text-sm">
                                 <Move className="w-4 h-4 text-slate-400" />
                                 查找
                             </div>
                             <button onClick={() => setIsSearchOpen(false)} className="text-slate-400 hover:text-slate-600">
                                 <X className="w-4 h-4" />
                             </button>
                        </div>

                        {/* Search Input Area */}
                        <div className="p-3 bg-white space-y-3 border-b border-slate-100 flex-shrink-0">
                             <div className="flex gap-2 items-center">
                                 <input 
                                    type="date" 
                                    value={searchStartDate}
                                    onChange={(e) => setSearchStartDate(e.target.value)}
                                    className="w-full text-xs border border-slate-300 rounded p-1"
                                 />
                                 <span className="text-slate-400 text-xs">至</span>
                                 <input 
                                    type="date" 
                                    value={searchEndDate}
                                    onChange={(e) => setSearchEndDate(e.target.value)}
                                    className="w-full text-xs border border-slate-300 rounded p-1"
                                 />
                             </div>

                             <div className="relative">
                                <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                                <input 
                                    type="text" 
                                    placeholder="输入关键词..." 
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                    onKeyDown={(e) => e.key === 'Enter' && performSearch()}
                                    className="w-full pl-9 pr-2 py-1.5 text-sm border border-slate-300 rounded focus:ring-2 focus:ring-indigo-500 outline-none"
                                    autoFocus
                                />
                             </div>
                             
                             <div className="flex items-center justify-between">
                                 <div className="flex bg-slate-100 p-0.5 rounded-md">
                                     <button 
                                        onClick={() => setSearchScope('content')}
                                        className={`px-2 py-1 text-xs rounded transition-all ${searchScope === 'content' ? 'bg-white shadow-sm text-indigo-600 font-bold' : 'text-slate-500'}`}
                                     >
                                         事项
                                     </button>
                                     <button 
                                        onClick={() => setSearchScope('details')}
                                        className={`px-2 py-1 text-xs rounded transition-all ${searchScope === 'details' ? 'bg-white shadow-sm text-indigo-600 font-bold' : 'text-slate-500'}`}
                                     >
                                         详情
                                     </button>
                                     <button 
                                        onClick={() => setSearchScope('both')}
                                        className={`px-2 py-1 text-xs rounded transition-all ${searchScope === 'both' ? 'bg-white shadow-sm text-indigo-600 font-bold' : 'text-slate-500'}`}
                                     >
                                         全部
                                     </button>
                                 </div>
                                 <button 
                                    onClick={performSearch}
                                    className="px-3 py-1 bg-indigo-600 text-white text-xs font-bold rounded hover:bg-indigo-700"
                                 >
                                    查找
                                 </button>
                             </div>
                        </div>

                        {/* Results List */}
                        {searchResults.length > 0 ? (
                            <div className="bg-white flex flex-col max-h-[300px]">
                                <div className="flex items-center justify-between px-3 py-2 border-b border-slate-100 bg-slate-50/50 flex-shrink-0">
                                    <span className="text-xs text-slate-500 font-medium">
                                        找到 {searchResults.length} 条 (第 {currentResultIndex + 1} 条)
                                    </span>
                                    <div className="flex items-center gap-1">
                                        <button onClick={handlePrevResult} className="p-1 hover:bg-slate-200 rounded text-slate-600" title="上一个">
                                            <ArrowUp className="w-4 h-4" />
                                        </button>
                                        <button onClick={handleNextResult} className="p-1 hover:bg-slate-200 rounded text-slate-600" title="下一个">
                                            <ArrowDown className="w-4 h-4" />
                                        </button>
                                    </div>
                                </div>
                                <div className="overflow-y-auto flex-1">
                                    <table className="w-full text-left text-xs">
                                        <thead className="bg-slate-50 text-slate-500 font-medium sticky top-0 z-10 shadow-sm">
                                            <tr>
                                                <th className="px-3 py-2 bg-slate-50">时间</th>
                                                <th className="px-3 py-2 bg-slate-50">事项</th>
                                                <th className="px-3 py-2 bg-slate-50">详情</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-slate-100">
                                            {searchResults.map((result, idx) => (
                                                <tr 
                                                    key={`${result.dateKey}-${result.start}`} 
                                                    onClick={() => setCurrentResultIndex(idx)}
                                                    className={`cursor-pointer transition-colors ${idx === currentResultIndex ? 'bg-indigo-50' : 'hover:bg-slate-50'}`}
                                                >
                                                    <td className="px-3 py-2 whitespace-nowrap text-slate-600">
                                                        <div className="font-medium">{result.dateLabel}</div>
                                                        <div className="text-[10px] text-slate-400 font-mono">{result.start}-{result.end}</div>
                                                    </td>
                                                    <td className="px-3 py-2 font-bold text-slate-800">{result.content}</td>
                                                    <td className="px-3 py-2 text-slate-500 truncate max-w-[80px]">{result.details}</td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        ) : (
                            searchQuery && (
                                <div className="p-6 text-center text-slate-400 text-xs">
                                    没有找到匹配的内容
                                </div>
                            )
                        )}
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Header Controls */}
            <div className="flex flex-col border-b border-slate-100 bg-white z-20">
                <div className="flex justify-between items-center p-4">
                    <div className="flex items-center gap-2">
                         <button onClick={() => onChangeDate(-1)} className="p-1 hover:bg-slate-100 rounded">
                            <ChevronLeft className="w-5 h-5 text-slate-500" />
                        </button>
                        <h2 className="text-lg font-bold text-slate-800">
                            {weekDays[0].toLocaleDateString('zh-CN', { month: 'short', day: 'numeric'})} - {weekDays[6].toLocaleDateString('zh-CN', { month: 'short', day: 'numeric'})}
                        </h2>
                        <button onClick={() => onChangeDate(1)} className="p-1 hover:bg-slate-100 rounded">
                            <ChevronRight className="w-5 h-5 text-slate-500" />
                        </button>
                    </div>
                    
                    {/* Search Trigger */}
                    <button 
                        onClick={() => {
                            setIsSearchOpen(!isSearchOpen);
                            // Reset position to a nice default if opening
                            if (!isSearchOpen) setPosition({ x: window.innerWidth / 2 - 160, y: 150 }); 
                        }}
                        className={`p-2 rounded-lg transition-colors flex items-center gap-1 text-sm font-medium ${isSearchOpen ? 'bg-indigo-50 text-indigo-600' : 'text-slate-500 hover:bg-slate-50'}`}
                    >
                        <Search className="w-4 h-4" />
                        查找
                    </button>
                </div>
            </div>

            {/* Grid Header - Sticky Top */}
            <div className="sticky top-0 z-30 grid grid-cols-7 border-b border-slate-200 bg-slate-50 shadow-sm">
                {weekDays.map((date, index) => {
                    const isToday = getDateKey(new Date()) === getDateKey(date);
                    return (
                        <div key={index} className={`py-3 text-center border-r border-slate-100 last:border-r-0 ${isToday ? 'bg-indigo-50/50' : ''}`}>
                             <div className="text-xs text-slate-500 mb-1">
                                {['周日','周一','周二','周三','周四','周五','周六'][date.getDay()]}
                            </div>
                            <div className={`text-sm font-bold w-7 h-7 mx-auto flex items-center justify-center rounded-full ${isToday ? 'bg-indigo-600 text-white' : 'text-slate-700'}`}>
                                {date.getDate()}
                            </div>
                        </div>
                    );
                })}
            </div>

            {/* Grid Content */}
            <div className="flex-1">
                <div className="grid grid-cols-7">
                     {weekDays.map((date) => {
                        const dateKey = getDateKey(date);
                        const rawSlots = historyData[dateKey] || [];
                        const isToday = getDateKey(new Date()) === dateKey;

                        return (
                            <div key={dateKey} className={`border-r border-slate-100 last:border-r-0 ${isToday ? 'bg-indigo-50/10' : ''}`}>
                                {rawSlots.length > 0 ? (
                                    rawSlots.map((slot, idx) => {
                                        // Visual Merging Logic
                                        const prevSlot = rawSlots[idx - 1];
                                        const isContinuation = prevSlot && 
                                                               prevSlot.content === slot.content && 
                                                               prevSlot.priority === slot.priority &&
                                                               slot.content !== ''; 

                                        // Calculate Span
                                        let span = 1;
                                        if (!isContinuation && slot.content) {
                                            for (let i = idx + 1; i < rawSlots.length; i++) {
                                                const next = rawSlots[i];
                                                if (next.content === slot.content && next.priority === slot.priority) {
                                                    span++;
                                                } else {
                                                    break;
                                                }
                                            }
                                        }

                                        const priorityConfig = slot.priority ? PRIORITIES[slot.priority] : null;
                                        
                                        // Background Style
                                        const bgStyle = priorityConfig ? priorityConfig.bgSoft : '';
                                        
                                        // Z-index handling
                                        const zIndexClass = (!isContinuation && slot.content) ? 'z-10' : 'z-0';

                                        // Search Match Highlighting
                                        const isHighlighted = currentMatch && currentMatch.dateKey === dateKey && currentMatch.slotIds.includes(slot.id);
                                        const highlightClass = isHighlighted ? 'ring-[3px] ring-indigo-500 ring-inset z-40 bg-indigo-100/20' : '';

                                        return (
                                            <div 
                                                key={slot.id} 
                                                id={`slot-${dateKey}-${slot.id}`}
                                                className={`h-8 border-b border-slate-100 last:border-b-0 px-0.5 py-0.5 relative ${bgStyle} ${zIndexClass} ${highlightClass} cursor-pointer hover:brightness-95 transition-all`}
                                                title={`${slot.start}-${slot.end} ${slot.content} ${slot.details || ''}`}
                                                onClick={() => onSlotClick(slot, rawSlots, dateKey)}
                                            >
                                                {/* Time Label - ALWAYS visible */}
                                                <div className="text-[7px] text-slate-400 leading-none absolute top-0.5 left-0.5 select-none scale-90 origin-top-left z-20 pointer-events-none">
                                                    {slot.start}
                                                </div>

                                                {/* Centered Text Overlay */}
                                                {!isContinuation && slot.content && (
                                                    <div 
                                                        className="absolute left-0 right-0 top-0 flex items-center justify-center pointer-events-none px-0.5"
                                                        style={{ height: `${span * 2}rem` }} // Reduced from 4rem to 2rem per slot (h-8)
                                                    >
                                                        <span className={`font-bold text-[10px] truncate w-full text-center ${priorityConfig?.text || 'text-slate-700'}`}>
                                                            {slot.content}
                                                        </span>
                                                    </div>
                                                )}
                                                
                                            </div>
                                        )
                                    })
                                ) : (
                                    <div className="h-full flex items-center justify-center py-10 opacity-50">
                                       <span className="text-[10px] text-slate-300 select-none">无数据</span>
                                    </div>
                                )}
                            </div>
                        );
                    })}
                </div>
            </div>
        </div>
      );
  };

  return viewMode === 'week' ? renderWeekView() : renderMonthView();
};

export default HistoryViews;