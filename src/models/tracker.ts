export type AccentColor = 'vermilion' | 'cobalt' | 'forest' | 'ochre' | 'slate';

export type TabId = 'track' | 'stats';

export interface AccentOption {
  id: AccentColor;
  label: string;
  swatchLight: string;
  swatchDark: string;
}

export const ACCENT_OPTIONS: readonly AccentOption[] = [
  { id: 'vermilion', label: 'Vermilion', swatchLight: '#cf482e', swatchDark: '#e06249' },
  { id: 'cobalt', label: 'Cobalt', swatchLight: '#2456b8', swatchDark: '#5587e8' },
  { id: 'forest', label: 'Forest', swatchLight: '#246b4b', swatchDark: '#479f78' },
  { id: 'ochre', label: 'Ochre', swatchLight: '#b37412', swatchDark: '#d69934' },
  { id: 'slate', label: 'Slate', swatchLight: '#3c4552', swatchDark: '#8795a8' },
];

export const COOLDOWN_OPTIONS_MS: readonly number[] = [1000, 2000, 3000, 5000];

export const DEFAULT_COOLDOWN_MS = 2000;
export const DEFAULT_TRACKER_ID = 'default';
export const DEFAULT_TRACKER_NAME = 'Track Anything';
export const STORE_VERSION = 1;

export interface Tracker {
  id: string;
  name: string;
  accent: AccentColor;
  createdAt: number;
}

export interface LogEntry {
  id: string;
  trackerId: string;
  timestamp: number;
}

export interface AppSettings {
  cooldownMs: number;
}

export interface StoreState {
  version: number;
  activeTrackerId: string;
  trackers: Tracker[];
  entries: LogEntry[];
  settings: AppSettings;
}

export function isAccentColor(value: unknown): value is AccentColor {
  return (
    value === 'vermilion' ||
    value === 'cobalt' ||
    value === 'forest' ||
    value === 'ochre' ||
    value === 'slate'
  );
}
