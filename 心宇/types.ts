import { LucideIcon } from 'lucide-react';

export enum PriorityId {
  UrgentImportant = 'urgent-important',
  UrgentUnimportant = 'urgent-unimportant',
  ImportantNotUrgent = 'important-not-urgent',
  UnimportantNotUrgent = 'unimportant-not-urgent',
}

export type TextDisplayMode = 'full' | 'truncated';

export interface PriorityConfig {
  id: PriorityId;
  label: string;
  color: string;     // Tailwind class for bg
  hex: string;       // Hex code for charts
  text: string;      // Tailwind class for text color
  bgSoft: string;    // Tailwind class for soft background
  border: string;    // Tailwind class for border
  icon: LucideIcon;
  desc: string;
}

export interface Tag {
  name: string;
  priority: PriorityId;
}

export interface TimeSlot {
  id: string;
  start: string;
  end: string;
  content: string;
  details: string;
  priority: PriorityId | null;
}

export type TemplateData = Record<string, { content: string; details: string; priority: PriorityId }>;

export interface Note {
  id: string;
  title?: string; // Optional title
  content: string;
  createdAt: string;
  isMindNote?: boolean;
  deletedAt?: string; // ISO string if deleted
  isTodo?: boolean; // New: Is this a Todo item?
  todoTime?: string; // New: ISO string for Reminder time
  isDone?: boolean; // New: Is the todo completed?
  // Snapshot of the task this note is linked to (specifically for EditModal creation)
  linkedTaskContext?: {
      dateKey: string;
      start: string;
      end: string;
      duration: string;
      content: string;
      details: string;
      priority: string;
  };
}

export interface AnalyticsDataPoint {
  name: string;
  value: number;
  color?: string;
}

export interface User {
  phone: string;
  name?: string;
  motto?: string;
  avatar?: string; // Base64 string for the image
  password?: string; 
}