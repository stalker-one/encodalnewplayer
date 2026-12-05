import React, { useRef, useState } from 'react';
import { FastForward, Pause, Play, Rewind, Sun, Volume2, VolumeX } from 'lucide-react';
import { formatDuration, formatSignedDelta } from '../utils/format';

interface PlayerGestureLayerProps {
  locked: boolean;
  isPlaying: boolean;
  currentTimeMs: number;
  durationMs: number;
  brightness: number;
  volume: number;
  seekGestureEnabled: boolean;
  brightnessGestureEnabled: boolean;
  volumeGestureEnabled: boolean;
  doubleTapSeekSeconds: number;
  onTapToggleControls: () => void;
  onTogglePlay: () => void;
  onSeekToMs: (ms: number) => void;
  onChangeBrightness: (value: number) => void;
  onChangeVolume: (value: number) => void;
}

type GestureMode = 'none' | 'seek' | 'brightness' | 'volume';

export const PlayerGestureLayer: React.FC<PlayerGestureLayerProps> = ({
  locked,
  isPlaying,
  currentTimeMs,
  durationMs,
  brightness,
  volume,
  seekGestureEnabled,
  brightnessGestureEnabled,
  volumeGestureEnabled,
  doubleTapSeekSeconds,
  onTapToggleControls,
  onTogglePlay,
  onSeekToMs,
  onChangeBrightness,
  onChangeVolume,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const pointerStartRef = useRef<{
    x: number;
    y: number;
    timeMs: number;
    brightness: number;
    volume: number;
    mode: GestureMode;
  } | null>(null);
  const lastTapRef = useRef<{ time: number; zone: 'left' | 'center' | 'right' } | null>(null);
  const singleTapTimerRef = useRef<number | null>(null);

  const [hudOverlay, setHudOverlay] = useState<
    | { type: 'brightness'; pct: number }
    | { type: 'volume'; pct: number }
    | { type: 'seek'; targetMs: number; deltaMs: number }
    | { type: 'burst'; dir: 'left' | 'right' | 'center'; label: string }
    | null
  >(null);
  const burstTimerRef = useRef<number | null>(null);

  const showBurst = (dir: 'left' | 'right' | 'center', label: string) => {
    if (burstTimerRef.current) window.clearTimeout(burstTimerRef.current);
    setHudOverlay({ type: 'burst', dir, label });
    burstTimerRef.current = window.setTimeout(() => setHudOverlay(null), 650);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    pointerStartRef.current = {
      x: e.clientX,
      y: e.clientY,
      timeMs: currentTimeMs,
      brightness,
      volume,
      mode: 'none',
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const start = pointerStartRef.current;
    const box = containerRef.current?.getBoundingClientRect();
    if (!start || !box || locked) return;

    const dx = e.clientX - start.x;
    const dy = e.clientY - start.y;

    if (start.mode === 'none') {
      if (Math.hypot(dx, dy) < 16) return;
      if (Math.abs(dx) > Math.abs(dy)) {
        if (!seekGestureEnabled || durationMs <= 0) return;
        start.mode = 'seek';
      } else {
        const isLeft = start.x - box.left < box.width * 0.5;
        if (isLeft && brightnessGestureEnabled) start.mode = 'brightness';
        else if (!isLeft && volumeGestureEnabled) start.mode = 'volume';
        else return;
      }
    }

    if (start.mode === 'seek') {
      const deltaMs = Math.round((dx / Math.max(box.width, 1)) * 90000);
      const targetMs = Math.max(0, Math.min(durationMs, start.timeMs + deltaMs));
      setHudOverlay({ type: 'seek', targetMs, deltaMs: targetMs - start.timeMs });
    } else if (start.mode === 'brightness') {
      const delta = -dy / Math.max(box.height * 0.65, 1);
      const next = Math.max(0.2, Math.min(1.5, start.brightness + delta));
      onChangeBrightness(next);
      setHudOverlay({ type: 'brightness', pct: Math.round(((next - 0.2) / 1.3) * 100) });
    } else if (start.mode === 'volume') {
      const delta = -dy / Math.max(box.height * 0.65, 1);
      const next = Math.max(0, Math.min(1, start.volume + delta));
      onChangeVolume(next);
      setHudOverlay({ type: 'volume', pct: Math.round(next * 100) });
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const start = pointerStartRef.current;
    pointerStartRef.current = null;
    if (!start) return;

    if (start.mode === 'seek' && hudOverlay?.type === 'seek') {
      onSeekToMs(hudOverlay.targetMs);
      setHudOverlay(null);
      return;
    }
    if (start.mode === 'brightness' || start.mode === 'volume') {
      window.setTimeout(() => setHudOverlay(null), 350);
      return;
    }

    // Tap / Double-tap handling
    if (locked) {
      onTapToggleControls();
      return;
    }

    const box = containerRef.current?.getBoundingClientRect();
    const relX = box ? (e.clientX - box.left) / Math.max(box.width, 1) : 0.5;
    const zone: 'left' | 'center' | 'right' = relX < 0.3 ? 'left' : relX > 0.7 ? 'right' : 'center';
    const now = Date.now();
    const prev = lastTapRef.current;

    if (prev && now - prev.time < 280 && prev.zone === zone) {
      if (singleTapTimerRef.current) {
        window.clearTimeout(singleTapTimerRef.current);
        singleTapTimerRef.current = null;
      }
      lastTapRef.current = null;

      if (zone === 'left') {
        const target = Math.max(0, currentTimeMs - doubleTapSeekSeconds * 1000);
        onSeekToMs(target);
        showBurst('left', `-${doubleTapSeekSeconds}s`);
      } else if (zone === 'right') {
        const target = durationMs > 0 ? Math.min(durationMs, currentTimeMs + doubleTapSeekSeconds * 1000) : currentTimeMs + doubleTapSeekSeconds * 1000;
        onSeekToMs(target);
        showBurst('right', `+${doubleTapSeekSeconds}s`);
      } else {
        onTogglePlay();
        showBurst('center', isPlaying ? 'Paused' : 'Playing');
      }
    } else {
      lastTapRef.current = { time: now, zone };
      if (singleTapTimerRef.current) window.clearTimeout(singleTapTimerRef.current);
      singleTapTimerRef.current = window.setTimeout(() => {
        onTapToggleControls();
        lastTapRef.current = null;
      }, 240);
    }
  };

  return (
    <div
      ref={containerRef}
      className="absolute inset-0 z-10 touch-none select-none"
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={() => {
        pointerStartRef.current = null;
        setHudOverlay(null);
      }}
    >
      {hudOverlay?.type === 'brightness' && (
        <div className="absolute left-6 top-1/2 -translate-y-1/2 px-4 py-3 rounded-2xl bg-black/75 border border-white/15 text-white flex flex-col items-center gap-2 pointer-events-none">
          <Sun className="w-5 h-5 text-amber-400" />
          <div className="w-1.5 h-24 rounded-full bg-white/20 overflow-hidden flex flex-col justify-end">
            <div className="w-full bg-amber-400" style={{ height: `${hudOverlay.pct}%` }} />
          </div>
          <span className="text-xs font-mono-label tabular-nums">{hudOverlay.pct}%</span>
        </div>
      )}

      {hudOverlay?.type === 'volume' && (
        <div className="absolute right-6 top-1/2 -translate-y-1/2 px-4 py-3 rounded-2xl bg-black/75 border border-white/15 text-white flex flex-col items-center gap-2 pointer-events-none">
          {hudOverlay.pct === 0 ? (
            <VolumeX className="w-5 h-5 text-rose-400" />
          ) : (
            <Volume2 className="w-5 h-5 text-[#0084FF]" />
          )}
          <div className="w-1.5 h-24 rounded-full bg-white/20 overflow-hidden flex flex-col justify-end">
            <div className="w-full bg-[#0084FF]" style={{ height: `${hudOverlay.pct}%` }} />
          </div>
          <span className="text-xs font-mono-label tabular-nums">{hudOverlay.pct}%</span>
        </div>
      )}

      {hudOverlay?.type === 'seek' && (
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <div className="px-5 py-3 rounded-2xl bg-black/80 border border-white/15 text-white text-center">
            <p className="font-mono-label text-lg font-bold tabular-nums">
              {formatDuration(hudOverlay.targetMs)}
            </p>
            <p className="text-xs text-[#60A5FA] font-mono-label tabular-nums mt-0.5">
              {formatSignedDelta(hudOverlay.deltaMs)}
            </p>
          </div>
        </div>
      )}

      {hudOverlay?.type === 'burst' && (
        <div
          className={`absolute top-1/2 -translate-y-1/2 pointer-events-none ${
            hudOverlay.dir === 'left'
              ? 'left-10'
              : hudOverlay.dir === 'right'
              ? 'right-10'
              : 'left-1/2 -translate-x-1/2'
          }`}
        >
          <div className="px-4 py-2.5 rounded-full bg-black/75 border border-white/15 text-white flex items-center gap-2 text-sm font-semibold">
            {hudOverlay.dir === 'left' && <Rewind className="w-4 h-4 text-[#60A5FA]" />}
            {hudOverlay.dir === 'right' && <FastForward className="w-4 h-4 text-[#60A5FA]" />}
            {hudOverlay.dir === 'center' &&
              (isPlaying ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />)}
            <span className="font-mono-label">{hudOverlay.label}</span>
          </div>
        </div>
      )}
    </div>
  );
};
