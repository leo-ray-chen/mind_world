import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Hourglass, ChevronUp, ChevronDown } from 'lucide-react';

interface DashboardProps {
  currentInterval: number;
}

const Dashboard: React.FC<DashboardProps> = ({ currentInterval }) => {
  const [now, setNow] = useState(new Date());
  const [isCollapsed, setIsCollapsed] = useState(false);

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const startOfDay = new Date(now);
  startOfDay.setHours(0, 0, 0, 0);
  const endOfDay = new Date(now);
  endOfDay.setHours(23, 59, 59, 999);

  const totalSeconds = (endOfDay.getTime() - startOfDay.getTime()) / 1000;
  const passedSeconds = (now.getTime() - startOfDay.getTime()) / 1000;
  const percentage = Math.min(100, Math.max(0, (passedSeconds / totalSeconds) * 100));

  const remainingSeconds = totalSeconds - passedSeconds;
  const remainingHours = Math.floor(remainingSeconds / 3600);
  const remainingMinutes = Math.floor((remainingSeconds % 3600) / 60);
  const remainingSecs = Math.floor(remainingSeconds % 60);
  const remainingSlots = Math.floor(remainingSeconds / 60 / currentInterval);

  const currentHour = now.getHours();
  let bgClass = '';

  if (currentHour >= 0 && currentHour < 6) {
    bgClass = 'bg-indigo-900';
  } else if (currentHour >= 6 && currentHour < 12) {
    bgClass = 'bg-teal-500';
  } else if (currentHour >= 12 && currentHour < 18) {
    bgClass = 'bg-orange-500';
  } else {
    bgClass = 'bg-red-500';
  }

  return (
    <div className={`relative overflow-hidden rounded-2xl shadow-lg mb-2 text-white transition-all duration-500 ease-in-out ${bgClass} ${isCollapsed ? 'py-2 px-4' : 'p-4'}`}>
      {/* Decorative background blobs */}
      <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2 pointer-events-none"></div>
      <div className="absolute bottom-0 left-0 w-48 h-48 bg-black/10 rounded-full blur-2xl translate-y-1/2 -translate-x-1/2 pointer-events-none"></div>

      <div className="relative z-10 flex flex-col items-center justify-center text-center">
        
        {/* Toggle Button */}
        <button 
            onClick={() => setIsCollapsed(!isCollapsed)}
            className="absolute right-0 top-0 p-1 text-white/50 hover:text-white transition-colors"
        >
            {isCollapsed ? (
                <div className="flex items-center gap-1 text-[10px] bg-black/20 px-2 py-1 rounded-full">
                    <span>展开</span>
                    <ChevronDown className="w-3 h-3" />
                </div>
            ) : (
                <div className="flex items-center gap-1 text-[10px] bg-black/20 px-2 py-1 rounded-full">
                    <span>回顾</span>
                    <ChevronUp className="w-3 h-3" />
                </div>
            )}
        </button>

        <AnimatePresence mode="wait">
            {!isCollapsed ? (
                <motion.div 
                    key="full"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="w-full flex flex-col items-center"
                >
                    <div className="text-xs font-medium opacity-90 mb-1">今日剩余时间</div>
                    <div className="flex items-baseline justify-center font-bold tracking-tighter mb-2">
                        <span className="text-5xl tabular-nums">
                            {remainingHours.toString().padStart(2, '0')}:{remainingMinutes.toString().padStart(2, '0')}
                        </span>
                        <span className="text-xl opacity-60 ml-1 tabular-nums">
                            :{remainingSecs.toString().padStart(2, '0')}
                        </span>
                    </div>
                    
                    {/* Progress Bar */}
                    <div className="w-full max-w-lg mb-3">
                        <div className="flex justify-between text-[10px] opacity-80 mb-1 font-medium">
                            <span>00:00</span>
                            <span>{percentage.toFixed(1)}% 已过</span>
                            <span>24:00</span>
                        </div>
                        <div className="relative h-2 bg-black/20 rounded-full overflow-hidden backdrop-blur-sm">
                            <motion.div
                            className="absolute top-0 left-0 h-full bg-white/90 rounded-full shadow-[0_0_10px_rgba(255,255,255,0.5)]"
                            initial={{ width: 0 }}
                            animate={{ width: `${percentage}%` }}
                            transition={{ duration: 1, ease: "linear" }}
                            />
                        </div>
                    </div>

                    {/* Remaining Slots Counter - Compact */}
                    <div className="flex items-end justify-center gap-1">
                        <div className="flex items-center gap-1.5 text-2xl font-bold">
                            <Hourglass className="w-5 h-5 opacity-90" />
                            <span className="tabular-nums">{remainingSlots}</span>
                        </div>
                        <div className="text-[10px] opacity-70 mb-1">
                            剩余时间段 (按{currentInterval}分/段)
                        </div>
                    </div>
                </motion.div>
            ) : (
                <motion.div 
                    key="collapsed"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="w-full flex items-center justify-between gap-4"
                >
                    <div className="flex items-center gap-2">
                        <span className="text-xl font-bold tabular-nums">
                            {remainingHours.toString().padStart(2, '0')}:{remainingMinutes.toString().padStart(2, '0')}
                        </span>
                        <span className="text-[10px] opacity-70">剩余时间</span>
                    </div>
                    
                    <div className="flex-1 max-w-[120px] mx-2">
                        <div className="relative h-1.5 bg-black/20 rounded-full overflow-hidden backdrop-blur-sm">
                            <motion.div
                                className="absolute top-0 left-0 h-full bg-white/90 rounded-full"
                                animate={{ width: `${percentage}%` }}
                            />
                        </div>
                    </div>

                    <div className="flex items-center gap-1">
                        <Hourglass className="w-3.5 h-3.5 opacity-90" />
                        <span className="font-bold text-sm tabular-nums">{remainingSlots}</span>
                    </div>
                    
                    {/* Placeholder to balance the absolute toggle button space */}
                    <div className="w-12"></div>
                </motion.div>
            )}
        </AnimatePresence>
      </div>
    </div>
  );
};

export default Dashboard;