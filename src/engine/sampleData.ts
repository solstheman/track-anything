import type { LogEntry } from '../models/tracker';

const HOUR_MS = 60 * 60 * 1000;
const DAY_MS = 24 * HOUR_MS;

export function generateSampleEntries(
  trackerId: string,
  now: number = Date.now(),
  count: number = 28,
  rng: () => number = Math.random
): LogEntry[] {
  const safeCount = Math.max(0, Math.floor(count));
  if (safeCount === 0) {
    return [];
  }

  const timestamps: number[] = [];
  let cursor = now - Math.round((2 + rng() * 16) * HOUR_MS);

  for (let i = 0; i < safeCount; i += 1) {
    timestamps.push(cursor);
    const roll = rng();
    let gapHours: number;
    if (roll < 0.18) {
      gapHours = 12 + rng() * 24;
    } else if (roll < 0.72) {
      gapHours = 48 + rng() * 120;
    } else {
      gapHours = 168 + rng() * 168;
    }
    cursor -= Math.round(gapHours * HOUR_MS);
  }

  const sixMonthsAgo = now - 175 * DAY_MS;
  const clamped = timestamps
    .map((ts) => Math.max(sixMonthsAgo, Math.min(now - 60_000, ts)))
    .sort((a, b) => a - b);

  for (let i = 1; i < clamped.length; i += 1) {
    if (clamped[i] <= clamped[i - 1]) {
      clamped[i] = clamped[i - 1] + 60_000;
    }
  }

  return clamped
    .filter((ts) => ts <= now)
    .map((timestamp, index) => ({
      id: `sample_${index + 1}_${timestamp}`,
      trackerId,
      timestamp,
    }));
}
