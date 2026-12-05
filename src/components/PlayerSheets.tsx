import React, { useRef } from 'react';
import { Check, Cpu, FileText, Moon, Sliders, Upload, Volume2, X } from 'lucide-react';
import { DecoderMode, MediaEntry } from '../types/media';
import { useEncodal } from '../store/useEncodalStore';
import { EQ_LABELS, EQ_PRESETS } from '../audio/equalizer';
import { formatDuration, formatFileSize, getFormatBadge } from '../utils/format';

export type PlayerSheetType =
  | null
  | 'speed'
  | 'audio'
  | 'subtitles'
  | 'equalizer'
  | 'sleep'
  | 'queue'
  | 'specs';

interface PlayerSheetsProps {
  sheet: PlayerSheetType;
  onClose: () => void;
  activeEntry: MediaEntry;
  playbackRate: number;
  onChangeSpeed: (rate: number) => void;
  decoderMode: DecoderMode;
  onChangeDecoder: (mode: DecoderMode) => void;
  sleepMinutesLeft: number | null;
  onSetSleepTimer: (minutes: number | null) => void;
  subtitlesEnabled: boolean;
  onToggleSubtitles: (enabled: boolean) => void;
  onUploadSubtitleFile: (file: File) => void;
  audioTrackLabels: string[];
  selectedAudioTrack: number;
  onSelectAudioTrack: (idx: number) => void;
}

const SPEED_CHIPS = [0.25, 0.5, 0.75, 1.0, 1.25, 1.5, 1.75, 2.0, 2.5, 3.0];

