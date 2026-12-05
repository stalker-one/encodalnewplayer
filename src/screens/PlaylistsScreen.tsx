import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Disc3,
  Heart,
  ListMusic,
  Play,
  Plus,
  Trash2,
} from 'lucide-react';
import { MediaEntry, Playlist } from '../types/media';
import { useEncodal } from '../store/useEncodalStore';
import { formatDuration } from '../utils/format';

interface PlaylistsScreenProps {
  onCreatePlaylist: () => void;
  onSelectMore: (entry: MediaEntry) => void;
}

export const PlaylistsScreen: React.FC<PlaylistsScreenProps> = ({
  onCreatePlaylist,
  onSelectMore,
}) => {
  const {
    activeLibraryMedia,
    playlists,
    openMedia,
    deletePlaylist,
    removeFromPlaylist,
    setMainTab,
  } = useEncodal();
  const [openedPlaylist, setOpenedPlaylist] = useState<Playlist | null>(null);

  const favorites = useMemo(
    () => activeLibraryMedia.filter((m) => m.isFavorite),
    [activeLibraryMedia]
  );

  const recentlyPlayed = useMemo(
    () =>
      [...activeLibraryMedia]
        .filter((m) => m.lastPlayedAt > 0)
        .sort((a, b) => b.lastPlayedAt - a.lastPlayedAt)
        .slice(0, 12),
    [activeLibraryMedia]
  );

  const mediaMap = useMemo(
    () => new Map(activeLibraryMedia.map((m) => [m.id, m])),
    [activeLibraryMedia]
  );

  if (openedPlaylist) {
    const plItems = openedPlaylist.itemIds
      .map((id) => mediaMap.get(id))
      .filter((x): x is MediaEntry => Boolean(x));

    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <button
              onClick={() => setOpenedPlaylist(null)}
              className="p-2 rounded-full hover:bg-black/10 dark:hover:bg-white/10"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div>
              <h2 className="font-display text-lg font-bold">{openedPlaylist.name}</h2>
              <p className="text-xs text-[var(--encodal-text-muted)] tabular-nums">
                {plItems.length} item{plItems.length === 1 ? '' : 's'}
              </p>
            </div>
          </div>
          {plItems.length > 0 && (
            <button
              onClick={() => openMedia(plItems[0], plItems)}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[var(--encodal-accent)] text-white text-xs font-semibold"
            >
              <Play className="w-3.5 h-3.5 fill-white" />
              <span>Play All</span>
            </button>
          )}
        </div>

        {plItems.length === 0 ? (
          <p className="py-12 text-center text-sm text-[var(--encodal-text-muted)]">
            This playlist has no tracks yet. Use ⋮ on any media to add it.
          </p>
        ) : (
          <div className="space-y-2">
            {plItems.map((entry) => (
              <div
                key={entry.id}
                className="flex items-center gap-3 p-3 rounded-2xl bg-[var(--encodal-surface)] border border-[var(--encodal-outline)]/60"
              >
                <button
                  onClick={() => openMedia(entry, plItems)}
                  className="flex-1 min-w-0 text-left flex items-center gap-3"
                >
                  <div className="w-10 h-10 rounded-xl bg-[var(--encodal-accent)]/15 text-[var(--encodal-accent)] flex items-center justify-center shrink-0">
                    <Disc3 className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-medium truncate">{entry.title}</p>
                    <p className="text-xs text-[var(--encodal-text-muted)] tabular-nums">
                      {entry.durationMs > 0 ? formatDuration(entry.durationMs) : 'Stream'}
                    </p>
                  </div>
                </button>
                <button
                  onClick={() => removeFromPlaylist(openedPlaylist.id, entry.id)}
                  className="p-2 rounded-full hover:bg-rose-500/15 text-rose-400"
                  title="Remove from playlist"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Encodal Music Hero Card */}
      <div className="relative overflow-hidden rounded-3xl p-5 border border-white/10 text-white shadow-xl bg-gradient-to-br from-[#0051FF] via-[#0F172A] to-[#090B0E]">
        <div className="relative z-10 flex items-center justify-between gap-4">
          <div>
            <p className="font-mono-label text-[11px] uppercase tracking-widest text-[#60A5FA]">
              Encodal Music
            </p>
            <h2 className="font-display text-xl font-bold mt-1">Collections &amp; Mixes</h2>
            <p className="text-xs text-white/75 mt-1">
              {favorites.length} favorites · {playlists.length} custom playlists
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              {favorites.length > 0 && (
                <button
                  onClick={() => openMedia(favorites[0], favorites)}
                  className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white text-[#090B0E] text-xs font-bold"
                >
                  <Heart className="w-3.5 h-3.5 fill-rose-500 text-rose-500" />
                  <span>Play Favorites</span>
                </button>
              )}
              <button
                onClick={onCreatePlaylist}
                className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/15 border border-white/20 text-xs font-semibold"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>New Playlist</span>
              </button>
            </div>
          </div>
          <Disc3 className="w-16 h-16 text-white/20 shrink-0" />
        </div>
      </div>

      {/* Recently Played */}
      {recentlyPlayed.length > 0 && (
        <div>
          <h3 className="font-display text-sm font-bold mb-2.5">Recently Played</h3>
          <div className="flex gap-3 overflow-x-auto no-scrollbar pb-1">
            {recentlyPlayed.map((item) => (
              <button
                key={item.id}
                onClick={() => openMedia(item, recentlyPlayed)}
                onContextMenu={(e) => {
                  e.preventDefault();
                  onSelectMore(item);
                }}
                className="w-36 shrink-0 rounded-2xl overflow-hidden bg-[var(--encodal-surface)] border border-[var(--encodal-outline)]/60 text-left"
              >
                <div className="aspect-video bg-black/40 flex items-center justify-center">
                  {item.thumbnailDataUrl ? (
                    <img src={item.thumbnailDataUrl} alt="" className="w-full h-full object-cover" />
                  ) : (
                    <Disc3 className="w-6 h-6 text-[#60A5FA]" />
                  )}
                </div>
                <div className="p-2.5">
                  <p className="text-xs font-medium truncate">{item.title}</p>
                  <p className="text-[10px] text-[var(--encodal-text-muted)] truncate mt-0.5">
                    {item.folderName}
                  </p>
                </div>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Custom Playlists */}
      <div>
        <div className="flex items-center justify-between mb-2.5">
          <h3 className="font-display text-sm font-bold">Custom Playlists</h3>
          <button
            onClick={onCreatePlaylist}
            className="text-xs font-semibold text-[var(--encodal-accent)] flex items-center gap-1"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Create</span>
          </button>
        </div>

        {playlists.length === 0 ? (
          <div className="p-6 rounded-2xl bg-[var(--encodal-surface)] border border-[var(--encodal-outline)]/60 text-center">
            <ListMusic className="w-8 h-8 text-[var(--encodal-text-muted)] mx-auto mb-2" />
            <p className="text-sm font-medium">No Custom Playlists</p>
            <p className="text-xs text-[var(--encodal-text-muted)] mt-1">
              Organize your audio or video tracks into quick mixes.
            </p>
            <button
              onClick={() => setMainTab('library')}
              className="mt-3 text-xs font-semibold text-[var(--encodal-accent)]"
            >
              Browse Library
            </button>
          </div>
        ) : (
          <div className="space-y-2">
            {playlists.map((pl) => (
              <div
                key={pl.id}
                className="flex items-center gap-3 p-3.5 rounded-2xl bg-[var(--encodal-surface)] border border-[var(--encodal-outline)]/60"
              >
                <button
                  onClick={() => setOpenedPlaylist(pl)}
                  className="flex-1 min-w-0 flex items-center gap-3 text-left"
                >
                  <div className="w-11 h-11 rounded-xl bg-[var(--encodal-accent)]/15 text-[var(--encodal-accent)] flex items-center justify-center shrink-0">
                    <ListMusic className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold truncate">{pl.name}</p>
                    <p className="text-xs text-[var(--encodal-text-muted)] tabular-nums">
                      {pl.itemIds.length} track{pl.itemIds.length === 1 ? '' : 's'}
                    </p>
                  </div>
                </button>
                <button
                  onClick={() => deletePlaylist(pl.id)}
                  className="p-2 rounded-full hover:bg-rose-500/15 text-[var(--encodal-text-muted)] hover:text-rose-400"
                  title="Delete playlist"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
