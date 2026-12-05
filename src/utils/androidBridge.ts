import { MediaKind } from '../types/media';

export type AndroidPermissionStatus = 'unknown' | 'granted' | 'limited' | 'denied';

export interface AndroidPermissionState {
  isAndroid: boolean;
  apiLevel: number;
  status: AndroidPermissionStatus;
  hasVideo: boolean;
  hasImages: boolean;
  hasAudio: boolean;
  hasLimitedVisual: boolean;
}

export interface AndroidScannedMediaItem {
  id: string;
  title: string;
  uri: string;
  mimeType: string;
  kind: MediaKind;
  durationMs: number;
  sizeBytes: number;
  width: number;
  height: number;
  folderName: string;
  addedAt: number;
  thumbnailDataUrl?: string;
  artist?: string;
  album?: string;
}

export interface AndroidMediaSyncPayload {
  permissionState: AndroidPermissionState;
  items: AndroidScannedMediaItem[];
}

interface EncodalAndroidNative {
  getPermissionState: () => string;
  requestMediaPermissions: () => void;
  refreshDeviceMedia: () => void;
  openAppSettings: () => void;
}

declare global {
  interface Window {
    EncodalAndroid?: EncodalAndroidNative;
    __encodalLastAndroidMediaSync?: AndroidMediaSyncPayload;
    __encodalOnAndroidMediaSync?: (payload: AndroidMediaSyncPayload) => void;
  }
}

export const DEFAULT_ANDROID_PERMISSION: AndroidPermissionState = {
  isAndroid: false,
  apiLevel: 0,
  status: 'unknown',
  hasVideo: false,
  hasImages: false,
  hasAudio: false,
  hasLimitedVisual: false,
};

export function isAndroidHost(): boolean {
  return typeof window !== 'undefined' && Boolean(window.EncodalAndroid);
}

export function readAndroidPermissionState(): AndroidPermissionState {
  if (typeof window === 'undefined' || !window.EncodalAndroid) {
    return DEFAULT_ANDROID_PERMISSION;
  }
  try {
    const raw = window.EncodalAndroid.getPermissionState();
    const parsed = JSON.parse(raw) as Partial<AndroidPermissionState>;
    return {
      ...DEFAULT_ANDROID_PERMISSION,
      ...parsed,
      isAndroid: true,
    };
  } catch {
    return { ...DEFAULT_ANDROID_PERMISSION, isAndroid: true };
  }
}

export function requestAndroidMediaPermissions(): boolean {
  if (typeof window === 'undefined' || !window.EncodalAndroid) return false;
  window.EncodalAndroid.requestMediaPermissions();
  return true;
}

export function refreshAndroidDeviceMedia(): boolean {
  if (typeof window === 'undefined' || !window.EncodalAndroid) return false;
  window.EncodalAndroid.refreshDeviceMedia();
  return true;
}

export function openAndroidAppSettings(): boolean {
  if (typeof window === 'undefined' || !window.EncodalAndroid) return false;
  window.EncodalAndroid.openAppSettings();
  return true;
}
