import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  AspectMode,
  EqualizerState,
  LibrarySort,
  MainTab,
  MediaEntry,
  MeRoute,
  PeerDevice,
  PlayerSettings,
  Playlist,
  RepeatMode,
  SettingsSection,
  TransferHistoryEntry,
} from '../types/media';
import { deleteMediaBlob, getMediaBlob, saveMediaBlob } from './idbStorage';
import { inferMediaKind, probeMediaFile, sha256Pin } from '../utils/format';
import { defaultAscendingFor } from '../utils/sorting';
import { SAMPLE_STREAMS } from '../utils/themePresets';
import {
  AndroidMediaSyncPayload,
  AndroidPermissionState,
  DEFAULT_ANDROID_PERMISSION,
  openAndroidAppSettings,
  readAndroidPermissionState,
  refreshAndroidDeviceMedia,
  requestAndroidMediaPermissions,
} from '../utils/androidBridge';

const STORAGE_KEYS = {
  MEDIA: 'encodal_media_v1',
  PLAYLISTS: 'encodal_playlists_v1',
  SETTINGS: 'encodal_settings_v1',
  EQ: 'encodal_eq_v1',
  TRANSFER_HISTORY: 'encodal_transfer_history_v1',
  LINKED_FOLDERS: 'encodal_linked_folders_v1',
};

export const DEFAULT_SETTINGS: PlayerSettings = {
  decoderMode: 'HW_PLUS',
  defaultSpeed: 1.0,
  defaultAspectMode: 'FIT',
  seekGestureEnabled: true,
  brightnessGestureEnabled: true,
  volumeGestureEnabled: true,
  doubleTapSeekSeconds: 10,
  resumePlayback: true,
  backgroundAudioOnMinimize: true,
  autoPlayNext: true,
  pipOnLeave: false,
  rememberOrientation: false,
  listViewMode: 'FOLDERS',
  libraryLayout: 'LIST',
  librarySort: 'NAME',
  sortAscending: true,
  showDurationField: true,
  showResolutionField: true,
  showSizeField: true,
  showDateField: false,
  showFormatBadge: true,
  showThumbnails: true,
  showHiddenFolders: false,
  subtitleFontSize: 18,
  subtitleColorHex: '#FFFFFF',
  subtitleBgAlpha: 0.65,
  subtitleAutoLoad: true,
  themeMode: 'DARK',
  accentHex: '#0084FF',
  appLanguage: 'English',
  popupDefaultWidthPct: 54,
  popupAutoShow: false,
  popupShowControls: true,
  hwAudioOffload: true,
  monoAudio: false,
  audioNormalization: false,
  githubUpdateRepo: 'stalker-one/encodalnewplayer',
  verbosePlayerOverlay: false,
};

export const DEFAULT_EQ: EqualizerState = {
  enabled: false,
  presetName: 'Normal',
  bandsDb: [3, 0, 0, 0, 3],
  bassBoost: 0,
};

function safeReadJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return { ...fallback, ...JSON.parse(raw) };
  } catch {
    return fallback;
  }
}

function safeReadArray<T>(key: string, fallback: T[] = []): T[] {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : fallback;
  } catch {
    return fallback;
  }
}

export type ActivePlayerMode = 'none' | 'video' | 'music' | 'popup' | 'image';

