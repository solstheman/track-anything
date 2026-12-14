import { STORE_VERSION, type LogEntry, type StoreState, type Tracker } from '../models/tracker';
import { getActiveTracker, normalizeStoreState } from './storage';

function escapeCsvCell(value: string | number): string {
  const text = String(value);
  if (/[",\r\n]/.test(text)) {
    return `"${text.replace(/"/g, '""')}"`;
  }
  return text;
}

function formatLocalDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function formatLocalTime(date: Date): string {
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  const seconds = String(date.getSeconds()).padStart(2, '0');
  return `${hours}:${minutes}:${seconds}`;
}

export function exportToCsv(state: StoreState, trackerId?: string): string {
  const trackerMap = new Map<string, Tracker>();
  for (const tracker of state.trackers) {
    trackerMap.set(tracker.id, tracker);
  }

  const targetTrackerId = trackerId ?? getActiveTracker(state).id;
  const rows = state.entries
    .filter((entry) => entry.trackerId === targetTrackerId)
    .slice()
    .sort((a, b) => a.timestamp - b.timestamp);

  const lines: string[] = [
    'id,tracker_id,tracker_name,timestamp_ms,iso_utc,local_date,local_time',
  ];

  for (const entry of rows) {
    const trackerName = trackerMap.get(entry.trackerId)?.name ?? entry.trackerId;
    const date = new Date(entry.timestamp);
    lines.push(
      [
        escapeCsvCell(entry.id),
        escapeCsvCell(entry.trackerId),
        escapeCsvCell(trackerName),
        escapeCsvCell(entry.timestamp),
        escapeCsvCell(date.toISOString()),
        escapeCsvCell(formatLocalDate(date)),
        escapeCsvCell(formatLocalTime(date)),
      ].join(',')
    );
  }

  return lines.join('\n');
}

export function exportToJson(state: StoreState, exportedAt: number = Date.now()): string {
  return JSON.stringify(
    {
      version: STORE_VERSION,
      exportedAt,
      activeTrackerId: state.activeTrackerId,
      trackers: state.trackers,
      entries: state.entries,
      settings: state.settings,
    },
    null,
    2
  );
}

export function parseImportJson(raw: string): StoreState {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new Error('File is not valid JSON.');
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error('Backup JSON must be an object.');
  }

  const record = parsed as Record<string, unknown>;
  if (!Array.isArray(record.entries)) {
    throw new Error('Backup JSON is missing an entries array.');
  }

  for (const entry of record.entries) {
    if (!entry || typeof entry !== 'object') {
      throw new Error('Backup contains an invalid entry.');
    }
    const ts = (entry as Record<string, unknown>).timestamp;
    if (typeof ts !== 'number' || !Number.isFinite(ts)) {
      throw new Error('Backup contains an entry with an invalid timestamp.');
    }
  }

  return normalizeStoreState(record);
}

export function mergeStoreStates(
  current: StoreState,
  incoming: StoreState
): { nextState: StoreState; addedCount: number } {
  const trackerMap = new Map<string, Tracker>();
  for (const tracker of current.trackers) {
    trackerMap.set(tracker.id, tracker);
  }
  for (const tracker of incoming.trackers) {
    if (!trackerMap.has(tracker.id)) {
      trackerMap.set(tracker.id, tracker);
    }
  }

  const existingIds = new Set<string>();
  const existingSignatures = new Set<string>();
  const mergedEntries: LogEntry[] = [];

  for (const entry of current.entries) {
    existingIds.add(entry.id);
    existingSignatures.add(`${entry.trackerId}:${entry.timestamp}`);
    mergedEntries.push(entry);
  }

  let addedCount = 0;
  for (const entry of incoming.entries) {
    const signature = `${entry.trackerId}:${entry.timestamp}`;
    if (existingIds.has(entry.id) || existingSignatures.has(signature)) {
      continue;
    }
    existingIds.add(entry.id);
    existingSignatures.add(signature);
    mergedEntries.push(entry);
    addedCount += 1;
  }

  mergedEntries.sort((a, b) => a.timestamp - b.timestamp);

  return {
    nextState: {
      ...current,
      trackers: Array.from(trackerMap.values()),
      entries: mergedEntries,
    },
    addedCount,
  };
}
