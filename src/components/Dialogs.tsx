import React, { useState } from 'react';
import {
  Check,
  Download,
  Edit3,
  Heart,
  Info,
  ListPlus,
  Lock,
  Play,
  Scissors,
  Share2,
  Trash2,
  X,
} from 'lucide-react';
import { MediaEntry } from '../types/media';
import { useEncodal } from '../store/useEncodalStore';
import { formatDateShort, formatDuration, formatFileSize, getFormatBadge } from '../utils/format';

export const AddStreamDialog: React.FC<{
  open: boolean;
  onClose: () => void;
}> = ({ open, onClose }) => {
  const { addStream, loadSampleStreams } = useEncodal();
  const [url, setUrl] = useState('');
  const [title, setTitle] = useState('');

  if (!open) return null;

  const submit = (autoPlay: boolean) => {
    if (!url.trim()) return;
    addStream(title, url, autoPlay);
    setUrl('');
    setTitle('');
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/65 backdrop-blur-xs p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-2xl bg-[var(--encodal-surface)] border border-[var(--encodal-outline)] p-5 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-display text-lg font-bold">Open Network Stream</h2>
          <button onClick={onClose} className="p-1.5 rounded-full hover:bg-black/10 dark:hover:bg-white/10">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-3">
          <div>
            <label className="block text-xs font-medium text-[var(--encodal-text-secondary)] mb-1">
              Stream URL (MP4, WebM, HLS .m3u8)
            </label>
            <input
              type="url"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://example.com/video.m3u8"
              className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--encodal-bg)] border border-[var(--encodal-outline)] text-sm focus:outline-none focus:border-[var(--encodal-accent)]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[var(--encodal-text-secondary)] mb-1">
              Title (optional)
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Live Feed / Movie"
              className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--encodal-bg)] border border-[var(--encodal-outline)] text-sm focus:outline-none focus:border-[var(--encodal-accent)]"
            />
          </div>
        </div>

        <div className="flex items-center justify-between gap-2 mt-5">
          <button
            onClick={() => {
              loadSampleStreams();
              onClose();
            }}
            className="text-xs font-medium text-[var(--encodal-accent)] hover:underline"
          >
            Load Sample Streams
          </button>
          <div className="flex gap-2">
            <button
              onClick={() => submit(false)}
              disabled={!url.trim()}
              className="px-3.5 py-2 rounded-xl border border-[var(--encodal-outline)] text-xs font-semibold disabled:opacity-40"
            >
              Save
            </button>
            <button
              onClick={() => submit(true)}
              disabled={!url.trim()}
              className="px-4 py-2 rounded-xl bg-[var(--encodal-accent)] text-white text-xs font-semibold disabled:opacity-40"
            >
              Stream Now
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export const CreatePlaylistDialog: React.FC<{
  open: boolean;
  onClose: () => void;
  initialMediaId?: string;
}> = ({ open, onClose, initialMediaId }) => {
  const { createPlaylist } = useEncodal();
  const [name, setName] = useState('');

  if (!open) return null;

  const submit = () => {
    if (!name.trim()) return;
    createPlaylist(name, initialMediaId ? [initialMediaId] : []);
    setName('');
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/65 backdrop-blur-xs p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-sm rounded-2xl bg-[var(--encodal-surface)] border border-[var(--encodal-outline)] p-5 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 className="font-display text-lg font-bold mb-3">Create Playlist</h2>
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Night Drive, Chill Mix..."
          autoFocus
          onKeyDown={(e) => e.key === 'Enter' && submit()}
          className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--encodal-bg)] border border-[var(--encodal-outline)] text-sm focus:outline-none focus:border-[var(--encodal-accent)]"
        />
        <div className="flex justify-end gap-2 mt-4">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-xs font-semibold text-[var(--encodal-text-secondary)]"
          >
            Cancel
          </button>
          <button
            onClick={submit}
            disabled={!name.trim()}
            className="px-4 py-2 rounded-xl bg-[var(--encodal-accent)] text-white text-xs font-semibold disabled:opacity-40"
          >
            Create
          </button>
        </div>
      </div>
    </div>
  );
};

