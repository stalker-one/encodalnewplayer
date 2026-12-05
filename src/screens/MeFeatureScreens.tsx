import React, { useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Cloud,
  Download,
  FolderOpen,
  KeyRound,
  Lock,
  PictureInPicture2,
  Play,
  Plus,
  RotateCcw,
  ShieldCheck,
  Trash2,
  Unlock,
} from 'lucide-react';
import { MediaKind } from '../types/media';
import { useEncodal } from '../store/useEncodalStore';
import { formatFileSize, getFormatBadge } from '../utils/format';

const SubHeader: React.FC<{ title: string; subtitle?: string; right?: React.ReactNode }> = ({
  title,
  subtitle,
  right,
}) => {
  const { setMeRoute } = useEncodal();
  return (
    <header
      className="px-4 pt-4 pb-3 border-b border-[var(--encodal-outline)]/40 flex items-center justify-between gap-2"
      style={{
        background:
          'linear-gradient(180deg, var(--encodal-header-grad-start) 0%, var(--encodal-bg) 100%)',
      }}
    >
      <div className="flex items-center gap-2.5 min-w-0">
        <button
          onClick={() => setMeRoute('me')}
          className="p-2 rounded-full hover:bg-black/10 dark:hover:bg-white/10"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div className="min-w-0">
          <h1 className="font-display text-lg font-bold truncate">{title}</h1>
          {subtitle && (
            <p className="text-xs text-[var(--encodal-text-muted)] truncate">{subtitle}</p>
          )}
        </div>
      </div>
      {right}
    </header>
  );
};

