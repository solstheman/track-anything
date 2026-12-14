import type { LogEntry } from '../models/tracker';

export type TimeOfDayBucket = 'Morning' | 'Afternoon' | 'Evening' | 'Night';

export interface MonthlyBucket {
  key: string;
  label: string;
  year: number;
  month: number;
  count: number;
}

export interface RecentEntryStat {
  id: string;
  timestamp: number;
  gapFromPreviousMs: number | null;
}

export interface TrackerStats {
  totalCount: number;
  lastTimestamp: number | null;
  timeSinceLastMs: number | null;
  averageGapMs: number | null;
  recentAverageGapMs: number | null;
  shortestGapMs: number | null;
  longestGapMs: number | null;
  gapCount: number;
  todayCount: number;
  thisWeekCount: number;
  last7DaysCount: number;
  last30DaysCount: number;
  thisMonthCount: number;
  lastMonthCount: number;
  monthlyAverage: number;
  busiestDayOfWeek: { dayIndex: number; label: string; count: number } | null;
  busiestTimeOfDay: { bucket: TimeOfDayBucket; count: number } | null;
  recentMonthlyCounts: MonthlyBucket[];
  recentEntries: RecentEntryStat[];
}

const DAY_MS = 24 * 60 * 60 * 1000;
const DAY_LABELS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'] as const;
const MONTH_SHORT_LABELS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'] as const;
const TIME_BUCKETS: readonly TimeOfDayBucket[] = ['Morning', 'Afternoon', 'Evening', 'Night'];

function getTimeOfDayBucket(hour: number): TimeOfDayBucket {
  if (hour >= 5 && hour < 12) return 'Morning';
  if (hour >= 12 && hour < 17) return 'Afternoon';
  if (hour >= 17 && hour < 21) return 'Evening';
  return 'Night';
}

function getMonthKey(year: number, month: number): string {
  return `${year}-${String(month + 1).padStart(2, '0')}`;
}

function buildRecentMonths(nowDate: Date, count: number): MonthlyBucket[] {
  const buckets: MonthlyBucket[] = [];
  const baseYear = nowDate.getFullYear();
  const baseMonth = nowDate.getMonth();

  for (let offset = count - 1; offset >= 0; offset -= 1) {
    const d = new Date(baseYear, baseMonth - offset, 1);
    const year = d.getFullYear();
    const month = d.getMonth();
    buckets.push({
      key: getMonthKey(year, month),
      label: MONTH_SHORT_LABELS[month],
      year,
      month,
      count: 0,
    });
  }

  return buckets;
}

