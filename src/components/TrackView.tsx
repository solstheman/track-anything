import { motion } from 'framer-motion';
import type { TrackerStats } from '../engine/stats';
import { formatElapsed } from '../engine/format';

interface TrackViewProps {
  trackerName: string;
  stats: TrackerStats;
  isCoolingDown: boolean;
  cooldownProgress: number;
  onTap: () => void;
  onOpenSettings: () => void;
}

const RING_SIZE = 244;
const RING_STROKE = 3;
const RING_RADIUS = (RING_SIZE - RING_STROKE) / 2;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

export function TrackView({
  trackerName,
  stats,
  isCoolingDown,
  cooldownProgress,
  onTap,
  onOpenSettings,
}: TrackViewProps) {
  const dashOffset = RING_CIRCUMFERENCE * (1 - cooldownProgress);

  const primaryStatus = isCoolingDown
    ? 'Recorded just now'
    : stats.timeSinceLastMs !== null
      ? `Last tap ${formatElapsed(stats.timeSinceLastMs)} ago`
      : 'No taps recorded yet';

  const secondaryStatus =
    stats.totalCount > 0
      ? `Today ${stats.todayCount} · All time ${stats.totalCount}`
      : 'Single tap records the current time';

  return (
    <section className="screen track-screen" aria-label="Track">
      <header className="top-bar">
        <h1 className="screen-title">{trackerName}</h1>
        <button
          type="button"
          className="icon-button"
          onClick={onOpenSettings}
          aria-label="Settings"
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="3" />
            <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
          </svg>
        </button>
      </header>

      <div className="track-stage">
        <div className="button-well">
          <svg
            className="cooldown-ring"
            width={RING_SIZE}
            height={RING_SIZE}
            viewBox={`0 0 ${RING_SIZE} ${RING_SIZE}`}
            aria-hidden="true"
          >
            <circle
              className="cooldown-ring-track"
              cx={RING_SIZE / 2}
              cy={RING_SIZE / 2}
              r={RING_RADIUS}
              strokeWidth={RING_STROKE}
            />
            {isCoolingDown && (
              <circle
                className="cooldown-ring-fill"
                cx={RING_SIZE / 2}
                cy={RING_SIZE / 2}
                r={RING_RADIUS}
                strokeWidth={RING_STROKE}
                strokeDasharray={RING_CIRCUMFERENCE}
                strokeDashoffset={dashOffset}
              />
            )}
          </svg>

          <motion.button
            type="button"
            className={`tap-button${isCoolingDown ? ' is-cooling' : ''}`}
            onClick={onTap}
            disabled={isCoolingDown}
            aria-label={isCoolingDown ? 'Recorded' : `Log ${trackerName}`}
            whileTap={isCoolingDown ? undefined : { scale: 0.965, y: 2 }}
            transition={{ type: 'spring', stiffness: 520, damping: 32 }}
          >
            {isCoolingDown ? (
              <span className="tap-button-inner">
                <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="20 6 9 17 4 12" />
                </svg>
                <span className="tap-button-label">Logged</span>
              </span>
            ) : (
              <span className="tap-button-inner">
                <span className="tap-button-dot" aria-hidden="true" />
                <span className="tap-button-label">Tap</span>
              </span>
            )}
          </motion.button>
        </div>

        <div className="track-readout" aria-live="polite">
          <p className="readout-primary tabular-nums">{primaryStatus}</p>
          <p className="readout-secondary tabular-nums">{secondaryStatus}</p>
        </div>
      </div>
    </section>
  );
}
