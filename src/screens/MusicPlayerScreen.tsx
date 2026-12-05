import React, { useEffect, useState } from 'react';
import {
  ChevronDown,
  FileText,
  Heart,
  ListMusic,
  Moon,
  Pause,
  Play,
  Repeat,
  Repeat1,
  Shuffle,
  SkipBack,
  SkipForward,
  Sliders,
  X,
} from 'lucide-react';
import { useEncodal } from '../store/useEncodalStore';
import { applyEqualizerToElement } from '../audio/equalizer';
import { formatDuration } from '../utils/format';
import { PlayerSheets, PlayerSheetType } from '../components/PlayerSheets';

export const BackgroundAudioEngine: React.FC = () => {
  const {
    activeMedia,
    playerMode,
    isPlaying,
    setIsPlaying,
    setCurrentTimeMs,
    playbackRate,
    eq,
    settings,
    audioElementRef,
    resolvePlayableUri,
    updatePlaybackPosition,
    playNextInQueue,
  } = useEncodal();

  const [resolvedUrl, setResolvedUrl] = useState<string>('');
  const shouldPlayViaAudioTag = Boolean(
    activeMedia &&
      (activeMedia.kind === 'audio' ||
        (playerMode === 'music'))
  );

  useEffect(() => {
    if (!activeMedia || !shouldPlayViaAudioTag) {
      setResolvedUrl('');
      return;
    }
    let active = true;
    resolvePlayableUri(activeMedia).then((url) => {
      if (active) setResolvedUrl(url);
    });
    return () => {
      active = false;
    };
  }, [activeMedia, shouldPlayViaAudioTag, resolvePlayableUri]);

  useEffect(() => {
    const el = audioElementRef.current;
    if (!el || !resolvedUrl || !activeMedia) return;
    el.src = resolvedUrl;
    el.playbackRate = playbackRate;
    if (settings.resumePlayback && activeMedia.lastPositionMs > 1000) {
      el.currentTime = activeMedia.lastPositionMs / 1000;
    }
    if (isPlaying) {
      el.play().catch(() => {});
      applyEqualizerToElement(el, eq, settings.monoAudio);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resolvedUrl, activeMedia?.id]);

  useEffect(() => {
    const el = audioElementRef.current;
    if (!el || !shouldPlayViaAudioTag) return;
    el.playbackRate = playbackRate;
    if (isPlaying) {
      el.play().catch(() => {});
      applyEqualizerToElement(el, eq, settings.monoAudio);
    } else {
      el.pause();
    }
  }, [isPlaying, playbackRate, eq, settings.monoAudio, shouldPlayViaAudioTag, audioElementRef]);

  if (!activeMedia || !shouldPlayViaAudioTag) return null;

  return (
    <audio
      ref={audioElementRef}
      onTimeUpdate={(e) => {
        const el = e.currentTarget;
        const ms = Math.round(el.currentTime * 1000);
        const dur = Number.isFinite(el.duration) ? Math.round(el.duration * 1000) : activeMedia.durationMs;
        setCurrentTimeMs(ms);
        if (Math.floor(el.currentTime) % 3 === 0) {
          updatePlaybackPosition(activeMedia.id, ms, dur);
        }
      }}
      onEnded={() => playNextInQueue(true)}
      onPause={() => {
        if (audioElementRef.current?.ended) return;
      }}
      onPlay={() => setIsPlaying(true)}
      className="hidden"
    />
  );
};

export const MusicPlayerScreen: React.FC = () => {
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
    shuffleEnabled,
    setShuffleEnabled,
    audioElementRef,
    settings,
    updateSettings,
    toggleFavorite,
    updateMediaEntry,
    playNextInQueue,
    playPrevInQueue,
    closePlayer,
    showToast,
  } = useEncodal();

  const [sheet, setSheet] = useState<PlayerSheetType>(null);
  const [lyricsOpen, setLyricsOpen] = useState(false);
  const [abLoop, setAbLoop] = useState<{ a: number | null; b: number | null }>({ a: null, b: null });
  const [sleepMinutesLeft, setSleepMinutesLeft] = useState<number | null>(null);

  // Enforce A-B loop when both points are set
  useEffect(() => {
    if (abLoop.a !== null && abLoop.b !== null && currentTimeMs >= abLoop.b) {
      const el = audioElementRef.current;
      if (el) el.currentTime = abLoop.a / 1000;
      setCurrentTimeMs(abLoop.a);
    }
  }, [currentTimeMs, abLoop, audioElementRef, setCurrentTimeMs]);

  useEffect(() => {
    if (sleepMinutesLeft === null) return;
    const id = window.setInterval(() => {
      setSleepMinutesLeft((prev) => {
        if (prev === null) return null;
        if (prev <= 1) {
          setIsPlaying(false);
          return null;
        }
        return prev - 1;
      });
    }, 60000);
    return () => window.clearInterval(id);
  }, [sleepMinutesLeft, setIsPlaying]);

  if (!activeMedia || playerMode !== 'music') return null;

  const durationMs =
    audioElementRef.current?.duration && Number.isFinite(audioElementRef.current.duration)
      ? Math.round(audioElementRef.current.duration * 1000)
      : activeMedia.durationMs || 0;

  const seekToMs = (ms: number) => {
    if (audioElementRef.current) {
      audioElementRef.current.currentTime = ms / 1000;
    }
    setCurrentTimeMs(ms);
  };

  const handleAbLoopClick = () => {
    if (abLoop.a === null) {
      setAbLoop({ a: currentTimeMs, b: null });
      showToast(`Loop Point A set (${formatDuration(currentTimeMs)})`);
    } else if (abLoop.b === null) {
      if (currentTimeMs <= abLoop.a + 500) {
        showToast('Point B must be after Point A');
        return;
      }
      setAbLoop({ a: abLoop.a, b: currentTimeMs });
      showToast(`A⇄B Loop active (${formatDuration(abLoop.a)} – ${formatDuration(currentTimeMs)})`);
    } else {
      setAbLoop({ a: null, b: null });
      showToast('A⇄B Loop cleared');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 text-white flex flex-col justify-between px-5 py-4 overflow-y-auto"
      style={{
        background: 'linear-gradient(180deg, #535353 0%, #5F5F5F 48%, #2B2E35 100%)',
      }}
    >
      {/* Top Header */}
      <div className="flex items-center justify-between">
        <button
          onClick={() => {
            if (settings.backgroundAudioOnMinimize) {
              setPlayerMode('none');
            } else {
              closePlayer();
            }
          }}
          className="p-2 rounded-full hover:bg-white/10"
          title="Minimize player"
        >
          <ChevronDown className="w-6 h-6" />
        </button>

        <div className="text-center min-w-0 px-3">
          <p className="text-[11px] font-mono-label uppercase tracking-widest text-white/60">
            Now Playing
          </p>
          <p className="text-sm font-semibold truncate">{activeMedia.title}</p>
        </div>

        <button
          onClick={() => setLyricsOpen(true)}
          className="p-2 rounded-full hover:bg-white/10"
          title="Lyrics & Notes"
        >
          <FileText className="w-5 h-5" />
        </button>
      </div>

      {/* Vinyl Disc + Swinging Tonearm */}
      <div className="my-4 flex flex-col items-center justify-center">
        <div className="relative w-64 h-64 sm:w-72 sm:h-72 flex items-center justify-center">
          {/* Tonearm */}
          <div
            className="absolute -top-2 right-4 z-20 origin-top-right transition-transform duration-500 pointer-events-none"
            style={{
              transform: isPlaying ? 'rotate(18deg)' : 'rotate(-6deg)',
            }}
          >
            <div className="w-4 h-4 rounded-full bg-zinc-300 border-2 border-zinc-600 shadow" />
            <div className="w-1.5 h-28 bg-gradient-to-b from-zinc-300 to-zinc-500 rounded-full mx-auto -mt-1 origin-top -rotate-12 shadow-md" />
          </div>

          {/* Vinyl Platter */}
          <div
            className={`w-60 h-60 sm:w-68 sm:h-68 rounded-full shadow-2xl border-4 border-black/40 flex items-center justify-center animate-vinyl ${
              !isPlaying ? 'animate-vinyl-paused' : ''
            }`}
            style={{
              background:
                'radial-gradient(circle, #18181b 0%, #09090b 32%, #27272a 33%, #09090b 48%, #27272a 49%, #09090b 65%, #27272a 66%, #09090b 100%)',
            }}
          >
            <div className="w-24 h-24 rounded-full bg-gradient-to-br from-[#0084FF] to-[#0051FF] border-4 border-zinc-900 flex items-center justify-center overflow-hidden shadow-inner">
              {activeMedia.thumbnailDataUrl ? (
                <img
                  src={activeMedia.thumbnailDataUrl}
                  alt=""
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-4 h-4 rounded-full bg-zinc-900 border border-white/30" />
              )}
            </div>
          </div>
        </div>

        <div className="mt-5 text-center max-w-xs">
          <h2 className="font-display text-xl font-bold truncate">{activeMedia.title}</h2>
          <p className="text-xs text-white/70 mt-0.5 truncate">
            {activeMedia.artist || 'Local Artist'} · {activeMedia.album || activeMedia.folderName}
          </p>
        </div>
      </div>

      {/* Action Bar + Seekbar + Transport */}
      <div className="max-w-md w-full mx-auto space-y-5 pb-3">
        <div className="flex items-center justify-around text-xs">
          <button
            onClick={() => setSheet('equalizer')}
            className="flex flex-col items-center gap-1 text-white/80 hover:text-white"
          >
            <Sliders className="w-4 h-4" />
            <span>EQ</span>
          </button>
          <button
            onClick={handleAbLoopClick}
            className={`flex flex-col items-center gap-1 ${
              abLoop.a !== null ? 'text-[#60A5FA]' : 'text-white/80 hover:text-white'
            }`}
          >
            <span className="font-mono-label font-bold text-sm leading-4">A⇄B</span>
            <span>{abLoop.b !== null ? 'Active' : abLoop.a !== null ? 'Set B' : 'Loop'}</span>
          </button>
          <button
            onClick={() => setSheet('speed')}
            className="flex flex-col items-center gap-1 text-white/80 hover:text-white"
          >
            <span className="font-mono-label font-bold text-sm leading-4">
              {playbackRate.toFixed(1)}×
            </span>
            <span>Speed</span>
          </button>
          <button
            onClick={() => toggleFavorite(activeMedia.id)}
            className="flex flex-col items-center gap-1 text-white/80 hover:text-white"
          >
            <Heart
              className={`w-4 h-4 ${activeMedia.isFavorite ? 'text-rose-400 fill-rose-400' : ''}`}
            />
            <span>Like</span>
          </button>
          <button
            onClick={() => setSheet('sleep')}
            className="flex flex-col items-center gap-1 text-white/80 hover:text-white"
          >
            <Moon className="w-4 h-4" />
            <span>{sleepMinutesLeft ? `${sleepMinutesLeft}m` : 'Sleep'}</span>
          </button>
          <button
            onClick={() => setSheet('queue')}
            className="flex flex-col items-center gap-1 text-white/80 hover:text-white"
          >
            <ListMusic className="w-4 h-4" />
            <span>Queue</span>
          </button>
        </div>

        {/* MusicSeekBar */}
        <div>
          <input
            type="range"
            min={0}
            max={Math.max(1000, durationMs)}
            value={Math.min(currentTimeMs, Math.max(1000, durationMs))}
            onChange={(e) => seekToMs(Number(e.target.value))}
            className="encodal-range w-full bg-white/25"
          />
          <div className="flex justify-between font-mono-label text-[11px] text-white/75 tabular-nums mt-1">
            <span>{formatDuration(currentTimeMs)}</span>
            <span>{formatDuration(durationMs)}</span>
          </div>
        </div>

        {/* Transport Controls */}
        <div className="flex items-center justify-between px-2">
          <button
            onClick={() => setShuffleEnabled(!shuffleEnabled)}
            className={`p-2.5 rounded-full ${shuffleEnabled ? 'text-[#60A5FA]' : 'text-white/75'}`}
          >
            <Shuffle className="w-5 h-5" />
          </button>
          <button onClick={playPrevInQueue} className="p-2.5 rounded-full hover:bg-white/10">
            <SkipBack className="w-6 h-6" />
          </button>
          <button
            onClick={() => setIsPlaying(!isPlaying)}
            className="w-16 h-16 rounded-full bg-white text-[#090B0E] flex items-center justify-center shadow-xl active:scale-95 transition"
          >
            {isPlaying ? (
              <Pause className="w-7 h-7 fill-current" />
            ) : (
              <Play className="w-7 h-7 fill-current ml-0.5" />
            )}
          </button>
          <button onClick={() => playNextInQueue(false)} className="p-2.5 rounded-full hover:bg-white/10">
            <SkipForward className="w-6 h-6" />
          </button>
          <button
            onClick={() =>
              setRepeatMode(repeatMode === 'OFF' ? 'ALL' : repeatMode === 'ALL' ? 'ONE' : 'OFF')
            }
            className={`p-2.5 rounded-full ${repeatMode !== 'OFF' ? 'text-[#60A5FA]' : 'text-white/75'}`}
          >
            {repeatMode === 'ONE' ? <Repeat1 className="w-5 h-5" /> : <Repeat className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Lyrics Modal */}
      {lyricsOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setLyricsOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl bg-[#101318] border border-[#303744] p-5 text-white max-h-[75vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-display font-bold">Lyrics / Track Notes</h3>
              <button onClick={() => setLyricsOpen(false)} className="p-1 rounded-full hover:bg-white/10">
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-[#CBD5E1] whitespace-pre-wrap leading-relaxed">
              {activeMedia.subtitleText || 'No lyrics attached for this track. Load an .srt or .vtt lyrics file below.'}
            </p>
            <label className="mt-4 inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#0084FF] text-xs font-semibold cursor-pointer">
              <span>Attach .SRT / .VTT Lyrics</span>
              <input
                type="file"
                accept=".srt,.vtt,.txt,.lrc"
                className="hidden"
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  if (file) {
                    const text = await file.text();
                    updateMediaEntry(activeMedia.id, { subtitleText: text, subtitleName: file.name });
                    showToast('Lyrics attached');
                  }
                }}
              />
            </label>
          </div>
        </div>
      )}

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
        subtitlesEnabled={true}
        onToggleSubtitles={() => {}}
        onUploadSubtitleFile={async (file) => {
          const text = await file.text();
          updateMediaEntry(activeMedia.id, { subtitleText: text, subtitleName: file.name });
        }}
        audioTrackLabels={['Stereo Audio']}
        selectedAudioTrack={0}
        onSelectAudioTrack={() => {}}
      />
    </div>
  );
};