export const PlayerSheets: React.FC<PlayerSheetsProps> = ({
  sheet,
  onClose,
  activeEntry,
  playbackRate,
  onChangeSpeed,
  decoderMode,
  onChangeDecoder,
  sleepMinutesLeft,
  onSetSleepTimer,
  subtitlesEnabled,
  onToggleSubtitles,
  onUploadSubtitleFile,
  audioTrackLabels,
  selectedAudioTrack,
  onSelectAudioTrack,
}) => {
  const { eq, updateEq, activeQueue, openMedia, settings, updateSettings } = useEncodal();
  const subInputRef = useRef<HTMLInputElement | null>(null);

  if (!sheet) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/70 backdrop-blur-xs p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-md max-h-[82vh] overflow-y-auto rounded-t-3xl sm:rounded-2xl bg-[#101318] border border-[#303744] text-[#F8FAFC] p-5 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-display text-base font-bold capitalize flex items-center gap-2">
            {sheet === 'speed' && 'Playback Speed'}
            {sheet === 'audio' && (
              <>
                <Volume2 className="w-4 h-4 text-[#0084FF]" /> Audio Track &amp; Decoder
              </>
            )}
            {sheet === 'subtitles' && (
              <>
                <FileText className="w-4 h-4 text-[#0084FF]" /> Subtitles (.srt / .vtt)
              </>
            )}
            {sheet === 'equalizer' && (
              <>
                <Sliders className="w-4 h-4 text-[#0084FF]" /> 5-Band Equalizer
              </>
            )}
            {sheet === 'sleep' && (
              <>
                <Moon className="w-4 h-4 text-[#0084FF]" /> Sleep Timer
              </>
            )}
            {sheet === 'queue' && `Playing Queue (${activeQueue.length})`}
            {sheet === 'specs' && (
              <>
                <Cpu className="w-4 h-4 text-[#0084FF]" /> Video &amp; Decoder Specs
              </>
            )}
          </h3>
          <button onClick={onClose} className="p-1.5 rounded-full hover:bg-white/10">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Speed Sheet */}
        {sheet === 'speed' && (
          <div className="space-y-4">
            <div className="text-center font-mono-label text-2xl font-bold text-[#0084FF] tabular-nums">
              {playbackRate.toFixed(2)}×
            </div>
            <input
              type="range"
              min={0.25}
              max={3}
              step={0.05}
              value={playbackRate}
              onChange={(e) => onChangeSpeed(Number(e.target.value))}
              className="encodal-range w-full bg-[#303744]"
            />
            <div className="grid grid-cols-5 gap-2">
              {SPEED_CHIPS.map((sp) => (
                <button
                  key={sp}
                  onClick={() => onChangeSpeed(sp)}
                  className={`py-2 rounded-xl text-xs font-mono-label border transition ${
                    Math.abs(playbackRate - sp) < 0.02
                      ? 'border-[#0084FF] bg-[#0084FF]/20 text-white'
                      : 'border-[#303744] text-[#CBD5E1] hover:bg-white/5'
                  }`}
                >
                  {sp}×
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Audio & Decoder Sheet */}
        {sheet === 'audio' && (
          <div className="space-y-4">
            <div>
              <p className="text-xs text-[#94A3B8] mb-2">Decoder Mode</p>
              <div className="grid grid-cols-3 gap-2">
                {(['HW', 'HW_PLUS', 'SW'] as DecoderMode[]).map((mode) => (
                  <button
                    key={mode}
                    onClick={() => onChangeDecoder(mode)}
                    className={`py-2.5 rounded-xl border text-xs font-mono-label font-semibold ${
                      decoderMode === mode
                        ? 'border-[#0084FF] bg-[#0084FF]/20 text-white'
                        : 'border-[#303744] text-[#CBD5E1]'
                    }`}
                  >
                    {mode === 'HW_PLUS' ? 'HW+' : mode}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <p className="text-xs text-[#94A3B8] mb-2">Available Audio Tracks</p>
              <div className="space-y-1.5">
                {audioTrackLabels.map((label, idx) => (
                  <button
                    key={`${label}-${idx}`}
                    onClick={() => onSelectAudioTrack(idx)}
                    className="w-full flex items-center justify-between px-3 py-2.5 rounded-xl border border-[#303744] hover:bg-white/5 text-xs"
                  >
                    <span>{label}</span>
                    {selectedAudioTrack === idx && <Check className="w-4 h-4 text-[#0084FF]" />}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Subtitles Sheet */}
        {sheet === 'subtitles' && (
          <div className="space-y-4">
            <label className="flex items-center justify-between px-3 py-2.5 rounded-xl bg-[#181D25] border border-[#303744] text-sm cursor-pointer">
              <span>Show Subtitles</span>
              <input
                type="checkbox"
                checked={subtitlesEnabled}
                onChange={(e) => onToggleSubtitles(e.target.checked)}
                className="accent-[#0084FF] w-4 h-4"
              />
            </label>

            <input
              ref={subInputRef}
              type="file"
              accept=".srt,.vtt,text/vtt,application/x-subrip"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) onUploadSubtitleFile(file);
                e.target.value = '';
              }}
            />
            <button
              onClick={() => subInputRef.current?.click()}
              className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl bg-[#0084FF] text-white text-xs font-semibold"
            >
              <Upload className="w-4 h-4" />
              <span>Load External .SRT / .VTT File</span>
            </button>

            {activeEntry.subtitleName && (
              <p className="text-xs text-[#94A3B8]">
                Active track: <span className="text-white">{activeEntry.subtitleName}</span>
              </p>
            )}

            <div>
              <div className="flex justify-between text-xs mb-1">
                <span>Font Size</span>
                <span className="font-mono-label">{settings.subtitleFontSize}px</span>
              </div>
              <input
                type="range"
                min={12}
                max={32}
                value={settings.subtitleFontSize}
                onChange={(e) => updateSettings({ subtitleFontSize: Number(e.target.value) })}
                className="encodal-range w-full bg-[#303744]"
              />
            </div>
          </div>
        )}

        {/* Equalizer Sheet */}
        {sheet === 'equalizer' && (
          <div className="space-y-4">
            <label className="flex items-center justify-between px-3 py-2.5 rounded-xl bg-[#181D25] border border-[#303744] text-sm cursor-pointer">
              <span>Enable Web Audio Equalizer</span>
              <input
                type="checkbox"
                checked={eq.enabled}
                onChange={(e) => updateEq({ enabled: e.target.checked })}
                className="accent-[#0084FF] w-4 h-4"
              />
            </label>

            <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
              {Object.entries(EQ_PRESETS).map(([presetName, bands]) => (
                <button
                  key={presetName}
                  onClick={() => updateEq({ enabled: true, presetName, bandsDb: [...bands] as [number, number, number, number, number] })}
                  className={`px-3 py-1.5 rounded-xl border text-xs whitespace-nowrap shrink-0 ${
                    eq.presetName === presetName
                      ? 'border-[#0084FF] bg-[#0084FF]/20 text-white'
                      : 'border-[#303744] text-[#CBD5E1]'
                  }`}
                >
                  {presetName}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-5 gap-2 pt-2">
              {EQ_LABELS.map((freq, idx) => (
                <div key={freq} className="flex flex-col items-center gap-2">
                  <span className="text-[11px] font-mono-label text-[#94A3B8] tabular-nums">
                    {eq.bandsDb[idx] > 0 ? `+${eq.bandsDb[idx]}` : eq.bandsDb[idx]}dB
                  </span>
                  <input
                    type="range"
                    min={-12}
                    max={12}
                    step={1}
                    value={eq.bandsDb[idx]}
                    onChange={(e) => {
                      const next = [...eq.bandsDb] as [number, number, number, number, number];
                      next[idx] = Number(e.target.value);
                      updateEq({ enabled: true, presetName: 'Custom', bandsDb: next });
                    }}
                    className="w-20 -rotate-90 my-8 accent-[#0084FF]"
                  />
                  <span className="text-[11px] font-mono-label text-[#CBD5E1]">{freq}</span>
                </div>
              ))}
            </div>

            <div>
              <div className="flex justify-between text-xs mb-1">
                <span>Bass Boost</span>
                <span className="font-mono-label">{Math.round(eq.bassBoost / 10)}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={1000}
                step={50}
                value={eq.bassBoost}
                onChange={(e) => updateEq({ enabled: true, bassBoost: Number(e.target.value) })}
                className="encodal-range w-full bg-[#303744]"
              />
            </div>
          </div>
        )}

        {/* Sleep Timer Sheet */}
        {sheet === 'sleep' && (
          <div className="space-y-3">
            {sleepMinutesLeft !== null && (
              <p className="text-xs text-[#60A5FA] font-mono-label">
                Active timer: pauses in {sleepMinutesLeft} min
              </p>
            )}
            <div className="grid grid-cols-3 gap-2">
              {[15, 30, 45, 60, 90, 120].map((mins) => (
                <button
                  key={mins}
                  onClick={() => {
                    onSetSleepTimer(mins);
                    onClose();
                  }}
                  className="py-2.5 rounded-xl border border-[#303744] hover:border-[#0084FF] text-xs font-medium"
                >
                  {mins} min
                </button>
              ))}
            </div>
            {sleepMinutesLeft !== null && (
              <button
                onClick={() => {
                  onSetSleepTimer(null);
                  onClose();
                }}
                className="w-full py-2.5 rounded-xl bg-rose-500/20 text-rose-400 text-xs font-semibold"
              >
                Turn Off Sleep Timer
              </button>
            )}
          </div>
        )}

        {/* Queue Sheet */}
        {sheet === 'queue' && (
          <div className="space-y-1.5 max-h-72 overflow-y-auto">
            {activeQueue.map((item, idx) => {
              const current = item.id === activeEntry.id;
              return (
                <button
                  key={item.id}
                  onClick={() => {
                    openMedia(item, activeQueue);
                    onClose();
                  }}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-left ${
                    current ? 'bg-[#0084FF]/20 border border-[#0084FF]' : 'hover:bg-white/5'
                  }`}
                >
                  <span className="text-xs font-mono-label text-[#94A3B8] w-5">{idx + 1}</span>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-medium truncate">{item.title}</p>
                    <p className="text-[11px] text-[#94A3B8] tabular-nums">
                      {item.durationMs > 0 ? formatDuration(item.durationMs) : 'Stream'}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        )}

        {/* Specs Sheet */}
        {sheet === 'specs' && (
          <div className="space-y-2 text-xs">
            {[
              ['Decoder', decoderMode === 'HW_PLUS' ? 'HW+ (Accelerated)' : decoderMode],
              ['Container', getFormatBadge(activeEntry.title, activeEntry.mimeType)],
              ['Resolution', activeEntry.width > 0 ? `${activeEntry.width} × ${activeEntry.height}` : 'Adaptive'],
              ['Frame Rate', `${activeEntry.frameRate || 30} fps`],
              ['Size', formatFileSize(activeEntry.sizeBytes)],
              ['MIME', activeEntry.mimeType],
            ].map(([k, v]) => (
              <div key={k} className="flex justify-between py-2 border-b border-[#303744]/60">
                <span className="text-[#94A3B8]">{k}</span>
                <span className="font-mono-label text-white">{v}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