interface EncodalContextValue {
  media: MediaEntry[];
  activeLibraryMedia: MediaEntry[];
  trashedMedia: MediaEntry[];
  privateMedia: MediaEntry[];
  playlists: Playlist[];
  settings: PlayerSettings;
  eq: EqualizerState;
  transferHistory: TransferHistoryEntry[];
  linkedFolders: string[];
  peers: PeerDevice[];
  localDevice: { name: string; host: string; port: number; pin: string };
  mainTab: MainTab;
  setMainTab: (tab: MainTab) => void;
  meRoute: MeRoute;
  setMeRoute: (route: MeRoute) => void;
  settingsSection: SettingsSection;
  setSettingsSection: (section: SettingsSection) => void;
  selectedFolder: string | null;
  setSelectedFolder: (folder: string | null) => void;
  activeMedia: MediaEntry | null;
  activeQueue: MediaEntry[];
  playerMode: ActivePlayerMode;
  setPlayerMode: (mode: ActivePlayerMode) => void;
  isPlaying: boolean;
  setIsPlaying: (playing: boolean) => void;
  currentTimeMs: number;
  setCurrentTimeMs: (ms: number) => void;
  playbackRate: number;
  setPlaybackRate: (rate: number) => void;
  repeatMode: RepeatMode;
  setRepeatMode: (mode: RepeatMode) => void;
  shuffleEnabled: boolean;
  setShuffleEnabled: (enabled: boolean) => void;
  aspectMode: AspectMode;
  setAspectMode: (mode: AspectMode) => void;
  audioElementRef: React.MutableRefObject<HTMLAudioElement | null>;
  toastMessage: string | null;
  showToast: (msg: string) => void;
  resolvePlayableUri: (entry: MediaEntry) => Promise<string>;
  importFiles: (files: FileList | File[], folderOverride?: string, options?: { isPrivate?: boolean }) => Promise<MediaEntry[]>;
  linkDirectoryFiles: (files: FileList) => Promise<number>;
  addStream: (title: string, uri: string, autoPlay?: boolean) => MediaEntry;
  loadSampleStreams: () => number;
  openMedia: (entry: MediaEntry, queue?: MediaEntry[], forceMode?: ActivePlayerMode) => void;
  closePlayer: () => void;
  minimizeToPopupOrMini: () => void;
  playNextInQueue: (auto?: boolean) => void;
  playPrevInQueue: () => void;
  updateMediaEntry: (id: string, patch: Partial<MediaEntry>) => void;
  updatePlaybackPosition: (id: string, posMs: number, durationMs?: number) => void;
  toggleFavorite: (id: string) => void;
  renameMedia: (id: string, newTitle: string) => void;
  moveToTrash: (id: string) => void;
  restoreFromTrash: (id: string) => void;
  deleteForever: (id: string) => Promise<void>;
  emptyRecycleBin: () => Promise<void>;
  moveToPrivateVault: (id: string) => void;
  restoreFromPrivateVault: (id: string) => void;
  setupOrVerifyPrivatePin: (pin: string) => Promise<boolean>;
  changePrivatePin: (newPin: string) => Promise<void>;
  createPlaylist: (name: string, initialIds?: string[]) => Playlist;
  deletePlaylist: (id: string) => void;
  addToPlaylist: (playlistId: string, mediaId: string) => void;
  removeFromPlaylist: (playlistId: string, mediaId: string) => void;
  updateSettings: (patch: Partial<PlayerSettings>) => void;
  setSortKey: (sort: LibrarySort) => void;
  updateEq: (patch: Partial<EqualizerState>) => void;
  addTransferHistory: (entry: Omit<TransferHistoryEntry, 'id' | 'timestamp'>) => void;
  clearTransferHistory: () => void;
  sendFileToPeer: (peer: PeerDevice | null, entry: MediaEntry) => Promise<boolean>;
  broadcastPresence: () => void;
  exportMediaDownload: (entry: MediaEntry) => Promise<void>;
  androidPermission: AndroidPermissionState;
  isScanningDeviceMedia: boolean;
  requestDeviceMediaAccess: () => void;
  refreshDeviceMediaLibrary: () => void;
  openDevicePermissionSettings: () => void;
}

const EncodalContext = createContext<EncodalContextValue | null>(null);