export const PrivateFolderScreen: React.FC = () => {
  const {
    settings,
    privateMedia,
    setupOrVerifyPrivatePin,
    changePrivatePin,
    importFiles,
    openMedia,
    restoreFromPrivateVault,
    moveToTrash,
    showToast,
  } = useEncodal();

  const [unlocked, setUnlocked] = useState(false);
  const [pinInput, setPinInput] = useState('');
  const [error, setError] = useState('');
  const [changingPin, setChangingPin] = useState(false);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const hasPin = Boolean(settings.privatePinHash);

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    if (pinInput.trim().length < 4) {
      setError('Enter at least 4 digits');
      return;
    }
    const ok = await setupOrVerifyPrivatePin(pinInput.trim());
    if (ok) {
      setUnlocked(true);
      setError('');
      setPinInput('');
    } else {
      setError('Incorrect PIN');
    }
  };

  if (!unlocked) {
    return (
      <div className="min-h-full pb-24">
        <SubHeader
          title="Private Folder"
          subtitle={hasPin ? 'PIN locked vault' : 'Create a 4–6 digit PIN to lock vault'}
        />
        <form
          onSubmit={handleVerify}
          className="max-w-sm mx-auto mt-10 p-6 rounded-3xl bg-[var(--encodal-surface)] border border-[var(--encodal-outline)]/70 text-center space-y-4"
        >
          <div className="w-14 h-14 rounded-2xl bg-purple-500/15 text-purple-400 flex items-center justify-center mx-auto">
            <Lock className="w-7 h-7" />
          </div>
          <h2 className="font-display text-lg font-bold">
            {hasPin ? 'Unlock Private Vault' : 'Set Private Vault PIN'}
          </h2>
          <p className="text-xs text-[var(--encodal-text-muted)]">
            {hasPin
              ? 'Protected with SHA-256 local verification.'
              : 'Hidden media will only appear inside this unlocked vault.'}
          </p>
          <input
            type="password"
            inputMode="numeric"
            value={pinInput}
            onChange={(e) => setPinInput(e.target.value)}
            placeholder="Enter PIN (e.g. 1234)"
            className="w-full px-4 py-3 rounded-xl bg-[var(--encodal-bg)] border border-[var(--encodal-outline)] text-center font-mono-label text-lg tracking-widest"
          />
          {error && <p className="text-xs text-rose-400">{error}</p>}
          <button
            type="submit"
            className="w-full py-2.5 rounded-xl bg-[var(--encodal-accent)] text-white text-sm font-semibold"
          >
            {hasPin ? 'Unlock' : 'Create PIN & Open'}
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="min-h-full pb-24">
      <input
        ref={fileRef}
        type="file"
        multiple
        accept="video/*,audio/*,image/*"
        className="hidden"
        onChange={(e) => {
          if (e.target.files?.length) importFiles(e.target.files, 'Private Vault', { isPrivate: true });
          e.target.value = '';
        }}
      />
      <SubHeader
        title="Private Vault"
        subtitle={`${privateMedia.length} protected item${privateMedia.length === 1 ? '' : 's'}`}
        right={
          <div className="flex items-center gap-1.5">
            <button
              onClick={() => setChangingPin((v) => !v)}
              className="p-2 rounded-xl bg-[var(--encodal-surface)] border border-[var(--encodal-outline)]/60"
              title="Change PIN"
            >
              <KeyRound className="w-4 h-4" />
            </button>
            <button
              onClick={() => fileRef.current?.click()}
              className="flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[var(--encodal-accent)] text-white text-xs font-semibold"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add</span>
            </button>
          </div>
        }
      />

      <div className="p-4 space-y-3 max-w-3xl mx-auto">
        {changingPin && (
          <div className="p-4 rounded-2xl bg-[var(--encodal-surface)] border border-[var(--encodal-outline)] flex gap-2">
            <input
              type="password"
              inputMode="numeric"
              value={pinInput}
              onChange={(e) => setPinInput(e.target.value)}
              placeholder="New PIN (4+ digits)"
              className="flex-1 px-3 py-2 rounded-xl bg-[var(--encodal-bg)] border border-[var(--encodal-outline)] text-xs"
            />
            <button
              onClick={async () => {
                if (pinInput.trim().length < 4) {
                  showToast('PIN must be at least 4 characters');
                  return;
                }
                await changePrivatePin(pinInput.trim());
                setPinInput('');
                setChangingPin(false);
              }}
              className="px-4 py-2 rounded-xl bg-[var(--encodal-accent)] text-white text-xs font-semibold"
            >
              Save PIN
            </button>
          </div>
        )}

        {privateMedia.length === 0 ? (
          <div className="p-8 rounded-2xl bg-[var(--encodal-surface)] border border-[var(--encodal-outline)]/60 text-center">
            <ShieldCheck className="w-9 h-9 text-purple-400 mx-auto mb-2" />
            <p className="text-sm font-semibold">Vault is Empty</p>
            <p className="text-xs text-[var(--encodal-text-muted)] mt-1">
              Import private files directly or move items here from the Library ⋮ menu.
            </p>
          </div>
        ) : (
          privateMedia.map((entry) => (
            <div
              key={entry.id}
              className="flex items-center gap-3 p-3 rounded-2xl bg-[var(--encodal-surface)] border border-[var(--encodal-outline)]/60"
            >
              <button
                onClick={() => openMedia(entry, privateMedia)}
                className="flex-1 min-w-0 text-left flex items-center gap-3"
              >
                <div className="w-11 h-11 rounded-xl bg-purple-500/15 text-purple-400 flex items-center justify-center shrink-0">
                  <Play className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-medium truncate">{entry.title}</p>
                  <p className="text-xs text-[var(--encodal-text-muted)] tabular-nums">
                    {getFormatBadge(entry.title, entry.mimeType)} · {formatFileSize(entry.sizeBytes)}
                  </p>
                </div>
              </button>
              <button
                onClick={() => restoreFromPrivateVault(entry.id)}
                className="p-2 rounded-full hover:bg-white/10 text-[var(--encodal-text-secondary)]"
                title="Move back to Library"
              >
                <Unlock className="w-4 h-4" />
              </button>
              <button
                onClick={() => moveToTrash(entry.id)}
                className="p-2 rounded-full hover:bg-rose-500/15 text-rose-400"
                title="Trash"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export const RecycleBinScreen: React.FC = () => {
  const { trashedMedia, restoreFromTrash, deleteForever, emptyRecycleBin } = useEncodal();
  return (
    <div className="min-h-full pb-24">
      <SubHeader
        title="Recycle Bin"
        subtitle={`${trashedMedia.length} trashed item${trashedMedia.length === 1 ? '' : 's'}`}
        right={
          trashedMedia.length > 0 && (
            <button
              onClick={emptyRecycleBin}
              className="px-3 py-1.5 rounded-xl bg-rose-500/20 text-rose-400 text-xs font-semibold"
            >
              Empty Bin
            </button>
          )
        }
      />
      <div className="p-4 space-y-2.5 max-w-3xl mx-auto">
        {trashedMedia.length === 0 ? (
          <div className="p-10 rounded-2xl bg-[var(--encodal-surface)] border border-[var(--encodal-outline)]/60 text-center">
            <Trash2 className="w-9 h-9 text-[var(--encodal-text-muted)] mx-auto mb-2" />
            <p className="text-sm font-semibold">Recycle Bin is Empty</p>
          </div>
        ) : (
          trashedMedia.map((entry) => (
            <div
              key={entry.id}
              className="flex items-center gap-3 p-3 rounded-2xl bg-[var(--encodal-surface)] border border-[var(--encodal-outline)]/60"
            >
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium truncate">{entry.title}</p>
                <p className="text-xs text-[var(--encodal-text-muted)] tabular-nums">
                  {formatFileSize(entry.sizeBytes)} · {entry.folderName}
                </p>
              </div>
              <button
                onClick={() => restoreFromTrash(entry.id)}
                className="flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-500/15 text-emerald-400 text-xs font-semibold"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Restore</span>
              </button>
              <button
                onClick={() => deleteForever(entry.id)}
                className="p-2 rounded-full hover:bg-rose-500/15 text-rose-400"
                title="Delete permanently"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export const StatusSaverScreen: React.FC = () => {
  const { activeLibraryMedia, importFiles, openMedia, exportMediaDownload } = useEncodal();
  const statusItems = useMemo(
    () => activeLibraryMedia.filter((m) => m.folderName.toLowerCase().includes('status')),
    [activeLibraryMedia]
  );

  return (
    <div className="min-h-full pb-24">
      <SubHeader
        title="Status Saver"
        subtitle="Archive & view WhatsApp / short status media"
        right={
          <label className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[var(--encodal-accent)] text-white text-xs font-semibold cursor-pointer">
            <FolderOpen className="w-3.5 h-3.5" />
            <span>Import Status</span>
            <input
              type="file"
              multiple
              accept="image/*,video/*"
              className="hidden"
              onChange={(e) => {
                if (e.target.files?.length) importFiles(e.target.files, 'Saved Statuses');
                e.target.value = '';
              }}
            />
          </label>
        }
      />
      <div className="p-4 max-w-3xl mx-auto">
        {statusItems.length === 0 ? (
          <div className="p-8 rounded-2xl bg-[var(--encodal-surface)] border border-[var(--encodal-outline)]/60 text-center">
            <p className="text-sm font-semibold">No Saved Statuses Yet</p>
            <p className="text-xs text-[var(--encodal-text-muted)] mt-1 max-w-md mx-auto">
              Due to browser filesystem sandboxing, pick images or status videos from your device storage to archive
              and preview them here.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {statusItems.map((item) => (
              <div
                key={item.id}
                className="rounded-2xl overflow-hidden bg-[var(--encodal-surface)] border border-[var(--encodal-outline)]/60"
              >
                <button
                  onClick={() => openMedia(item, statusItems)}
                  className="aspect-square w-full bg-black/30"
                >
                  {item.thumbnailDataUrl ? (
                    <img src={item.thumbnailDataUrl} alt="" className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <Play className="w-8 h-8 text-white/60" />
                    </div>
                  )}
                </button>
                <div className="p-2.5 flex items-center justify-between gap-2">
                  <span className="text-xs truncate">{item.title}</span>
                  <button
                    onClick={() => exportMediaDownload(item)}
                    className="p-1.5 rounded-lg bg-[var(--encodal-accent)]/15 text-[var(--encodal-accent)]"
                  >
                    <Download className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export const CloudDriveScreen: React.FC = () => {
  const { addStream, activeLibraryMedia, openMedia } = useEncodal();
  const [url, setUrl] = useState('');
  const [name, setName] = useState('');

  const cloudItems = useMemo(
    () => activeLibraryMedia.filter((m) => m.isStream),
    [activeLibraryMedia]
  );

  return (
    <div className="min-h-full pb-24">
      <SubHeader title="Cloud Drive" subtitle="Direct HTTP / WebDAV / Cloud stream links" />
      <div className="p-4 space-y-4 max-w-3xl mx-auto">
        <div className="p-4 rounded-2xl bg-[var(--encodal-surface)] border border-[var(--encodal-outline)]/60 space-y-3">
          <div className="flex items-center gap-2">
            <Cloud className="w-4 h-4 text-[#60A5FA]" />
            <h2 className="font-display text-sm font-bold">Mount Direct Media Link</h2>
          </div>
          <input
            type="url"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="https://cdn.example.com/movie.mp4"
            className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--encodal-bg)] border border-[var(--encodal-outline)] text-sm"
          />
          <div className="flex gap-2">
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Label (optional)"
              className="flex-1 px-3.5 py-2 rounded-xl bg-[var(--encodal-bg)] border border-[var(--encodal-outline)] text-sm"
            />
            <button
              onClick={() => {
                if (!url.trim()) return;
                addStream(name || 'Cloud Media', url, true);
                setUrl('');
                setName('');
              }}
              className="px-4 py-2 rounded-xl bg-[var(--encodal-accent)] text-white text-xs font-semibold"
            >
              Stream
            </button>
          </div>
        </div>

        <div className="space-y-2">
          {cloudItems.map((item) => (
            <button
              key={item.id}
              onClick={() => openMedia(item, cloudItems)}
              className="w-full flex items-center gap-3 p-3 rounded-2xl bg-[var(--encodal-surface)] border border-[var(--encodal-outline)]/60 text-left"
            >
              <Cloud className="w-5 h-5 text-[#60A5FA] shrink-0" />
              <div className="min-w-0">
                <p className="text-sm font-medium truncate">{item.title}</p>
                <p className="text-xs text-[var(--encodal-text-muted)] truncate">{item.uri}</p>
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};

export const MediaManagerScreen: React.FC = () => {
  const { activeLibraryMedia, moveToTrash, exportMediaDownload } = useEncodal();
  const [filter, setFilter] = useState<'all' | MediaKind>('all');

  const items = useMemo(() => {
    const base =
      filter === 'all' ? activeLibraryMedia : activeLibraryMedia.filter((m) => m.kind === filter);
    return [...base].sort((a, b) => b.sizeBytes - a.sizeBytes);
  }, [activeLibraryMedia, filter]);

  const total = items.reduce((a, b) => a + b.sizeBytes, 0);

  return (
    <div className="min-h-full pb-24">
      <SubHeader
        title="Media Manager"
        subtitle={`${items.length} files · ${formatFileSize(total)}`}
      />
      <div className="p-4 space-y-3 max-w-3xl mx-auto">
        <div className="flex gap-2 overflow-x-auto no-scrollbar">
          {(['all', 'video', 'audio', 'image'] as const).map((k) => (
            <button
              key={k}
              onClick={() => setFilter(k)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold capitalize ${
                filter === k
                  ? 'bg-[var(--encodal-accent)] text-white'
                  : 'bg-[var(--encodal-surface)] border border-[var(--encodal-outline)]/60'
              }`}
            >
              {k}
            </button>
          ))}
        </div>

        <div className="space-y-2">
          {items.map((item) => (
            <div
              key={item.id}
              className="flex items-center gap-3 p-3 rounded-2xl bg-[var(--encodal-surface)] border border-[var(--encodal-outline)]/60"
            >
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium truncate">{item.title}</p>
                <p className="text-xs text-[var(--encodal-text-muted)] tabular-nums">
                  {formatFileSize(item.sizeBytes)} · {item.folderName}
                </p>
              </div>
              <button
                onClick={() => exportMediaDownload(item)}
                className="p-2 rounded-full hover:bg-white/10"
                title="Download"
              >
                <Download className="w-4 h-4" />
              </button>
              <button
                onClick={() => moveToTrash(item.id)}
                className="p-2 rounded-full hover:bg-rose-500/15 text-rose-400"
                title="Move to Recycle Bin"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export const PopupPlayScreen: React.FC = () => {
  const { settings, updateSettings, activeLibraryMedia, openMedia, loadSampleStreams, showToast } =
    useEncodal();

  const testPopup = () => {
    const video = activeLibraryMedia.find((m) => m.kind === 'video');
    if (video) {
      openMedia(video, activeLibraryMedia, 'popup');
    } else {
      loadSampleStreams();
      showToast('Added sample streams — tap Test again to launch Pop-up Play');
    }
  };

  return (
    <div className="min-h-full pb-24">
      <SubHeader title="Custom Pop-up Play" subtitle="Floating picture-in-picture window preferences" />
      <div className="p-4 space-y-4 max-w-2xl mx-auto">
        <div className="p-4 rounded-2xl bg-[var(--encodal-surface)] border border-[var(--encodal-outline)]/60 space-y-4">
          <div>
            <div className="flex justify-between text-sm font-medium mb-2">
              <span>Floating Window Width</span>
              <span className="font-mono-label text-[var(--encodal-accent)]">
                {settings.popupDefaultWidthPct}%
              </span>
            </div>
            <input
              type="range"
              min={35}
              max={85}
              value={settings.popupDefaultWidthPct}
              onChange={(e) => updateSettings({ popupDefaultWidthPct: Number(e.target.value) })}
              className="encodal-range w-full bg-[var(--encodal-outline)]"
            />
          </div>

          <label className="flex items-center justify-between text-sm cursor-pointer">
            <span>Show Mini Transport Controls</span>
            <input
              type="checkbox"
              checked={settings.popupShowControls}
              onChange={(e) => updateSettings({ popupShowControls: e.target.checked })}
              className="accent-[var(--encodal-accent)] w-4 h-4"
            />
          </label>

          <label className="flex items-center justify-between text-sm cursor-pointer">
            <span>Auto-switch to Pop-up when minimizing</span>
            <input
              type="checkbox"
              checked={settings.popupAutoShow}
              onChange={(e) => updateSettings({ popupAutoShow: e.target.checked })}
              className="accent-[var(--encodal-accent)] w-4 h-4"
            />
          </label>

          <button
            onClick={testPopup}
            className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl bg-[var(--encodal-accent)] text-white text-xs font-semibold"
          >
            <PictureInPicture2 className="w-4 h-4" />
            <span>Launch Floating Pop-up Test</span>
          </button>
        </div>
      </div>
    </div>
  );
};
