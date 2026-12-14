import { describe, expect, it } from 'vitest';
import {
  formatElapsed,
  formatGap,
  formatMonthlyAverage,
  formatTimestampLabel,
} from '../src/engine/format';

const SEC = 1000;
const MIN = 60 * SEC;
const HOUR = 60 * MIN;
const DAY = 24 * HOUR;

describe('formatting helpers', () => {
  it('formats elapsed durations across seconds, minutes, hours, and days', () => {
    expect(formatElapsed(null)).toBe('—');
    expect(formatElapsed(NaN)).toBe('—');
    expect(formatElapsed(-500)).toBe('0s');
    expect(formatElapsed(14 * SEC)).toBe('14s');
    expect(formatElapsed(4 * MIN + 9 * SEC)).toBe('4m 9s');
    expect(formatElapsed(3 * HOUR)).toBe('3h');
    expect(formatElapsed(3 * HOUR + 12 * MIN)).toBe('3h 12m');
    expect(formatElapsed(5 * DAY + 7 * HOUR)).toBe('5d 7h');
    expect(formatElapsed(120 * DAY + 9 * HOUR)).toBe('120d');
  });

  it('formats gap durations cleanly across scales', () => {
    expect(formatGap(null)).toBe('—');
    expect(formatGap(42 * SEC)).toBe('42s');
    expect(formatGap(5 * MIN + 15 * SEC)).toBe('5m 15s');
    expect(formatGap(22 * MIN + 20 * SEC)).toBe('22m');
    expect(formatGap(14 * HOUR + 30 * MIN)).toBe('14h 30m');
    expect(formatGap(4 * DAY + 6 * HOUR)).toBe('4d 6h');
    expect(formatGap(105 * DAY + 10 * HOUR)).toBe('105d');
  });

  it('formats monthly averages with clean decimal trimming', () => {
    expect(formatMonthlyAverage(0)).toBe('0');
    expect(formatMonthlyAverage(-2)).toBe('0');
    expect(formatMonthlyAverage(4)).toBe('4');
    expect(formatMonthlyAverage(4.04)).toBe('4');
    expect(formatMonthlyAverage(4.26)).toBe('4.3');
  });

  it('formats relative labels for today, yesterday, same year, and prior year', () => {
    const now = new Date(2026, 11, 13, 15, 0, 0).getTime();
    const today = new Date(2026, 11, 13, 9, 15, 0).getTime();
    const yesterday = new Date(2026, 11, 12, 20, 45, 0).getTime();
    const earlierSameYear = new Date(2026, 9, 5, 8, 0, 0).getTime();
    const lastYear = new Date(2025, 11, 25, 14, 0, 0).getTime();

    expect(formatTimestampLabel(today, now)).toMatch(/^Today, /);
    expect(formatTimestampLabel(yesterday, now)).toMatch(/^Yesterday, /);
    expect(formatTimestampLabel(earlierSameYear, now)).toContain('Oct');
    expect(formatTimestampLabel(earlierSameYear, now)).not.toContain('2026');
    expect(formatTimestampLabel(lastYear, now)).toContain('2025');
  });
});
