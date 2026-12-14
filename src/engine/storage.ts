import {
  DEFAULT_COOLDOWN_MS,
  DEFAULT_TRACKER_ID,
  DEFAULT_TRACKER_NAME,
  STORE_VERSION,
  isAccentColor,
  type AccentColor,
  type AppSettings,
  type LogEntry,
  type StoreState,
  type Tracker,
} from '../models/tracker';

export const STORAGE_KEY = 'track-anything:store:v1';

export function createId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID()}`;
  }
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
}

export function createDefaultState(now: number = Date.now()): StoreState {
  return {
    version: STORE_VERSION,
    activeTrackerId: DEFAULT_TRACKER_ID,
    trackers: [
      {
        id: DEFAULT_TRACKER_ID,
        name: DEFAULT_TRACKER_NAME,
        accent: 'vermilion',
        createdAt: now,
      },
    ],
    entries: [],
    settings: {
      cooldownMs: DEFAULT_COOLDOWN_MS,
    },
  };
}

export function getActiveTracker(state: StoreState): Tracker {
  const found = state.trackers.find((tracker) => tracker.id === state.activeTrackerId);
  if (found) {
    return found;
  }
  return (
    state.trackers[0] ?? {
      id: DEFAULT_TRACKER_ID,
      name: DEFAULT_TRACKER_NAME,
      accent: 'vermilion',
      createdAt: Date.now(),
    }
  );
}

export function getActiveEntries(state: StoreState): LogEntry[] {
  const activeId = getActiveTracker(state).id;
  return state.entries.filter((entry) => entry.trackerId === activeId);
}

export function getLastEntryTimestamp(state: StoreState): number | null {
  const activeEntries = getActiveEntries(state);
  if (activeEntries.length === 0) {
    return null;
  }
  let maxTs = -Infinity;
  for (const entry of activeEntries) {
    if (entry.timestamp > maxTs) {
      maxTs = entry.timestamp;
    }
  }
  return Number.isFinite(maxTs) ? maxTs : null;
}

export function getRemainingCooldownMs(state: StoreState, now: number): number {
  const cooldownMs = Math.max(0, state.settings.cooldownMs);
  if (cooldownMs === 0) {
    return 0;
  }
  const lastTs = getLastEntryTimestamp(state);
  if (lastTs === null) {
    return 0;
  }
  const elapsed = now - lastTs;
  if (elapsed < 0 || elapsed >= cooldownMs) {
    return 0;
  }
  return cooldownMs - elapsed;
}

export interface TapResult {
  nextState: StoreState;
  recorded: boolean;
  remainingCooldownMs: number;
  entry: LogEntry | null;
}

export function recordTap(state: StoreState, now: number, entryId?: string): TapResult {
  const remaining = getRemainingCooldownMs(state, now);
  if (remaining > 0) {
    return {
      nextState: state,
      recorded: false,
      remainingCooldownMs: remaining,
      entry: null,
    };
  }

  const activeTracker = getActiveTracker(state);
  const entry: LogEntry = {
    id: entryId ?? createId('log'),
    trackerId: activeTracker.id,
    timestamp: now,
  };

  return {
    nextState: {
      ...state,
      entries: [...state.entries, entry],
    },
    recorded: true,
    remainingCooldownMs: Math.max(0, state.settings.cooldownMs),
    entry,
  };
}

export function updateActiveTracker(
  state: StoreState,
  patch: { name?: string; accent?: AccentColor }
): StoreState {
  const active = getActiveTracker(state);
  const nextName =
    patch.name !== undefined ? patch.name.trim().slice(0, 48) || DEFAULT_TRACKER_NAME : active.name;
  const nextAccent = patch.accent !== undefined && isAccentColor(patch.accent) ? patch.accent : active.accent;

  return {
    ...state,
    trackers: state.trackers.map((tracker) =>
      tracker.id === active.id
        ? { ...tracker, name: nextName, accent: nextAccent }
        : tracker
    ),
  };
}

export function updateSettings(state: StoreState, patch: Partial<AppSettings>): StoreState {
  const cooldownMs =
    patch.cooldownMs !== undefined && Number.isFinite(patch.cooldownMs)
      ? Math.max(0, Math.min(60000, Math.round(patch.cooldownMs)))
      : state.settings.cooldownMs;

  return {
    ...state,
    settings: {
      ...state.settings,
      cooldownMs,
    },
  };
}

export function replaceActiveEntries(state: StoreState, entries: LogEntry[]): StoreState {
  const activeId = getActiveTracker(state).id;
  const otherEntries = state.entries.filter((entry) => entry.trackerId !== activeId);
  const normalizedIncoming = entries
    .filter((entry) => Number.isFinite(entry.timestamp))
    .map((entry) => ({
      ...entry,
      trackerId: activeId,
    }));

  return {
    ...state,
    entries: [...otherEntries, ...normalizedIncoming].sort((a, b) => a.timestamp - b.timestamp),
  };
}

export function clearActiveEntries(state: StoreState): StoreState {
  return replaceActiveEntries(state, []);
}

export function normalizeStoreState(raw: unknown, fallbackNow: number = Date.now()): StoreState {
  const fallback = createDefaultState(fallbackNow);
  if (!raw || typeof raw !== 'object') {
    return fallback;
  }

  const candidate = raw as Record<string, unknown>;

  const rawTrackers = Array.isArray(candidate.trackers) ? candidate.trackers : [];
  const trackers: Tracker[] = [];
  const seenTrackerIds = new Set<string>();

  for (const item of rawTrackers) {
    if (!item || typeof item !== 'object') continue;
    const t = item as Record<string, unknown>;
    const id = typeof t.id === 'string' && t.id.trim().length > 0 ? t.id.trim() : '';
    if (!id || seenTrackerIds.has(id)) continue;
    seenTrackerIds.add(id);
    const name =
      typeof t.name === 'string' && t.name.trim().length > 0
        ? t.name.trim().slice(0, 48)
        : DEFAULT_TRACKER_NAME;
    const accent: AccentColor = isAccentColor(t.accent) ? t.accent : 'vermilion';
    const createdAt =
      typeof t.createdAt === 'number' && Number.isFinite(t.createdAt) ? t.createdAt : fallbackNow;
    trackers.push({ id, name, accent, createdAt });
  }

  if (trackers.length === 0) {
    trackers.push(fallback.trackers[0]);
    seenTrackerIds.add(fallback.trackers[0].id);
  }

  const activeTrackerId =
    typeof candidate.activeTrackerId === 'string' && seenTrackerIds.has(candidate.activeTrackerId)
      ? candidate.activeTrackerId
      : trackers[0].id;

  const rawEntries = Array.isArray(candidate.entries) ? candidate.entries : [];
  const entries: LogEntry[] = [];
  const seenEntryIds = new Set<string>();

  for (const item of rawEntries) {
    if (!item || typeof item !== 'object') continue;
    const e = item as Record<string, unknown>;
    const timestamp = typeof e.timestamp === 'number' && Number.isFinite(e.timestamp) ? e.timestamp : NaN;
    if (!Number.isFinite(timestamp)) continue;
    const id =
      typeof e.id === 'string' && e.id.trim().length > 0
        ? e.id.trim()
        : `log_${timestamp}_${entries.length}`;
    if (seenEntryIds.has(id)) continue;
    seenEntryIds.add(id);
    const trackerId =
      typeof e.trackerId === 'string' && seenTrackerIds.has(e.trackerId)
        ? e.trackerId
        : activeTrackerId;
    entries.push({ id, trackerId, timestamp });
  }

  const rawSettings =
    candidate.settings && typeof candidate.settings === 'object'
      ? (candidate.settings as Record<string, unknown>)
      : {};
  const cooldownMs =
    typeof rawSettings.cooldownMs === 'number' && Number.isFinite(rawSettings.cooldownMs)
      ? Math.max(0, Math.min(60000, Math.round(rawSettings.cooldownMs)))
      : DEFAULT_COOLDOWN_MS;

  return {
    version: STORE_VERSION,
    activeTrackerId,
    trackers,
    entries,
    settings: {
      cooldownMs,
    },
  };
}

export function loadStore(storage?: Pick<Storage, 'getItem'>): StoreState {
  const target = storage ?? (typeof window !== 'undefined' ? window.localStorage : undefined);
  if (!target) {
    return createDefaultState();
  }
  try {
    const raw = target.getItem(STORAGE_KEY);
    if (!raw) {
      return createDefaultState();
    }
    const parsed: unknown = JSON.parse(raw);
    return normalizeStoreState(parsed);
  } catch {
    return createDefaultState();
  }
}

export function saveStore(state: StoreState, storage?: Pick<Storage, 'setItem'>): void {
  const target = storage ?? (typeof window !== 'undefined' ? window.localStorage : undefined);
  if (!target) {
    return;
  }
  try {
    target.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    return;
  }
}
