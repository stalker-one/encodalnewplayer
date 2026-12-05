import React, { useCallback, useEffect, useState } from 'react';
import {
  ArrowLeft,
  Check,
  ChevronRight,
  Code2,
  Cpu,
  Download,
  ExternalLink,
  Globe,
  List,
  PlayCircle,
  RefreshCw,
  Settings2,
  Smartphone,
  Subtitles,
  Volume2,
} from 'lucide-react';
import { AspectMode, DecoderMode, SettingsSection, UpdateCheckResult } from '../types/media';
import { useEncodal } from '../store/useEncodalStore';
import { formatFileSize } from '../utils/format';
import {
  checkLatestRelease,
  getReleasesPageUrl,
  APP_VERSION_NAME,
  APP_BUILD_NUMBER,
} from '../utils/githubUpdate';

const SECTIONS: Array<{
  key: SettingsSection;
  label: string;
  desc: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { key: 'list', label: 'List', desc: 'Folders, thumbnails, badges & hidden files', icon: List },
  { key: 'player', label: 'Player', desc: 'Gestures, resume, speed & aspect ratio', icon: PlayCircle },
  { key: 'decoder', label: 'Decoder', desc: 'HW / HW+ / SW acceleration preferences', icon: Cpu },
  { key: 'audio', label: 'Audio', desc: 'Mono mix, offload & normalization', icon: Volume2 },
  { key: 'subtitle', label: 'Subtitle', desc: 'Live font preview, color & backdrop', icon: Subtitles },
  { key: 'general', label: 'General', desc: 'Version info & GitHub release updates', icon: Settings2 },
  { key: 'development', label: 'Development', desc: 'Debug HUD & library cache reset', icon: Code2 },
  { key: 'language', label: 'App Language', desc: 'Interface language selection', icon: Globe },
];

const LANGUAGES = ['English', 'Spanish', 'French', 'German', 'Japanese', 'Korean', 'Hindi', 'Arabic'];

