import React from 'react';
import { ArrowLeft, Check, Monitor, Moon, Sun } from 'lucide-react';
import { ThemeMode } from '../types/media';
import { useEncodal } from '../store/useEncodalStore';
import { ART_THEMES, DARK_SWATCHES, LIGHT_SWATCHES } from '../utils/themePresets';

export const ThemeScreen: React.FC = () => {
  const { settings, updateSettings, setMeRoute, showToast } = useEncodal();

  const modes: Array<{ key: ThemeMode; label: string; desc: string; icon: React.ComponentType<{ className?: string }> }> = [
    { key: 'ADAPTIVE', label: 'Adaptive', desc: 'Follows system light/dark', icon: Monitor },
    { key: 'LIGHT', label: 'Light Theme', desc: 'Crisp #F4F7FC surface', icon: Sun },
    { key: 'DARK', label: 'Dark Theme', desc: 'Obsidian #090B0E studio', icon: Moon },
  ];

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
          onClick={() => setMeRoute('me')}
          className="p-2 rounded-full hover:bg-black/10 dark:hover:bg-white/10"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div>
          <h1 className="font-display text-lg font-bold">App Theme</h1>
          <p className="text-xs text-[var(--encodal-text-muted)]">
            Modes, Classic Swatches &amp; Gradient Art Themes
          </p>
        </div>
      </header>

      <div className="p-4 space-y-6 max-w-3xl mx-auto">
        {/* Theme Modes */}
        <div>
          <h2 className="font-display text-sm font-bold mb-2.5">Display Mode</h2>
          <div className="grid grid-cols-3 gap-2.5">
            {modes.map((m) => {
              const Icon = m.icon;
              const active = settings.themeMode === m.key;
              return (
                <button
                  key={m.key}
                  onClick={() =>
                    updateSettings({
                      themeMode: m.key,
                      themeBgHex: undefined,
                      themeSurfaceHex: undefined,
                    })
                  }
                  className={`p-3 rounded-2xl border text-left transition ${
                    active
                      ? 'border-[var(--encodal-accent)] bg-[var(--encodal-accent)]/15'
                      : 'border-[var(--encodal-outline)]/60 bg-[var(--encodal-surface)]'
                  }`}
                >
                  <Icon className="w-5 h-5 text-[var(--encodal-accent)] mb-2" />
                  <p className="text-xs font-bold">{m.label}</p>
                  <p className="text-[10px] text-[var(--encodal-text-muted)] mt-0.5">{m.desc}</p>
                </button>
              );
            })}
          </div>
        </div>

        {/* Classic Light Swatches */}
        <div>
          <h2 className="font-display text-sm font-bold mb-2.5">Classic Light Swatches</h2>
          <div className="grid grid-cols-8 gap-2.5">
            {LIGHT_SWATCHES.map((sw) => {
              const selected =
                settings.themeMode === 'LIGHT' && settings.accentHex === sw.accent;
              return (
                <button
                  key={sw.id}
                  onClick={() => {
                    updateSettings({
                      themeMode: 'LIGHT',
                      accentHex: sw.accent,
                      themeBgHex: sw.base,
                      themeSurfaceHex: '#FFFFFF',
                    });
                    showToast(sw.name);
                  }}
                  title={sw.name}
                  className="aspect-square rounded-2xl border border-black/15 flex items-center justify-center shadow-sm transition hover:scale-105"
                  style={{
                    background: `linear-gradient(135deg, ${sw.accent} 55%, ${sw.base} 55%)`,
                  }}
                >
                  {selected && <Check className="w-4 h-4 text-white drop-shadow" />}
                </button>
              );
            })}
          </div>
        </div>

        {/* Classic Dark Swatches */}
        <div>
          <h2 className="font-display text-sm font-bold mb-2.5">Classic Dark Swatches</h2>
          <div className="grid grid-cols-8 gap-2.5">
            {DARK_SWATCHES.map((sw) => {
              const selected =
                settings.themeMode === 'DARK' && settings.accentHex === sw.accent;
              return (
                <button
                  key={sw.id}
                  onClick={() => {
                    updateSettings({
                      themeMode: 'DARK',
                      accentHex: sw.accent,
                      themeBgHex: '#090B0E',
                      themeSurfaceHex: '#101318',
                    });
                    showToast(sw.name);
                  }}
                  title={sw.name}
                  className="aspect-square rounded-2xl border border-white/15 flex items-center justify-center shadow-sm transition hover:scale-105"
                  style={{
                    background: `linear-gradient(135deg, ${sw.accent} 55%, ${sw.base} 55%)`,
                  }}
                >
                  {selected && <Check className="w-4 h-4 text-white drop-shadow" />}
                </button>
              );
            })}
          </div>
        </div>

        {/* Art Themes */}
        <div>
          <h2 className="font-display text-sm font-bold mb-2.5">Other Themes (Art Gradients)</h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {ART_THEMES.map((art) => {
              const isDark = settings.themeMode !== 'LIGHT';
              const gStart = isDark ? art.darkStart : art.lightStart;
              const gEnd = isDark ? art.darkEnd : art.lightEnd;
              const active = settings.accentHex === art.accent;
              return (
                <button
                  key={art.id}
                  onClick={() => {
                    updateSettings({
                      accentHex: art.accent,
                      themeBgHex: isDark ? '#090B0E' : '#F4F7FC',
                      themeSurfaceHex: isDark ? '#101318' : '#FFFFFF',
                    });
                    showToast(`Applied ${art.name} theme`);
                  }}
                  className={`relative overflow-hidden rounded-2xl p-4 text-left border transition ${
                    active ? 'border-[var(--encodal-accent)] ring-2 ring-[var(--encodal-accent)]/40' : 'border-white/15'
                  }`}
                  style={{
                    background: `linear-gradient(135deg, ${gStart} 0%, ${gEnd} 100%)`,
                  }}
                >
                  <p className={`font-display text-sm font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>
                    {art.name}
                  </p>
                  <p className={`text-[11px] mt-0.5 font-mono-label ${isDark ? 'text-white/75' : 'text-slate-700'}`}>
                    {art.accent}
                  </p>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
