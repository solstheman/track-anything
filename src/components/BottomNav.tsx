import type { TabId } from '../models/tracker';

interface BottomNavProps {
  activeTab: TabId;
  onSelectTab: (tab: TabId) => void;
}

export function BottomNav({ activeTab, onSelectTab }: BottomNavProps) {
  return (
    <nav className="bottom-nav" aria-label="Primary">
      <button
        type="button"
        className={`nav-tab${activeTab === 'track' ? ' is-active' : ''}`}
        onClick={() => onSelectTab('track')}
        aria-current={activeTab === 'track' ? 'page' : undefined}
      >
        <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="12" r="9" />
          <circle cx="12" cy="12" r="3" fill="currentColor" stroke="none" />
        </svg>
        <span>Track</span>
      </button>

      <button
        type="button"
        className={`nav-tab${activeTab === 'stats' ? ' is-active' : ''}`}
        onClick={() => onSelectTab('stats')}
        aria-current={activeTab === 'stats' ? 'page' : undefined}
      >
        <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
          <rect x="3" y="3" width="7.5" height="7.5" rx="1.5" />
          <rect x="13.5" y="3" width="7.5" height="7.5" rx="1.5" />
          <rect x="3" y="13.5" width="7.5" height="7.5" rx="1.5" />
          <rect x="13.5" y="13.5" width="7.5" height="7.5" rx="1.5" />
        </svg>
        <span>Stats</span>
      </button>
    </nav>
  );
}
