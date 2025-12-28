import React, { useState, useMemo } from 'react';
import { 
  BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer 
} from 'recharts';
import { Filter, PieChart, TrendingUp, BarChart3, CheckSquare } from 'lucide-react';
import { TimeSlot } from '../types';
import { PRIORITIES, PIE_COLORS } from '../constants';

interface StatsViewProps {
  historyData: Record<string, TimeSlot[]>;
}

const UNREGISTERED_NAME = '未登记';
const UNREGISTERED_COLOR = '#f1f5f9'; // slate-100
const UNREGISTERED_STROKE = '#cbd5e1'; // slate-300

const StatsView: React.FC<StatsViewProps> = ({ historyData }) => {
  // Default to last 7 days
  const [startDate, setStartDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() - 6);
    return d.toISOString().split('T')[0];
  });
  const [endDate, setEndDate] = useState(() => new Date().toISOString().split('T')[0]);
  
  // State for Line Chart task filtering
  const [selectedTasks, setSelectedTasks] = useState<string[]>([]);

  // Helper: Calculate duration in minutes from "HH:MM" - "HH:MM"
  const getDuration = (start: string, end: string) => {
    const [h1, m1] = start.split(':').map(Number);
    const [h2, m2] = end.split(':').map(Number);
    let startMins = h1 * 60 + m1;
    let endMins = h2 * 60 + m2;
    if (endMins < startMins) endMins += 24 * 60; // Handle day crossing
    return endMins - startMins;
  };

  // 1. Process Data within Range
  const { chartData, allTaskNames } = useMemo(() => {
    const data: any[] = [];
    const taskSet = new Set<string>();

    const start = new Date(startDate);
    const end = new Date(endDate);
    
    // Iterate through each day in range
    for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
      const dateKey = d.toISOString().split('T')[0];
      const slots = historyData[dateKey] || [];
      
      const dayStats: any = { 
        date: dateKey,
        totalMinutes: 0 
      };

      // Initialize priorities
      Object.keys(PRIORITIES).forEach(pid => {
          dayStats[pid] = 0;
      });

      slots.forEach(slot => {
        if (slot.content) {
          const mins = getDuration(slot.start, slot.end);
          
          // Task Stats
          dayStats[slot.content] = (dayStats[slot.content] || 0) + mins;
          taskSet.add(slot.content);

          // Priority Stats
          if (slot.priority) {
            dayStats[slot.priority] = (dayStats[slot.priority] || 0) + mins;
          }

          dayStats.totalMinutes += mins;
        }
      });

      // Calculate Unregistered Time
      const unregistered = Math.max(0, 1440 - dayStats.totalMinutes);
      dayStats[UNREGISTERED_NAME] = unregistered;

      data.push(dayStats);
    }

    return { chartData: data, allTaskNames: Array.from(taskSet) };
  }, [startDate, endDate, historyData]);

  // Initial selection for line chart (select top 3 tasks by default if empty)
  React.useEffect(() => {
    if (selectedTasks.length === 0 && allTaskNames.length > 0) {
      setSelectedTasks(allTaskNames.slice(0, 3));
    }
  }, [allTaskNames]);

  const toggleTaskSelection = (taskName: string) => {
    if (selectedTasks.includes(taskName)) {
      setSelectedTasks(prev => prev.filter(t => t !== taskName));
    } else {
      setSelectedTasks(prev => [...prev, taskName]);
    }
  };

  // Custom Tooltip for Charts
  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      // Reverse payload to match stack visual order usually (top to bottom)
      const reversedPayload = [...payload].reverse();
      
      return (
        <div className="bg-white p-3 border border-slate-200 shadow-lg rounded-lg text-xs z-50">
          <p className="font-bold text-slate-700 mb-2">{label}</p>
          {reversedPayload.map((entry: any, index: number) => {
            if (entry.value === 0) return null;
            const isUnregistered = entry.name === UNREGISTERED_NAME;
            return (
                <div key={index} className="flex items-center gap-2 mb-1">
                <div 
                    className={`w-2 h-2 rounded-full ${isUnregistered ? 'border border-slate-300' : ''}`} 
                    style={{ backgroundColor: entry.color || entry.fill }} 
                />
                <span className={isUnregistered ? 'text-slate-400 italic' : 'text-slate-600'}>
                    {entry.name}:
                </span>
                <span className={`font-mono font-bold ${isUnregistered ? 'text-slate-400' : ''}`}>
                    {(entry.value / 60).toFixed(1)}h 
                </span>
                </div>
            );
          })}
        </div>
      );
    }
    return null;
  };

  return (
    <div className="space-y-6">
      {/* Controls - Removed sticky positioning */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-4">
         <div className="flex flex-col sm:flex-row items-center gap-4 justify-between">
            <div className="flex items-center gap-2 text-slate-700 font-bold">
                <Filter className="w-5 h-5 text-indigo-600" />
                <span>统计范围</span>
            </div>
            <div className="flex items-center gap-2 w-full sm:w-auto">
                <input 
                    type="date" 
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="border border-slate-300 rounded-lg px-2 py-1 text-sm outline-none focus:border-indigo-500"
                />
                <span className="text-slate-400">-</span>
                <input 
                    type="date" 
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    className="border border-slate-300 rounded-lg px-2 py-1 text-sm outline-none focus:border-indigo-500"
                />
            </div>
         </div>
      </div>

      {/* Chart 1: Task Composition (Stacked Bar) */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-4">
        <div className="flex items-center gap-2 mb-4 border-b border-slate-100 pb-2">
            <BarChart3 className="w-5 h-5 text-indigo-600" />
            <h3 className="font-bold text-slate-800">每日事项耗时分布</h3>
        </div>
        <div className="h-72 w-full text-xs">
            <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                    <XAxis 
                        dataKey="date" 
                        tickFormatter={(val) => val.slice(5)} 
                        tick={{ fill: '#64748b', fontSize: 10 }}
                    />
                    <YAxis 
                        tickFormatter={(val) => `${(val/60).toFixed(0)}h`}
                        tick={{ fill: '#64748b', fontSize: 10 }}
                        domain={[0, 1440]}
                    />
                    <Tooltip content={<CustomTooltip />} />
                    <Legend />
                    {allTaskNames.map((task, index) => (
                        <Bar 
                            key={task} 
                            dataKey={task} 
                            stackId="a" 
                            fill={PIE_COLORS[index % PIE_COLORS.length]} 
                            name={task}
                        />
                    ))}
                    {/* Unregistered Bar - Always at top of stack */}
                    <Bar 
                        dataKey={UNREGISTERED_NAME} 
                        stackId="a" 
                        fill={UNREGISTERED_COLOR} 
                        stroke={UNREGISTERED_STROKE}
                        name={UNREGISTERED_NAME}
                    />
                </BarChart>
            </ResponsiveContainer>
        </div>
      </div>

      {/* Chart 2: Task Trends (Line Chart) */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-4">
        <div className="flex items-center gap-2 mb-4 border-b border-slate-100 pb-2">
            <TrendingUp className="w-5 h-5 text-indigo-600" />
            <h3 className="font-bold text-slate-800">事项用时趋势</h3>
        </div>
        
        {/* Task Selector */}
        <div className="mb-4 flex flex-wrap gap-2 max-h-32 overflow-y-auto">
            {allTaskNames.map((task, index) => (
                <button
                    key={task}
                    onClick={() => toggleTaskSelection(task)}
                    className={`px-2 py-1 rounded-md text-xs font-medium border flex items-center gap-1 transition-all ${
                        selectedTasks.includes(task)
                        ? 'bg-indigo-50 border-indigo-200 text-indigo-700'
                        : 'bg-white border-slate-200 text-slate-500 hover:bg-slate-50'
                    }`}
                >
                    <div 
                        className="w-2 h-2 rounded-full" 
                        style={{ backgroundColor: PIE_COLORS[index % PIE_COLORS.length] }} 
                    />
                    {task}
                    {selectedTasks.includes(task) && <CheckSquare className="w-3 h-3 ml-1" />}
                </button>
            ))}
        </div>

        <div className="h-64 w-full text-xs">
            <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                    <XAxis 
                        dataKey="date" 
                        tickFormatter={(val) => val.slice(5)} 
                        tick={{ fill: '#64748b', fontSize: 10 }}
                    />
                    <YAxis 
                        tickFormatter={(val) => `${(val/60).toFixed(0)}h`}
                        tick={{ fill: '#64748b', fontSize: 10 }}
                    />
                    <Tooltip content={<CustomTooltip />} />
                    <Legend />
                    {selectedTasks.map((task) => {
                        const colorIndex = allTaskNames.indexOf(task);
                        return (
                            <Line 
                                key={task}
                                type="monotone" 
                                dataKey={task} 
                                stroke={PIE_COLORS[colorIndex % PIE_COLORS.length]} 
                                strokeWidth={2}
                                dot={{ r: 3 }}
                                activeDot={{ r: 5 }}
                                name={task}
                            />
                        )
                    })}
                </LineChart>
            </ResponsiveContainer>
        </div>
      </div>

      {/* Chart 3: Quadrant Distribution (Stacked Bar) */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-4">
        <div className="flex items-center gap-2 mb-4 border-b border-slate-100 pb-2">
            <PieChart className="w-5 h-5 text-indigo-600" />
            <h3 className="font-bold text-slate-800">四象限时间分布</h3>
        </div>
        <div className="h-64 w-full text-xs">
            <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                    <XAxis 
                        dataKey="date" 
                        tickFormatter={(val) => val.slice(5)} 
                        tick={{ fill: '#64748b', fontSize: 10 }}
                    />
                    <YAxis 
                        tickFormatter={(val) => `${(val/60).toFixed(0)}h`}
                        tick={{ fill: '#64748b', fontSize: 10 }}
                        domain={[0, 1440]}
                    />
                    <Tooltip content={<CustomTooltip />} />
                    <Legend />
                    {Object.values(PRIORITIES).map((p) => (
                        <Bar 
                            key={p.id} 
                            dataKey={p.id} 
                            stackId="b" 
                            fill={p.hex} 
                            name={p.label}
                        />
                    ))}
                    {/* Unregistered Bar */}
                    <Bar 
                        dataKey={UNREGISTERED_NAME} 
                        stackId="b" 
                        fill={UNREGISTERED_COLOR} 
                        stroke={UNREGISTERED_STROKE}
                        name={UNREGISTERED_NAME}
                    />
                </BarChart>
            </ResponsiveContainer>
        </div>
      </div>

      {/* Reduced bottom spacer */}
      <div className="h-2" />
    </div>
  );
};

export default StatsView;