export const EncodalProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [media, setMedia] = useState<MediaEntry[]>(() => safeReadArray<MediaEntry>(STORAGE_KEYS.MEDIA, []));
  const [playlists, setPlaylists] = useState<Playlist[]>(() => safeReadArray<Playlist>(STORAGE_KEYS.PLAYLISTS, []));
  const [settings, setSettings] = useState<PlayerSettings>(() => {
    const loaded = safeReadJson<PlayerSettings>(STORAGE_KEYS.SETTINGS, DEFAULT_SETTINGS);
    if (
      !loaded.githubUpdateRepo ||
      loaded.githubUpdateRepo.trim().toLowerCase() === 'stalker-one/encodalplayer'
    ) {
      return { ...loaded, githubUpdateRepo: DEFAULT_SETTINGS.githubUpdateRepo };
    }
    return loaded;
  });
  const [eq, setEq] = useState<EqualizerState>(() => safeReadJson<EqualizerState>(STORAGE_KEYS.EQ, DEFAULT_EQ));
  const [transferHistory, setTransferHistory] = useState<TransferHistoryEntry[]>(() =>
    safeReadArray<TransferHistoryEntry>(STORAGE_KEYS.TRANSFER_HISTORY, [])
  );
  const [linkedFolders, setLinkedFolders] = useState<string[]>(() =>
    safeReadArray<string>(STORAGE_KEYS.LINKED_FOLDERS, [])
  );

  const [mainTab, setMainTab] = useState<MainTab>('library');
  const [meRoute, setMeRoute] = useState<MeRoute>('me');
  const [settingsSection, setSettingsSection] = useState<SettingsSection>('home');
  const [selectedFolder, setSelectedFolder] = useState<string | null>(null);

  const [activeMediaId, setActiveMediaId] = useState<string | null>(null);
  const [activeQueueIds, setActiveQueueIds] = useState<string[]>([]);
  const [playerMode, setPlayerMode] = useState<ActivePlayerMode>('none');
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTimeMs, setCurrentTimeMs] = useState(0);
  const [playbackRate, setPlaybackRate] = useState(settings.defaultSpeed);
  const [repeatMode, setRepeatMode] = useState<RepeatMode>('OFF');
  const [shuffleEnabled, setShuffleEnabled] = useState(false);
  const [aspectMode, setAspectMode] = useState<AspectMode>(settings.defaultAspectMode);

  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const blobUrlCacheRef = useRef<Map<string, string>>(new Map());
  const audioElementRef = useRef<HTMLAudioElement | null>(null);
  const [androidPermission, setAndroidPermission] = useState<AndroidPermissionState>(() =>
    readAndroidPermissionState()
  );
  const [isScanningDeviceMedia, setIsScanningDeviceMedia] = useState(false);

  const [localDevice] = useState(() => ({
    name: `Encodal Web (${navigator.platform || 'Browser'})`,
    host: window.location.hostname || 'localhost',
    port: 9842,
    pin: String(Math.floor(100000 + Math.random() * 900000)),
  }));
  const [peers, setPeers] = useState<PeerDevice[]>([]);
  const channelRef = useRef<BroadcastChannel | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToastMessage(null), 2800);
  }, []);

  // Persist states
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.MEDIA, JSON.stringify(media));
    } catch {
      // Ignore quota errors on metadata if thumbnails are huge
    }
  }, [media]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.PLAYLISTS, JSON.stringify(playlists));
  }, [playlists]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(settings));
  }, [settings]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.EQ, JSON.stringify(eq));
  }, [eq]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.TRANSFER_HISTORY, JSON.stringify(transferHistory));
  }, [transferHistory]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.LINKED_FOLDERS, JSON.stringify(linkedFolders));
  }, [linkedFolders]);

  // Apply theme CSS variables and dark class dynamically
  useEffect(() => {
    const root = document.documentElement;
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    const isDark =
      settings.themeMode === 'DARK' || (settings.themeMode === 'ADAPTIVE' && prefersDark);

    root.classList.toggle('dark', isDark);
    root.style.setProperty('--encodal-accent', settings.accentHex || (isDark ? '#0084FF' : '#0051FF'));

    if (settings.themeBgHex) {
      root.style.setProperty('--encodal-bg', settings.themeBgHex);
    } else {
      root.style.setProperty('--encodal-bg', isDark ? '#090B0E' : '#F4F7FC');
    }

    if (settings.themeSurfaceHex) {
      root.style.setProperty('--encodal-surface', settings.themeSurfaceHex);
    } else {
      root.style.setProperty('--encodal-surface', isDark ? '#101318' : '#FFFFFF');
    }
  }, [settings.themeMode, settings.accentHex, settings.themeBgHex, settings.themeSurfaceHex]);

  // Listen for Android MediaStore permission changes and scanned library syncs
  useEffect(() => {
    const applySyncPayload = (payload: AndroidMediaSyncPayload) => {
      if (payload?.permissionState) {
        setAndroidPermission({
          ...DEFAULT_ANDROID_PERMISSION,
          ...payload.permissionState,
          isAndroid: true,
        });
      }
      if (Array.isArray(payload?.items)) {
        setMedia((prev) => {
          const prevMap = new Map(prev.map((m) => [m.id, m]));
          const customItems = prev.filter((m) => !m.id.startsWith('android_'));
          const syncedItems: MediaEntry[] = payload.items.map((item) => {
            const existing = prevMap.get(item.id);
            return {
              id: item.id,
              title: item.title,
              uri: item.uri,
              mimeType: item.mimeType,
              kind: item.kind,
              durationMs: item.durationMs,
              sizeBytes: item.sizeBytes,
              width: item.width,
              height: item.height,
              frameRate: existing?.frameRate ?? 30,
              folderName: item.folderName,
              album: item.album ?? existing?.album,
              artist: item.artist ?? existing?.artist,
              isStream: false,
              isFavorite: existing?.isFavorite ?? false,
              isPrivate: existing?.isPrivate ?? false,
              isTrashed: existing?.isTrashed ?? false,
              trashedAt: existing?.trashedAt,
              lastPositionMs: existing?.lastPositionMs ?? 0,
              playCount: existing?.playCount ?? 0,
              addedAt: item.addedAt || existing?.addedAt || Date.now(),
              lastPlayedAt: existing?.lastPlayedAt ?? 0,
              thumbnailDataUrl: item.thumbnailDataUrl || existing?.thumbnailDataUrl,
              subtitleText: existing?.subtitleText,
              subtitleName: existing?.subtitleName,
            };
          });
          return [...syncedItems, ...customItems];
        });
      }
      setIsScanningDeviceMedia(false);
    };

    window.__encodalOnAndroidMediaSync = applySyncPayload;
    if (window.__encodalLastAndroidMediaSync) {
      applySyncPayload(window.__encodalLastAndroidMediaSync);
    } else if (window.EncodalAndroid) {
      setIsScanningDeviceMedia(true);
      refreshAndroidDeviceMedia();
    }

    return () => {
      if (window.__encodalOnAndroidMediaSync === applySyncPayload) {
        window.__encodalOnAndroidMediaSync = undefined;
      }
    };
  }, []);

  const requestDeviceMediaAccess = useCallback(() => {
    if (!requestAndroidMediaPermissions()) {
      showToast('Use Add Media or Link Folder to pick device files in browser mode');
    }
  }, [showToast]);

  const refreshDeviceMediaLibrary = useCallback(() => {
    if (window.EncodalAndroid) {
      setIsScanningDeviceMedia(true);
      refreshAndroidDeviceMedia();
      showToast('Refreshing device media library...');
    } else {
      showToast('Media library refreshed');
    }
  }, [showToast]);

  const openDevicePermissionSettings = useCallback(() => {
    openAndroidAppSettings();
  }, []);

  const activeLibraryMedia = useMemo(
    () => media.filter((m) => !m.isTrashed && !m.isPrivate),
    [media]
  );

  const trashedMedia = useMemo(() => media.filter((m) => m.isTrashed), [media]);
  const privateMedia = useMemo(() => media.filter((m) => m.isPrivate && !m.isTrashed), [media]);

  const activeMedia = useMemo(
    () => media.find((m) => m.id === activeMediaId) || null,
    [media, activeMediaId]
  );

  const activeQueue = useMemo(() => {
    const map = new Map(media.map((m) => [m.id, m]));
    return activeQueueIds.map((id) => map.get(id)).filter((x): x is MediaEntry => Boolean(x));
  }, [media, activeQueueIds]);

  const resolvePlayableUri = useCallback(async (entry: MediaEntry): Promise<string> => {
    if (!entry.idbKey) return entry.uri;
    const cached = blobUrlCacheRef.current.get(entry.idbKey);
    if (cached) return cached;
    const blob = await getMediaBlob(entry.idbKey);
    if (!blob) return entry.uri;
    const url = URL.createObjectURL(blob);
    blobUrlCacheRef.current.set(entry.idbKey, url);
    return url;
  }, []);

  const importFiles = useCallback(
    async (
      fileList: FileList | File[],
      folderOverride?: string,
      options?: { isPrivate?: boolean }
    ): Promise<MediaEntry[]> => {
      const files = Array.from(fileList);
      const created: MediaEntry[] = [];
      for (const file of files) {
        const lower = file.name.toLowerCase();
        // Skip subtitle files imported standalone unless attached
        if (lower.endsWith('.srt') || lower.endsWith('.vtt')) continue;
        const kind = inferMediaKind(file.name, file.type);
        const relPath = (file as File & { webkitRelativePath?: string }).webkitRelativePath || '';
        const folderParts = relPath.split('/').filter(Boolean);
        const folderName =
          folderOverride ||
          (folderParts.length > 1 ? folderParts[folderParts.length - 2] : kind === 'audio' ? 'Music' : 'Imports');
        const id = `media_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
        const idbKey = `blob_${id}`;

        await saveMediaBlob(idbKey, file);
        const probe = await probeMediaFile(file, kind);

        const entry: MediaEntry = {
          id,
          title: file.name,
          uri: '',
          mimeType: file.type || (kind === 'audio' ? 'audio/mpeg' : kind === 'image' ? 'image/jpeg' : 'video/mp4'),
          kind,
          durationMs: probe.durationMs,
          sizeBytes: file.size,
          width: probe.width,
          height: probe.height,
          frameRate: 30,
          folderName,
          album: kind === 'audio' ? folderName : undefined,
          artist: kind === 'audio' ? 'Local Artist' : undefined,
          isStream: false,
          isFavorite: false,
          isPrivate: Boolean(options?.isPrivate),
          isTrashed: false,
          lastPositionMs: 0,
          playCount: 0,
          addedAt: Date.now(),
          lastPlayedAt: 0,
          idbKey,
          thumbnailDataUrl: probe.thumbnailDataUrl,
        };
        created.push(entry);
      }

      if (created.length > 0) {
        setMedia((prev) => [...created, ...prev]);
        showToast(`Imported ${created.length} file${created.length === 1 ? '' : 's'}`);
      }
      return created;
    },
    [showToast]
  );

  const linkDirectoryFiles = useCallback(
    async (fileList: FileList): Promise<number> => {
      const files = Array.from(fileList).filter((f) =>
        /\.(mp4|mkv|webm|mov|avi|mp3|m4a|flac|wav|ogg|aac|jpg|jpeg|png|webp)$/i.test(f.name) ||
        f.type.startsWith('video/') ||
        f.type.startsWith('audio/') ||
        f.type.startsWith('image/')
      );
      if (files.length === 0) {
        showToast('No supported media files found in folder');
        return 0;
      }
      const firstRel = (files[0] as File & { webkitRelativePath?: string }).webkitRelativePath || '';
      const rootFolder = firstRel.split('/')[0] || 'Linked Folder';
      setLinkedFolders((prev) => (prev.includes(rootFolder) ? prev : [...prev, rootFolder]));
      const imported = await importFiles(files);
      return imported.length;
    },
    [importFiles, showToast]
  );

  const addStream = useCallback(
    (title: string, uri: string, autoPlay = false): MediaEntry => {
      const cleanUri = uri.trim();
      const entry: MediaEntry = {
        id: `stream_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        title: title.trim() || cleanUri.split('/').pop() || 'Network Stream',
        uri: cleanUri,
        mimeType: cleanUri.toLowerCase().includes('.m3u8') ? 'application/x-mpegURL' : 'video/mp4',
        kind: /\.(mp3|aac|ogg|flac|wav)(\?|$)/i.test(cleanUri) ? 'audio' : 'video',
        durationMs: 0,
        sizeBytes: 0,
        width: 1920,
        height: 1080,
        frameRate: 30,
        folderName: 'Network Streams',
        isStream: true,
        isFavorite: false,
        isPrivate: false,
        isTrashed: false,
        lastPositionMs: 0,
        playCount: 0,
        addedAt: Date.now(),
        lastPlayedAt: 0,
      };
      setMedia((prev) => [entry, ...prev]);
      if (autoPlay) {
        setActiveMediaId(entry.id);
        setActiveQueueIds([entry.id]);
        setPlayerMode(entry.kind === 'audio' ? 'music' : 'video');
        setIsPlaying(true);
      }
      return entry;
    },
    []
  );

  const loadSampleStreams = useCallback((): number => {
    const existingUris = new Set(media.map((m) => m.uri));
    const toAdd = SAMPLE_STREAMS.filter((s) => !existingUris.has(s.uri)).map((s, idx) => ({
      ...s,
      id: `sample_${Date.now()}_${idx}`,
      addedAt: Date.now() + idx,
      lastPlayedAt: 0,
    }));
    if (toAdd.length === 0) {
      showToast('Sample streams already loaded');
      return 0;
    }
    setMedia((prev) => [...toAdd, ...prev]);
    showToast(`Added ${toAdd.length} sample streams`);
    return toAdd.length;
  }, [media, showToast]);

  const openMedia = useCallback(
    (entry: MediaEntry, queue?: MediaEntry[], forceMode?: ActivePlayerMode) => {
      const queueList = queue && queue.length > 0 ? queue : [entry];
      setActiveQueueIds(queueList.map((q) => q.id));
      setActiveMediaId(entry.id);
      setMedia((prev) =>
        prev.map((m) =>
          m.id === entry.id
            ? { ...m, lastPlayedAt: Date.now(), playCount: m.playCount + 1 }
            : m
        )
      );

      if (forceMode) {
        setPlayerMode(forceMode);
      } else if (entry.kind === 'image') {
        setPlayerMode('image');
      } else if (entry.kind === 'audio') {
        setPlayerMode('music');
      } else {
        setPlayerMode('video');
      }

      setCurrentTimeMs(settings.resumePlayback ? entry.lastPositionMs : 0);
      setPlaybackRate(settings.defaultSpeed);
      setAspectMode(settings.defaultAspectMode);
      setIsPlaying(entry.kind !== 'image');
    },
    [settings.resumePlayback, settings.defaultSpeed, settings.defaultAspectMode]
  );

  const closePlayer = useCallback(() => {
    setPlayerMode('none');
    setIsPlaying(false);
    if (audioElementRef.current) {
      audioElementRef.current.pause();
    }
  }, []);

  const minimizeToPopupOrMini = useCallback(() => {
    if (!activeMedia) return;
    if (activeMedia.kind === 'video') {
      setPlayerMode('popup');
    } else {
      setPlayerMode('none');
    }
  }, [activeMedia]);

  const playNextInQueue = useCallback(
    (auto = false) => {
      if (!activeMedia || activeQueue.length === 0) return;
      if (auto && repeatMode === 'ONE') {
        setCurrentTimeMs(0);
        setIsPlaying(true);
        return;
      }
      const currentIdx = activeQueue.findIndex((q) => q.id === activeMedia.id);
      let nextIdx = currentIdx + 1;
      if (shuffleEnabled && activeQueue.length > 1) {
        nextIdx = Math.floor(Math.random() * activeQueue.length);
        if (nextIdx === currentIdx) nextIdx = (currentIdx + 1) % activeQueue.length;
      } else if (nextIdx >= activeQueue.length) {
        if (repeatMode === 'ALL' || !auto) {
          nextIdx = 0;
        } else {
          setIsPlaying(false);
          return;
        }
      }
      const nextItem = activeQueue[nextIdx];
      if (nextItem) {
        openMedia(nextItem, activeQueue, playerMode);
      }
    },
    [activeMedia, activeQueue, repeatMode, shuffleEnabled, openMedia, playerMode]
  );

  const playPrevInQueue = useCallback(() => {
    if (!activeMedia || activeQueue.length === 0) return;
    if (currentTimeMs > 3000) {
      setCurrentTimeMs(0);
      return;
    }
    const currentIdx = activeQueue.findIndex((q) => q.id === activeMedia.id);
    const prevIdx = (currentIdx - 1 + activeQueue.length) % activeQueue.length;
    const prevItem = activeQueue[prevIdx];
    if (prevItem) {
      openMedia(prevItem, activeQueue, playerMode);
    }
  }, [activeMedia, activeQueue, currentTimeMs, openMedia, playerMode]);

  const updateMediaEntry = useCallback((id: string, patch: Partial<MediaEntry>) => {
    setMedia((prev) => prev.map((m) => (m.id === id ? { ...m, ...patch } : m)));
  }, []);

  const updatePlaybackPosition = useCallback((id: string, posMs: number, durationMs?: number) => {
    setMedia((prev) =>
      prev.map((m) =>
        m.id === id
          ? {
              ...m,
              lastPositionMs: posMs,
              durationMs: durationMs && durationMs > 0 ? durationMs : m.durationMs,
              lastPlayedAt: Date.now(),
            }
          : m
      )
    );
  }, []);

  const toggleFavorite = useCallback((id: string) => {
    setMedia((prev) =>
      prev.map((m) => (m.id === id ? { ...m, isFavorite: !m.isFavorite } : m))
    );
  }, []);

  const renameMedia = useCallback(
    (id: string, newTitle: string) => {
      const trimmed = newTitle.trim();
      if (!trimmed) return;
      setMedia((prev) => prev.map((m) => (m.id === id ? { ...m, title: trimmed } : m)));
      showToast('Renamed media');
    },
    [showToast]
  );

  const moveToTrash = useCallback(
    (id: string) => {
      setMedia((prev) =>
        prev.map((m) => (m.id === id ? { ...m, isTrashed: true, trashedAt: Date.now() } : m))
      );
      if (activeMediaId === id) {
        setPlayerMode('none');
        setIsPlaying(false);
        setActiveMediaId(null);
      }
      showToast('Moved to Recycle Bin');
    },
    [activeMediaId, showToast]
  );

  const restoreFromTrash = useCallback(
    (id: string) => {
      setMedia((prev) =>
        prev.map((m) => (m.id === id ? { ...m, isTrashed: false, trashedAt: undefined } : m))
      );
      showToast('Restored from Recycle Bin');
    },
    [showToast]
  );

  const deleteForever = useCallback(
    async (id: string) => {
      const target = media.find((m) => m.id === id);
      if (target?.idbKey) {
        await deleteMediaBlob(target.idbKey);
        const cached = blobUrlCacheRef.current.get(target.idbKey);
        if (cached) {
          URL.revokeObjectURL(cached);
          blobUrlCacheRef.current.delete(target.idbKey);
        }
      }
      setMedia((prev) => prev.filter((m) => m.id !== id));
      showToast('Permanently deleted');
    },
    [media, showToast]
  );

  const emptyRecycleBin = useCallback(async () => {
    const trashed = media.filter((m) => m.isTrashed);
    for (const item of trashed) {
      if (item.idbKey) await deleteMediaBlob(item.idbKey);
    }
    setMedia((prev) => prev.filter((m) => !m.isTrashed));
    showToast('Recycle Bin emptied');
  }, [media, showToast]);

  const moveToPrivateVault = useCallback(
    (id: string) => {
      setMedia((prev) => prev.map((m) => (m.id === id ? { ...m, isPrivate: true } : m)));
      showToast('Moved to Private Folder');
    },
    [showToast]
  );

  const restoreFromPrivateVault = useCallback(
    (id: string) => {
      setMedia((prev) => prev.map((m) => (m.id === id ? { ...m, isPrivate: false } : m)));
      showToast('Moved back to Library');
    },
    [showToast]
  );

  const setupOrVerifyPrivatePin = useCallback(
    async (pin: string): Promise<boolean> => {
      const hash = await sha256Pin(pin);
      if (!settings.privatePinHash) {
        setSettings((prev) => ({ ...prev, privatePinHash: hash }));
        return true;
      }
      return hash === settings.privatePinHash;
    },
    [settings.privatePinHash]
  );

  const changePrivatePin = useCallback(
    async (newPin: string) => {
      const hash = await sha256Pin(newPin);
      setSettings((prev) => ({ ...prev, privatePinHash: hash }));
      showToast('Private Folder PIN updated');
    },
    [showToast]
  );

  const createPlaylist = useCallback(
    (name: string, initialIds: string[] = []): Playlist => {
      const pl: Playlist = {
        id: `pl_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        name: name.trim() || 'Untitled Playlist',
        itemIds: initialIds,
        createdAt: Date.now(),
      };
      setPlaylists((prev) => [pl, ...prev]);
      showToast(`Created "${pl.name}"`);
      return pl;
    },
    [showToast]
  );

  const deletePlaylist = useCallback(
    (id: string) => {
      setPlaylists((prev) => prev.filter((p) => p.id !== id));
      showToast('Playlist deleted');
    },
    [showToast]
  );

  const addToPlaylist = useCallback(
    (playlistId: string, mediaId: string) => {
      setPlaylists((prev) =>
        prev.map((p) =>
          p.id === playlistId && !p.itemIds.includes(mediaId)
            ? { ...p, itemIds: [...p.itemIds, mediaId] }
            : p
        )
      );
      showToast('Added to playlist');
    },
    [showToast]
  );

  const removeFromPlaylist = useCallback((playlistId: string, mediaId: string) => {
    setPlaylists((prev) =>
      prev.map((p) =>
        p.id === playlistId ? { ...p, itemIds: p.itemIds.filter((x) => x !== mediaId) } : p
      )
    );
  }, []);

  const updateSettings = useCallback((patch: Partial<PlayerSettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  }, []);

  const setSortKey = useCallback((sort: LibrarySort) => {
    setSettings((prev) => ({
      ...prev,
      librarySort: sort,
      sortAscending: defaultAscendingFor(sort),
    }));
  }, []);

  const updateEq = useCallback((patch: Partial<EqualizerState>) => {
    setEq((prev) => ({ ...prev, ...patch }));
  }, []);

  const addTransferHistory = useCallback(
    (entry: Omit<TransferHistoryEntry, 'id' | 'timestamp'>) => {
      setTransferHistory((prev) => [
        {
          ...entry,
          id: `tx_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          timestamp: Date.now(),
        },
        ...prev,
      ]);
    },
    []
  );

  const clearTransferHistory = useCallback(() => {
    setTransferHistory([]);
    showToast('Transfer history cleared');
  }, [showToast]);

  const broadcastPresence = useCallback(() => {
    channelRef.current?.postMessage({
      type: 'PEER_ANNOUNCE',
      peer: {
        id: localDevice.pin,
        name: localDevice.name,
        host: localDevice.host,
        port: localDevice.port,
        pin: localDevice.pin,
        lastSeen: Date.now(),
      } satisfies PeerDevice,
    });
  }, [localDevice]);

  // Real BroadcastChannel P2P discovery & file transfer between open Encodal tabs
  useEffect(() => {
    if (typeof BroadcastChannel === 'undefined') return;
    const bc = new BroadcastChannel('encodal_p2p_transfer_v1');
    channelRef.current = bc;

    bc.onmessage = async (event) => {
      const msg = event.data as
        | { type: 'PEER_ANNOUNCE'; peer: PeerDevice }
        | {
            type: 'FILE_PAYLOAD';
            targetPin?: string;
            senderName: string;
            fileName: string;
            mimeType: string;
            buffer: ArrayBuffer;
          };
      if (msg.type === 'PEER_ANNOUNCE') {
        if (msg.peer.pin === localDevice.pin) return;
        setPeers((prev) => {
          const filtered = prev.filter((p) => p.pin !== msg.peer.pin);
          return [msg.peer, ...filtered];
        });
      } else if (msg.type === 'FILE_PAYLOAD') {
        if (msg.targetPin && msg.targetPin !== localDevice.pin) return;
        const file = new File([msg.buffer], msg.fileName, { type: msg.mimeType || 'application/octet-stream' });
        await importFiles([file], 'Encodal Received');
        addTransferHistory({
          direction: 'received',
          fileName: msg.fileName,
          sizeBytes: file.size,
          peerName: msg.senderName,
          status: 'completed',
        });
        showToast(`Received "${msg.fileName}" from ${msg.senderName}`);
      }
    };

    const announceTimer = window.setInterval(() => {
      broadcastPresence();
      setPeers((prev) => prev.filter((p) => Date.now() - p.lastSeen < 12000));
    }, 3000);
    broadcastPresence();

    return () => {
      window.clearInterval(announceTimer);
      bc.close();
      channelRef.current = null;
    };
  }, [localDevice.pin, broadcastPresence, importFiles, addTransferHistory, showToast]);

  const sendFileToPeer = useCallback(
    async (peer: PeerDevice | null, entry: MediaEntry): Promise<boolean> => {
      try {
        let blob: Blob | null = null;
        if (entry.idbKey) {
          blob = await getMediaBlob(entry.idbKey);
        }
        if (!blob && entry.uri) {
          const res = await fetch(entry.uri);
          blob = await res.blob();
        }
        if (!blob) {
          showToast('File data unavailable to transfer');
          return false;
        }
        const buffer = await blob.arrayBuffer();
        channelRef.current?.postMessage({
          type: 'FILE_PAYLOAD',
          targetPin: peer?.pin,
          senderName: localDevice.name,
          fileName: entry.title,
          mimeType: entry.mimeType,
          buffer,
        });
        addTransferHistory({
          direction: 'sent',
          fileName: entry.title,
          sizeBytes: entry.sizeBytes || blob.size,
          peerName: peer?.name || 'Nearby Tab Peer',
          status: 'completed',
        });
        showToast(`Sent "${entry.title}"`);
        return true;
      } catch {
        addTransferHistory({
          direction: 'sent',
          fileName: entry.title,
          sizeBytes: entry.sizeBytes,
          peerName: peer?.name || 'Peer',
          status: 'failed',
        });
        showToast('Transfer failed (CORS or missing blob)');
        return false;
      }
    },
    [localDevice.name, addTransferHistory, showToast]
  );

  const exportMediaDownload = useCallback(
    async (entry: MediaEntry) => {
      const uri = await resolvePlayableUri(entry);
      const a = document.createElement('a');
      a.href = uri;
      a.download = entry.title;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    },
    [resolvePlayableUri]
  );

  const value: EncodalContextValue = {
    media,
    activeLibraryMedia,
    trashedMedia,
    privateMedia,
    playlists,
    settings,
    eq,
    transferHistory,
    linkedFolders,
    peers,
    localDevice,
    mainTab,
    setMainTab,
    meRoute,
    setMeRoute,
    settingsSection,
    setSettingsSection,
    selectedFolder,
    setSelectedFolder,
    activeMedia,
    activeQueue,
    playerMode,
    setPlayerMode,
    isPlaying,
    setIsPlaying,
    currentTimeMs,
    setCurrentTimeMs,
    playbackRate,
    setPlaybackRate,
    repeatMode,
    setRepeatMode,
    shuffleEnabled,
    setShuffleEnabled,
    aspectMode,
    setAspectMode,
    audioElementRef,
    toastMessage,
    showToast,
    resolvePlayableUri,
    importFiles,
    linkDirectoryFiles,
    addStream,
    loadSampleStreams,
    openMedia,
    closePlayer,
    minimizeToPopupOrMini,
    playNextInQueue,
    playPrevInQueue,
    updateMediaEntry,
    updatePlaybackPosition,
    toggleFavorite,
    renameMedia,
    moveToTrash,
    restoreFromTrash,
    deleteForever,
    emptyRecycleBin,
    moveToPrivateVault,
    restoreFromPrivateVault,
    setupOrVerifyPrivatePin,
    changePrivatePin,
    createPlaylist,
    deletePlaylist,
    addToPlaylist,
    removeFromPlaylist,
    updateSettings,
    setSortKey,
    updateEq,
    addTransferHistory,
    clearTransferHistory,
    sendFileToPeer,
    broadcastPresence,
    exportMediaDownload,
    androidPermission,
    isScanningDeviceMedia,
    requestDeviceMediaAccess,
    refreshDeviceMediaLibrary,
    openDevicePermissionSettings,
  };

  return <EncodalContext.Provider value={value}>{children}</EncodalContext.Provider>;
};

export function useEncodal(): EncodalContextValue {
  const ctx = useContext(EncodalContext);
  if (!ctx) throw new Error('useEncodal must be used within EncodalProvider');
  return ctx;
}
