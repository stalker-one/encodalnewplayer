import React, { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ChevronDown,
  ChevronUp,
  Folder,
  LayoutGrid,
  List,
  Video,
  X,
} from 'lucide-react';
import { useEncodal } from '../store/useEncodalStore';
import { ALL_SORT_KEYS, directionLabelsFor, SORT_OPTION_LABELS } from '../utils/sorting';

interface ViewOptionsDialogProps {
  open: boolean;
  onClose: () => void;
}

export const ViewOptionsDialog: React.FC<ViewOptionsDialogProps> = ({ open, onClose }) => {
  const { settings, updateSettings, setSortKey } = useEncodal();
  const [fieldsExpanded, setFieldsExpanded] = useState(false);
  const [advancedExpanded, setAdvancedExpanded] = useState(false);

  if (!open) return null;

  const dirLabels = directionLabelsFor(settings.librarySort);

  return (
    <div
      className="fixed inset-0 z-40 flex items-end sm:items-center justify-center bg-black/65 backdrop-blur-xs p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-lg max-h-[86vh] overflow-y-auto rounded-t-3xl sm:rounded-2xl bg-[var(--encodal-surface)] border border-[var(--encodal-outline)] text-[var(--encodal-text)] p-5 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-display text-lg font-bold">View Options</h2>
          <button
            onClick={onClose}
            className="p-2 rounded-full hover:bg-black/10 dark:hover:bg-white/10 text-[var(--encodal-text-secondary)]"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* View Mode */}
        <div className="mb-4">
          <p className="text-xs font-mono-label uppercase tracking-wider text-[var(--encodal-text-muted)] mb-2">
            View Mode
          </p>
          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={() => updateSettings({ listViewMode: 'FOLDERS' })}
              className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl border text-sm font-medium transition ${
                settings.listViewMode === 'FOLDERS'
                  ? 'border-[var(--encodal-accent)] bg-[var(--encodal-accent)]/15 text-[var(--encodal-accent)]'
                  : 'border-[var(--encodal-outline)] text-[var(--encodal-text-secondary)] hover:bg-black/5 dark:hover:bg-white/5'
              }`}
            >
              <Folder className="w-4 h-4" />
              <span>Folders</span>
            </button>
            <button
              onClick={() => updateSettings({ listViewMode: 'FILES' })}
              className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl border text-sm font-medium transition ${
                settings.listViewMode === 'FILES'
                  ? 'border-[var(--encodal-accent)] bg-[var(--encodal-accent)]/15 text-[var(--encodal-accent)]'
                  : 'border-[var(--encodal-outline)] text-[var(--encodal-text-secondary)] hover:bg-black/5 dark:hover:bg-white/5'
              }`}
            >
              <Video className="w-4 h-4" />
              <span>Files</span>
            </button>
          </div>
        </div>

        {/* Layout */}
        <div className="mb-4">
          <p className="text-xs font-mono-label uppercase tracking-wider text-[var(--encodal-text-muted)] mb-2">
            Layout
          </p>
          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={() => updateSettings({ libraryLayout: 'LIST' })}
              className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl border text-sm font-medium transition ${
                settings.libraryLayout === 'LIST'
                  ? 'border-[var(--encodal-accent)] bg-[var(--encodal-accent)]/15 text-[var(--encodal-accent)]'
                  : 'border-[var(--encodal-outline)] text-[var(--encodal-text-secondary)] hover:bg-black/5 dark:hover:bg-white/5'
              }`}
            >
              <List className="w-4 h-4" />
              <span>List</span>
            </button>
            <button
              onClick={() => updateSettings({ libraryLayout: 'GRID' })}
              className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl border text-sm font-medium transition ${
                settings.libraryLayout === 'GRID'
                  ? 'border-[var(--encodal-accent)] bg-[var(--encodal-accent)]/15 text-[var(--encodal-accent)]'
                  : 'border-[var(--encodal-outline)] text-[var(--encodal-text-secondary)] hover:bg-black/5 dark:hover:bg-white/5'
              }`}
            >
              <LayoutGrid className="w-4 h-4" />
              <span>Grid</span>
            </button>
          </div>
        </div>

        {/* Sort */}
        <div className="mb-4">
          <div className="flex items-center justify-between mb-2">
            <p className="text-xs font-mono-label uppercase tracking-wider text-[var(--encodal-text-muted)]">
              Sort By
            </p>
            <button
              onClick={() => updateSettings({ sortAscending: !settings.sortAscending })}
              className="flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-lg bg-[var(--encodal-accent)]/15 text-[var(--encodal-accent)]"
            >
              {settings.sortAscending ? (
                <>
                  <ArrowUp className="w-3.5 h-3.5" />
                  <span>{dirLabels.asc}</span>
                </>
              ) : (
                <>
                  <ArrowDown className="w-3.5 h-3.5" />
                  <span>{dirLabels.desc}</span>
                </>
              )}
            </button>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {ALL_SORT_KEYS.map((key) => {
              const active = settings.librarySort === key;
              return (
                <button
                  key={key}
                  onClick={() => setSortKey(key)}
                  className={`text-left px-3 py-2 rounded-xl border text-xs font-medium transition ${
                    active
                      ? 'border-[var(--encodal-accent)] bg-[var(--encodal-accent)]/15 text-[var(--encodal-accent)]'
                      : 'border-[var(--encodal-outline)] text-[var(--encodal-text-secondary)] hover:bg-black/5 dark:hover:bg-white/5'
                  }`}
                >
                  {SORT_OPTION_LABELS[key]}
                </button>
              );
            })}
          </div>
        </div>

        {/* Collapsible Fields */}
        <div className="border-t border-[var(--encodal-outline)] pt-3 mb-2">
          <button
            onClick={() => setFieldsExpanded((v) => !v)}
            className="w-full flex items-center justify-between py-1.5 text-sm font-semibold"
          >
            <span>Fields</span>
            {fieldsExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>
          {fieldsExpanded && (
            <div className="grid grid-cols-2 gap-2 pt-2 pb-2">
              {[
                ['showDurationField', 'Length'],
                ['showResolutionField', 'Resolution'],
                ['showSizeField', 'Size'],
                ['showDateField', 'Date'],
                ['showFormatBadge', 'Format badge'],
                ['showThumbnails', 'Thumbnails'],
              ].map(([fieldKey, label]) => {
                const checked = Boolean(settings[fieldKey as keyof typeof settings]);
                return (
                  <label
                    key={fieldKey}
                    className="flex items-center gap-2 text-xs text-[var(--encodal-text-secondary)] cursor-pointer py-1"
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={(e) => updateSettings({ [fieldKey]: e.target.checked })}
                      className="accent-[var(--encodal-accent)] w-4 h-4 rounded"
                    />
                    <span>{label}</span>
                  </label>
                );
              })}
            </div>
          )}
        </div>

        {/* Collapsible Advanced */}
        <div className="border-t border-[var(--encodal-outline)] pt-3">
          <button
            onClick={() => setAdvancedExpanded((v) => !v)}
            className="w-full flex items-center justify-between py-1.5 text-sm font-semibold"
          >
            <span>Advanced</span>
            {advancedExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>
          {advancedExpanded && (
            <div className="pt-2 space-y-2">
              <label className="flex items-center justify-between text-xs text-[var(--encodal-text-secondary)] cursor-pointer py-1">
                <span>Show hidden folders (.nomedia / dot-prefixed)</span>
                <input
                  type="checkbox"
                  checked={settings.showHiddenFolders}
                  onChange={(e) => updateSettings({ showHiddenFolders: e.target.checked })}
                  className="accent-[var(--encodal-accent)] w-4 h-4 rounded"
                />
              </label>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
