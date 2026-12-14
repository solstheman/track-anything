import { describe, expect, it } from 'vitest';
import {
  STORAGE_KEY,
  createDefaultState,
  getRemainingCooldownMs,
  loadStore,
  normalizeStoreState,
  recordTap,
  saveStore,
  updateActiveTracker,
  updateSettings,
} from '../src/engine/storage';
import { DEFAULT_COOLDOWN_MS, DEFAULT_TRACKER_NAME } from '../src/models/tracker';

describe('storage and tap cooldown engine', () => {
  it('records a tap and enforces cooldown until exact cooldown boundary', () => {
    const initial = createDefaultState(1000);

    const first = recordTap(initial, 5000, 'tap-1');
    expect(first.recorded).toBe(true);
    expect(first.entry?.id).toBe('tap-1');
    expect(first.nextState.entries).toHaveLength(1);
    expect(first.remainingCooldownMs).toBe(DEFAULT_COOLDOWN_MS);

    const blocked = recordTap(first.nextState, 5000 + DEFAULT_COOLDOWN_MS - 1, 'tap-2');
    expect(blocked.recorded).toBe(false);
    expect(blocked.entry).toBeNull();
    expect(blocked.remainingCooldownMs).toBe(1);
    expect(blocked.nextState.entries).toHaveLength(1);

    const allowed = recordTap(first.nextState, 5000 + DEFAULT_COOLDOWN_MS, 'tap-3');
    expect(allowed.recorded).toBe(true);
    expect(allowed.nextState.entries).toHaveLength(2);
  });

  it('does not lock out taps if system clock moves backwards', () => {
    const initial = createDefaultState(1000);
    const first = recordTap(initial, 10000, 'tap-1');

    expect(getRemainingCooldownMs(first.nextState, 9000)).toBe(0);
    const second = recordTap(first.nextState, 9000, 'tap-2');
    expect(second.recorded).toBe(true);
    expect(second.nextState.entries).toHaveLength(2);
  });

  it('allows immediate consecutive taps when cooldown is set to zero', () => {
    const state = updateSettings(createDefaultState(1000), { cooldownMs: 0 });
    const first = recordTap(state, 5000, 't1');
    const second = recordTap(first.nextState, 5000, 't2');

    expect(first.recorded).toBe(true);
    expect(second.recorded).toBe(true);
    expect(second.nextState.entries).toHaveLength(2);
  });

  it('updates tracker name and accent while enforcing fallback and length limits', () => {
    const initial = createDefaultState(1000);
    const renamed = updateActiveTracker(initial, { name: '  Migraine  ', accent: 'cobalt' });
    expect(renamed.trackers[0].name).toBe('Migraine');
    expect(renamed.trackers[0].accent).toBe('cobalt');

    const cleared = updateActiveTracker(renamed, { name: '   ' });
    expect(cleared.trackers[0].name).toBe(DEFAULT_TRACKER_NAME);

    const longName = updateActiveTracker(renamed, { name: 'a'.repeat(80) });
    expect(longName.trackers[0].name).toHaveLength(48);
  });

  it('clamps out-of-range cooldown values in updateSettings', () => {
    const initial = createDefaultState(1000);
    expect(updateSettings(initial, { cooldownMs: -500 }).settings.cooldownMs).toBe(0);
    expect(updateSettings(initial, { cooldownMs: 999999 }).settings.cooldownMs).toBe(60000);
  });

  it('normalizes malformed persisted data safely and round-trips through storage', () => {
    const backing = new Map<string, string>();
    const mockStorage = {
      getItem: (key: string) => backing.get(key) ?? null,
      setItem: (key: string, value: string) => {
        backing.set(key, value);
      },
    };

    const state = recordTap(createDefaultState(1000), 2500, 'e1').nextState;
    saveStore(state, mockStorage);
    const loaded = loadStore(mockStorage);
    expect(loaded.entries).toHaveLength(1);
    expect(loaded.entries[0].id).toBe('e1');

    backing.set(STORAGE_KEY, '{broken json');
    expect(loadStore(mockStorage).entries).toEqual([]);

    const normalized = normalizeStoreState({
      trackers: [{ id: 't1', name: 'Headache', accent: 'invalid-color', createdAt: 100 }],
      activeTrackerId: 'missing',
      entries: [
        { id: 'dup', trackerId: 't1', timestamp: 200 },
        { id: 'dup', trackerId: 't1', timestamp: 300 },
        { id: 'bad', trackerId: 't1', timestamp: 'nope' },
      ],
      settings: { cooldownMs: 3000 },
    });

    expect(normalized.activeTrackerId).toBe('t1');
    expect(normalized.trackers[0].accent).toBe('vermilion');
    expect(normalized.entries).toHaveLength(1);
    expect(normalized.entries[0].timestamp).toBe(200);
    expect(normalized.settings.cooldownMs).toBe(3000);
  });
});