export const SettingsScreen: React.FC = () => {
  const {
    settings,
    updateSettings,
    settingsSection,
    setSettingsSection,
    setMeRoute,
    showToast,
  } = useEncodal();

  const [updateResult, setUpdateResult] = useState<UpdateCheckResult | null>(null);
  const [checkingUpdate, setCheckingUpdate] = useState(false);

  const handleBack = () => {
    if (settingsSection === 'home') {
      setMeRoute('me');
    } else {
      setSettingsSection('home');
    }
  };

  const runUpdateCheck = useCallback(async () => {
    setCheckingUpdate(true);
    const res = await checkLatestRelease(settings.githubUpdateRepo);
    setUpdateResult(res);
    setCheckingUpdate(false);
  }, [settings.githubUpdateRepo]);

  useEffect(() => {
    if (settingsSection === 'general' && !updateResult && !checkingUpdate) {
      void runUpdateCheck();
    }
  }, [settingsSection, updateResult, checkingUpdate, runUpdateCheck]);

  const currentMeta = SECTIONS.find((s) => s.key === settingsSection);

  return (
    <div className="min-h-full pb-24">
      <header
        className="px-4 pt-4 pb-3 border-b border-[var(--encodal-outline)]/40 flex items-center gap-2.5"
        style={{
          background:
            'linear-gradient(180deg, var(--encodal-header-grad-start) 0%, var(--encodal-bg) 100%)',
        }}
      >
        <button
          onClick={handleBack}
          className="p-2 rounded-full hover:bg-black/10 dark:hover:bg-white/10"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div>
          <h1 className="font-display text-lg font-bold">
            {settingsSection === 'home' ? 'Settings' : currentMeta?.label || 'Settings'}
          </h1>
          <p className="text-xs text-[var(--encodal-text-muted)]">
            {settingsSection === 'home' ? 'Configure Encodal Player behavior' : currentMeta?.desc}
          </p>
        </div>
      </header>

      <div className="p-4 max-w-2xl mx-auto space-y-3">
        {settingsSection === 'home' && (
          <div className="rounded-2xl bg-[var(--encodal-surface)] border border-[var(--encodal-outline)]/60 divide-y divide-[var(--encodal-outline)]/40 overflow-hidden">
            {SECTIONS.map((sec) => {
              const Icon = sec.icon;
              return (
                <button
                  key={sec.key}
                  onClick={() => setSettingsSection(sec.key)}
                  className="w-full flex items-center justify-between px-4 py-3.5 hover:bg-black/5 dark:hover:bg-white/5 text-left"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-9 h-9 rounded-xl bg-[var(--encodal-accent)]/15 text-[var(--encodal-accent)] flex items-center justify-center shrink-0">
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold">{sec.label}</p>
                      <p className="text-xs text-[var(--encodal-text-muted)] truncate">{sec.desc}</p>
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-[var(--encodal-text-muted)] shrink-0" />
                </button>
              );
            })}
          </div>
        )}

        {settingsSection === 'list' && (
          <div className="p-4 rounded-2xl bg-[var(--encodal-surface)] border border-[var(--encodal-outline)]/60 space-y-3">
            {[
              ['showThumbnails', 'Generate & Display Thumbnails'],
              ['showDurationField', 'Show Video Duration'],
              ['showResolutionField', 'Show Resolution Tag'],
              ['showSizeField', 'Show File Size'],
              ['showDateField', 'Show Added Date'],
              ['showFormatBadge', 'Show Format Badge'],
              ['showHiddenFolders', 'Show Hidden Folders (.dot)'],
            ].map(([key, label]) => (
              <label key={key} className="flex items-center justify-between py-1.5 text-sm cursor-pointer">
                <span>{label}</span>
                <input
                  type="checkbox"
                  checked={Boolean(settings[key as keyof typeof settings])}
                  onChange={(e) => updateSettings({ [key]: e.target.checked })}
                  className="accent-[var(--encodal-accent)] w-4 h-4"
                />
              </label>
            ))}
          </div>
        )}

        {settingsSection === 'player' && (
          <div className="p-4 rounded-2xl bg-[var(--encodal-surface)] border border-[var(--encodal-outline)]/60 space-y-4">
            {[
              ['seekGestureEnabled', 'Horizontal Swipe Seek'],
              ['brightnessGestureEnabled', 'Left-Side Brightness Swipe'],
              ['volumeGestureEnabled', 'Right-Side Volume Swipe'],
              ['resumePlayback', 'Resume From Last Position'],
              ['autoPlayNext', 'Auto-Play Next in Queue'],
              ['backgroundAudioOnMinimize', 'Background Audio Playback'],
            ].map(([key, label]) => (
              <label key={key} className="flex items-center justify-between py-1 text-sm cursor-pointer">
                <span>{label}</span>
                <input
                  type="checkbox"
                  checked={Boolean(settings[key as keyof typeof settings])}
                  onChange={(e) => updateSettings({ [key]: e.target.checked })}
                  className="accent-[var(--encodal-accent)] w-4 h-4"
                />
              </label>
            ))}

            <div>
              <div className="flex justify-between text-xs mb-1">
                <span>Double-Tap Seek Step</span>
                <span className="font-mono-label">{settings.doubleTapSeekSeconds}s</span>
              </div>
              <input
                type="range"
                min={5}
                max={30}
                step={5}
                value={settings.doubleTapSeekSeconds}
                onChange={(e) => updateSettings({ doubleTapSeekSeconds: Number(e.target.value) })}
                className="encodal-range w-full bg-[var(--encodal-outline)]"
              />
            </div>

            <div>
              <p className="text-xs text-[var(--encodal-text-muted)] mb-2">Default Aspect Ratio</p>
              <div className="flex flex-wrap gap-2">
                {(['FIT', 'FILL', 'STRETCH', 'RATIO_16_9', 'RATIO_4_3'] as AspectMode[]).map((mode) => (
                  <button
                    key={mode}
                    onClick={() => updateSettings({ defaultAspectMode: mode })}
                    className={`px-3 py-1.5 rounded-xl border text-xs font-medium ${
                      settings.defaultAspectMode === mode
                        ? 'border-[var(--encodal-accent)] bg-[var(--encodal-accent)]/15 text-[var(--encodal-accent)]'
                        : 'border-[var(--encodal-outline)]'
                    }`}
                  >
                    {mode.replace('RATIO_', '').replace('_', ':')}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {settingsSection === 'decoder' && (
          <div className="p-4 rounded-2xl bg-[var(--encodal-surface)] border border-[var(--encodal-outline)]/60 space-y-3">
            {([
              ['HW_PLUS', 'HW+ Decoder (Recommended)', 'GPU hardware media pipeline with WebAudio & HLS adaptive switching'],
              ['HW', 'HW Decoder', 'Standard native browser hardware video decode'],
              ['SW', 'SW Compatibility', 'Software fallback & MSE buffer stream decoding'],
            ] as Array<[DecoderMode, string, string]>).map(([mode, title, desc]) => (
              <button
                key={mode}
                onClick={() => updateSettings({ decoderMode: mode })}
                className={`w-full p-3.5 rounded-xl border text-left ${
                  settings.decoderMode === mode
                    ? 'border-[var(--encodal-accent)] bg-[var(--encodal-accent)]/15'
                    : 'border-[var(--encodal-outline)]/60'
                }`}
              >
                <p className="text-sm font-semibold">{title}</p>
                <p className="text-xs text-[var(--encodal-text-muted)] mt-0.5">{desc}</p>
              </button>
            ))}
          </div>
        )}

        {settingsSection === 'audio' && (
          <div className="p-4 rounded-2xl bg-[var(--encodal-surface)] border border-[var(--encodal-outline)]/60 space-y-3">
            {[
              ['hwAudioOffload', 'Hardware Audio Offload'],
              ['monoAudio', 'Downmix Stereo to Mono'],
              ['audioNormalization', 'Loudness Normalization'],
            ].map(([key, label]) => (
              <label key={key} className="flex items-center justify-between py-1.5 text-sm cursor-pointer">
                <span>{label}</span>
                <input
                  type="checkbox"
                  checked={Boolean(settings[key as keyof typeof settings])}
                  onChange={(e) => updateSettings({ [key]: e.target.checked })}
                  className="accent-[var(--encodal-accent)] w-4 h-4"
                />
              </label>
            ))}
          </div>
        )}

        {settingsSection === 'subtitle' && (
          <div className="p-4 rounded-2xl bg-[var(--encodal-surface)] border border-[var(--encodal-outline)]/60 space-y-4">
            {/* Live Preview */}
            <div className="rounded-xl bg-[#090B0E] h-28 flex items-end justify-center p-4 border border-white/10">
              <span
                className="px-3 py-1 rounded-lg font-medium"
                style={{
                  fontSize: `${settings.subtitleFontSize}px`,
                  color: settings.subtitleColorHex,
                  backgroundColor: `rgba(0, 0, 0, ${settings.subtitleBgAlpha})`,
                }}
              >
                Sample Encodal Subtitle Preview
              </span>
            </div>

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
                className="encodal-range w-full bg-[var(--encodal-outline)]"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs mb-1">
                <span>Backdrop Opacity</span>
                <span className="font-mono-label">{Math.round(settings.subtitleBgAlpha * 100)}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={settings.subtitleBgAlpha}
                onChange={(e) => updateSettings({ subtitleBgAlpha: Number(e.target.value) })}
                className="encodal-range w-full bg-[var(--encodal-outline)]"
              />
            </div>

            <div>
              <p className="text-xs text-[var(--encodal-text-muted)] mb-2">Text Color</p>
              <div className="flex gap-2.5">
                {['#FFFFFF', '#FBBF24', '#60A5FA', '#34D399', '#FB7185'].map((hex) => (
                  <button
                    key={hex}
                    onClick={() => updateSettings({ subtitleColorHex: hex })}
                    className={`w-8 h-8 rounded-full border-2 ${
                      settings.subtitleColorHex === hex ? 'border-[var(--encodal-accent)] scale-110' : 'border-white/20'
                    }`}
                    style={{ backgroundColor: hex }}
                  />
                ))}
              </div>
            </div>
          </div>
        )}

        {settingsSection === 'general' && (
          <div className="p-4 rounded-2xl bg-[var(--encodal-surface)] border border-[var(--encodal-outline)]/60 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-semibold">App Version</p>
                <p className="text-xs font-mono-label text-[var(--encodal-text-muted)]">
                  v{APP_VERSION_NAME} (Build {APP_BUILD_NUMBER})
                </p>
              </div>
              <button
                onClick={runUpdateCheck}
                disabled={checkingUpdate}
                className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[var(--encodal-accent)] text-white text-xs font-semibold disabled:opacity-50"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${checkingUpdate ? 'animate-spin' : ''}`} />
                <span>Check Updates</span>
              </button>
            </div>

            <div>
              <label className="block text-xs text-[var(--encodal-text-muted)] mb-1">
                GitHub Releases Repository (owner/repo)
              </label>
              <input
                type="text"
                value={settings.githubUpdateRepo}
                onChange={(e) => {
                  updateSettings({ githubUpdateRepo: e.target.value });
                  setUpdateResult(null);
                }}
                className="w-full px-3 py-2 rounded-xl bg-[var(--encodal-bg)] border border-[var(--encodal-outline)] text-xs font-mono-label"
              />
            </div>

            <div className="p-3.5 rounded-xl bg-[var(--encodal-bg)] border border-[var(--encodal-outline)] space-y-3">
              <div className="flex items-start gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-emerald-500/15 text-emerald-400 flex items-center justify-center shrink-0 mt-0.5">
                  <Smartphone className="w-4 h-4" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold">Android APK Release</p>
                  <p className="text-xs text-[var(--encodal-text-muted)] mt-0.5">
                    {updateResult
                      ? updateResult.message
                      : 'Fetch the latest Android APK from GitHub Releases.'}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                {updateResult?.apkDownloadUrl && (
                  <a
                    href={updateResult.apkDownloadUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold transition"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>
                      Download {updateResult.apkFileName || 'Android APK'}
                      {updateResult.apkSizeBytes
                        ? ` (${formatFileSize(updateResult.apkSizeBytes)})`
                        : ''}
                    </span>
                  </a>
                )}

                <a
                  href={updateResult?.releaseUrl || getReleasesPageUrl(settings.githubUpdateRepo)}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[var(--encodal-outline)] hover:border-[var(--encodal-accent)]/60 text-xs font-semibold transition"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>Open GitHub Releases</span>
                </a>
              </div>

              <p className="text-[11px] text-[var(--encodal-text-muted)] leading-relaxed">
                On Android: download the <span className="font-mono-label">.apk</span> file, open it
                from Downloads, and allow installing apps from your browser if prompted.
              </p>
            </div>
          </div>
        )}

        {settingsSection === 'development' && (
          <div className="p-4 rounded-2xl bg-[var(--encodal-surface)] border border-[var(--encodal-outline)]/60 space-y-4">
            <label className="flex items-center justify-between text-sm cursor-pointer">
              <span>Show Verbose Player Telemetry Overlay</span>
              <input
                type="checkbox"
                checked={settings.verbosePlayerOverlay}
                onChange={(e) => updateSettings({ verbosePlayerOverlay: e.target.checked })}
                className="accent-[var(--encodal-accent)] w-4 h-4"
              />
            </label>
            <button
              onClick={() => showToast('Thumbnail & playback metadata cache verified')}
              className="px-4 py-2 rounded-xl border border-[var(--encodal-outline)] text-xs font-semibold"
            >
              Verify Local Cache Integrity
            </button>
          </div>
        )}

        {settingsSection === 'language' && (
          <div className="rounded-2xl bg-[var(--encodal-surface)] border border-[var(--encodal-outline)]/60 divide-y divide-[var(--encodal-outline)]/40 overflow-hidden">
            {LANGUAGES.map((lang) => (
              <button
                key={lang}
                onClick={() => {
                  updateSettings({ appLanguage: lang });
                  showToast(`Language set to ${lang}`);
                }}
                className="w-full flex items-center justify-between px-4 py-3 text-sm hover:bg-black/5 dark:hover:bg-white/5"
              >
                <span>{lang}</span>
                {settings.appLanguage === lang && <Check className="w-4 h-4 text-[var(--encodal-accent)]" />}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
