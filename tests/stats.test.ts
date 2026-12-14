import { describe, expect, it } from 'vitest';
import { computeTrackerStats } from '../src/engine/stats';
import type { LogEntry } from '../src/models/tracker';

function entry(id: string, timestamp: number, trackerId = 'default'): LogEntry {
  return { id, trackerId, timestamp };
}

const HOUR_MS = 60 * 60 * 1000;
const DAY_MS = 24 * HOUR_MS;

describe('computeTrackerStats', () => {
  it('returns empty stats and six zeroed recent months when there are no entries', () => {
    const now = new Date(2026, 11, 13, 15, 0, 0).getTime();
    const stats = computeTrackerStats([], now);

    expect(stats.totalCount).toBe(0);
    expect(stats.lastTimestamp).toBeNull();
    expect(stats.timeSinceLastMs).toBeNull();
    expect(stats.averageGapMs).toBeNull();
    expect(stats.recentAverageGapMs).toBeNull();
    expect(stats.shortestGapMs).toBeNull();
    expect(stats.longestGapMs).toBeNull();
    expect(stats.gapCount).toBe(0);
    expect(stats.thisMonthCount).toBe(0);
    expect(stats.lastMonthCount).toBe(0);
    expect(stats.monthlyAverage).toBe(0);
    expect(stats.busiestDayOfWeek).toBeNull();
    expect(stats.busiestTimeOfDay).toBeNull();
    expect(stats.recentEntries).toEqual([]);
    expect(stats.recentMonthlyCounts).toHaveLength(6);
    expect(stats.recentMonthlyCounts.map((b) => b.label)).toEqual([
      'Jul',
      'Aug',
      'Sep',
      'Oct',
      'Nov',
      'Dec',
    ]);
    expect(stats.recentMonthlyCounts.every((b) => b.count === 0)).toBe(true);
  });

  it('handles a single entry without producing gap statistics', () => {
    const tapTime = new Date(2026, 11, 13, 10, 0, 0).getTime();
    const now = new Date(2026, 11, 13, 15, 30, 0).getTime();
    const stats = computeTrackerStats([entry('a', tapTime)], now);

    expect(stats.totalCount).toBe(1);
    expect(stats.lastTimestamp).toBe(tapTime);
    expect(stats.timeSinceLastMs).toBe(5.5 * HOUR_MS);
    expect(stats.averageGapMs).toBeNull();
    expect(stats.shortestGapMs).toBeNull();
    expect(stats.longestGapMs).toBeNull();
    expect(stats.todayCount).toBe(1);
    expect(stats.thisMonthCount).toBe(1);
    expect(stats.monthlyAverage).toBe(1);
    expect(stats.busiestTimeOfDay).toEqual({ bucket: 'Morning', count: 1 });
    expect(stats.recentEntries).toEqual([
      { id: 'a', timestamp: tapTime, gapFromPreviousMs: null },
    ]);
  });

  it('sorts unsorted entries and calculates gap metrics accurately', () => {
    const t1 = new Date(2026, 11, 1, 9, 0, 0).getTime();
    const t2 = t1 + 2 * DAY_MS;
    const t3 = t2 + 6 * DAY_MS;
    const t4 = t3 + 1 * DAY_MS;
    const now = t4 + 3 * HOUR_MS;

    const stats = computeTrackerStats(
      [entry('e3', t3), entry('e1', t1), entry('e4', t4), entry('e2', t2)],
      now
    );

    expect(stats.totalCount).toBe(4);
    expect(stats.gapCount).toBe(3);
    expect(stats.shortestGapMs).toBe(1 * DAY_MS);
    expect(stats.longestGapMs).toBe(6 * DAY_MS);
    expect(stats.averageGapMs).toBe(3 * DAY_MS);
    expect(stats.timeSinceLastMs).toBe(3 * HOUR_MS);
    expect(stats.recentEntries.map((r) => r.id)).toEqual(['e4', 'e3', 'e2', 'e1']);
    expect(stats.recentEntries[0].gapFromPreviousMs).toBe(1 * DAY_MS);
    expect(stats.recentEntries[3].gapFromPreviousMs).toBeNull();
  });

  it('computes recentAverageGapMs over the last five gaps when more than five gaps exist', () => {
    const start = new Date(2026, 10, 1, 12, 0, 0).getTime();
    const timestamps = [
      start,
      start + 10 * HOUR_MS,
      start + 11 * HOUR_MS,
      start + 12 * HOUR_MS,
      start + 13 * HOUR_MS,
      start + 14 * HOUR_MS,
      start + 15 * HOUR_MS,
    ];
    const entries = timestamps.map((ts, idx) => entry(`e${idx}`, ts));
    const stats = computeTrackerStats(entries, timestamps[timestamps.length - 1] + HOUR_MS);

    expect(stats.gapCount).toBe(6);
    expect(stats.averageGapMs).toBe((15 * HOUR_MS) / 6);
    expect(stats.recentAverageGapMs).toBe(HOUR_MS);
  });

  it('handles January to previous December rollover for lastMonthCount and monthlyAverage', () => {
    const now = new Date(2026, 0, 20, 12, 0, 0).getTime();
    const entries = [
      entry('nov', new Date(2025, 10, 15, 14, 0, 0).getTime()),
      entry('dec1', new Date(2025, 11, 2, 14, 0, 0).getTime()),
      entry('dec2', new Date(2025, 11, 25, 14, 0, 0).getTime()),
      entry('jan1', new Date(2026, 0, 5, 14, 0, 0).getTime()),
      entry('jan2', new Date(2026, 0, 10, 14, 0, 0).getTime()),
      entry('jan3', new Date(2026, 0, 18, 14, 0, 0).getTime()),
    ];

    const stats = computeTrackerStats(entries, now);

    expect(stats.thisMonthCount).toBe(3);
    expect(stats.lastMonthCount).toBe(2);
    expect(stats.monthlyAverage).toBe(2);
    expect(stats.recentMonthlyCounts.map((b) => `${b.year}-${b.label}:${b.count}`)).toEqual([
      '2025-Aug:0',
      '2025-Sep:0',
      '2025-Oct:0',
      '2025-Nov:1',
      '2025-Dec:2',
      '2026-Jan:3',
    ]);
  });

  it('enforces exact rolling 7-day and 30-day boundaries and clamps future timestamps', () => {
    const now = new Date(2026, 5, 15, 12, 0, 0).getTime();
    const entries = [
      entry('old', now - 30 * DAY_MS - 1),
      entry('d30', now - 30 * DAY_MS),
      entry('d7out', now - 7 * DAY_MS - 1),
      entry('d7in', now - 7 * DAY_MS),
      entry('future', now + 5000),
    ];

    const stats = computeTrackerStats(entries, now);

    expect(stats.last7DaysCount).toBe(1);
    expect(stats.last30DaysCount).toBe(3);
    expect(stats.timeSinceLastMs).toBe(0);
  });

  it('handles duplicate timestamps with zero gap and caps recentEntries at 12', () => {
    const base = new Date(2026, 4, 10, 18, 0, 0).getTime();
    const entries: LogEntry[] = [];
    for (let i = 0; i < 15; i += 1) {
      entries.push(entry(`e${i}`, i === 1 ? base : base + i * HOUR_MS));
    }

    const stats = computeTrackerStats(entries, base + 20 * HOUR_MS);

    expect(stats.shortestGapMs).toBe(0);
    expect(stats.recentEntries).toHaveLength(12);
    expect(stats.recentEntries[0].id).toBe('e14');
    expect(stats.recentEntries[11].id).toBe('e3');
  });
});
