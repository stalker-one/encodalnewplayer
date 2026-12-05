import React, { useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  FolderPlus,
  Link2,
  Play,
  Plus,
  Search,
  Share2,
  SlidersHorizontal,
  Sparkles,
  X,
} from 'lucide-react';
import { MediaEntry } from '../types/media';
import { useEncodal } from '../store/useEncodalStore';
import { sortMediaItems } from '../utils/sorting';
import { formatFileSize } from '../utils/format';
import {
  FolderGridTile,
  FolderListRow,
  MediaGridCard,
  ResumeLastPill,
  VideoListRow,
} from '../components/MediaCards';
import { ViewOptionsDialog } from '../components/ViewOptionsDialog';

interface LibraryScreenProps {
  onOpenStreamDialog: () => void;
  onSelectMore: (entry: MediaEntry) => void;
}

export const LibraryScreen: React.FC<LibraryScreenProps> = ({
  onOpenStreamDialog,
  onSelectMore,
}) => {
  const {
    activeLibraryMedia,
    settings,
    selectedFolder,
    setSelectedFolder,
    activeMedia,
    openMedia,
    importFiles,
    linkDirectoryFiles,
    loadSampleStreams,
    setMainTab,
  } = useEncodal();

  const [query, setQuery] = useState('');
  const [viewOptionsOpen, setViewOptionsOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const folderInputRef = useRef<HTMLInputElement | null>(null);

  const visibleMedia = useMemo(() => {
    const q = query.trim().toLowerCase();
    return activeLibraryMedia.filter((item) => {
      if (!settings.showHiddenFolders && item.folderName.startsWith('.')) return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.folderName.toLowerCase().includes(q) ||
        item.mimeType.toLowerCase().includes(q)
      );
    });
  }, [activeLibraryMedia, query, settings.showHiddenFolders]);

  const sortedMedia = useMemo(
    () => sortMediaItems(visibleMedia, settings.librarySort, settings.sortAscending),
    [visibleMedia, settings.librarySort, settings.sortAscending]
  );

  const folders = useMemo(() => {
    const grouped = new Map<string, MediaEntry[]>();
    for (const item of sortedMedia) {
      const list = grouped.get(item.folderName) || [];
      list.push(item);
      grouped.set(item.folderName, list);
    }
    return Array.from(grouped.entries()).sort((a, b) => a[0].localeCompare(b[0]));
  }, [sortedMedia]);

  const folderItems = useMemo(() => {
    if (!selectedFolder) return [];
    return sortedMedia.filter((m) => m.folderName === selectedFolder);
  }, [sortedMedia, selectedFolder]);

  const lastPlayedItem = useMemo(() => {
    const played = activeLibraryMedia.filter((m) => m.lastPlayedAt > 0);
    if (played.length === 0) return null;
    return [...played].sort((a, b) => b.lastPlayedAt - a.lastPlayedAt)[0];
  }, [activeLibraryMedia]);

  const totalBytes = useMemo(
    () => activeLibraryMedia.reduce((acc, m) => acc + (m.sizeBytes || 0), 0),
    [activeLibraryMedia]
  );

  return (
    <div className="relative flex flex-col min-h-full pb-24">
      <input
        ref={fileInputRef}
        type="file"
        multiple
        accept="video/*,audio/*,image/*,.mkv,.avi,.mov,.flv,.wmv,.m4v,.mp3,.flac,.wav,.ogg"
        className="hidden"
        onChange={(e) => {
          if (e.target.files?.length) importFiles(e.target.files);
          e.target.value = '';
        }}
      />
      <input
        ref={folderInputRef}
        type="file"
        webkitdirectory=""
        multiple
        className="hidden"
        onChange={(e) => {
          if (e.target.files?.length) linkDirectoryFiles(e.target.files);
          e.target.value = '';
        }}
      />

      {/* Header */}
      <header
        className="sticky top-0 z-20 px-4 pt-4 pb-3 backdrop-blur-md border-b border-[var(--encodal-outline)]/40"
        style={{
          background:
            'linear-gradient(180deg, var(--encodal-header-grad-start) 0%, var(--encodal-bg) 100%)',
        }}
      >
        <div className="flex items-center justify-between gap-3">
          {selectedFolder ? (
            <div className="flex items-center gap-2.5 min-w-0">
              <button
                onClick={() => setSelectedFolder(null)}
                className="p-2 rounded-full hover:bg-black/10 dark:hover:bg-white/10"
                aria-label="Back to folders"
              >
                <ArrowLeft className="w-5 h-5" />
              </button>
              <div className="min-w-0">
                <h1 className="font-display text-lg font-bold truncate">{selectedFolder}</h1>
                <p className="text-[11px] text-[var(--encodal-text-muted)] tabular-nums">
                  {folderItems.length} item{folderItems.length === 1 ? '' : 's'}
                </p>
              </div>
            </div>
          ) : (
            <div className="flex items-center gap-2.5">
              <img
                src="/assets/encodal/encodal_play_icon_1796204861732.jpg"
                alt="Encodal"
                className="w-8 h-8 rounded-lg object-cover border border-white/10"
              />
              <div>
                <h1 className="font-display text-lg font-bold leading-tight">Encodal Player</h1>
                <p className="text-[11px] text-[var(--encodal-text-muted)] tabular-nums">
                  {activeLibraryMedia.length} media · {formatFileSize(totalBytes)}
                </p>
              </div>
            </div>
          )}

          <div className="flex items-center gap-1.5">
            {selectedFolder && folderItems.length > 0 && (
              <button
                onClick={() => openMedia(folderItems[0], folderItems)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[var(--encodal-accent)] text-white text-xs font-semibold whitespace-nowrap shrink-0"
              >
                <Play className="w-3.5 h-3.5 fill-white" />
                <span>Play All</span>
              </button>
            )}
            <button
              onClick={() => setViewOptionsOpen(true)}
              className="p-2 rounded-xl bg-[var(--encodal-surface)] border border-[var(--encodal-outline)]/60 hover:border-[var(--encodal-accent)] text-[var(--encodal-text)]"
              title="View Options"
            >
              <SlidersHorizontal className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Search bar */}
        <div className="mt-3 relative">
          <Search className="w-4 h-4 text-[var(--encodal-text-muted)] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search videos, folders, streams..."
            className="w-full pl-10 pr-9 py-2 rounded-xl bg-[var(--encodal-surface)] border border-[var(--encodal-outline)]/70 text-sm focus:outline-none focus:border-[var(--encodal-accent)]"
          />
          {query && (
            <button
              onClick={() => setQuery('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-full hover:bg-black/10 dark:hover:bg-white/10"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* 4 MX-style Quick Action Buttons */}
        {!selectedFolder && (
          <div className="mt-3 flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5">
            <button
              onClick={() => setMainTab('transfer')}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[var(--encodal-surface)] border border-[var(--encodal-outline)]/70 text-xs font-medium whitespace-nowrap shrink-0 hover:border-[var(--encodal-accent)]"
            >
              <Share2 className="w-3.5 h-3.5 text-[var(--encodal-accent)]" />
              <span>File Transfer</span>
            </button>
            <button
              onClick={() => fileInputRef.current?.click()}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[var(--encodal-surface)] border border-[var(--encodal-outline)]/70 text-xs font-medium whitespace-nowrap shrink-0 hover:border-[var(--encodal-accent)]"
            >
              <Plus className="w-3.5 h-3.5 text-emerald-500" />
              <span>Add Media</span>
            </button>
            <button
              onClick={() => folderInputRef.current?.click()}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[var(--encodal-surface)] border border-[var(--encodal-outline)]/70 text-xs font-medium whitespace-nowrap shrink-0 hover:border-[var(--encodal-accent)]"
            >
              <FolderPlus className="w-3.5 h-3.5 text-amber-500" />
              <span>Link Folder</span>
            </button>
            <button
              onClick={onOpenStreamDialog}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[var(--encodal-surface)] border border-[var(--encodal-outline)]/70 text-xs font-medium whitespace-nowrap shrink-0 hover:border-[var(--encodal-accent)]"
            >
              <Link2 className="w-3.5 h-3.5 text-sky-400" />
              <span>Stream URL</span>
            </button>
          </div>
        )}
      </header>

      {/* Content */}
      <div className="flex-1 px-4 pt-3">
        {selectedFolder ? (
          folderItems.length === 0 ? (
            <div className="py-16 text-center text-sm text-[var(--encodal-text-muted)]">
              No matching files in {selectedFolder}.
            </div>
          ) : settings.libraryLayout === 'GRID' ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
              {folderItems.map((entry) => (
                <MediaGridCard
                  key={entry.id}
                  entry={entry}
                  settings={settings}
                  onPlay={() => openMedia(entry, folderItems)}
                  onMore={() => onSelectMore(entry)}
                />
              ))}
            </div>
          ) : (
            <div className="space-y-2.5">
              {folderItems.map((entry) => (
                <VideoListRow
                  key={entry.id}
                  entry={entry}
                  settings={settings}
                  isActive={activeMedia?.id === entry.id}
                  onPlay={() => openMedia(entry, folderItems)}
                  onMore={() => onSelectMore(entry)}
                />
              ))}
            </div>
          )
        ) : sortedMedia.length === 0 ? (
          <div className="mt-10 rounded-3xl bg-[var(--encodal-surface)] border border-[var(--encodal-outline)]/70 p-7 text-center max-w-md mx-auto">
            <img
              src="/assets/encodal/encodal_play_icon_1796204861732.jpg"
              alt="Encodal"
              className="w-16 h-16 rounded-2xl mx-auto mb-4 object-cover shadow-lg"
            />
            <h2 className="font-display text-lg font-bold">Your Media Library is Empty</h2>
            <p className="text-xs text-[var(--encodal-text-muted)] mt-1.5 leading-relaxed">
              Import local videos, audio, or photos from your device—stored locally in IndexedDB—or load sample HD
              network streams to test gestures and the hardware player.
            </p>
            <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
              <button
                onClick={() => fileInputRef.current?.click()}
                className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[var(--encodal-accent)] text-white text-xs font-semibold"
              >
                <Plus className="w-4 h-4" />
                <span>Add Local Media</span>
              </button>
              <button
                onClick={loadSampleStreams}
                className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-[var(--encodal-outline)] text-xs font-semibold hover:bg-black/5 dark:hover:bg-white/5"
              >
                <Sparkles className="w-4 h-4 text-[var(--encodal-accent)]" />
                <span>Sample Streams</span>
              </button>
            </div>
          </div>
        ) : settings.listViewMode === 'FOLDERS' ? (
          settings.libraryLayout === 'GRID' ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
              {folders.map(([folderName, items]) => (
                <FolderGridTile
                  key={folderName}
                  folderName={folderName}
                  items={items}
                  onClick={() => setSelectedFolder(folderName)}
                />
              ))}
            </div>
          ) : (
            <div className="space-y-2.5">
              {folders.map(([folderName, items]) => (
                <FolderListRow
                  key={folderName}
                  folderName={folderName}
                  items={items}
                  onClick={() => setSelectedFolder(folderName)}
                />
              ))}
            </div>
          )
        ) : settings.libraryLayout === 'GRID' ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
            {sortedMedia.map((entry) => (
              <MediaGridCard
                key={entry.id}
                entry={entry}
                settings={settings}
                onPlay={() => openMedia(entry, sortedMedia)}
                onMore={() => onSelectMore(entry)}
              />
            ))}
          </div>
        ) : (
          <div className="space-y-2.5">
            {sortedMedia.map((entry) => (
              <VideoListRow
                key={entry.id}
                entry={entry}
                settings={settings}
                isActive={activeMedia?.id === entry.id}
                onPlay={() => openMedia(entry, sortedMedia)}
                onMore={() => onSelectMore(entry)}
              />
            ))}
          </div>
        )}
      </div>

      {/* Floating Resume Last button */}
      {lastPlayedItem && (
        <div className="fixed bottom-20 sm:bottom-6 right-4 z-20">
          <ResumeLastPill entry={lastPlayedItem} onResume={() => openMedia(lastPlayedItem)} />
        </div>
      )}

      <ViewOptionsDialog open={viewOptionsOpen} onClose={() => setViewOptionsOpen(false)} />
    </div>
  );
};
