export type MediaKind = 'video' | 'audio' | 'image';

export type AspectMode = 'FIT' | 'FILL' | 'STRETCH' | 'RATIO_16_9' | 'RATIO_4_3';

export type DecoderMode = 'HW' | 'HW_PLUS' | 'SW';

export type ThemeMode = 'ADAPTIVE' | 'LIGHT' | 'DARK';

export type ListViewMode = 'FOLDERS' | 'FILES';

export type LibraryLayout = 'LIST' | 'GRID';

export type RepeatMode = 'OFF' | 'ONE' | 'ALL';

export type LibrarySort =
  | 'NAME'
  | 'RECENT'
  | 'PLAYED_TIME'
  | 'STATUS'
  | 'DURATION'
  | 'SIZE'
  | 'RESOLUTION'
  | 'PATH'
  | 'FRAME_RATE'
  | 'TYPE';

export type MainTab = 'library' | 'music' | 'streams' | 'transfer' | 'me';

export type SettingsSection =
  | 'home'
  | 'list'
  | 'player'
  | 'decoder'
  | 'audio'
  | 'subtitle'
  | 'general'
  | 'development'
  | 'language';

export type MeRoute =
  | 'me'
  | 'private'
  | 'recycle'
  | 'status'
  | 'cloud'
  | 'media_manager'
  | 'popup_play'
  | 'theme'
  | 'settings';

export interface MediaEntry {
  id: string;
  title: string;
  uri: string;
  mimeType: string;
  kind: MediaKind;
  durationMs: number;
  sizeBytes: number;
  width: number;
  height: number;
  frameRate?: number;
  folderName: string;
  album?: string;
  artist?: string;
  isStream: boolean;
  isFavorite: boolean;
  isPrivate: boolean;
  isTrashed: boolean;
  trashedAt?: number;
  lastPositionMs: number;
  playCount: number;
  addedAt: number;
  lastPlayedAt: number;
  idbKey?: string;
  thumbnailDataUrl?: string;
  subtitleText?: string;
  subtitleName?: string;
}

export interface Playlist {
  id: string;
  name: string;
  itemIds: string[];
  createdAt: number;
}

export interface PlayerSettings {
  decoderMode: DecoderMode;
  defaultSpeed: number;
  defaultAspectMode: AspectMode;
  seekGestureEnabled: boolean;
  brightnessGestureEnabled: boolean;
  volumeGestureEnabled: boolean;
  doubleTapSeekSeconds: number;
  resumePlayback: boolean;
  backgroundAudioOnMinimize: boolean;
  autoPlayNext: boolean;
  pipOnLeave: boolean;
  rememberOrientation: boolean;
  listViewMode: ListViewMode;
  libraryLayout: LibraryLayout;
  librarySort: LibrarySort;
  sortAscending: boolean;
  showDurationField: boolean;
  showResolutionField: boolean;
  showSizeField: boolean;
  showDateField: boolean;
  showFormatBadge: boolean;
  showThumbnails: boolean;
  showHiddenFolders: boolean;
  subtitleFontSize: number;
  subtitleColorHex: string;
  subtitleBgAlpha: number;
  subtitleAutoLoad: boolean;
  themeMode: ThemeMode;
  accentHex: string;
  themeBgHex?: string;
  themeSurfaceHex?: string;
  themeGradientStartHex?: string;
  themeGradientEndHex?: string;
  appLanguage: string;
  popupDefaultWidthPct: number;
  popupAutoShow: boolean;
  popupShowControls: boolean;
  hwAudioOffload: boolean;
  monoAudio: boolean;
  audioNormalization: boolean;
  privatePinHash?: string;
  githubUpdateRepo: string;
  verbosePlayerOverlay: boolean;
}

export interface EqualizerState {
  enabled: boolean;
  presetName: string;
  bandsDb: [number, number, number, number, number]; // 60Hz, 230Hz, 910Hz, 3.6kHz, 14kHz (-12 to +12 dB)
  bassBoost: number; // 0..1000
}

export interface TransferHistoryEntry {
  id: string;
  direction: 'sent' | 'received';
  fileName: string;
  sizeBytes: number;
  peerName: string;
  timestamp: number;
  status: 'completed' | 'failed';
}

export interface PeerDevice {
  id: string;
  name: string;
  host: string;
  port: number;
  pin: string;
  lastSeen: number;
}

export interface SubtitleCue {
  id: number;
  startSec: number;
  endSec: number;
  text: string;
}

export interface UpdateCheckResult {
  status: 'up_to_date' | 'update_available' | 'error';
  currentVersion: string;
  latestVersion?: string;
  releaseUrl?: string;
  releaseNotes?: string;
  apkDownloadUrl?: string;
  apkFileName?: string;
  apkSizeBytes?: number;
  publishedAt?: string;
  message: string;
}

export interface ClassicSwatch {
  id: string;
  name: string;
  accent: string;
  base: string;
  isDark: boolean;
}

export interface ArtTheme {
  id: string;
  name: string;
  accent: string;
  lightStart: string;
  lightEnd: string;
  darkStart: string;
  darkEnd: string;
}
