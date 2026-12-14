const MINUTE_SEC = 60;
const HOUR_SEC = 3600;
const DAY_SEC = 86400;

export function formatElapsed(ms: number | null): string {
  if (ms === null || !Number.isFinite(ms)) {
    return '—';
  }
  const totalSeconds = Math.max(0, Math.floor(ms / 1000));
  if (totalSeconds < MINUTE_SEC) {
    return `${totalSeconds}s`;
  }
  if (totalSeconds < HOUR_SEC) {
    const minutes = Math.floor(totalSeconds / MINUTE_SEC);
    const seconds = totalSeconds % MINUTE_SEC;
    return `${minutes}m ${seconds}s`;
  }
  if (totalSeconds < DAY_SEC) {
    const hours = Math.floor(totalSeconds / HOUR_SEC);
    const minutes = Math.floor((totalSeconds % HOUR_SEC) / MINUTE_SEC);
    return minutes > 0 ? `${hours}h ${minutes}m` : `${hours}h`;
  }
  const days = Math.floor(totalSeconds / DAY_SEC);
  const hours = Math.floor((totalSeconds % DAY_SEC) / HOUR_SEC);
  if (days >= 100) {
    return `${days}d`;
  }
  return hours > 0 ? `${days}d ${hours}h` : `${days}d`;
}

export function formatGap(ms: number | null): string {
  if (ms === null || !Number.isFinite(ms)) {
    return '—';
  }
  const totalSeconds = Math.max(0, Math.round(ms / 1000));
  if (totalSeconds < MINUTE_SEC) {
    return `${totalSeconds}s`;
  }
  if (totalSeconds < 10 * MINUTE_SEC) {
    const minutes = Math.floor(totalSeconds / MINUTE_SEC);
    const seconds = totalSeconds % MINUTE_SEC;
    return seconds > 0 ? `${minutes}m ${seconds}s` : `${minutes}m`;
  }
  if (totalSeconds < HOUR_SEC) {
    const minutes = Math.round(totalSeconds / MINUTE_SEC);
    return `${minutes}m`;
  }
  if (totalSeconds < DAY_SEC) {
    const hours = Math.floor(totalSeconds / HOUR_SEC);
    const minutes = Math.floor((totalSeconds % HOUR_SEC) / MINUTE_SEC);
    return minutes > 0 ? `${hours}h ${minutes}m` : `${hours}h`;
  }
  const days = Math.floor(totalSeconds / DAY_SEC);
  const hours = Math.floor((totalSeconds % DAY_SEC) / HOUR_SEC);
  if (days >= 100) {
    return `${days}d`;
  }
  return hours > 0 ? `${days}d ${hours}h` : `${days}d`;
}

export function formatMonthlyAverage(value: number): string {
  if (!Number.isFinite(value) || value <= 0) {
    return '0';
  }
  const rounded = Math.round(value * 10) / 10;
  return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1);
}

export function formatTimestampLabel(timestamp: number, now: number): string {
  const date = new Date(timestamp);
  const nowDate = new Date(now);
  const timeStr = date.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });

  const startOfToday = new Date(nowDate.getFullYear(), nowDate.getMonth(), nowDate.getDate()).getTime();
  const startOfYesterday = new Date(nowDate.getFullYear(), nowDate.getMonth(), nowDate.getDate() - 1).getTime();
  const startOfEntryDay = new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();

  if (startOfEntryDay === startOfToday) {
    return `Today, ${timeStr}`;
  }
  if (startOfEntryDay === startOfYesterday) {
    return `Yesterday, ${timeStr}`;
  }

  const sameYear = date.getFullYear() === nowDate.getFullYear();
  const dateStr = date.toLocaleDateString([], {
    month: 'short',
    day: 'numeric',
    ...(sameYear ? {} : { year: 'numeric' }),
  });

  return `${dateStr}, ${timeStr}`;
}
