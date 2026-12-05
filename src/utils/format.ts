import { MediaKind, SubtitleCue } from '../types/media';

export function formatDuration(ms: number): string {
  if (!Number.isFinite(ms) || ms <= 0) return '00:00';
  const totalSeconds = Math.floor(ms / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  if (hours > 0) {
    return `${hours}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
  }
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

export function formatSignedDelta(deltaMs: number): string {
  const sign = deltaMs >= 0 ? '+' : '-';
  return `${sign}${formatDuration(Math.abs(deltaMs))}`;
}

export function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return 'Stream';
  const kb = 1024;
  const mb = kb * 1024;
  const gb = mb * 1024;
  if (bytes >= gb) return `${(bytes / gb).toFixed(2)} GB`;
  if (bytes >= mb) return `${(bytes / mb).toFixed(1)} MB`;
  if (bytes >= kb) return `${(bytes / kb).toFixed(0)} KB`;
  return `${bytes} B`;
}

export function formatDateShort(ts: number): string {
  if (!ts) return '';
  return new Date(ts).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function getFormatBadge(title: string, mimeType?: string): string {
  const extMatch = title.match(/\.([a-zA-Z0-9]{2,5})(?:$|\?)/);
  if (extMatch) return extMatch[1].toUpperCase();
  if (mimeType?.includes('mpegurl') || title.toLowerCase().includes('.m3u8')) return 'HLS';
  if (mimeType?.includes('mp4')) return 'MP4';
  if (mimeType?.includes('webm')) return 'WEBM';
  if (mimeType?.includes('matroska')) return 'MKV';
  if (mimeType?.includes('audio/mpeg')) return 'MP3';
  if (mimeType?.includes('flac')) return 'FLAC';
  if (mimeType?.includes('wav')) return 'WAV';
  if (mimeType?.includes('image/')) return 'IMG';
  return 'MEDIA';
}

export function getResolutionLabel(width: number, height: number): string {
  if (!width || !height) return '';
  const minDim = Math.min(width, height);
  if (minDim >= 2160) return '4K';
  if (minDim >= 1440) return '1440p';
  if (minDim >= 1080) return '1080p';
  if (minDim >= 720) return '720p';
  if (minDim >= 480) return '480p';
  return `${width}×${height}`;
}

export function inferMediaKind(fileName: string, mimeType: string): MediaKind {
  const lower = fileName.toLowerCase();
  if (mimeType.startsWith('audio/') || /\.(mp3|m4a|flac|wav|ogg|aac|opus|wma)$/.test(lower)) {
    return 'audio';
  }
  if (mimeType.startsWith('image/') || /\.(jpg|jpeg|png|webp|gif|bmp|avif)$/.test(lower)) {
    return 'image';
  }
  return 'video';
}

export function folderTintFor(folderName: string): string {
  const lower = folderName.toLowerCase();
  if (lower.includes('camera') || lower.includes('dcim')) return '#3B82F6';
  if (lower.includes('movie') || lower.includes('video')) return '#FBBF24';
  if (lower.includes('download')) return '#34D399';
  if (lower.includes('whatsapp')) return '#22C55E';
  if (lower.includes('screen')) return '#A78BFA';
  if (lower.includes('anime')) return '#FB7185';
  if (lower.includes('music') || lower.includes('audio')) return '#10B981';
  if (lower.includes('stream')) return '#0084FF';
  return '#0084FF';
}

export async function sha256Pin(pin: string): Promise<string> {
  const data = new TextEncoder().encode(`encodal:${pin}`);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(hashBuffer))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function parseTimestampToSeconds(ts: string): number {
  const cleaned = ts.trim().replace(',', '.');
  const parts = cleaned.split(':');
  if (parts.length === 3) {
    return Number(parts[0]) * 3600 + Number(parts[1]) * 60 + Number(parts[2]);
  }
  if (parts.length === 2) {
    return Number(parts[0]) * 60 + Number(parts[1]);
  }
  return Number(cleaned) || 0;
}

export function parseSubtitles(raw: string): SubtitleCue[] {
  const normalized = raw.replace(/\r\n/g, '\n').replace(/^WEBVTT[^\n]*\n*/i, '').trim();
  if (!normalized) return [];
  const blocks = normalized.split(/\n{2,}/);
  const cues: SubtitleCue[] = [];
  let idx = 1;
  for (const block of blocks) {
    const lines = block.split('\n').map((l) => l.trim()).filter(Boolean);
    if (!lines.length) continue;
    const timingLineIdx = lines.findIndex((l) => l.includes('-->'));
    if (timingLineIdx === -1) continue;
    const timingParts = lines[timingLineIdx].split('-->');
    if (timingParts.length < 2) continue;
    const startSec = parseTimestampToSeconds(timingParts[0]);
    const endSec = parseTimestampToSeconds(timingParts[1].split(/\s+/)[0]);
    const text = lines
      .slice(timingLineIdx + 1)
      .join('\n')
      .replace(/<[^>]+>/g, '');
    if (text && Number.isFinite(startSec) && Number.isFinite(endSec)) {
      cues.push({ id: idx++, startSec, endSec, text });
    }
  }
  return cues;
}

export interface MediaProbeResult {
  durationMs: number;
  width: number;
  height: number;
  thumbnailDataUrl?: string;
}

export async function probeMediaFile(file: File, kind: MediaKind): Promise<MediaProbeResult> {
  const objectUrl = URL.createObjectURL(file);
  try {
    if (kind === 'image') {
      return await new Promise<MediaProbeResult>((resolve) => {
        const img = new Image();
        img.onload = () => {
          const canvas = document.createElement('canvas');
          const scale = Math.min(1, 320 / Math.max(img.width, img.height, 1));
          canvas.width = Math.max(1, Math.round(img.width * scale));
          canvas.height = Math.max(1, Math.round(img.height * scale));
          const ctx = canvas.getContext('2d');
          ctx?.drawImage(img, 0, 0, canvas.width, canvas.height);
          resolve({
            durationMs: 0,
            width: img.naturalWidth,
            height: img.naturalHeight,
            thumbnailDataUrl: canvas.toDataURL('image/jpeg', 0.72),
          });
        };
        img.onerror = () => resolve({ durationMs: 0, width: 0, height: 0 });
        img.src = objectUrl;
      });
    }

    if (kind === 'audio') {
      return await new Promise<MediaProbeResult>((resolve) => {
        const audio = document.createElement('audio');
        audio.preload = 'metadata';
        const timer = window.setTimeout(() => resolve({ durationMs: 0, width: 0, height: 0 }), 4000);
        audio.onloadedmetadata = () => {
          window.clearTimeout(timer);
          resolve({
            durationMs: Number.isFinite(audio.duration) ? Math.round(audio.duration * 1000) : 0,
            width: 0,
            height: 0,
          });
        };
        audio.onerror = () => {
          window.clearTimeout(timer);
          resolve({ durationMs: 0, width: 0, height: 0 });
        };
        audio.src = objectUrl;
      });
    }

    return await new Promise<MediaProbeResult>((resolve) => {
      const video = document.createElement('video');
      video.preload = 'metadata';
      video.muted = true;
      video.playsInline = true;
      let resolved = false;
      const finish = (res: MediaProbeResult) => {
        if (!resolved) {
          resolved = true;
          window.clearTimeout(timer);
          resolve(res);
        }
      };
      const timer = window.setTimeout(
        () =>
          finish({
            durationMs: Number.isFinite(video.duration) ? Math.round(video.duration * 1000) : 0,
            width: video.videoWidth || 0,
            height: video.videoHeight || 0,
          }),
        5000
      );
      video.onloadedmetadata = () => {
        const dur = Number.isFinite(video.duration) ? video.duration : 0;
        video.currentTime = dur > 2 ? Math.min(2, dur * 0.15) : 0;
      };
      video.onseeked = () => {
        try {
          const canvas = document.createElement('canvas');
          const w = video.videoWidth || 320;
          const h = video.videoHeight || 180;
          const scale = Math.min(1, 360 / Math.max(w, h));
          canvas.width = Math.max(1, Math.round(w * scale));
          canvas.height = Math.max(1, Math.round(h * scale));
          const ctx = canvas.getContext('2d');
          ctx?.drawImage(video, 0, 0, canvas.width, canvas.height);
          finish({
            durationMs: Number.isFinite(video.duration) ? Math.round(video.duration * 1000) : 0,
            width: video.videoWidth || 0,
            height: video.videoHeight || 0,
            thumbnailDataUrl: canvas.toDataURL('image/jpeg', 0.72),
          });
        } catch {
          finish({
            durationMs: Number.isFinite(video.duration) ? Math.round(video.duration * 1000) : 0,
            width: video.videoWidth || 0,
            height: video.videoHeight || 0,
          });
        }
      };
      video.onerror = () => finish({ durationMs: 0, width: 0, height: 0 });
      video.src = objectUrl;
    });
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
