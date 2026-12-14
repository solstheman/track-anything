import { describe, expect, it } from 'vitest';
import { generateSampleEntries } from '../src/engine/sampleData';
import { computeTrackerStats } from '../src/engine/stats';
import {
  clearActiveEntries,
  createDefaultState,
  replaceActiveEntries,
  updateActiveTracker,
} from '../src/engine/storage';

function createDeterministicRng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (1664525 * state + 1013904223) >>> 0;
    return state / 0x100000000;
  };
}

describe('sample data generation and replacement', () => {
  it('generates sorted unique timestamps within the last six months', () => {
    const now = new Date(2026, 11, 13, 15, 30, 0).getTime();
    const entries = generateSampleEntries('default', now, 28, createDeterministicRng(42));

    expect(entries.length).toBeGreaterThan(0);
    expect(entries.length).toBeLessThanOrEqual(28);
    expect(entries.every((e) => e.trackerId === 'default')).toBe(true);
    expect(entries.every((e) => e.timestamp <= now)).toBe(true);

    for (let i = 1; i < entries.length; i += 1) {
      expect(entries[i].timestamp).toBeGreaterThan(entries[i - 1].timestamp);
    }

    const stats = computeTrackerStats(entries, now);
    expect(stats.totalCount).toBe(entries.length);
    expect(stats.averageGapMs).not.toBeNull();
    expect(stats.shortestGapMs).not.toBeNull();
    expect(stats.longestGapMs).not.toBeNull();
    expect((stats.longestGapMs ?? 0) > (stats.shortestGapMs ?? 0)).toBe(true);
  });

  it('handles zero, negative, and single-item sample counts', () => {
    const now = new Date(2026, 11, 13, 15, 30, 0).getTime();
    const rng = createDeterministicRng(7);

    expect(generateSampleEntries('default', now, 0, rng)).toEqual([]);
    expect(generateSampleEntries('default', now, -5, rng)).toEqual([]);

    const single = generateSampleEntries('default', now, 1, rng);
    expect(single).toHaveLength(1);
    expect(single[0].timestamp).toBeLessThan(now);
  });

  it('replaces and clears active tracker entries while preserving tracker settings and other trackers', () => {
    let state = updateActiveTracker(createDefaultState(1000), {
      name: 'Migraine',
      accent: 'cobalt',
    });
    state = {
      ...state,
      trackers: [
        ...state.trackers,
        { id: 'other', name: 'Coffee', accent: 'ochre', createdAt: 1000 },
      ],
      entries: [
        { id: 'old-1', trackerId: 'default', timestamp: 5000 },
        { id: 'other-1', trackerId: 'other', timestamp: 6000 },
      ],
    };

    const replaced = replaceActiveEntries(state, [
      { id: 's2', trackerId: 'ignored', timestamp: 9000 },
      { id: 's1', trackerId: 'ignored', timestamp: 7000 },
    ]);

    expect(replaced.trackers[0].name).toBe('Migraine');
    expect(replaced.trackers[0].accent).toBe('cobalt');
    expect(replaced.entries.filter((e) => e.trackerId === 'default').map((e) => e.id)).toEqual([
      's1',
      's2',
    ]);
    expect(replaced.entries.filter((e) => e.trackerId === 'other').map((e) => e.id)).toEqual([
      'other-1',
    ]);

    const cleared = clearActiveEntries(replaced);
    expect(cleared.entries.filter((e) => e.trackerId === 'default')).toEqual([]);
    expect(cleared.entries.filter((e) => e.trackerId === 'other')).toHaveLength(1);
  });
});
