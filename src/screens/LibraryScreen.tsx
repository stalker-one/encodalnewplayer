import React, { useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  FolderPlus,
  Link2,
  Play,
  Plus,
  RefreshCw,
  Search,
  Share2,
  ShieldCheck,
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
    androidPermission,
    isScanningDeviceMedia,
    requestDeviceMediaAccess,
    refreshDeviceMediaLibrary,
    openDevicePermissionSettings,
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

  const showAndroidLimitedBar =
    androidPermission.isAndroid && androidPermission.status === 'limited';
  const showAndroidDeniedBar =
    androidPermission.isAndroid && androidPermission.status === 'denied';

  return (
    <div className="relative flex flex-col min-h-full w-full min-w-0 pb-4">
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
        className="sticky top-0 z-20 px-3 sm:px-5 pt-3.5 pb-3 backdrop-blur-md border-b border-[var(--encodal-outline)]/40"
        style={{
          background:
            'linear-gradient(180deg, var(--encodal-header-grad-start) 0%, var(--encodal-bg) 100%)',
        }}
      >
        <div className="flex items-center justify-between gap-2.5">
          {selectedFolder ? (
            <div className="flex items-center gap-2 min-w-0 flex-1">
              <button
                onClick={() => setSelectedFolder(null)}
                className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-full hover:bg-black/10 dark:hover:bg-white/10 shrink-0"
                aria-label="Back to folders"
              >
                <ArrowLeft className="w-5 h-5" />
              </button>
              <div className="min-w-0 flex-1">
                <h1 className="font-display text-base sm:text-lg font-bold truncate">
                  {selectedFolder}
                </h1>
                <p className="text-[11px] text-[var(--encodal-text-muted)] tabular-nums">
                  {folderItems.length} item{folderItems.length === 1 ? '' : 's'}
                </p>
              </div>
            </div>
          ) : (
            <div className="flex items-center gap-2.5 min-w-0 flex-1">
              <img
                src="/assets/encodal/encodal_play_icon_1796204861732.jpg"
                alt="Encodal"
                className="w-8 h-8 rounded-lg object-cover border border-white/10 shrink-0"
              />
              <div className="min-w-0">
                <h1 className="font-display text-base sm:text-lg font-bold leading-tight truncate">
                  Encodal Player
                </h1>
                <p className="text-[11px] text-[var(--encodal-text-muted)] tabular-nums truncate">
                  {activeLibraryMedia.length} media · {formatFileSize(totalBytes)}
                </p>
              </div>
            </div>
          )}

          <div className="flex items-center gap-1.5 shrink-0">
            {selectedFolder && folderItems.length > 0 && (
              <button
                onClick={() => openMedia(folderItems[0], folderItems)}
                className="flex items-center gap-1.5 px-3 min-h-[38px] rounded-xl bg-[var(--encodal-accent)] text-white text-xs font-semibold whitespace-nowrap shrink-0"
              >
                <Play className="w-3.5 h-3.5 fill-white" />
                <span>Play All</span>
              </button>
            )}
            {androidPermission.isAndroid && (
              <button
                onClick={refreshDeviceMediaLibrary}
                className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl bg-[var(--encodal-surface)] border border-[var(--encodal-outline)]/60 hover:border-[var(--encodal-accent)] text-[var(--encodal-text)]"
                title="Refresh device media"
                aria-label="Refresh device media"
              >
                <RefreshCw
                  className={`w-4 h-4 ${isScanningDeviceMedia ? 'animate-spin text-[var(--encodal-accent)]' : ''}`}
                />
              </button>
            )}
            <button
              onClick={() => setViewOptionsOpen(true)}
              className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl bg-[var(--encodal-surface)] border border-[var(--encodal-outline)]/60 hover:border-[var(--encodal-accent)] text-[var(--encodal-text)]"
              title="View Options"
              aria-label="View Options"
            >
              <SlidersHorizontal className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Search bar */}
        <div className="mt-2.5 relative">
          <Search className="w-4 h-4 text-[var(--encodal-text-muted)] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search videos, music, photos..."
            className="w-full pl-10 pr-9 py-2 rounded-xl bg-[var(--encodal-surface)] border border-[var(--encodal-outline)]/70 text-sm focus:outline-none focus:border-[var(--encodal-accent)]"
          />
          {query && (
            <button
              onClick={() => setQuery('')}
              className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 rounded-full hover:bg-black/10 dark:hover:bg-white/10"
              aria-label="Clear search"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Quick Action Buttons */}
        {!selectedFolder && (
          <div className="mt-2.5 flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5">
            {androidPermission.isAndroid && (
              <button
                onClick={requestDeviceMediaAccess}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[var(--encodal-surface)] border border-[var(--encodal-outline)]/70 text-xs font-medium whitespace-nowrap shrink-0 hover:border-[var(--encodal-accent)]"
              >
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
                <span>
                  {androidPermission.status === 'limited' ? 'Manage Access' : 'Media Access'}
                </span>
              </button>
            )}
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
      <div className="flex-1 min-w-0 px-2.5 sm:px-5 pt-3 pb-5 space-y-3 overflow-x-hidden">
        {/* Android Partial / Denied Permission Banner */}
        {showAndroidLimitedBar && (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 p-3.5 rounded-2xl bg-[var(--encodal-surface)] border border-[var(--encodal-outline)]/70">
            <div className="min-w-0">
              <p className="text-xs font-semibold">Limited Media Access Active</p>
              <p className="text-[11px] text-[var(--encodal-text-muted)] mt-0.5">
                Showing selected device photos, videos, or permitted audio.
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0 flex-wrap">
              <button
                onClick={requestDeviceMediaAccess}
                className="px-3 py-2 rounded-xl bg-[var(--encodal-accent)] text-white text-xs font-semibold whitespace-nowrap"
              >
                Select More / Allow All
              </button>
              <button
                onClick={openDevicePermissionSettings}
                className="px-3 py-2 rounded-xl border border-[var(--encodal-outline)] text-xs font-semibold whitespace-nowrap"
              >
                App Settings
              </button>
            </div>
          </div>
        )}

        {showAndroidDeniedBar && (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 p-3.5 rounded-2xl bg-[var(--encodal-surface)] border border-[var(--encodal-outline)]/70">
            <div className="min-w-0">
              <p className="text-xs font-semibold">Media Permission Required</p>
              <p className="text-[11px] text-[var(--encodal-text-muted)] mt-0.5">
                Allow access to device videos, photos, and audio to display your library automatically.
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0 flex-wrap">
              <button
                onClick={requestDeviceMediaAccess}
                className="px-3 py-2 rounded-xl bg-[var(--encodal-accent)] text-white text-xs font-semibold whitespace-nowrap"
              >
                Grant Access
              </button>
              <button
                onClick={openDevicePermissionSettings}
                className="px-3 py-2 rounded-xl border border-[var(--encodal-outline)] text-xs font-semibold whitespace-nowrap"
              >
                Settings
              </button>
            </div>
          </div>
        )}

        {selectedFolder ? (
          folderItems.length === 0 ? (
            <div className="py-16 text-center text-sm text-[var(--encodal-text-muted)]">
              No matching files in {selectedFolder}.
            </div>
          ) : settings.libraryLayout === 'GRID' ? (
            <div className="grid grid-cols-2 min-[420px]:grid-cols-3 md:grid-cols-4 xl:grid-cols-5 gap-2.5 sm:gap-3 min-w-0 items-stretch">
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
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-2.5 min-w-0">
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
          <div className="mt-8 rounded-3xl bg-[var(--encodal-surface)] border border-[var(--encodal-outline)]/70 p-6 sm:p-7 text-center max-w-md mx-auto">
            <img
              src="/assets/encodal/encodal_play_icon_1796204861732.jpg"
              alt="Encodal"
              className="w-16 h-16 rounded-2xl mx-auto mb-4 object-cover shadow-lg"
            />
            <h2 className="font-display text-lg font-bold">
              {androidPermission.isAndroid && androidPermission.status === 'denied'
                ? 'Allow Device Media Access'
                : 'Your Media Library is Empty'}
            </h2>
            <p className="text-xs text-[var(--encodal-text-muted)] mt-1.5 leading-relaxed">
              {androidPermission.isAndroid
                ? 'Grant access to videos, photos, and audio to populate your library automatically, or load sample HD streams.'
                : 'Import local videos, audio, or photos from your device—stored locally in IndexedDB—or load sample HD network streams.'}
            </p>
            <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
              {androidPermission.isAndroid ? (
                <button
                  onClick={
                    androidPermission.status === 'granted'
                      ? refreshDeviceMediaLibrary
                      : requestDeviceMediaAccess
                  }
                  className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[var(--encodal-accent)] text-white text-xs font-semibold"
                >
                  <ShieldCheck className="w-4 h-4" />
                  <span>
                    {androidPermission.status === 'granted'
                      ? 'Scan Device Media'
                      : 'Grant Media Access'}
                  </span>
                </button>
              ) : (
                <button
                  onClick={() => fileInputRef.current?.click()}
                  className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[var(--encodal-accent)] text-white text-xs font-semibold"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add Local Media</span>
                </button>
              )}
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
            <div className="grid grid-cols-2 min-[420px]:grid-cols-3 md:grid-cols-4 xl:grid-cols-5 gap-2.5 sm:gap-3 min-w-0 items-stretch">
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
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-2.5">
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
          <div className="grid grid-cols-2 min-[420px]:grid-cols-3 md:grid-cols-4 xl:grid-cols-5 gap-2.5 sm:gap-3 min-w-0 items-stretch">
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
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-2.5">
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
        <div className="fixed bottom-20 sm:bottom-6 right-3 sm:right-5 z-20 max-w-[calc(100vw-1.5rem)]">
          <ResumeLastPill entry={lastPlayedItem} onResume={() => openMedia(lastPlayedItem)} />
        </div>
      )}

      <ViewOptionsDialog open={viewOptionsOpen} onClose={() => setViewOptionsOpen(false)} />
    </div>
  );
};
