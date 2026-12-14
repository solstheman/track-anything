import { useState } from 'react';
import type { TabId } from './models/tracker';
import { useTrackerStore } from './hooks/useTrackerStore';
import { TrackView } from './components/TrackView';
import { StatsView } from './components/StatsView';
import { BottomNav } from './components/BottomNav';
import { SettingsSheet } from './components/SettingsSheet';

export function App() {
  const [activeTab, setActiveTab] = useState<TabId>('track');
  const [settingsOpen, setSettingsOpen] = useState(false);

  const {
    store,
    now,
    activeTracker,
    stats,
    isCoolingDown,
    cooldownProgress,
    handleTap,
    handleUpdateTracker,
    handleUpdateCooldown,
    handleExportCsv,
    handleExportJson,
    handleImportJson,
    handleLoadSampleData,
    handleClearData,
  } = useTrackerStore();

  return (
    <div className="app-shell" data-accent={activeTracker.accent}>
      <main className="app-main">
        {activeTab === 'track' ? (
          <TrackView
            trackerName={activeTracker.name}
            stats={stats}
            isCoolingDown={isCoolingDown}
            cooldownProgress={cooldownProgress}
            onTap={handleTap}
            onOpenSettings={() => setSettingsOpen(true)}
          />
        ) : (
          <StatsView
            trackerName={activeTracker.name}
            stats={stats}
            now={now}
            onOpenSettings={() => setSettingsOpen(true)}
          />
        )}
      </main>

      <BottomNav activeTab={activeTab} onSelectTab={setActiveTab} />

      <SettingsSheet
        open={settingsOpen}
        tracker={activeTracker}
        cooldownMs={store.settings.cooldownMs}
        entryCount={stats.totalCount}
        onClose={() => setSettingsOpen(false)}
        onUpdateTracker={handleUpdateTracker}
        onUpdateCooldown={handleUpdateCooldown}
        onExportCsv={handleExportCsv}
        onExportJson={handleExportJson}
        onImportJson={handleImportJson}
        onLoadSampleData={import.meta.env.DEV ? handleLoadSampleData : undefined}
        onClearData={import.meta.env.DEV ? handleClearData : undefined}
      />
    </div>
  );
}

export default App;
