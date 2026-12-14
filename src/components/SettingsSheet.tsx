import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ACCENT_OPTIONS,
  COOLDOWN_OPTIONS_MS,
  DEFAULT_TRACKER_NAME,
  type AccentColor,
  type Tracker,
} from '../models/tracker';

interface SettingsSheetProps {
  open: boolean;
  tracker: Tracker;
  cooldownMs: number;
  entryCount: number;
  onClose: () => void;
  onUpdateTracker: (patch: { name?: string; accent?: AccentColor }) => void;
  onUpdateCooldown: (cooldownMs: number) => void;
  onExportCsv: () => Promise<string>;
  onExportJson: () => Promise<string>;
  onImportJson: (raw: string) => { addedCount: number; totalCount: number };
  onLoadSampleData?: () => void;
  onClearData?: () => void;
}

export function SettingsSheet({
  open,
  tracker,
  cooldownMs,
  entryCount,
  onClose,
  onUpdateTracker,
  onUpdateCooldown,
  onExportCsv,
  onExportJson,
  onImportJson,
  onLoadSampleData,
  onClearData,
}: SettingsSheetProps) {
  const [draftName, setDraftName] = useState(tracker.name);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [isError, setIsError] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (open) {
      setDraftName(tracker.name);
      setStatusMessage(null);
      setIsError(false);
    }
  }, [open, tracker.name]);

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  const commitName = () => {
    onUpdateTracker({ name: draftName });
  };

  const handleCsvClick = async () => {
    try {
      const filename = await onExportCsv();
      setIsError(false);
      setStatusMessage(`Exported ${filename}`);
    } catch {
      setIsError(true);
      setStatusMessage('Could not export CSV.');
    }
  };

  const handleJsonClick = async () => {
    try {
      const filename = await onExportJson();
      setIsError(false);
      setStatusMessage(`Exported ${filename}`);
    } catch {
      setIsError(true);
      setStatusMessage('Could not export JSON backup.');
    }
  };

  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      const result = onImportJson(text);
      setIsError(false);
      setStatusMessage(
        result.addedCount > 0
          ? `Imported ${result.addedCount} new ${result.addedCount === 1 ? 'record' : 'records'}.`
          : 'Backup loaded. No new records to add.'
      );
    } catch (error) {
      setIsError(true);
      setStatusMessage(error instanceof Error ? error.message : 'Failed to import JSON.');
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="sheet-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          onClick={onClose}
        >
          <motion.div
            className="sheet-panel"
            role="dialog"
            aria-modal="true"
            aria-label="Settings"
            initial={{ y: 28, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 28, opacity: 0 }}
            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
            onClick={(event) => event.stopPropagation()}
          >
            <div className="sheet-header">
              <h2 className="sheet-title">Settings</h2>
              <button
                type="button"
                className="text-button"
                onClick={() => {
                  commitName();
                  onClose();
                }}
              >
                Done
              </button>
            </div>

            <div className="sheet-body">
              <div className="field-group">
                <label className="field-label" htmlFor="tracker-name-input">
                  Tracker label
                </label>
                <input
                  id="tracker-name-input"
                  className="text-input"
                  type="text"
                  maxLength={48}
                  value={draftName}
                  placeholder={DEFAULT_TRACKER_NAME}
                  onChange={(event) => setDraftName(event.target.value)}
                  onBlur={commitName}
                />
              </div>

              <div className="field-group">
                <span className="field-label">Accent</span>
                <div className="swatch-row" role="radiogroup" aria-label="Accent color">
                  {ACCENT_OPTIONS.map((option) => {
                    const selected = tracker.accent === option.id;
                    return (
                      <button
                        key={option.id}
                        type="button"
                        role="radio"
                        aria-checked={selected}
                        aria-label={option.label}
                        className={`swatch-button${selected ? ' is-selected' : ''}`}
                        style={{
                          ['--swatch-light' as string]: option.swatchLight,
                          ['--swatch-dark' as string]: option.swatchDark,
                        }}
                        onClick={() => onUpdateTracker({ accent: option.id })}
                      />
                    );
                  })}
                </div>
              </div>

              <div className="field-group">
                <span className="field-label">Double-tap cooldown</span>
                <div className="segmented-control" role="radiogroup" aria-label="Double-tap cooldown">
                  {COOLDOWN_OPTIONS_MS.map((ms) => {
                    const selected = cooldownMs === ms;
                    return (
                      <button
                        key={ms}
                        type="button"
                        role="radio"
                        aria-checked={selected}
                        className={`segment-option tabular-nums${selected ? ' is-selected' : ''}`}
                        onClick={() => onUpdateCooldown(ms)}
                      >
                        {ms / 1000}s
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="field-group">
                <div className="field-label-row">
                  <span className="field-label">Local data</span>
                  <span className="field-meta tabular-nums">
                    {entryCount} {entryCount === 1 ? 'record' : 'records'}
                  </span>
                </div>
                <div className="action-stack">
                  <button type="button" className="action-button" onClick={handleCsvClick}>
                    Export CSV
                  </button>
                  <button type="button" className="action-button" onClick={handleJsonClick}>
                    Export JSON backup
                  </button>
                  <button
                    type="button"
                    className="action-button"
                    onClick={() => fileInputRef.current?.click()}
                  >
                    Import JSON backup
                  </button>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="application/json,.json"
                    className="sr-only"
                    onChange={handleFileChange}
                  />
                </div>
                {statusMessage && (
                  <p className={`status-note${isError ? ' is-error' : ''}`} role="status">
                    {statusMessage}
                  </p>
                )}
              </div>

              {onLoadSampleData && onClearData && (
                <div className="field-group">
                  <span className="field-label">Preview tools (dev only)</span>
                  <div className="action-stack">
                    <button
                      type="button"
                      className="action-button"
                      onClick={() => {
                        onLoadSampleData();
                        setIsError(false);
                        setStatusMessage('Loaded random sample timestamps.');
                      }}
                    >
                      Load random sample timestamps
                    </button>
                    <button
                      type="button"
                      className="action-button"
                      onClick={() => {
                        onClearData();
                        setIsError(false);
                        setStatusMessage('Cleared all local timestamps.');
                      }}
                    >
                      Clear local timestamps
                    </button>
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
