import React from 'react';
import {
  ChevronRight,
  Disc3,
  Folder,
  Heart,
  Image as ImageIcon,
  MoreVertical,
  Pause,
  Play,
  Radio,
  Video,
  X,
} from 'lucide-react';
import { MediaEntry, PlayerSettings } from '../types/media';
import {
  folderTintFor,
  formatDateShort,
  formatDuration,
  formatFileSize,
  getFormatBadge,
  getResolutionLabel,
} from '../utils/format';

export const FolderListRow: React.FC<{
  folderName: string;
  items: MediaEntry[];
  onClick: () => void;
}> = ({ folderName, items, onClick }) => {
  const tint = folderTintFor(folderName);
  const totalBytes = items.reduce((acc, it) => acc + (it.sizeBytes || 0), 0);
  const hasNew = items.some((it) => it.playCount === 0);

  return (
    <button
      onClick={onClick}
      className="w-full flex items-center gap-3.5 px-3.5 py-3 rounded-2xl bg-[var(--encodal-surface)] border border-[var(--encodal-outline)]/60 hover:border-[var(--encodal-accent)]/50 transition text-left"
    >
      <div
        className="w-12 h-12 rounded-xl flex items-center justify-center shrink-0"
        style={{ backgroundColor: `${tint}20`, color: tint }}
      >
        <Folder className="w-6 h-6" fill="currentColor" fillOpacity={0.25} />
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <span className="font-medium text-sm text-[var(--encodal-text)] truncate">{folderName}</span>
          {hasNew && (
            <span className="w-1.5 h-1.5 rounded-full bg-[var(--encodal-accent)] shrink-0" title="Unwatched items" />
          )}
        </div>
        <p className="text-xs text-[var(--encodal-text-muted)] tabular-nums mt-0.5">
          {items.length} file{items.length === 1 ? '' : 's'}
          {totalBytes > 0 ? ` · ${formatFileSize(totalBytes)}` : ''}
        </p>
      </div>
      <ChevronRight className="w-4 h-4 text-[var(--encodal-text-muted)] shrink-0" />
    </button>
  );
};

export const FolderGridTile: React.FC<{
  folderName: string;
  items: MediaEntry[];
  onClick: () => void;
}> = ({ folderName, items, onClick }) => {
  const tint = folderTintFor(folderName);
  return (
    <button
      onClick={onClick}
      className="w-full min-w-0 flex flex-col items-start p-3.5 rounded-2xl bg-[var(--encodal-surface)] border border-[var(--encodal-outline)]/60 hover:border-[var(--encodal-accent)]/50 transition text-left"
    >
      <div
        className="w-11 h-11 rounded-xl flex items-center justify-center mb-3"
        style={{ backgroundColor: `${tint}20`, color: tint }}
      >
        <Folder className="w-6 h-6" fill="currentColor" fillOpacity={0.25} />
      </div>
      <p className="font-medium text-sm text-[var(--encodal-text)] truncate w-full">{folderName}</p>
      <p className="text-xs text-[var(--encodal-text-muted)] tabular-nums mt-0.5">
        {items.length} file{items.length === 1 ? '' : 's'}
      </p>
    </button>
  );
};

