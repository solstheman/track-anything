# Track Anything

A minimal, one-tap timestamp tracker built with Vite, React, TypeScript, and Capacitor for Android.

## Features (v1)

- **One-tap logging**: Opens directly to a single tactile tap button with haptic feedback and a configurable double-tap cooldown (default 2s).
- **Stats grid**:
  - Top row: live **Since last click** and **Average gap** (with recent 5-gap average).
  - **Gap range** (shortest & longest), **This month** (vs. last month & monthly average), **Recent volume** (7 days, 30 days, this week), and **All time** (with peak weekday & time of day).
  - **Last 6 months** bar chart and **Recent log** list.
- **System-adaptive theme**: Follows light and dark OS color schemes automatically, with 5 selectable pigment accents and optional tracker rename in Settings.
- **Local-first storage & backup**: Stored locally on-device with CSV export, JSON backup export, and deduplicated JSON import.

## Roadmap

- Multiple trackers (each with its own button; data model already stores `trackerId`)
- Monthly calendar view with history management
- Android home screen widgets (1×1 tap widget & multi-tracker widget)

## Development

```bash
npm install
npm run dev
```

## Testing & Verification

```bash
npm test
npm run lint
npm run build
```

## Android (Capacitor)

```bash
npm run cap:sync
npm run cap:android
```