export function computeTrackerStats(entries: readonly LogEntry[], now: number): TrackerStats {
  const sorted = entries
    .filter((entry) => Number.isFinite(entry.timestamp))
    .slice()
    .sort((a, b) => a.timestamp - b.timestamp);

  const nowDate = new Date(now);
  const nowYear = nowDate.getFullYear();
  const nowMonth = nowDate.getMonth();
  const prevMonthDate = new Date(nowYear, nowMonth - 1, 1);
  const prevMonthYear = prevMonthDate.getFullYear();
  const prevMonth = prevMonthDate.getMonth();

  const startOfToday = new Date(nowYear, nowMonth, nowDate.getDate()).getTime();
  const startOfWeek = new Date(nowYear, nowMonth, nowDate.getDate() - nowDate.getDay()).getTime();
  const cutoff7Days = now - 7 * DAY_MS;
  const cutoff30Days = now - 30 * DAY_MS;

  const recentMonthlyCounts = buildRecentMonths(nowDate, 6);
  const recentMonthIndex = new Map<string, MonthlyBucket>();
  for (const bucket of recentMonthlyCounts) {
    recentMonthIndex.set(bucket.key, bucket);
  }

  if (sorted.length === 0) {
    return {
      totalCount: 0,
      lastTimestamp: null,
      timeSinceLastMs: null,
      averageGapMs: null,
      recentAverageGapMs: null,
      shortestGapMs: null,
      longestGapMs: null,
      gapCount: 0,
      todayCount: 0,
      thisWeekCount: 0,
      last7DaysCount: 0,
      last30DaysCount: 0,
      thisMonthCount: 0,
      lastMonthCount: 0,
      monthlyAverage: 0,
      busiestDayOfWeek: null,
      busiestTimeOfDay: null,
      recentMonthlyCounts,
      recentEntries: [],
    };
  }

  const gaps: number[] = [];
  let shortestGapMs: number | null = null;
  let longestGapMs: number | null = null;
  let gapSum = 0;

  let todayCount = 0;
  let thisWeekCount = 0;
  let last7DaysCount = 0;
  let last30DaysCount = 0;
  let thisMonthCount = 0;
  let lastMonthCount = 0;

  const weekdayCounts = [0, 0, 0, 0, 0, 0, 0];
  const timeBucketCounts: Record<TimeOfDayBucket, number> = {
    Morning: 0,
    Afternoon: 0,
    Evening: 0,
    Night: 0,
  };

  for (let i = 0; i < sorted.length; i += 1) {
    const ts = sorted[i].timestamp;

    if (i > 0) {
      const gap = Math.max(0, ts - sorted[i - 1].timestamp);
      gaps.push(gap);
      gapSum += gap;
      if (shortestGapMs === null || gap < shortestGapMs) {
        shortestGapMs = gap;
      }
      if (longestGapMs === null || gap > longestGapMs) {
        longestGapMs = gap;
      }
    }

    if (ts >= startOfToday && ts <= now) {
      todayCount += 1;
    }
    if (ts >= startOfWeek && ts <= now) {
      thisWeekCount += 1;
    }
    if (ts >= cutoff7Days && ts <= now) {
      last7DaysCount += 1;
    }
    if (ts >= cutoff30Days && ts <= now) {
      last30DaysCount += 1;
    }

    const d = new Date(ts);
    const y = d.getFullYear();
    const m = d.getMonth();

    if (y === nowYear && m === nowMonth) {
      thisMonthCount += 1;
    } else if (y === prevMonthYear && m === prevMonth) {
      lastMonthCount += 1;
    }

    const monthBucket = recentMonthIndex.get(getMonthKey(y, m));
    if (monthBucket) {
      monthBucket.count += 1;
    }

    weekdayCounts[d.getDay()] += 1;
    timeBucketCounts[getTimeOfDayBucket(d.getHours())] += 1;
  }

  const lastTimestamp = sorted[sorted.length - 1].timestamp;
  const timeSinceLastMs = Math.max(0, now - lastTimestamp);

  const averageGapMs = gaps.length > 0 ? gapSum / gaps.length : null;
  let recentAverageGapMs: number | null = null;
  if (gaps.length > 0) {
    const recentSlice = gaps.slice(-5);
    const recentSum = recentSlice.reduce((acc, g) => acc + g, 0);
    recentAverageGapMs = recentSum / recentSlice.length;
  }

  const firstDate = new Date(sorted[0].timestamp);
  const spannedMonths = Math.max(
    1,
    (nowYear - firstDate.getFullYear()) * 12 + (nowMonth - firstDate.getMonth()) + 1
  );
  const monthlyAverage = sorted.length / spannedMonths;

  let topDayIndex = 0;
  for (let i = 1; i < weekdayCounts.length; i += 1) {
    if (weekdayCounts[i] > weekdayCounts[topDayIndex]) {
      topDayIndex = i;
    }
  }

  let topTimeBucket: TimeOfDayBucket = TIME_BUCKETS[0];
  for (let i = 1; i < TIME_BUCKETS.length; i += 1) {
    const candidate = TIME_BUCKETS[i];
    if (timeBucketCounts[candidate] > timeBucketCounts[topTimeBucket]) {
      topTimeBucket = candidate;
    }
  }

  const recentEntries: RecentEntryStat[] = [];
  const startIdx = Math.max(0, sorted.length - 12);
  for (let i = sorted.length - 1; i >= startIdx; i -= 1) {
    const entry = sorted[i];
    const prev = i > 0 ? sorted[i - 1] : null;
    recentEntries.push({
      id: entry.id,
      timestamp: entry.timestamp,
      gapFromPreviousMs: prev ? Math.max(0, entry.timestamp - prev.timestamp) : null,
    });
  }

  return {
    totalCount: sorted.length,
    lastTimestamp,
    timeSinceLastMs,
    averageGapMs,
    recentAverageGapMs,
    shortestGapMs,
    longestGapMs,
    gapCount: gaps.length,
    todayCount,
    thisWeekCount,
    last7DaysCount,
    last30DaysCount,
    thisMonthCount,
    lastMonthCount,
    monthlyAverage,
    busiestDayOfWeek: {
      dayIndex: topDayIndex,
      label: DAY_LABELS[topDayIndex],
      count: weekdayCounts[topDayIndex],
    },
    busiestTimeOfDay: {
      bucket: topTimeBucket,
      count: timeBucketCounts[topTimeBucket],
    },
    recentMonthlyCounts,
    recentEntries,
  };
}
