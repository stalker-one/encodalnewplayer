import React, { useEffect, useState } from 'react';

export const StartupSplashOverlay: React.FC<{ onDone: () => void }> = ({ onDone }) => {
  const [fading, setFading] = useState(false);

  useEffect(() => {
    const fadeTimer = window.setTimeout(() => setFading(true), 900);
    const doneTimer = window.setTimeout(() => onDone(), 1250);
    return () => {
      window.clearTimeout(fadeTimer);
      window.clearTimeout(doneTimer);
    };
  }, [onDone]);

  return (
    <div
      className={`fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#090B0E] transition-opacity duration-350 ${
        fading ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      <div className="relative flex items-center justify-center">
        <div
          className="absolute w-52 h-52 rounded-full blur-2xl opacity-60"
          style={{
            background: 'radial-gradient(circle, rgba(0,132,255,0.42) 0%, rgba(0,81,255,0.08) 55%, transparent 75%)',
          }}
        />
        <div className="relative w-28 h-28 flex items-center justify-center">
          <svg className="absolute inset-0 w-full h-full -rotate-90 animate-spin" style={{ animationDuration: '1.6s' }} viewBox="0 0 112 112">
            <defs>
              <linearGradient id="encodalSweep" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#0084FF" stopOpacity="1" />
                <stop offset="65%" stopColor="#0051FF" stopOpacity="0.45" />
                <stop offset="100%" stopColor="#0051FF" stopOpacity="0" />
              </linearGradient>
            </defs>
            <circle
              cx="56"
              cy="56"
              r="52"
              fill="none"
              stroke="url(#encodalSweep)"
              strokeWidth="3.2"
              strokeLinecap="round"
              strokeDasharray="240 100"
            />
          </svg>
          <img
            src="/assets/encodal/encodal_play_icon_1796204861732.jpg"
            alt="Encodal Player"
            className="w-22 h-22 rounded-2xl object-cover shadow-2xl border border-white/10"
          />
        </div>
      </div>

      <h1 className="mt-7 font-display text-xl font-bold tracking-[0.22em] text-[#F8FAFC]">
        ENCODAL PLAYER
      </h1>
      <p className="mt-1.5 font-mono-label text-xs tracking-wider text-[#94A3B8]">
        HD Hardware Media Hub
      </p>
    </div>
  );
};
