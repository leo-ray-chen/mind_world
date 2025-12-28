import { TimeSlot } from './types';

export const generateTimeSlots = (intervalMinutes: number): TimeSlot[] => {
  const safeInterval = Math.max(1, intervalMinutes || 30);
  const slots: TimeSlot[] = [];
  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0);
  const endOfDay = new Date();
  endOfDay.setHours(23, 59, 59, 999);
  let currentTime = new Date(startOfDay);

  while (currentTime <= endOfDay) {
    let nextTime = new Date(currentTime.getTime() + safeInterval * 60000);
    // Handle day overflow for the last slot
    if (nextTime.getDate() !== currentTime.getDate()) {
      nextTime = new Date(startOfDay);
      nextTime.setDate(nextTime.getDate() + 1);
    }
    
    const formatTime = (date: Date) =>
      date.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });

    slots.push({
      id: crypto.randomUUID(),
      start: formatTime(currentTime),
      end: formatTime(nextTime),
      content: '',
      details: '',
      priority: null,
    });

    currentTime = nextTime;
    // Break if we hit the next day's 00:00
    if (
      currentTime.getHours() === 0 &&
      currentTime.getMinutes() === 0 &&
      currentTime.getDate() !== startOfDay.getDate()
    ) {
      break;
    }
  }
  return slots;
};

// Helper to lookup active task for a specific ISO timestamp
export const getTaskForTime = (isoString: string, historyData: Record<string, TimeSlot[]>): string | null => {
    const d = new Date(isoString);
    const dateKey = d.toISOString().split('T')[0];
    const slots = historyData[dateKey];
    
    if (!slots) return null;

    const timeVal = d.getHours() * 60 + d.getMinutes();

    // Iterate slots to find the one covering this time
    // Note: If timestamp is exact start time of a slot, it belongs to that slot.
    // Edge case: If exact boundary, typically belongs to the slot starting.
    // However, user prompt says: "Tiny probability... intersection point... use previous time period".
    // Let's stick to standard range check: start <= t < end. 
    // If t is exactly on boundary, it usually falls into the NEXT slot in standard logic, 
    // but prompts wants PREVIOUS. So check: start < t <= end.

    for (const slot of slots) {
        const [h1, m1] = slot.start.split(':').map(Number);
        const [h2, m2] = slot.end.split(':').map(Number);
        
        let startMins = h1 * 60 + m1;
        let endMins = h2 * 60 + m2;
        if (endMins === 0) endMins = 24 * 60; // Handle 00:00 end

        // Modified check for "Previous slot at boundary" preference: start < time <= end
        // Standard slot logic is usually start <= time < end. 
        // Let's try strict inclusion of End for boundary cases.
        if (timeVal > startMins && timeVal <= endMins) {
            return slot.content || null;
        }
        // Handle the very first minute of the slot specifically if needed, 
        // but generally creation time happens *during* the slot.
        if (timeVal === startMins && timeVal === 0) {
             // 00:00 exactly -> First slot
             return slot.content || null;
        }
    }
    
    // Fallback: Check standard inclusion if above didn't catch 
    for (const slot of slots) {
        const [h1, m1] = slot.start.split(':').map(Number);
        const [h2, m2] = slot.end.split(':').map(Number);
        let startMins = h1 * 60 + m1;
        let endMins = h2 * 60 + m2;
        if(endMins === 0) endMins = 24*60;

        if (timeVal >= startMins && timeVal < endMins) {
            return slot.content || null;
        }
    }

    return null;
};