export const AddToPlaylistDialog: React.FC<{
  entry: MediaEntry | null;
  onClose: () => void;
}> = ({ entry, onClose }) => {
  const { playlists, addToPlaylist, createPlaylist } = useEncodal();
  const [newName, setNewName] = useState('');

  if (!entry) return null;

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/65 backdrop-blur-xs p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-sm rounded-2xl bg-[var(--encodal-surface)] border border-[var(--encodal-outline)] p-5 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-display text-base font-bold truncate">Add to Playlist</h2>
          <button onClick={onClose} className="p-1 rounded-full hover:bg-black/10 dark:hover:bg-white/10">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex gap-2 mb-3">
          <input
            type="text"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="New playlist name..."
            className="flex-1 px-3 py-2 rounded-xl bg-[var(--encodal-bg)] border border-[var(--encodal-outline)] text-xs"
          />
          <button
            onClick={() => {
              if (!newName.trim()) return;
              createPlaylist(newName, [entry.id]);
              setNewName('');
              onClose();
            }}
            className="px-3 py-2 rounded-xl bg-[var(--encodal-accent)] text-white text-xs font-semibold"
          >
            Create
          </button>
        </div>

        <div className="max-h-56 overflow-y-auto space-y-1.5">
          {playlists.length === 0 && (
            <p className="text-xs text-[var(--encodal-text-muted)] py-4 text-center">No playlists yet.</p>
          )}
          {playlists.map((pl) => {
            const added = pl.itemIds.includes(entry.id);
            return (
              <button
                key={pl.id}
                onClick={() => {
                  addToPlaylist(pl.id, entry.id);
                  onClose();
                }}
                className="w-full flex items-center justify-between px-3 py-2.5 rounded-xl hover:bg-black/5 dark:hover:bg-white/5 text-left"
              >
                <div>
                  <p className="text-sm font-medium">{pl.name}</p>
                  <p className="text-[11px] text-[var(--encodal-text-muted)]">{pl.itemIds.length} tracks</p>
                </div>
                {added && <Check className="w-4 h-4 text-[var(--encodal-accent)]" />}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export const MediaInfoDialog: React.FC<{
  entry: MediaEntry | null;
  onClose: () => void;
}> = ({ entry, onClose }) => {
  if (!entry) return null;

  const rows: Array<[string, string]> = [
    ['Title', entry.title],
    ['Format', getFormatBadge(entry.title, entry.mimeType)],
    ['MIME Type', entry.mimeType],
    ['Folder', entry.folderName],
    ['Duration', entry.durationMs > 0 ? formatDuration(entry.durationMs) : 'Live / Unknown'],
    ['Size', formatFileSize(entry.sizeBytes)],
    ['Resolution', entry.width > 0 ? `${entry.width} × ${entry.height}` : 'N/A'],
    ['Plays', String(entry.playCount)],
    ['Added', formatDateShort(entry.addedAt)],
    ['Source', entry.isStream ? entry.uri : 'Local IndexedDB Vault'],
  ];

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/65 backdrop-blur-xs p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-2xl bg-[var(--encodal-surface)] border border-[var(--encodal-outline)] p-5 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-display text-lg font-bold">Media Properties</h2>
          <button onClick={onClose} className="p-1.5 rounded-full hover:bg-black/10 dark:hover:bg-white/10">
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="space-y-2.5 text-xs">
          {rows.map(([k, v]) => (
            <div key={k} className="flex justify-between gap-4 border-b border-[var(--encodal-outline)]/40 pb-2">
              <span className="text-[var(--encodal-text-muted)] shrink-0">{k}</span>
              <span className="text-[var(--encodal-text)] font-medium text-right break-all tabular-nums">{v}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export const RenameDialog: React.FC<{
  entry: MediaEntry | null;
  onClose: () => void;
}> = ({ entry, onClose }) => {
  const { renameMedia } = useEncodal();
  const [name, setName] = useState(entry?.title || '');

  React.useEffect(() => {
    setName(entry?.title || '');
  }, [entry]);

  if (!entry) return null;

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/65 backdrop-blur-xs p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-sm rounded-2xl bg-[var(--encodal-surface)] border border-[var(--encodal-outline)] p-5 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 className="font-display text-lg font-bold mb-3">Rename Media</h2>
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          autoFocus
          className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--encodal-bg)] border border-[var(--encodal-outline)] text-sm"
        />
        <div className="flex justify-end gap-2 mt-4">
          <button onClick={onClose} className="px-4 py-2 text-xs font-semibold text-[var(--encodal-text-secondary)]">
            Cancel
          </button>
          <button
            onClick={() => {
              renameMedia(entry.id, name);
              onClose();
            }}
            className="px-4 py-2 rounded-xl bg-[var(--encodal-accent)] text-white text-xs font-semibold"
          >
            Save
          </button>
        </div>
      </div>
    </div>
  );
};

export const CutTrimDialog: React.FC<{
  entry: MediaEntry | null;
  onClose: () => void;
}> = ({ entry, onClose }) => {
  const { updateMediaEntry, showToast } = useEncodal();
  const totalSec = entry && entry.durationMs > 0 ? Math.floor(entry.durationMs / 1000) : 60;
  const [startSec, setStartSec] = useState(0);
  const [endSec, setEndSec] = useState(totalSec);

  React.useEffect(() => {
    setStartSec(0);
    setEndSec(entry && entry.durationMs > 0 ? Math.floor(entry.durationMs / 1000) : 60);
  }, [entry]);

  if (!entry) return null;

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/65 backdrop-blur-xs p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-sm rounded-2xl bg-[var(--encodal-surface)] border border-[var(--encodal-outline)] p-5 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 className="font-display text-lg font-bold mb-1">Set Trim / Start Point</h2>
        <p className="text-xs text-[var(--encodal-text-muted)] mb-4 truncate">{entry.title}</p>
        <div className="space-y-3">
          <div>
            <div className="flex justify-between text-xs mb-1">
              <span>Start Offset</span>
              <span className="font-mono-label tabular-nums">{formatDuration(startSec * 1000)}</span>
            </div>
            <input
              type="range"
              min={0}
              max={Math.max(1, endSec - 1)}
              value={startSec}
              onChange={(e) => setStartSec(Number(e.target.value))}
              className="encodal-range w-full bg-[var(--encodal-outline)]"
            />
          </div>
          <div>
            <div className="flex justify-between text-xs mb-1">
              <span>End Point</span>
              <span className="font-mono-label tabular-nums">{formatDuration(endSec * 1000)}</span>
            </div>
            <input
              type="range"
              min={Math.min(totalSec, startSec + 1)}
              max={Math.max(1, totalSec)}
              value={endSec}
              onChange={(e) => setEndSec(Number(e.target.value))}
              className="encodal-range w-full bg-[var(--encodal-outline)]"
            />
          </div>
        </div>
        <div className="flex justify-end gap-2 mt-5">
          <button onClick={onClose} className="px-4 py-2 text-xs font-semibold text-[var(--encodal-text-secondary)]">
            Cancel
          </button>
          <button
            onClick={() => {
              updateMediaEntry(entry.id, { lastPositionMs: startSec * 1000 });
              showToast(`Clip range set: ${formatDuration(startSec * 1000)} – ${formatDuration(endSec * 1000)}`);
              onClose();
            }}
            className="px-4 py-2 rounded-xl bg-[var(--encodal-accent)] text-white text-xs font-semibold"
          >
            Apply Range
          </button>
        </div>
      </div>
    </div>
  );
};

export const MediaActionsSheet: React.FC<{
  entry: MediaEntry | null;
  onClose: () => void;
  onPlay: (entry: MediaEntry) => void;
  onAddToPlaylist: (entry: MediaEntry) => void;
  onShowInfo: (entry: MediaEntry) => void;
  onRename: (entry: MediaEntry) => void;
  onCut: (entry: MediaEntry) => void;
}> = ({ entry, onClose, onPlay, onAddToPlaylist, onShowInfo, onRename, onCut }) => {
  const {
    toggleFavorite,
    moveToTrash,
    moveToPrivateVault,
    exportMediaDownload,
    setMainTab,
    showToast,
  } = useEncodal();

  if (!entry) return null;

  const actions = [
    {
      icon: Play,
      label: 'Play',
      onClick: () => {
        onClose();
        onPlay(entry);
      },
    },
    {
      icon: Heart,
      label: entry.isFavorite ? 'Remove from Favorites' : 'Add to Favorites',
      onClick: () => {
        toggleFavorite(entry.id);
        onClose();
      },
    },
    {
      icon: ListPlus,
      label: 'Add to Playlist',
      onClick: () => {
        onClose();
        onAddToPlaylist(entry);
      },
    },
    {
      icon: Edit3,
      label: 'Rename',
      onClick: () => {
        onClose();
        onRename(entry);
      },
    },
    {
      icon: Scissors,
      label: 'Cut / Trim Range',
      onClick: () => {
        onClose();
        onCut(entry);
      },
    },
    {
      icon: Lock,
      label: 'Move to Private Folder',
      onClick: () => {
        moveToPrivateVault(entry.id);
        onClose();
      },
    },
    {
      icon: Share2,
      label: 'Send via File Transfer',
      onClick: () => {
        onClose();
        setMainTab('transfer');
        showToast('Select a peer in File Transfer to send');
      },
    },
    {
      icon: Download,
      label: 'Download Copy',
      onClick: () => {
        exportMediaDownload(entry);
        onClose();
      },
    },
    {
      icon: Info,
      label: 'Properties',
      onClick: () => {
        onClose();
        onShowInfo(entry);
      },
    },
    {
      icon: Trash2,
      label: 'Move to Recycle Bin',
      danger: true,
      onClick: () => {
        moveToTrash(entry.id);
        onClose();
      },
    },
  ];

  return (
    <div
      className="fixed inset-0 z-40 flex items-end sm:items-center justify-center bg-black/65 backdrop-blur-xs p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl bg-[var(--encodal-surface)] border border-[var(--encodal-outline)] p-4 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-2 pb-3 border-b border-[var(--encodal-outline)]/60">
          <div className="min-w-0 pr-3">
            <p className="font-semibold text-sm truncate">{entry.title}</p>
            <p className="text-xs text-[var(--encodal-text-muted)] truncate">
              {getFormatBadge(entry.title, entry.mimeType)} · {formatFileSize(entry.sizeBytes)}
            </p>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-full hover:bg-black/10 dark:hover:bg-white/10">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="mt-2 grid grid-cols-1 divide-y divide-[var(--encodal-outline)]/30 max-h-[60vh] overflow-y-auto">
          {actions.map((act) => {
            const Icon = act.icon;
            return (
              <button
                key={act.label}
                onClick={act.onClick}
                className={`flex items-center gap-3 px-3 py-3 text-sm font-medium hover:bg-black/5 dark:hover:bg-white/5 text-left ${
                  act.danger ? 'text-rose-500' : 'text-[var(--encodal-text)]'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{act.label}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export const LegalDialog: React.FC<{
  open: boolean;
  onClose: () => void;
}> = ({ open, onClose }) => {
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/65 backdrop-blur-xs p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-2xl bg-[var(--encodal-surface)] border border-[var(--encodal-outline)] p-5 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-display text-lg font-bold">Legal & Open Source Licenses</h2>
          <button onClick={onClose} className="p-1.5 rounded-full hover:bg-black/10 dark:hover:bg-white/10">
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="space-y-3 text-xs text-[var(--encodal-text-secondary)] leading-relaxed">
          <p>
            <strong>Encodal Player</strong> stores your imported local media, playlists, private vault, and playback
            preferences strictly inside your browser storage (IndexedDB &amp; localStorage). Nothing is uploaded to any
            external server.
          </p>
          <p>
            Powered by React, Tailwind CSS, hls.js (Apache-2.0), qrcode (MIT), and Lucide Icons (ISC).
          </p>
          <p className="text-[var(--encodal-text-muted)]">
            Network streams and GitHub release checks connect directly from your browser to the requested URL.
          </p>
        </div>
      </div>
    </div>
  );
};
