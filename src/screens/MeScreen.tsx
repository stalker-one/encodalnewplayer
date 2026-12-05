import React, { useEffect, useState } from 'react';
import {
  ChevronRight,
  Cloud,
  Disc3,
  Download,
  FileCheck2,
  FolderCog,
  Globe,
  HardDrive,
  HelpCircle,
  Image as ImageIcon,
  ListVideo,
  Lock,
  Palette,
  PictureInPicture2,
  Scale,
  Settings,
  Share2,
  Trash2,
} from 'lucide-react';
import { useEncodal } from '../store/useEncodalStore';
import { formatFileSize } from '../utils/format';
import { cleanRepoSlug, getReleasesPageUrl } from '../utils/githubUpdate';

export const MeScreen: React.FC<{ onOpenLegal: () => void }> = ({ onOpenLegal }) => {
  const {
    activeLibraryMedia,
    privateMedia,
    trashedMedia,
    settings,
    setMainTab,
    setMeRoute,
    setSettingsSection,
  } = useEncodal();
  const [storageInfo, setStorageInfo] = useState<{ usage: number; quota: number } | null>(null);

  useEffect(() => {
    if (navigator.storage?.estimate) {
      navigator.storage
        .estimate()
        .then((est) => {
          setStorageInfo({ usage: est.usage || 0, quota: est.quota || 0 });
        })
        .catch(() => {});
    }
  }, [activeLibraryMedia.length]);

  const libraryBytes = activeLibraryMedia.reduce((acc, m) => acc + (m.sizeBytes || 0), 0);
  const usedBytes = storageInfo?.usage ?? libraryBytes;
  const quotaBytes = storageInfo?.quota ?? 1024 * 1024 * 1024;
  const pct = quotaBytes > 0 ? Math.min(100, Math.round((usedBytes / quotaBytes) * 100)) : 0;

  const tiles = [
    {
      label: 'File Transfer',
      icon: Share2,
      color: '#0084FF',
      onClick: () => setMainTab('transfer'),
    },
    {
      label: 'Private Folder',
      icon: Lock,
      color: '#A78BFA',
      count: privateMedia.length || undefined,
      onClick: () => setMeRoute('private'),
    },
    {
      label: 'Video Playlists',
      icon: ListVideo,
      color: '#F59E0B',
      onClick: () => setMainTab('music'),
    },
    {
      label: 'Media Manager',
      icon: FolderCog,
      color: '#34D399',
      onClick: () => setMeRoute('media_manager'),
    },
    {
      label: 'Local Network',
      icon: Globe,
      color: '#38BDF8',
      badge: 'NEW',
      onClick: () => setMainTab('streams'),
    },
    {
      label: 'Music Player',
      icon: Disc3,
      color: '#10B981',
      onClick: () => setMainTab('music'),
    },
    {
      label: 'Cloud Drive',
      icon: Cloud,
      color: '#60A5FA',
      onClick: () => setMeRoute('cloud'),
    },
    {
      label: 'Recycle Bin',
      icon: Trash2,
      color: '#F43F5E',
      count: trashedMedia.length || undefined,
      onClick: () => setMeRoute('recycle'),
    },
  ];

  return (
    <div className="flex flex-col min-h-full pb-24">
      {/* Header Card */}
      <header
        className="px-4 pt-5 pb-5 border-b border-[var(--encodal-outline)]/40"
        style={{
          background:
            'linear-gradient(180deg, var(--encodal-header-grad-start) 0%, var(--encodal-bg) 100%)',
        }}
      >
        <div className="flex items-center gap-3.5">
          <img
            src="/assets/encodal/encodal_play_icon_1796204861732.jpg"
            alt="Encodal"
            className="w-14 h-14 rounded-2xl object-cover shadow-lg border border-white/10"
          />
          <div className="flex-1 min-w-0">
            <h1 className="font-display text-lg font-bold">Encodal Player Hub</h1>
            <p className="text-xs text-[var(--encodal-text-muted)]">
              Local-First Vault &amp; Hardware Suite
            </p>
          </div>
        </div>

        {/* Storage Usage Bar */}
        <div className="mt-4 p-3.5 rounded-2xl bg-[var(--encodal-surface)] border border-[var(--encodal-outline)]/60">
          <div className="flex items-center justify-between text-xs mb-2">
            <span className="flex items-center gap-1.5 font-medium">
              <HardDrive className="w-3.5 h-3.5 text-[var(--encodal-accent)]" />
              Browser Media Storage
            </span>
            <span className="font-mono-label text-[var(--encodal-text-muted)] tabular-nums">
              {formatFileSize(usedBytes)} / {formatFileSize(quotaBytes)}
            </span>
          </div>
          <div className="h-1.5 rounded-full bg-[var(--encodal-outline)]/50 overflow-hidden">
            <div
              className="h-full rounded-full bg-[var(--encodal-accent)]"
              style={{ width: `${Math.max(3, pct)}%` }}
            />
          </div>
        </div>
      </header>

      <div className="p-4 space-y-4 max-w-3xl w-full mx-auto">
        {/* 8-Tile Grid */}
        <div className="grid grid-cols-4 gap-2.5">
          {tiles.map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.label}
                onClick={t.onClick}
                className="relative flex flex-col items-center justify-center p-3 rounded-2xl bg-[var(--encodal-surface)] border border-[var(--encodal-outline)]/60 hover:border-[var(--encodal-accent)]/60 transition text-center"
              >
                {t.badge && (
                  <span className="absolute top-1.5 right-1.5 px-1.5 py-0.5 rounded bg-[var(--encodal-accent)] text-[9px] font-mono-label font-bold text-white">
                    {t.badge}
                  </span>
                )}
                {t.count !== undefined && (
                  <span className="absolute top-1.5 right-1.5 px-1.5 py-0.5 rounded-full bg-white/10 text-[10px] font-mono-label">
                    {t.count}
                  </span>
                )}
                <div
                  className="w-10 h-10 rounded-xl flex items-center justify-center mb-2"
                  style={{ backgroundColor: `${t.color}20`, color: t.color }}
                >
                  <Icon className="w-5 h-5" />
                </div>
                <span className="text-[11px] font-medium leading-tight">{t.label}</span>
              </button>
            );
          })}
        </div>

        {/* Status Saver Highlight Row */}
        <button
          onClick={() => setMeRoute('status')}
          className="w-full flex items-center justify-between p-4 rounded-2xl bg-[var(--encodal-surface)] border border-[var(--encodal-outline)]/60 hover:border-[var(--encodal-accent)]/50 transition text-left"
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/15 text-emerald-400 flex items-center justify-center">
              <ImageIcon className="w-5 h-5" />
            </div>
            <div>
              <p className="text-sm font-semibold">Status Saver</p>
              <p className="text-xs text-[var(--encodal-text-muted)]">
                Save &amp; archive status photos and short clips locally
              </p>
            </div>
          </div>
          <ChevronRight className="w-4 h-4 text-[var(--encodal-text-muted)]" />
        </button>

        {/* Preferences & Tools List */}
        <div className="rounded-2xl bg-[var(--encodal-surface)] border border-[var(--encodal-outline)]/60 divide-y divide-[var(--encodal-outline)]/40 overflow-hidden">
          <button
            onClick={() => setMeRoute('theme')}
            className="w-full flex items-center justify-between px-4 py-3.5 hover:bg-black/5 dark:hover:bg-white/5 text-left"
          >
            <div className="flex items-center gap-3">
              <Palette className="w-4 h-4 text-[var(--encodal-accent)]" />
              <span className="text-sm font-medium">App Theme</span>
            </div>
            <ChevronRight className="w-4 h-4 text-[var(--encodal-text-muted)]" />
          </button>

          <button
            onClick={() => {
              setSettingsSection('home');
              setMeRoute('settings');
            }}
            className="w-full flex items-center justify-between px-4 py-3.5 hover:bg-black/5 dark:hover:bg-white/5 text-left"
          >
            <div className="flex items-center gap-3">
              <Settings className="w-4 h-4 text-sky-400" />
              <span className="text-sm font-medium">Settings</span>
            </div>
            <ChevronRight className="w-4 h-4 text-[var(--encodal-text-muted)]" />
          </button>

          <button
            onClick={() => setMeRoute('popup_play')}
            className="w-full flex items-center justify-between px-4 py-3.5 hover:bg-black/5 dark:hover:bg-white/5 text-left"
          >
            <div className="flex items-center gap-3">
              <PictureInPicture2 className="w-4 h-4 text-amber-400" />
              <span className="text-sm font-medium">Custom Pop-up Play</span>
            </div>
            <ChevronRight className="w-4 h-4 text-[var(--encodal-text-muted)]" />
          </button>

          <button
            onClick={onOpenLegal}
            className="w-full flex items-center justify-between px-4 py-3.5 hover:bg-black/5 dark:hover:bg-white/5 text-left"
          >
            <div className="flex items-center gap-3">
              <Scale className="w-4 h-4 text-emerald-400" />
              <span className="text-sm font-medium">Legal &amp; Licenses</span>
            </div>
            <FileCheck2 className="w-4 h-4 text-[var(--encodal-text-muted)]" />
          </button>

          <a
            href={getReleasesPageUrl(settings.githubUpdateRepo)}
            target="_blank"
            rel="noreferrer"
            className="w-full flex items-center justify-between px-4 py-3.5 hover:bg-black/5 dark:hover:bg-white/5 text-left"
          >
            <div className="flex items-center gap-3">
              <Download className="w-4 h-4 text-emerald-400" />
              <span className="text-sm font-medium">Download Android APK</span>
            </div>
            <ChevronRight className="w-4 h-4 text-[var(--encodal-text-muted)]" />
          </a>

          <a
            href={`https://github.com/${cleanRepoSlug(settings.githubUpdateRepo)}/issues`}
            target="_blank"
            rel="noreferrer"
            className="w-full flex items-center justify-between px-4 py-3.5 hover:bg-black/5 dark:hover:bg-white/5 text-left"
          >
            <div className="flex items-center gap-3">
              <HelpCircle className="w-4 h-4 text-purple-400" />
              <span className="text-sm font-medium">Help &amp; Feedback</span>
            </div>
            <ChevronRight className="w-4 h-4 text-[var(--encodal-text-muted)]" />
          </a>
        </div>
      </div>
    </div>
  );
};
