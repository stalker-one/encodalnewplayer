import React, { useEffect, useMemo, useRef, useState } from 'react';
import Hls from 'hls.js';
import {
  ArrowLeft,
  ChevronDown,
  Cpu,
  FileText,
  Headphones,
  ListVideo,
  Lock,
  Maximize,
  Minimize2,
  Moon,
  Pause,
  PictureInPicture2,
  Play,
  Ratio,
  Repeat,
  Repeat1,
  RotateCw,
  SkipBack,
  SkipForward,
  Sliders,
  Unlock,
  Volume2,
  X,
} from 'lucide-react';
import { AspectMode } from '../types/media';
import { useEncodal } from '../store/useEncodalStore';
import { applyEqualizerToElement } from '../audio/equalizer';
import { formatDuration, parseSubtitles } from '../utils/format';
import { PlayerGestureLayer } from '../components/PlayerGestureLayer';
import { PlayerSheets, PlayerSheetType } from '../components/PlayerSheets';

const ASPECT_ORDER: AspectMode[] = ['FIT', 'FILL', 'STRETCH', 'RATIO_16_9', 'RATIO_4_3'];
const ASPECT_LABELS: Record<AspectMode, string> = {
  FIT: 'Fit',
  FILL: 'Crop Fill',
  STRETCH: 'Stretch',
  RATIO_16_9: '16:9',
  RATIO_4_3: '4:3',
};

