import React, { useMemo, useState, useEffect } from 'react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';
import { PieChart as PieChartIcon, CircleDashed, ChevronUp, ChevronDown } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { TimeSlot, PriorityId } from '../types';
import { PRIORITIES, PIE_COLORS } from '../constants';

interface AnalyticsProps {
  slots: TimeSlot[];
  currentInterval: number;
}

interface CustomLabelProps {
  cx: number;
  cy: number;
  midAngle: number;
  innerRadius: number;
  outerRadius: number;
  percent: number;
  name: string;
}

const Analytics: React.FC<AnalyticsProps> = ({ slots, currentInterval }) => {
  const [isExpanded, setIsExpanded] = useState(true);

  // Load persistence
  useEffect(() => {
      const saved = localStorage.getItem('analytics_expanded');
      if (saved !== null) {
          setIsExpanded(saved === 'true');
      }
  }, []);

  const toggleExpanded = () => {
      const newState = !isExpanded;
      setIsExpanded(newState);
      localStorage.setItem('analytics_expanded', String(newState));
  };

  const { taskData, priorityData, hasData } = useMemo(() => {
    const tData: Record<string, number> = {};
    const pData: Record<string, number> = {};
    let filledCount = 0;

    slots.forEach(slot => {
      if (slot.content) {
        filledCount++;
        // Aggregate Tasks
        tData[slot.content] = (tData[slot.content] || 0) + currentInterval;

        // Aggregate Priorities
        if (slot.priority) {
          pData[slot.priority] = (pData[slot.priority] || 0) + currentInterval;
        } else {
          pData['uncategorized'] = (pData['uncategorized'] || 0) + currentInterval;
        }
      }
    });

    const taskArray = Object.entries(tData).map(([name, value]) => ({ name, value }));
    const priorityArray = Object.entries(pData).map(([key, value]) => {
      const config = PRIORITIES[key];
      return {
        name: config ? config.label : '未分类',
        value,
        color: config ? config.hex : '#cbd5e1', // Default gray
      };
    });

    return {
      taskData: taskArray,
      priorityData: priorityArray,
      hasData: filledCount > 0,
    };
  }, [slots, currentInterval]);

  const renderCustomizedLabel = ({ cx, cy, midAngle, innerRadius, outerRadius, percent, name }: CustomLabelProps) => {
    const RADIAN = Math.PI / 180;
    const radius = innerRadius + (outerRadius - innerRadius) * 0.6;
    const x = cx + radius * Math.cos(-midAngle * RADIAN);
    const y = cy + radius * Math.sin(-midAngle * RADIAN);

    if (percent < 0.05) return null;

    return (
      <text
        x={x}
        y={y}
        fill="white"
        textAnchor="middle"
        dominantBaseline="central"
        className="text-[10px] font-bold drop-shadow-md pointer-events-none select-none"
      >
        <tspan x={x} dy="-0.6em">{name}</tspan>
        <tspan x={x} dy="1.2em">{(percent * 100).toFixed(0)}%</tspan>
      </text>
    );
  };

  // Empty State Component
  const EmptyChart = () => (
    <div className="w-full h-full flex flex-col items-center justify-center relative opacity-50">
        <div className="w-24 h-24 rounded-full border-[12px] border-slate-100 box-border flex items-center justify-center">
             <CircleDashed className="w-8 h-8 text-slate-300" />
        </div>
        <span className="absolute text-slate-400 text-xs font-medium mt-16">待登记</span>
    </div>
  );

  return (
    <div className="bg-white rounded-xl shadow-sm border border-slate-200 mt-6 overflow-hidden">
      <button 
        onClick={toggleExpanded}
        className="w-full p-4 flex items-center justify-between bg-slate-50/50 hover:bg-slate-50 transition-colors"
      >
          <div className="flex items-center gap-2 font-bold text-slate-900">
            <PieChartIcon className="w-5 h-5 text-indigo-600" />
            今日时间分配
          </div>
          <div className="text-slate-400">
             {isExpanded ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
          </div>
      </button>

      <AnimatePresence>
        {isExpanded && (
            <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                className="overflow-hidden"
            >
                 <div className="p-4 flex flex-col gap-6">
                    {/* Chart 1: Tasks */}
                    <div className="flex flex-col items-center w-full">
                        <h3 className="text-xs font-medium text-slate-500 mb-2 text-center uppercase tracking-wider">具体事项</h3>
                        <div className="w-full h-56 max-w-xs mx-auto">
                            {hasData ? (
                                <ResponsiveContainer width="100%" height="100%">
                                <PieChart>
                                    <Pie
                                    data={taskData}
                                    cx="50%"
                                    cy="50%"
                                    labelLine={false}
                                    label={renderCustomizedLabel}
                                    outerRadius="90%"
                                    fill="#8884d8"
                                    dataKey="value"
                                    >
                                    {taskData.map((entry, index) => (
                                        <Cell key={`cell-${index}`} fill={PIE_COLORS[index % PIE_COLORS.length]} stroke="white" strokeWidth={2} />
                                    ))}
                                    </Pie>
                                    <Tooltip formatter={(value) => `${value} 分钟`} />
                                </PieChart>
                                </ResponsiveContainer>
                            ) : (
                                <EmptyChart />
                            )}
                        </div>
                    </div>

                    <div className="h-px bg-slate-100 w-full"></div>

                    {/* Chart 2: Priorities */}
                    <div className="flex flex-col items-center w-full">
                        <h3 className="text-xs font-medium text-slate-500 mb-2 text-center uppercase tracking-wider">四象限分类</h3>
                        <div className="w-full h-56 max-w-xs mx-auto">
                            {hasData ? (
                                <ResponsiveContainer width="100%" height="100%">
                                <PieChart>
                                    <Pie
                                    data={priorityData}
                                    cx="50%"
                                    cy="50%"
                                    labelLine={false}
                                    label={renderCustomizedLabel}
                                    outerRadius="90%"
                                    dataKey="value"
                                    >
                                    {priorityData.map((entry, index) => (
                                        <Cell key={`cell-${index}`} fill={entry.color} stroke="white" strokeWidth={2} />
                                    ))}
                                    </Pie>
                                    <Tooltip formatter={(value) => `${value} 分钟`} />
                                </PieChart>
                                </ResponsiveContainer>
                            ) : (
                                <EmptyChart />
                            )}
                        </div>
                    </div>
                 </div>
            </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default Analytics;