export const VideoListRow: React.FC<{
  entry: MediaEntry;
  settings: PlayerSettings;
  isActive?: boolean;
  onPlay: () => void;
  onMore: () => void;
}> = ({ entry, settings, isActive, onPlay, onMore }) => {
  const progressPct =
    entry.durationMs > 0 && entry.lastPositionMs > 0
      ? Math.min(100, Math.round((entry.lastPositionMs / entry.durationMs) * 100))
      : 0;
  const resLabel = settings.showResolutionField ? getResolutionLabel(entry.width, entry.height) : '';
  const metaParts: string[] = [];
  if (settings.showFormatBadge) metaParts.push(getFormatBadge(entry.title, entry.mimeType));
  if (resLabel) metaParts.push(resLabel);
  if (settings.showSizeField && entry.sizeBytes > 0) metaParts.push(formatFileSize(entry.sizeBytes));
  if (settings.showDateField) metaParts.push(formatDateShort(entry.addedAt));

  return (
    <div
      className={`group flex items-center gap-3 p-2.5 rounded-2xl bg-[var(--encodal-surface)] border transition ${
        isActive
          ? 'border-[var(--encodal-accent)] bg-[var(--encodal-accent)]/5'
          : 'border-[var(--encodal-outline)]/60 hover:border-[var(--encodal-outline)]'
      }`}
    >
      <button onClick={onPlay} className="relative w-28 aspect-video rounded-xl overflow-hidden bg-black/30 shrink-0">
        {settings.showThumbnails && entry.thumbnailDataUrl ? (
          <img src={entry.thumbnailDataUrl} alt="" className="w-full h-full object-cover" />
        ) : (
          <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-[#181D25] to-[#090B0E] text-[#60A5FA]">
            {entry.isStream ? (
              <Radio className="w-6 h-6" />
            ) : entry.kind === 'audio' ? (
              <Disc3 className="w-6 h-6" />
            ) : entry.kind === 'image' ? (
              <ImageIcon className="w-6 h-6" />
            ) : (
              <Video className="w-6 h-6" />
            )}
          </div>
        )}
        {settings.showDurationField && entry.durationMs > 0 && (
          <span className="absolute bottom-1 right-1 px-1.5 py-0.5 rounded bg-black/75 text-[10px] font-mono-label text-white tabular-nums">
            {formatDuration(entry.durationMs)}
          </span>
        )}
        {progressPct > 2 && (
          <div className="absolute bottom-0 inset-x-0 h-1 bg-white/20">
            <div className="h-full bg-[var(--encodal-accent)]" style={{ width: `${progressPct}%` }} />
          </div>
        )}
      </button>

      <button onClick={onPlay} className="flex-1 min-w-0 text-left">
        <div className="flex items-center gap-1.5">
          <p className="text-sm font-medium text-[var(--encodal-text)] truncate">{entry.title}</p>
          {entry.isFavorite && <Heart className="w-3.5 h-3.5 text-rose-500 fill-rose-500 shrink-0" />}
        </div>
        <p className="text-xs text-[var(--encodal-text-muted)] truncate tabular-nums mt-1">
          {metaParts.join(' · ') || entry.folderName}
        </p>
      </button>

      <button
        onClick={onMore}
        className="p-2 rounded-full hover:bg-black/10 dark:hover:bg-white/10 text-[var(--encodal-text-muted)]"
        aria-label="More actions"
      >
        <MoreVertical className="w-4 h-4" />
      </button>
    </div>
  );
};

export const MediaGridCard: React.FC<{
  entry: MediaEntry;
  settings: PlayerSettings;
  onPlay: () => void;
  onMore: () => void;
}> = ({ entry, settings, onPlay, onMore }) => {
  const progressPct =
    entry.durationMs > 0 && entry.lastPositionMs > 0
      ? Math.min(100, Math.round((entry.lastPositionMs / entry.durationMs) * 100))
      : 0;

  return (
    <div className="rounded-2xl overflow-hidden bg-[var(--encodal-surface)] border border-[var(--encodal-outline)]/60 flex flex-col">
      <button onClick={onPlay} className="relative aspect-video w-full bg-black/40">
        {settings.showThumbnails && entry.thumbnailDataUrl ? (
          <img src={entry.thumbnailDataUrl} alt="" className="w-full h-full object-cover" />
        ) : (
          <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-[#181D25] to-[#090B0E] text-[#60A5FA]">
            {entry.isStream ? <Radio className="w-7 h-7" /> : <Video className="w-7 h-7" />}
          </div>
        )}
        {settings.showDurationField && entry.durationMs > 0 && (
          <span className="absolute bottom-1.5 right-1.5 px-1.5 py-0.5 rounded bg-black/75 text-[10px] font-mono-label text-white tabular-nums">
            {formatDuration(entry.durationMs)}
          </span>
        )}
        {progressPct > 2 && (
          <div className="absolute bottom-0 inset-x-0 h-1 bg-white/20">
            <div className="h-full bg-[var(--encodal-accent)]" style={{ width: `${progressPct}%` }} />
          </div>
        )}
      </button>
      <div className="p-2.5 flex items-center gap-1.5">
        <button onClick={onPlay} className="flex-1 min-w-0 text-left">
          <p className="text-xs font-medium text-[var(--encodal-text)] truncate">{entry.title}</p>
          <p className="text-[11px] text-[var(--encodal-text-muted)] truncate tabular-nums mt-0.5">
            {getFormatBadge(entry.title, entry.mimeType)}
            {entry.sizeBytes > 0 ? ` · ${formatFileSize(entry.sizeBytes)}` : ''}
          </p>
        </button>
        <button
          onClick={onMore}
          className="p-1.5 rounded-full hover:bg-black/10 dark:hover:bg-white/10 text-[var(--encodal-text-muted)] shrink-0"
          aria-label="More actions"
        >
          <MoreVertical className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};

export const ResumeLastPill: React.FC<{
  entry: MediaEntry;
  onResume: () => void;
}> = ({ entry, onResume }) => (
  <button
    onClick={onResume}
    className="flex items-center gap-2.5 px-4 py-2.5 rounded-full shadow-xl text-white font-medium text-xs tracking-wide transition hover:brightness-110 active:scale-95"
    style={{
      background: 'linear-gradient(135deg, var(--encodal-accent), #0051FF)',
    }}
  >
    <Play className="w-4 h-4 fill-white" />
    <span className="max-w-[160px] truncate">Resume: {entry.title}</span>
  </button>
);

export const MiniPlayer: React.FC<{
  entry: MediaEntry;
  isPlaying: boolean;
  onOpen: () => void;
  onTogglePlay: () => void;
  onClose: () => void;
}> = ({ entry, isPlaying, onOpen, onTogglePlay, onClose }) => (
  <div className="mx-3 mb-2 rounded-2xl bg-[var(--encodal-surface)] border border-[var(--encodal-outline)] shadow-lg flex items-center gap-3 px-3 py-2">
    <button onClick={onOpen} className="flex items-center gap-3 flex-1 min-w-0 text-left">
      <div className="w-10 h-10 rounded-xl bg-[var(--encodal-accent)]/15 text-[var(--encodal-accent)] flex items-center justify-center shrink-0 overflow-hidden">
        {entry.thumbnailDataUrl ? (
          <img src={entry.thumbnailDataUrl} alt="" className="w-full h-full object-cover" />
        ) : (
          <Disc3 className={`w-5 h-5 ${isPlaying ? 'animate-spin' : ''}`} style={{ animationDuration: '4s' }} />
        )}
      </div>
      <div className="min-w-0">
        <p className="text-xs font-semibold text-[var(--encodal-text)] truncate">{entry.title}</p>
        <p className="text-[11px] text-[var(--encodal-text-muted)] truncate">
          {entry.artist || entry.folderName}
        </p>
      </div>
    </button>
    <button
      onClick={onTogglePlay}
      className="p-2 rounded-full bg-[var(--encodal-accent)] text-white shrink-0"
      aria-label={isPlaying ? 'Pause' : 'Play'}
    >
      {isPlaying ? <Pause className="w-4 h-4 fill-white" /> : <Play className="w-4 h-4 fill-white" />}
    </button>
    <button
      onClick={onClose}
      className="p-1.5 rounded-full hover:bg-black/10 dark:hover:bg-white/10 text-[var(--encodal-text-muted)] shrink-0"
      aria-label="Close mini player"
    >
      <X className="w-4 h-4" />
    </button>
  </div>
);