export const PlayerScreen: React.FC = () => {
  const {
    activeMedia,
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
    aspectMode,
    setAspectMode,
    settings,
    updateSettings,
    eq,
    resolvePlayableUri,
    updatePlaybackPosition,
    updateMediaEntry,
    playNextInQueue,
    playPrevInQueue,
    closePlayer,
    minimizeToPopupOrMini,
    showToast,
  } = useEncodal();

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const hlsRef = useRef<Hls | null>(null);
  const nativeLaunchKeyRef = useRef<string | null>(null);
  const hideHudTimerRef = useRef<number | null>(null);

  const [resolvedUrl, setResolvedUrl] = useState<string>('');
  const [durationMs, setDurationMs] = useState<number>(activeMedia?.durationMs || 0);
  const [controlsVisible, setControlsVisible] = useState(true);
  const [locked, setLocked] = useState(false);
  const [brightness, setBrightness] = useState(1);
  const [volume, setVolume] = useState(1);
  const [showRemaining, setShowRemaining] = useState(false);
  const [sheet, setSheet] = useState<PlayerSheetType>(null);
  const [subtitlesEnabled, setSubtitlesEnabled] = useState(true);
  const [rotationDeg, setRotationDeg] = useState(0);
  const [sleepMinutesLeft, setSleepMinutesLeft] = useState<number | null>(null);
  const [aspectBadge, setAspectBadge] = useState<string | null>(null);
  const [selectedAudioTrack, setSelectedAudioTrack] = useState(0);
  const [audioTrackLabels, setAudioTrackLabels] = useState<string[]>(['Default Audio Track']);
  const [popupOffset, setPopupOffset] = useState({ x: 16, y: 80 });
  const popupDragRef = useRef<{ x: number; y: number } | null>(null);
  const [isPopupExpanded, setIsPopupExpanded] = useState(false);

  const isPopup = playerMode === 'popup';

  // Resolve local IndexedDB blob or stream URI
  useEffect(() => {
    if (!activeMedia || (playerMode !== 'video' && playerMode !== 'popup')) return;
    let active = true;
    resolvePlayableUri(activeMedia).then((url) => {
      if (active) setResolvedUrl(url);
    });
    return () => {
      active = false;
    };
  }, [activeMedia, playerMode, resolvePlayableUri]);

  // Attach HLS or standard video source
  useEffect(() => {
    const video = videoRef.current;
    if (!video || !resolvedUrl || !activeMedia) return;

    const androidBridge = (window as Window & {
      EncodalAndroid?: { openWebsitePlayer?: (url: string, title: string) => void; openNativePlayer?: (uri: string, title: string, mimeType: string) => void };
    }).EncodalAndroid;

    // A streaming portal page (for example aryplus.tv/shorts/...) is HTML, not a
    // media file. Let its official web player run in an in-app Android WebView.
    // Direct HLS/DASH/MP4 links continue through Encodal's media pipeline.
    const pathname = (() => {
      try { return new URL(resolvedUrl).pathname.toLowerCase(); }
      catch { return resolvedUrl.toLowerCase().split('?')[0]; }
    })();
    const directMediaUrl = /\.(m3u8|mpd|mp4|m4v|webm|mov|mkv|ts|m4a|mp3|aac|ogg|wav)$/.test(pathname)
      || activeMedia.mimeType.toLowerCase().includes('mpegurl')
      || activeMedia.mimeType.toLowerCase().startsWith('video/');
    const isRemotePage = /^https?:\/\//i.test(resolvedUrl) && !directMediaUrl;
    if (androidBridge?.openWebsitePlayer && isRemotePage) {
      const launchKey = `website:${activeMedia.id}:${resolvedUrl}`;
      if (nativeLaunchKeyRef.current !== launchKey) {
        nativeLaunchKeyRef.current = launchKey;
        androidBridge.openWebsitePlayer(resolvedUrl, activeMedia.title);
      }
      return;
    }
    nativeLaunchKeyRef.current = null;

    if (hlsRef.current) {
      hlsRef.current.destroy();
      hlsRef.current = null;
    }

    const isHls =
      resolvedUrl.toLowerCase().includes('.m3u8') ||
      activeMedia.mimeType.toLowerCase().includes('mpegurl');

    const attachNativeSource = () => {
      video.preload = 'metadata';
      video.onloadedmetadata = () => {
        const dur = Number.isFinite(video.duration) ? Math.round(video.duration * 1000) : 0;
        if (dur > 0) setDurationMs(dur);
        if (settings.resumePlayback && activeMedia.lastPositionMs > 1500 && activeMedia.lastPositionMs < dur - 2000) {
          video.currentTime = activeMedia.lastPositionMs / 1000;
        }
        if (isPlaying) video.play().catch(() => {
          showToast('Tap Play to start this media.');
        });
      };
      video.onerror = () => {
        const mediaError = video.error;
        const detail = mediaError?.code === MediaError.MEDIA_ERR_SRC_NOT_SUPPORTED
          ? 'This format or stream is not supported by Android WebView.'
          : mediaError?.code === MediaError.MEDIA_ERR_NETWORK
          ? 'Could not read the stream or file. Check its URL, network access, or media permission.'
          : 'Media could not be loaded. Try another URL or a supported format.';
        showToast(detail);
      };
      video.src = resolvedUrl;
      video.load();
    };

    if (isHls && Hls.isSupported()) {
      const hls = new Hls({
        enableWorker: true,
        lowLatencyMode: false,
        // Do not cap adaptive quality to the on-screen element size: allow 2160p
        // variants when the source and this Android device can decode them.
        capLevelToPlayerSize: false,
        startLevel: -1,
        maxBufferLength: 45,
        maxMaxBufferLength: 120,
        backBufferLength: 30,
      });
      hlsRef.current = hls;
      hls.on(Hls.Events.ERROR, (_event, data) => {
        if (!data.fatal) return;
        hls.destroy();
        if (hlsRef.current === hls) hlsRef.current = null;
        // HLS.js runs inside WebView and can fail on cross-origin playlists/segments
        // (CORS, signed redirects, or Android decoder limits). Fall back to Media3/ExoPlayer,
        // which performs native HTTP/HLS requests without WebView CORS restrictions.
        if (androidBridge?.openNativePlayer && isHls) {
          const launchKey = `native:${activeMedia.id}:${resolvedUrl}`;
          if (nativeLaunchKeyRef.current !== launchKey) {
            nativeLaunchKeyRef.current = launchKey;
            androidBridge.openNativePlayer(resolvedUrl, activeMedia.title, activeMedia.mimeType || 'application/vnd.apple.mpegurl');
          }
        } else {
          attachNativeSource();
        }
      });
      hls.on(Hls.Events.MANIFEST_PARSED, () => {
        if (hls.audioTracks && hls.audioTracks.length > 0) {
          setAudioTrackLabels(
            hls.audioTracks.map((t, i) => t.name || t.lang || `Audio Track ${i + 1}`)
          );
        }
        if (settings.resumePlayback && activeMedia.lastPositionMs > 1500) {
          video.currentTime = activeMedia.lastPositionMs / 1000;
        }
        if (isPlaying) video.play().catch(() => {
          showToast('Tap Play to start this stream.');
        });
      });
      hls.loadSource(resolvedUrl);
      hls.attachMedia(video);
    } else if (isHls && androidBridge?.openNativePlayer) {
      // If WebView does not support Media Source Extensions, bypass its video
      // element and use Media3/ExoPlayer directly for the HLS playlist.
      const launchKey = `native:${activeMedia.id}:${resolvedUrl}`;
      if (nativeLaunchKeyRef.current !== launchKey) {
        nativeLaunchKeyRef.current = launchKey;
        androidBridge.openNativePlayer(
          resolvedUrl,
          activeMedia.title,
          activeMedia.mimeType || 'application/vnd.apple.mpegurl'
        );
      }
    } else {
      attachNativeSource();
    }

    return () => {
      if (hlsRef.current) {
        hlsRef.current.destroy();
        hlsRef.current = null;
      }
      video.onloadedmetadata = null;
      video.onerror = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resolvedUrl, activeMedia?.id, activeMedia?.title, activeMedia?.mimeType, playerMode]);

  // Sync play/pause, rate, volume, EQ
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    video.playbackRate = playbackRate;
    video.volume = volume;
    if (isPlaying) {
      video.play().catch(() => {});
      applyEqualizerToElement(video, eq, settings.monoAudio);
    } else {
      video.pause();
    }
  }, [isPlaying, playbackRate, volume, eq, settings.monoAudio]);

  // Auto-hide HUD after 3.5s while playing
  useEffect(() => {
    if (hideHudTimerRef.current) window.clearTimeout(hideHudTimerRef.current);
    if (controlsVisible && isPlaying && !sheet && !isPopup) {
      hideHudTimerRef.current = window.setTimeout(() => setControlsVisible(false), 3500);
    }
    return () => {
      if (hideHudTimerRef.current) window.clearTimeout(hideHudTimerRef.current);
    };
  }, [controlsVisible, isPlaying, sheet, isPopup]);

  // Sleep timer countdown
  useEffect(() => {
    if (sleepMinutesLeft === null) return;
    const id = window.setInterval(() => {
      setSleepMinutesLeft((prev) => {
        if (prev === null) return null;
        if (prev <= 1) {
          setIsPlaying(false);
          showToast('Sleep timer paused playback');
          return null;
        }
        return prev - 1;
      });
    }, 60000);
    return () => window.clearInterval(id);
  }, [sleepMinutesLeft, setIsPlaying, showToast]);

  const subtitleCues = useMemo(
    () => (activeMedia?.subtitleText ? parseSubtitles(activeMedia.subtitleText) : []),
    [activeMedia?.subtitleText]
  );

  const activeCueText = useMemo(() => {
    if (!subtitlesEnabled || subtitleCues.length === 0) return '';
    const sec = currentTimeMs / 1000;
    const cue = subtitleCues.find((c) => sec >= c.startSec && sec <= c.endSec);
    return cue?.text || '';
  }, [subtitlesEnabled, subtitleCues, currentTimeMs]);

  if (!activeMedia || (playerMode !== 'video' && playerMode !== 'popup')) return null;

  const seekToMs = (ms: number) => {
    const video = videoRef.current;
    if (!video) return;
    video.currentTime = Math.max(0, ms / 1000);
    setCurrentTimeMs(ms);
  };

  const cycleAspectRatio = () => {
    const idx = ASPECT_ORDER.indexOf(aspectMode);
    const next = ASPECT_ORDER[(idx + 1) % ASPECT_ORDER.length];
    setAspectMode(next);
    setAspectBadge(ASPECT_LABELS[next]);
    window.setTimeout(() => setAspectBadge(null), 1100);
  };

  const cycleRepeatMode = () => {
    const next = repeatMode === 'OFF' ? 'ONE' : repeatMode === 'ONE' ? 'ALL' : 'OFF';
    setRepeatMode(next);
    showToast(`Loop: ${next === 'OFF' ? 'Off' : next === 'ONE' ? 'Current Video' : 'All in Queue'}`);
  };

  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        await containerRef.current?.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      setRotationDeg((r) => (r === 0 ? 90 : 0));
    }
  };

  const toggleNativePip = async () => {
    const video = videoRef.current;
    if (!video) return;
    try {
      if (document.pictureInPictureElement) {
        await document.exitPictureInPicture();
      } else if (document.pictureInPictureEnabled) {
        await video.requestPictureInPicture();
      } else {
        minimizeToPopupOrMini();
      }
    } catch {
      minimizeToPopupOrMini();
    }
  };

  const handleUploadSubtitle = async (file: File) => {
    const text = await file.text();
    updateMediaEntry(activeMedia.id, { subtitleText: text, subtitleName: file.name });
    setSubtitlesEnabled(true);
    showToast(`Loaded subtitle: ${file.name}`);
  };

  const videoAspectClass =
    aspectMode === 'FILL'
      ? 'object-cover w-full h-full'
      : aspectMode === 'STRETCH'
      ? 'object-fill w-full h-full'
      : aspectMode === 'RATIO_16_9'
      ? 'aspect-video max-w-full max-h-full object-fill'
      : aspectMode === 'RATIO_4_3'
      ? 'aspect-[4/3] max-w-full max-h-full object-fill'
      : 'object-contain w-full h-full';

  // Pop-up floating window overlay mode
  if (isPopup) {
    const widthPct = isPopupExpanded ? Math.min(92, settings.popupDefaultWidthPct + 20) : settings.popupDefaultWidthPct;
    return (
      <div
        className="fixed z-50 rounded-2xl overflow-hidden bg-black border border-white/20 shadow-2xl"
        style={{
          left: popupOffset.x,
          top: popupOffset.y,
          width: `clamp(240px, ${widthPct}vw, 520px)`,
        }}
      >
        <div
          className="relative aspect-video bg-black cursor-move"
          onPointerDown={(e) => {
            popupDragRef.current = { x: e.clientX - popupOffset.x, y: e.clientY - popupOffset.y };
          }}
          onPointerMove={(e) => {
            if (!popupDragRef.current) return;
            setPopupOffset({
              x: Math.max(8, Math.min(window.innerWidth - 220, e.clientX - popupDragRef.current.x)),
              y: Math.max(8, Math.min(window.innerHeight - 160, e.clientY - popupDragRef.current.y)),
            });
          }}
          onPointerUp={() => (popupDragRef.current = null)}
        >
          <video
            ref={videoRef}
            playsInline
            className="w-full h-full object-contain"
            onTimeUpdate={(e) => {
              const v = e.currentTarget;
              const ms = Math.round(v.currentTime * 1000);
              setCurrentTimeMs(ms);
              if (Math.floor(v.currentTime) % 3 === 0) {
                updatePlaybackPosition(activeMedia.id, ms, Math.round((v.duration || 0) * 1000));
              }
            }}
            onEnded={() => playNextInQueue(true)}
          />

          <div className="absolute top-1.5 right-1.5 flex items-center gap-1">
            <button
              onClick={() => setIsPopupExpanded((v) => !v)}
              className="p-1.5 rounded-full bg-black/65 text-white hover:bg-black"
              title="Expand pop-up"
            >
              <Maximize className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={closePlayer}
              onMouseDown={(e) => e.stopPropagation()}
              className="p-1.5 rounded-full bg-black/65 text-white hover:bg-black"
              title="Close"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {settings.popupShowControls && (
          <div className="flex items-center justify-between px-3 py-2 bg-[#101318] text-white">
            <p className="text-xs truncate flex-1 pr-2">{activeMedia.title}</p>
            <div className="flex items-center gap-1">
              <button
                onClick={() => setIsPlaying(!isPlaying)}
                className="p-1.5 rounded-full bg-[#0084FF] text-white"
              >
                {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              </button>
              <button
                onClick={() => setPlayerMode('video')}
                className="px-2 py-1 rounded bg-white/10 text-[10px] font-semibold"
              >
                Full
              </button>
            </div>
          </div>
        )}
      </div>
    );
  }

  const remainingMs = Math.max(0, durationMs - currentTimeMs);

  return (
    <div
      ref={containerRef}
      className="fixed inset-0 z-50 bg-black text-white flex flex-col overflow-hidden select-none"
    >
      {/* Video Surface */}
      <div
        className="relative flex-1 flex items-center justify-center overflow-hidden"
        style={{
          filter: `brightness(${brightness})`,
          transform: rotationDeg ? `rotate(${rotationDeg}deg)` : undefined,
        }}
      >
        <video
          ref={videoRef}
          playsInline
          poster={/aryzap\.com|aryplus\.tv/i.test(resolvedUrl) ? 'https://images.aryplus.tv/images/fimage.webp' : undefined}
          className={videoAspectClass}
          onTimeUpdate={(e) => {
            const v = e.currentTarget;
            const ms = Math.round(v.currentTime * 1000);
            const dur = Number.isFinite(v.duration) ? Math.round(v.duration * 1000) : durationMs;
            setCurrentTimeMs(ms);
            if (dur > 0) setDurationMs(dur);
            if (Math.floor(v.currentTime) % 3 === 0) {
              updatePlaybackPosition(activeMedia.id, ms, dur);
            }
          }}
          onEnded={() => playNextInQueue(true)}
        />

        {/* Custom Subtitles Overlay */}
        {activeCueText && (
          <div className="absolute bottom-20 inset-x-4 flex justify-center pointer-events-none z-15">
            <div
              className="px-3.5 py-1.5 rounded-lg text-center max-w-2xl whitespace-pre-line font-medium leading-snug"
              style={{
                fontSize: `${settings.subtitleFontSize}px`,
                color: settings.subtitleColorHex,
                backgroundColor: `rgba(0, 0, 0, ${settings.subtitleBgAlpha})`,
              }}
            >
              {activeCueText}
            </div>
          </div>
        )}

        {/* Verbose Developer Overlay */}
        {settings.verbosePlayerOverlay && (
          <div className="absolute top-16 left-4 z-15 px-3 py-1.5 rounded-lg bg-black/70 border border-white/15 font-mono-label text-[11px] text-[#60A5FA] pointer-events-none">
            {settings.decoderMode} · {playbackRate.toFixed(2)}× · {ASPECT_LABELS[aspectMode]} ·{' '}
            {formatDuration(currentTimeMs)}/{formatDuration(durationMs)}
          </div>
        )}

        {/* Aspect badge flash */}
        {aspectBadge && (
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-20 px-4 py-2 rounded-xl bg-black/80 border border-white/15 font-display text-sm font-bold pointer-events-none">
            {aspectBadge}
          </div>
        )}

        {/* Gesture Layer */}
        <PlayerGestureLayer
          locked={locked}
          isPlaying={isPlaying}
          currentTimeMs={currentTimeMs}
          durationMs={durationMs}
          brightness={brightness}
          volume={volume}
          seekGestureEnabled={settings.seekGestureEnabled}
          brightnessGestureEnabled={settings.brightnessGestureEnabled}
          volumeGestureEnabled={settings.volumeGestureEnabled}
          doubleTapSeekSeconds={settings.doubleTapSeekSeconds}
          onTapToggleControls={() => setControlsVisible((v) => !v)}
          onTogglePlay={() => setIsPlaying(!isPlaying)}
          onSeekToMs={seekToMs}
          onChangeBrightness={setBrightness}
          onChangeVolume={setVolume}
        />

        {/* Lock-mode subtle unlock button */}
        {locked && controlsVisible && (
          <button
            onClick={() => setLocked(false)}
            className="absolute left-5 top-1/2 -translate-y-1/2 z-30 p-3 rounded-full bg-black/75 border border-white/25 text-white shadow-xl"
            title="Unlock gestures"
          >
            <Unlock className="w-5 h-5 text-[#0084FF]" />
          </button>
        )}

        {/* Top Bar */}
        {!locked && controlsVisible && (
          <div className="absolute top-0 inset-x-0 z-20 flex items-center justify-between gap-2 px-3 py-3 bg-gradient-to-b from-black/85 via-black/45 to-transparent">
            <div className="flex items-center gap-2 min-w-0">
              <button
                onClick={closePlayer}
                className="p-2 rounded-full hover:bg-white/15"
                aria-label="Back"
              >
                <ArrowLeft className="w-5 h-5" />
              </button>
              <div className="min-w-0">
                <p className="text-sm font-semibold truncate">{activeMedia.title}</p>
                {sleepMinutesLeft !== null && (
                  <p className="text-[10px] text-[#60A5FA] font-mono-label">
                    Sleep in {sleepMinutesLeft}m
                  </p>
                )}
              </div>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <button
                onClick={() => {
                  const next =
                    settings.decoderMode === 'HW_PLUS'
                      ? 'HW'
                      : settings.decoderMode === 'HW'
                      ? 'SW'
                      : 'HW_PLUS';
                  updateSettings({ decoderMode: next });
                  showToast(`Decoder: ${next === 'HW_PLUS' ? 'HW+' : next}`);
                }}
                className="px-2 py-1 rounded-lg bg-white/15 text-[11px] font-mono-label font-bold"
              >
                {settings.decoderMode === 'HW_PLUS' ? 'HW+' : settings.decoderMode}
              </button>
              <button
                onClick={() => setSheet('sleep')}
                className="p-2 rounded-full hover:bg-white/15"
                title="Sleep Timer"
              >
                <Moon className="w-4 h-4" />
              </button>
              <button
                onClick={() => setSheet('audio')}
                className="p-2 rounded-full hover:bg-white/15"
                title="Audio Track"
              >
                <Volume2 className="w-4 h-4" />
              </button>
              <button
                onClick={() => setSheet('subtitles')}
                className="p-2 rounded-full hover:bg-white/15"
                title="Subtitles"
              >
                <FileText className="w-4 h-4" />
              </button>
              <button
                onClick={() => setSheet('queue')}
                className="p-2 rounded-full hover:bg-white/15"
                title="Queue"
              >
                <ListVideo className="w-4 h-4" />
              </button>
              <button
                onClick={() => setSheet('equalizer')}
                className="p-2 rounded-full hover:bg-white/15"
                title="Equalizer"
              >
                <Sliders className="w-4 h-4" />
              </button>
              <button
                onClick={() => setSheet('specs')}
                className="p-2 rounded-full hover:bg-white/15"
                title="Video Specs"
              >
                <Cpu className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* Center Transport Controls */}
        {!locked && controlsVisible && (
          <div className="absolute inset-0 z-15 flex items-center justify-center gap-8 pointer-events-none">
            <button
              onClick={playPrevInQueue}
              className="pointer-events-auto p-3 rounded-full bg-black/55 border border-white/15 hover:bg-black/80"
              title="Previous"
            >
              <SkipBack className="w-6 h-6" />
            </button>
            <button
              onClick={() => setIsPlaying(!isPlaying)}
              className="pointer-events-auto w-16 h-16 rounded-full bg-[#0084FF]/90 hover:bg-[#0084FF] flex items-center justify-center shadow-2xl"
              title={isPlaying ? 'Pause' : 'Play'}
            >
              {isPlaying ? (
                <Pause className="w-8 h-8 fill-white" />
              ) : (
                <Play className="w-8 h-8 fill-white ml-0.5" />
              )}
            </button>
            <button
              onClick={() => playNextInQueue(false)}
              className="pointer-events-auto p-3 rounded-full bg-black/55 border border-white/15 hover:bg-black/80"
              title="Next"
            >
              <SkipForward className="w-6 h-6" />
            </button>
          </div>
        )}

        {/* Bottom Seekbar + MX Quick-Control Strip */}
        {!locked && controlsVisible && (
          <div className="absolute bottom-0 inset-x-0 z-20 px-4 pt-6 pb-3 bg-gradient-to-t from-black/90 via-black/60 to-transparent space-y-2.5">
            <div className="flex items-center gap-3">
              <span className="font-mono-label text-xs tabular-nums text-white/90 w-12">
                {formatDuration(currentTimeMs)}
              </span>
              <input
                type="range"
                min={0}
                max={Math.max(1000, durationMs)}
                value={Math.min(currentTimeMs, Math.max(1000, durationMs))}
                onChange={(e) => seekToMs(Number(e.target.value))}
                className="encodal-range flex-1 bg-white/25"
              />
              <button
                onClick={() => setShowRemaining((v) => !v)}
                className="font-mono-label text-xs tabular-nums text-white/90 w-14 text-right"
                title="Tap to toggle remaining time"
              >
                {showRemaining ? `-${formatDuration(remainingMs)}` : formatDuration(durationMs)}
              </button>
            </div>

            <div className="flex items-center justify-between gap-1 overflow-x-auto no-scrollbar">
              <button
                onClick={() => {
                  setLocked(true);
                  setControlsVisible(false);
                }}
                className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg hover:bg-white/10 text-xs whitespace-nowrap shrink-0"
              >
                <Lock className="w-4 h-4" />
                <span>Lock</span>
              </button>

              <button
                onClick={() => setSheet('speed')}
                className="px-2.5 py-1.5 rounded-lg hover:bg-white/10 text-xs font-mono-label font-semibold whitespace-nowrap shrink-0"
              >
                {playbackRate.toFixed(2)}×
              </button>

              <button
                onClick={cycleAspectRatio}
                className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg hover:bg-white/10 text-xs whitespace-nowrap shrink-0"
              >
                <Ratio className="w-4 h-4" />
                <span>{ASPECT_LABELS[aspectMode]}</span>
              </button>

              <button
                onClick={toggleFullscreen}
                className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg hover:bg-white/10 text-xs whitespace-nowrap shrink-0"
              >
                <RotateCw className="w-4 h-4" />
                <span>Rotate</span>
              </button>

              <button
                onClick={cycleRepeatMode}
                className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg hover:bg-white/10 text-xs whitespace-nowrap shrink-0"
              >
                {repeatMode === 'ONE' ? (
                  <Repeat1 className="w-4 h-4 text-[#0084FF]" />
                ) : (
                  <Repeat className={`w-4 h-4 ${repeatMode === 'ALL' ? 'text-[#0084FF]' : ''}`} />
                )}
                <span>{repeatMode === 'OFF' ? 'Loop' : repeatMode}</span>
              </button>

              <button
                onClick={() => {
                  updateSettings({ backgroundAudioOnMinimize: !settings.backgroundAudioOnMinimize });
                  showToast(
                    !settings.backgroundAudioOnMinimize ? 'Background Audio Enabled' : 'Background Audio Disabled'
                  );
                }}
                className={`flex items-center gap-1 px-2.5 py-1.5 rounded-lg hover:bg-white/10 text-xs whitespace-nowrap shrink-0 ${
                  settings.backgroundAudioOnMinimize ? 'text-[#60A5FA]' : ''
                }`}
              >
                <Headphones className="w-4 h-4" />
                <span>BG Play</span>
              </button>

              <button
                onClick={minimizeToPopupOrMini}
                className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg hover:bg-white/10 text-xs whitespace-nowrap shrink-0"
              >
                <Minimize2 className="w-4 h-4" />
                <span>Pop-up</span>
              </button>

              <button
                onClick={toggleNativePip}
                className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg hover:bg-white/10 text-xs whitespace-nowrap shrink-0"
              >
                <PictureInPicture2 className="w-4 h-4" />
                <span>PiP</span>
              </button>

              <button
                onClick={closePlayer}
                className="p-1.5 rounded-lg hover:bg-white/10"
                title="Minimize"
              >
                <ChevronDown className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>

      <PlayerSheets
        sheet={sheet}
        onClose={() => setSheet(null)}
        activeEntry={activeMedia}
        playbackRate={playbackRate}
        onChangeSpeed={(r) => setPlaybackRate(r)}
        decoderMode={settings.decoderMode}
        onChangeDecoder={(mode) => updateSettings({ decoderMode: mode })}
        sleepMinutesLeft={sleepMinutesLeft}
        onSetSleepTimer={setSleepMinutesLeft}
        subtitlesEnabled={subtitlesEnabled}
        onToggleSubtitles={setSubtitlesEnabled}
        onUploadSubtitleFile={handleUploadSubtitle}
        audioTrackLabels={audioTrackLabels}
        selectedAudioTrack={selectedAudioTrack}
        onSelectAudioTrack={(idx) => {
          setSelectedAudioTrack(idx);
          if (hlsRef.current) hlsRef.current.audioTrack = idx;
        }}
      />
    </div>
  );
};
