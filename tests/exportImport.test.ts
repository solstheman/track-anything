import { describe, expect, it } from 'vitest';
import {
  exportToCsv,
  exportToJson,
  mergeStoreStates,
  parseImportJson,
} from '../src/engine/exportImport';
import { createDefaultState, recordTap, updateActiveTracker } from '../src/engine/storage';

describe('export and import engine', () => {
  it('exports chronologically sorted RFC 4180 CSV with escaped tracker names', () => {
    let state = updateActiveTracker(createDefaultState(1000), {
      name: 'Migraine, "Severe"',
    });
    state = {
      ...state,
      entries: [
        { id: 'e2', trackerId: 'default', timestamp: 1734100000000 },
        { id: 'e1', trackerId: 'default', timestamp: 1734000000000 },
      ],
    };

    const csv = exportToCsv(state);
    const lines = csv.split('\n');

    expect(lines).toHaveLength(3);
    expect(lines[0]).toBe('id,tracker_id,tracker_name,timestamp_ms,iso_utc,local_date,local_time');
    expect(lines[1]).toContain('e1,default,"Migraine, ""Severe""",1734000000000,');
    expect(lines[2]).toContain('e2,default,"Migraine, ""Severe""",1734100000000,');
  });

  it('round-trips JSON backups and validates malformed input', () => {
    let state = updateActiveTracker(createDefaultState(1000), {
      name: 'Migraine',
      accent: 'forest',
    });
    state = recordTap(state, 10000, 'e1').nextState;
    state = recordTap(state, 20000, 'e2').nextState;

    const json = exportToJson(state, 30000);
    const restored = parseImportJson(json);

    expect(restored.trackers[0].name).toBe('Migraine');
    expect(restored.trackers[0].accent).toBe('forest');
    expect(restored.entries).toHaveLength(2);

    expect(() => parseImportJson('not json')).toThrow('File is not valid JSON.');
    expect(() => parseImportJson('[]')).toThrow('Backup JSON must be an object.');
    expect(() => parseImportJson('{}')).toThrow('Backup JSON is missing an entries array.');
    expect(() =>
      parseImportJson(JSON.stringify({ entries: [{ id: 'bad', timestamp: 'abc' }] }))
    ).toThrow('Backup contains an entry with an invalid timestamp.');
  });

  it('merges imported backups without duplicating matching ids or timestamps', () => {
    const current = {
      ...createDefaultState(1000),
      entries: [
        { id: 'a', trackerId: 'default', timestamp: 10000 },
        { id: 'b', trackerId: 'default', timestamp: 20000 },
      ],
    };

    const incoming = {
      ...createDefaultState(1000),
      entries: [
        { id: 'a', trackerId: 'default', timestamp: 10000 },
        { id: 'different-id-same-time', trackerId: 'default', timestamp: 20000 },
        { id: 'c', trackerId: 'default', timestamp: 15000 },
      ],
    };

    const merged = mergeStoreStates(current, incoming);
    expect(merged.addedCount).toBe(1);
    expect(merged.nextState.entries.map((e) => e.id)).toEqual(['a', 'c', 'b']);
  });
});
