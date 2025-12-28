import { AlertCircle, Zap, Star, Coffee } from 'lucide-react';
import { PriorityConfig, PriorityId, Tag } from './types';

export const PRIORITIES: Record<string, PriorityConfig> = {
  [PriorityId.UrgentImportant]: {
    id: PriorityId.UrgentImportant,
    label: '紧急重要',
    color: 'bg-red-500',
    hex: '#ef4444',
    text: 'text-red-600',
    bgSoft: 'bg-red-50',
    border: 'border-red-200',
    icon: AlertCircle,
    desc: '立刻做',
  },
  [PriorityId.UrgentUnimportant]: {
    id: PriorityId.UrgentUnimportant,
    label: '紧急不重要',
    color: 'bg-orange-400',
    hex: '#fb923c',
    text: 'text-orange-600',
    bgSoft: 'bg-orange-50',
    border: 'border-orange-200',
    icon: Zap,
    desc: '委托/速决',
  },
  [PriorityId.ImportantNotUrgent]: {
    id: PriorityId.ImportantNotUrgent,
    label: '重要不紧急',
    color: 'bg-blue-500',
    hex: '#3b82f6',
    text: 'text-blue-600',
    bgSoft: 'bg-blue-50',
    border: 'border-blue-200',
    icon: Star,
    desc: '计划做 (核心)',
  },
  [PriorityId.UnimportantNotUrgent]: {
    id: PriorityId.UnimportantNotUrgent,
    label: '不紧急不重要',
    color: 'bg-slate-400',
    hex: '#94a3b8',
    text: 'text-slate-500',
    bgSoft: 'bg-slate-100',
    border: 'border-slate-200',
    icon: Coffee,
    desc: '尽量少做',
  },
};

export const PIE_COLORS = [
  '#10b981', // Emerald
  '#3b82f6', // Blue
  '#f59e0b', // Amber
  '#8b5cf6', // Violet
  '#ec4899', // Pink
  '#6366f1', // Indigo
  '#14b8a6', // Teal
  '#f43f5e', // Rose
];

export const DEFAULT_TAGS: Tag[] = [
  { name: '学习', priority: PriorityId.ImportantNotUrgent },
  { name: '工作', priority: PriorityId.UrgentImportant },
  { name: '吃饭', priority: PriorityId.UrgentUnimportant },
  { name: '睡觉', priority: PriorityId.UrgentImportant },
  { name: '冥想', priority: PriorityId.ImportantNotUrgent },
  { name: '刷剧', priority: PriorityId.UnimportantNotUrgent },
];