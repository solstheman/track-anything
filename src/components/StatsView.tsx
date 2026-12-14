import type { TrackerStats } from '../engine/stats';
import {
  formatElapsed,
  formatGap,
  formatMonthlyAverage,
  formatTimestampLabel,
} from '../engine/format';

interface StatsViewProps {
  trackerName: string;
  stats: TrackerStats;
  now: number;
  onOpenSettings: () => void;
}

export function StatsView({ trackerName, stats, now, onOpenSettings }: StatsViewProps) {
  const maxMonthCount = stats.recentMonthlyCounts.reduce(
    (max, bucket) => (bucket.count > max ? bucket.count : max),
    0
  );

  const lastTapSub =
    stats.lastTimestamp !== null
      ? formatTimestampLabel(stats.lastTimestamp, now)
      : 'No taps yet';

  const avgGapSub =
    stats.gapCount >= 6 && stats.recentAverageGapMs !== null
      ? `Last 5 avg ${formatGap(stats.recentAverageGapMs)}`
      : stats.gapCount > 0
        ? `Across ${stats.gapCount} ${stats.gapCount === 1 ? 'interval' : 'intervals'}`
        : 'Needs 2 taps';

  const peakSub =
    stats.busiestDayOfWeek && stats.busiestTimeOfDay
      ? `${stats.busiestDayOfWeek.label.slice(0, 3)} · ${stats.busiestTimeOfDay.bucket}`
      : 'No pattern yet';

  return (
    <section className="screen stats-screen" aria-label="Statistics">
      <header className="top-bar">
        <div className="title-stack">
          <span className="eyebrow">{trackerName}</span>
          <h1 className="screen-title">Stats</h1>
        </div>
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

      <div className="stats-board">
        <article className="stat-card stat-card-hero">
          <span className="stat-label">Since last click</span>
          <strong className="stat-value tabular-nums">
            {formatElapsed(stats.timeSinceLastMs)}
          </strong>
          <span className="stat-sub tabular-nums">{lastTapSub}</span>
        </article>

        <article className="stat-card stat-card-hero">
          <span className="stat-label">Average gap</span>
          <strong className="stat-value tabular-nums">
            {formatGap(stats.averageGapMs)}
          </strong>
          <span className="stat-sub tabular-nums">{avgGapSub}</span>
        </article>

        <article className="stat-card">
          <span className="stat-label">Gap range</span>
          <div className="stat-pair">
            <div className="stat-pair-item">
              <span className="stat-mini-label">Shortest</span>
              <strong className="stat-value-sm tabular-nums">
                {formatGap(stats.shortestGapMs)}
              </strong>
            </div>
            <div className="stat-pair-item">
              <span className="stat-mini-label">Longest</span>
              <strong className="stat-value-sm tabular-nums">
                {formatGap(stats.longestGapMs)}
              </strong>
            </div>
          </div>
          <span className="stat-sub tabular-nums">
            {stats.gapCount} {stats.gapCount === 1 ? 'interval' : 'intervals'}
          </span>
        </article>

        <article className="stat-card">
          <span className="stat-label">This month</span>
          <strong className="stat-value tabular-nums">{stats.thisMonthCount}</strong>
          <span className="stat-sub tabular-nums">
            {stats.lastMonthCount} last mo · {formatMonthlyAverage(stats.monthlyAverage)}/mo
          </span>
        </article>

        <article className="stat-card">
          <span className="stat-label">Recent volume</span>
          <div className="stat-pair">
            <div className="stat-pair-item">
              <span className="stat-mini-label">7 days</span>
              <strong className="stat-value-sm tabular-nums">{stats.last7DaysCount}</strong>
            </div>
            <div className="stat-pair-item">
              <span className="stat-mini-label">30 days</span>
              <strong className="stat-value-sm tabular-nums">{stats.last30DaysCount}</strong>
            </div>
          </div>
          <span className="stat-sub tabular-nums">This week: {stats.thisWeekCount}</span>
        </article>

        <article className="stat-card">
          <span className="stat-label">All time</span>
          <strong className="stat-value tabular-nums">{stats.totalCount}</strong>
          <span className="stat-sub">{peakSub}</span>
        </article>

        <article className="panel-card panel-card-wide">
          <div className="panel-header">
            <h2 className="panel-title">Last 6 months</h2>
            <span className="panel-meta tabular-nums">
              {formatMonthlyAverage(stats.monthlyAverage)} / month avg
            </span>
          </div>

          <div className="month-bars" role="img" aria-label="Monthly tap counts for the last six months">
            {stats.recentMonthlyCounts.map((bucket, index) => {
              const isCurrentMonth = index === stats.recentMonthlyCounts.length - 1;
              const heightPct =
                maxMonthCount > 0 && bucket.count > 0
                  ? Math.max(10, Math.round((bucket.count / maxMonthCount) * 100))
                  : 0;

              return (
                <div key={bucket.key} className="month-bar-col">
                  <span className="month-bar-count tabular-nums">{bucket.count}</span>
                  <div className="month-bar-track">
                    <div
                      className={`month-bar-fill${isCurrentMonth ? ' is-current' : ''}`}
                      style={{ height: `${heightPct}%` }}
                    />
                  </div>
                  <span className={`month-bar-label${isCurrentMonth ? ' is-current' : ''}`}>
                    {bucket.label}
                  </span>
                </div>
              );
            })}
          </div>
        </article>
      </div>
    </section>
  );
}
