import React, { useMemo, useState } from 'react';
import { MoreVertical, Play, Radio, Sparkles } from 'lucide-react';
import { MediaEntry } from '../types/media';
import { useEncodal } from '../store/useEncodalStore';
import { getFormatBadge } from '../utils/format';

export const StreamsScreen: React.FC<{
  onSelectMore: (entry: MediaEntry) => void;
}> = ({ onSelectMore }) => {
  const { activeLibraryMedia, addStream, loadSampleStreams, openMedia } = useEncodal();
  const [url, setUrl] = useState('');
  const [title, setTitle] = useState('');

  const streams = useMemo(
    () => activeLibraryMedia.filter((m) => m.isStream),
    [activeLibraryMedia]
  );

  const handlePlayNow = (e: React.FormEvent) => {
    e.preventDefault();
    if (!url.trim()) return;
    addStream(title, url, true);
    setUrl('');
    setTitle('');
  };

  return (
    <div className="flex flex-col min-h-full pb-4">
      <header
        className="px-4 pt-4 pb-3 border-b border-[var(--encodal-outline)]/40"
        style={{
          background:
            'linear-gradient(180deg, var(--encodal-header-grad-start) 0%, var(--encodal-bg) 100%)',
        }}
      >
        <h1 className="font-display text-lg font-bold">Network Streams</h1>
        <p className="text-xs text-[var(--encodal-text-muted)]">
          Direct MP4/WebM, adaptive HLS (.m3u8), and supported streaming pages
        </p>
      </header>

      <div className="p-4 space-y-5 max-w-3xl w-full mx-auto">
        {/* Encodal Tube Hero Card */}
        <div className="relative overflow-hidden rounded-3xl border border-white/10 shadow-xl">
          <img
            src="/assets/encodal/img_encodal_hero_1796204880736.jpg"
            alt="Encodal Tube"
            className="absolute inset-0 w-full h-full object-cover opacity-35"
          />
          <div className="relative z-10 p-5 bg-gradient-to-r from-[#090B0E]/95 via-[#090B0E]/85 to-[#0051FF]/40 text-white">
            <p className="font-mono-label text-[11px] uppercase tracking-widest text-[#60A5FA]">
              Encodal Tube
            </p>
            <h2 className="font-display text-xl font-bold mt-1">Stream Any Network URL</h2>
            <p className="text-xs text-white/75 mt-1 max-w-md">
              Paste a direct video or adaptive HLS playlist URL for hardware-accelerated gesture playback.
            </p>

            <form onSubmit={handlePlayNow} className="mt-4 space-y-2.5">
              <input
                type="url"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="https://example.com/stream.m3u8"
                className="w-full px-3.5 py-2.5 rounded-xl bg-black/55 border border-white/15 text-sm text-white placeholder:text-white/40 focus:outline-none focus:border-[#0084FF]"
              />
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Optional title..."
                  className="flex-1 px-3.5 py-2.5 rounded-xl bg-black/55 border border-white/15 text-sm text-white placeholder:text-white/40 focus:outline-none focus:border-[#0084FF]"
                />
                <button
                  type="submit"
                  disabled={!url.trim()}
                  className="flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#0084FF] text-white text-xs font-bold disabled:opacity-40 whitespace-nowrap shrink-0"
                >
                  <Play className="w-3.5 h-3.5 fill-white" />
                  <span>Stream Now</span>
                </button>
                <button
                  type="button"
                  onClick={loadSampleStreams}
                  className="flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-white/15 border border-white/20 text-white text-xs font-semibold whitespace-nowrap shrink-0"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Samples</span>
                </button>
              </div>
            </form>
          </div>
        </div>

        {/* Saved Streams */}
        <div>
          <h3 className="font-display text-sm font-bold mb-2.5">
            Saved Streams ({streams.length})
          </h3>
          {streams.length === 0 ? (
            <div className="p-6 rounded-2xl bg-[var(--encodal-surface)] border border-[var(--encodal-outline)]/60 text-center">
              <Radio className="w-8 h-8 text-[var(--encodal-text-muted)] mx-auto mb-2" />
              <p className="text-sm font-medium">No Saved Streams</p>
              <p className="text-xs text-[var(--encodal-text-muted)] mt-1">
                Tap Samples above to add Big Buck Bunny, Elephant Dream, and Tears of Steel HLS.
              </p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {streams.map((entry) => (
                <div
                  key={entry.id}
                  className="flex items-center gap-3 p-3 rounded-2xl bg-[var(--encodal-surface)] border border-[var(--encodal-outline)]/60"
                >
                  <button
                    onClick={() => openMedia(entry, streams)}
                    className="flex-1 min-w-0 flex items-center gap-3 text-left"
                  >
                    {entry.thumbnailDataUrl || /aryzap\.com|aryplus\.tv/i.test(entry.uri) ? (
                      <img
                        src={entry.thumbnailDataUrl || 'https://images.aryplus.tv/images/fimage.webp'}
                        alt={entry.title}
                        loading="lazy"
                        referrerPolicy="no-referrer"
                        onError={(event) => {
                          event.currentTarget.style.display = 'none';
                        }}
                        className="w-16 h-11 rounded-xl bg-black/20 object-cover shrink-0"
                      />
                    ) : (
                      <div className="w-11 h-11 rounded-xl bg-[#0084FF]/15 text-[#0084FF] flex items-center justify-center shrink-0">
                        <Radio className="w-5 h-5" />
                      </div>
                    )}
                    <div className="min-w-0">
                      <p className="text-sm font-medium truncate">{entry.title}</p>
                      <p className="text-xs text-[var(--encodal-text-muted)] truncate">
                        {getFormatBadge(entry.title, entry.mimeType)} · {entry.uri}
                      </p>
                    </div>
                  </button>
                  <button
                    onClick={() => onSelectMore(entry)}
                    className="p-2 rounded-full hover:bg-black/5 dark:hover:bg-white/5 text-[var(--encodal-text-muted)]"
                  >
                    <MoreVertical className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
