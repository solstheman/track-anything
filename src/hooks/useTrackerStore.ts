import { useCallback, useEffect, useMemo, useState } from 'react';
import type { AccentColor, StoreState } from '../models/tracker';
import { computeTrackerStats } from '../engine/stats';
import {
  clearActiveEntries,
  getActiveEntries,
  getActiveTracker,
  getRemainingCooldownMs,
  loadStore,
  recordTap,
  replaceActiveEntries,
  saveStore,
  updateActiveTracker,
  updateSettings,
} from '../engine/storage';
import { generateSampleEntries } from '../engine/sampleData';
import {
  exportToCsv,
  exportToJson,
  mergeStoreStates,
  parseImportJson,
} from '../engine/exportImport';
import { downloadOrShareTextFile } from '../engine/fileDownload';

function buildExportFilename(trackerName: string, extension: 'csv' | 'json', now: number): string {
  const slug = trackerName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'track-anything';
  const d = new Date(now);
  const datePart = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
    d.getDate()
  ).padStart(2, '0')}`;
  return `${slug}-${datePart}.${extension}`;
}

function loadInitialStore(): StoreState {
  const loaded = loadStore();
  if (typeof window === 'undefined') {
    return loaded;
  }

  const params = new URLSearchParams(window.location.search);
  const forceSeed = params.get('seed') === 'demo';
  if (forceSeed) {
    params.delete('seed');
    const cleanQuery = params.toString();
    const cleanUrl = `${window.location.pathname}${cleanQuery ? `?${cleanQuery}` : ''}${window.location.hash}`;
    window.history.replaceState({}, '', cleanUrl);
    const active = getActiveTracker(loaded);
    return replaceActiveEntries(loaded, generateSampleEntries(active.id, Date.now()));
  }

  const seedFlagKey = 'track-anything:dev-seeded:v1';
  if (import.meta.env.DEV && loaded.entries.length === 0 && !window.localStorage.getItem(seedFlagKey)) {
    window.localStorage.setItem(seedFlagKey, '1');
    const active = getActiveTracker(loaded);
    return replaceActiveEntries(loaded, generateSampleEntries(active.id, Date.now()));
  }

  return loaded;
}

export function useTrackerStore() {
  const [store, setStore] = useState<StoreState>(() => loadInitialStore());
  const [now, setNow] = useState<number>(() => Date.now());
  const [cooldownEndAt, setCooldownEndAt] = useState<number>(0);

  useEffect(() => {
    saveStore(store);
  }, [store]);

  useEffect(() => {
    const isCoolingDown = cooldownEndAt > Date.now();
    const intervalMs = isCoolingDown ? 40 : 1000;
    const timer = window.setInterval(() => {
      const current = Date.now();
      setNow(current);
      if (isCoolingDown && current >= cooldownEndAt) {
        setCooldownEndAt(0);
      }
    }, intervalMs);

    return () => window.clearInterval(timer);
  }, [cooldownEndAt]);

  const activeTracker = useMemo(() => getActiveTracker(store), [store]);
  const activeEntries = useMemo(() => getActiveEntries(store), [store]);
  const stats = useMemo(() => computeTrackerStats(activeEntries, now), [activeEntries, now]);

  const remainingCooldownMs = useMemo(
    () => getRemainingCooldownMs(store, now),
    [store, now]
  );

  const cooldownProgress = useMemo(() => {
    const total = store.settings.cooldownMs;
    if (total <= 0 || remainingCooldownMs <= 0) {
      return 0;
    }
    return Math.min(1, Math.max(0, remainingCooldownMs / total));
  }, [remainingCooldownMs, store.settings.cooldownMs]);

  const handleTap = useCallback((): boolean => {
    const tapTime = Date.now();
    const result = recordTap(store, tapTime);
    setNow(tapTime);
    if (!result.recorded) {
      return false;
    }
    setStore(result.nextState);
    if (result.remainingCooldownMs > 0) {
      setCooldownEndAt(tapTime + result.remainingCooldownMs);
    }
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate(15);
    }
    return true;
  }, [store]);

  const handleUpdateTracker = useCallback((patch: { name?: string; accent?: AccentColor }) => {
    setStore((prev) => updateActiveTracker(prev, patch));
  }, []);

  const handleUpdateCooldown = useCallback((cooldownMs: number) => {
    setStore((prev) => updateSettings(prev, { cooldownMs }));
  }, []);

  const handleExportCsv = useCallback(async () => {
    const timestamp = Date.now();
    const csv = exportToCsv(store, activeTracker.id);
    const filename = buildExportFilename(activeTracker.name, 'csv', timestamp);
    await downloadOrShareTextFile(filename, csv, 'text/csv;charset=utf-8');
    return filename;
  }, [store, activeTracker.id, activeTracker.name]);

  const handleExportJson = useCallback(async () => {
    const timestamp = Date.now();
    const json = exportToJson(store, timestamp);
    const filename = buildExportFilename(activeTracker.name, 'json', timestamp);
    await downloadOrShareTextFile(filename, json, 'application/json;charset=utf-8');
    return filename;
  }, [store, activeTracker.name]);

  const handleImportJson = useCallback((rawText: string): { addedCount: number; totalCount: number } => {
    const parsed = parseImportJson(rawText);
    const merged = mergeStoreStates(store, parsed);
    setStore(merged.nextState);
    setNow(Date.now());
    return {
      addedCount: merged.addedCount,
      totalCount: merged.nextState.entries.length,
    };
  }, [store]);

  const handleLoadSampleData = useCallback(() => {
    const current = Date.now();
    setStore((prev) => {
      const active = getActiveTracker(prev);
      return replaceActiveEntries(prev, generateSampleEntries(active.id, current));
    });
    setNow(current);
    setCooldownEndAt(0);
  }, []);

  const handleClearData = useCallback(() => {
    setStore((prev) => clearActiveEntries(prev));
    setNow(Date.now());
    setCooldownEndAt(0);
  }, []);

  return {
    store,
    now,
    activeTracker,
    stats,
    isCoolingDown: remainingCooldownMs > 0,
    remainingCooldownMs,
    cooldownProgress,
    handleTap,
    handleUpdateTracker,
    handleUpdateCooldown,
    handleExportCsv,
    handleExportJson,
    handleImportJson,
    handleLoadSampleData,
    handleClearData,
  };
}
