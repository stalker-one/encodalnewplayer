import React, { useMemo, useRef, useState } from 'react';
import {
  ArrowDownUp,
  ArrowLeft,
  Disc3,
  Folder,
  Heart,
  MoreVertical,
  Music,
  Plus,
  Search,
  Shuffle,
  User,
  X,
} from 'lucide-react';
import { MediaEntry } from '../types/media';
import { useEncodal } from '../store/useEncodalStore';
import { formatDuration, getFormatBadge } from '../utils/format';
import { PlaylistsScreen } from './PlaylistsScreen';

type MusicTab = 'Tracks' | 'Playlists' | 'Albums' | 'Artists' | 'Folders';

interface MusicScreenProps {
  onCreatePlaylist: () => void;
  onSelectMore: (entry: MediaEntry) => void;
}

export const MusicScreen: React.FC<MusicScreenProps> = ({
  onCreatePlaylist,
  onSelectMore,
}) => {
  const { activeLibraryMedia, openMedia, importFiles, toggleFavorite, activeMedia } = useEncodal();
  const [tab, setTab] = useState<MusicTab>('Tracks');
  const [query, setQuery] = useState('');
  const [sortAsc, setSortAsc] = useState(true);
  const [selectedGroup, setSelectedGroup] = useState<string | null>(null);
  const audioInputRef = useRef<HTMLInputElement | null>(null);

  const audioItems = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = activeLibraryMedia.filter((m) => {
      if (m.kind !== 'audio') return false;
      if (!q) return true;
      return (
        m.title.toLowerCase().includes(q) ||
        (m.artist || '').toLowerCase().includes(q) ||
        (m.album || '').toLowerCase().includes(q) ||
        m.folderName.toLowerCase().includes(q)
      );
    });
    return [...list].sort((a, b) =>
      sortAsc ? a.title.localeCompare(b.title) : b.title.localeCompare(a.title)
    );
  }, [activeLibraryMedia, query, sortAsc]);

  const grouped = useMemo(() => {
    const map = new Map<string, MediaEntry[]>();
    for (const item of audioItems) {
      const key =
        tab === 'Albums'
          ? item.album || item.folderName || 'Unknown Album'
          : tab === 'Artists'
          ? item.artist || 'Local Artist'
          : item.folderName || 'Music';
      const arr = map.get(key) || [];
      arr.push(item);
      map.set(key, arr);
    }
    return Array.from(map.entries()).sort((a, b) => a[0].localeCompare(b[0]));
  }, [audioItems, tab]);

  const shuffleAll = () => {
    if (audioItems.length === 0) return;
    const shuffled = [...audioItems].sort(() => Math.random() - 0.5);
    openMedia(shuffled[0], shuffled, 'music');
  };

  const renderTrackRow = (entry: MediaEntry, queue: MediaEntry[]) => (
    <div
      key={entry.id}
      className={`flex items-center gap-3 p-3 rounded-2xl bg-[var(--encodal-surface)] border transition ${
        activeMedia?.id === entry.id
          ? 'border-[var(--encodal-accent)]'
          : 'border-[var(--encodal-outline)]/60'
      }`}
    >
      <button
        onClick={() => openMedia(entry, queue, 'music')}
        className="flex-1 min-w-0 flex items-center gap-3 text-left"
      >
        <div className="w-11 h-11 rounded-xl bg-[var(--encodal-accent)]/15 text-[var(--encodal-accent)] flex items-center justify-center shrink-0">
          <Disc3 className="w-5 h-5" />
        </div>
        <div className="min-w-0">
          <p className="text-sm font-medium truncate">{entry.title}</p>
          <p className="text-xs text-[var(--encodal-text-muted)] truncate tabular-nums">
            {entry.artist || 'Local Artist'} · {getFormatBadge(entry.title, entry.mimeType)}
            {entry.durationMs > 0 ? ` · ${formatDuration(entry.durationMs)}` : ''}
          </p>
        </div>
      </button>
      <button
        onClick={() => toggleFavorite(entry.id)}
        className="p-2 rounded-full hover:bg-black/5 dark:hover:bg-white/5"
        aria-label="Favorite"
      >
        <Heart
          className={`w-4 h-4 ${
            entry.isFavorite ? 'text-rose-500 fill-rose-500' : 'text-[var(--encodal-text-muted)]'
          }`}
        />
      </button>
      <button
        onClick={() => onSelectMore(entry)}
        className="p-2 rounded-full hover:bg-black/5 dark:hover:bg-white/5 text-[var(--encodal-text-muted)]"
        aria-label="More"
      >
        <MoreVertical className="w-4 h-4" />
      </button>
    </div>
  );

  return (
    <div className="flex flex-col min-h-full pb-24">
      <input
        ref={audioInputRef}
        type="file"
        multiple
        accept="audio/*,.mp3,.m4a,.flac,.wav,.ogg,.aac,.opus"
        className="hidden"
        onChange={(e) => {
          if (e.target.files?.length) importFiles(e.target.files, 'Music');
          e.target.value = '';
        }}
      />

      <header
        className="sticky top-0 z-20 px-3 sm:px-5 pt-3.5 pb-3 backdrop-blur-md border-b border-[var(--encodal-outline)]/40"
        style={{
          background:
            'linear-gradient(180deg, var(--encodal-header-grad-start) 0%, var(--encodal-bg) 100%)',
        }}
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0 flex-1">
            {selectedGroup && (
              <button
                onClick={() => setSelectedGroup(null)}
                className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-full hover:bg-black/10 dark:hover:bg-white/10 shrink-0"
              >
                <ArrowLeft className="w-5 h-5" />
              </button>
            )}
            <div className="min-w-0 flex-1">
              <h1 className="font-display text-base sm:text-lg font-bold truncate">
                {selectedGroup || 'Music'}
              </h1>
              <p className="text-[11px] text-[var(--encodal-text-muted)] tabular-nums truncate">
                {audioItems.length} audio track{audioItems.length === 1 ? '' : 's'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {audioItems.length > 0 && (
              <button
                onClick={shuffleAll}
                className="flex items-center gap-1.5 px-2.5 sm:px-3 min-h-[38px] rounded-xl bg-[var(--encodal-accent)] text-white text-xs font-semibold whitespace-nowrap shrink-0"
                title="Shuffle All"
              >
                <Shuffle className="w-3.5 h-3.5" />
                <span className="hidden min-[380px]:inline">Shuffle All</span>
              </button>
            )}
            <button
              onClick={() => setSortAsc((s) => !s)}
              className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl bg-[var(--encodal-surface)] border border-[var(--encodal-outline)]/70"
              title="Toggle A-Z sort"
            >
              <ArrowDownUp className="w-4 h-4" />
            </button>
            <button
              onClick={() => audioInputRef.current?.click()}
              className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl bg-[var(--encodal-surface)] border border-[var(--encodal-outline)]/70"
              title="Import audio files"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* 5 Tabs */}
        <div className="mt-3 flex gap-1.5 overflow-x-auto no-scrollbar">
          {(['Tracks', 'Playlists', 'Albums', 'Artists', 'Folders'] as MusicTab[]).map((t) => (
            <button
              key={t}
              onClick={() => {
                setTab(t);
                setSelectedGroup(null);
              }}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 transition ${
                tab === t
                  ? 'bg-[var(--encodal-accent)] text-white'
                  : 'bg-[var(--encodal-surface)] text-[var(--encodal-text-secondary)] border border-[var(--encodal-outline)]/60'
              }`}
            >
              {t}
            </button>
          ))}
        </div>

        {tab !== 'Playlists' && (
          <div className="mt-3 relative">
            <Search className="w-4 h-4 text-[var(--encodal-text-muted)] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search tracks, artists, albums..."
              className="w-full pl-10 pr-8 py-2 rounded-xl bg-[var(--encodal-surface)] border border-[var(--encodal-outline)]/70 text-sm focus:outline-none focus:border-[var(--encodal-accent)]"
            />
            {query && (
              <button
                onClick={() => setQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        )}
      </header>

      <div className="flex-1 px-4 pt-3">
        {tab === 'Playlists' ? (
          <PlaylistsScreen onCreatePlaylist={onCreatePlaylist} onSelectMore={onSelectMore} />
        ) : audioItems.length === 0 ? (
          <div className="mt-10 p-7 rounded-3xl bg-[var(--encodal-surface)] border border-[var(--encodal-outline)]/60 text-center max-w-md mx-auto">
            <Music className="w-12 h-12 text-[var(--encodal-accent)] mx-auto mb-3" />
            <h2 className="font-display text-base font-bold">No Audio Tracks Yet</h2>
            <p className="text-xs text-[var(--encodal-text-muted)] mt-1">
              Import MP3, FLAC, M4A, WAV, or OGG files for vinyl deck playback and 5-band EQ.
            </p>
            <button
              onClick={() => audioInputRef.current?.click()}
              className="mt-4 px-4 py-2.5 rounded-xl bg-[var(--encodal-accent)] text-white text-xs font-semibold"
            >
              Import Audio
            </button>
          </div>
        ) : tab === 'Tracks' ? (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-2.5">
            {audioItems.map((entry) => renderTrackRow(entry, audioItems))}
          </div>
        ) : selectedGroup ? (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-2.5">
            {(grouped.find(([name]) => name === selectedGroup)?.[1] || []).map((entry, _, arr) =>
              renderTrackRow(entry, arr)
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {grouped.map(([name, items]) => (
              <button
                key={name}
                onClick={() => setSelectedGroup(name)}
                className="w-full flex items-center gap-3 p-3.5 rounded-2xl bg-[var(--encodal-surface)] border border-[var(--encodal-outline)]/60 text-left"
              >
                <div className="w-11 h-11 rounded-xl bg-[var(--encodal-accent)]/15 text-[var(--encodal-accent)] flex items-center justify-center shrink-0">
                  {tab === 'Artists' ? (
                    <User className="w-5 h-5" />
                  ) : tab === 'Folders' ? (
                    <Folder className="w-5 h-5" />
                  ) : (
                    <Disc3 className="w-5 h-5" />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold truncate">{name}</p>
                  <p className="text-xs text-[var(--encodal-text-muted)] tabular-nums">
                    {items.length} track{items.length === 1 ? '' : 's'}
                  </p>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
