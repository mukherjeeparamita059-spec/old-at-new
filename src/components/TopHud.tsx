import React from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import { AppStage, EVENT_META } from '../types/arena';

export interface TopHudProps {
  soundEnabled: boolean;
  onToggleSound: () => void;
  onBrandClick?: () => void;
  stage?: AppStage;
}

export const TopHud: React.FC<TopHudProps> = ({
  soundEnabled,
  onToggleSound,
  onBrandClick,
  stage,
}) => {
  const isCheckout = stage === 'checkout';

  return (
    <header
      className="pointer-events-none fixed inset-x-0 top-0 z-40 flex items-center justify-between px-4 py-4 sm:px-7 sm:py-5"
      aria-label="Event navigation"
    >
      {/* Top gradient scrim for readability against both space and bright arena highlights */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-[#03050a]/75 via-[#03050a]/30 to-transparent"
      />

      {/* Left: Brand icon + PARQUET wordmark */}
      <button
        type="button"
        onClick={onBrandClick}
        disabled={!onBrandClick}
        className={`pointer-events-auto relative z-10 flex items-center gap-2.5 rounded-sm px-1.5 py-1 transition-opacity ${
          onBrandClick
            ? 'cursor-pointer hover:opacity-85 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1964ff]'
            : 'cursor-default'
        }`}
        aria-label={onBrandClick ? `${EVENT_META.brand} — Return to arena overview` : EVENT_META.brand}
      >
        <svg
          width="26"
          height="26"
          viewBox="0 0 32 32"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
          className="shrink-0 drop-shadow-[0_0_8px_rgba(25,100,255,0.45)]"
        >
          <circle cx="16" cy="16" r="14" fill="#0b4bff" stroke="#ffffff" strokeWidth="1.8" />
          <path
            d="M2 16H30"
            stroke="#ffffff"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
          <path
            d="M16 2V30"
            stroke="#ffffff"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
          <path
            d="M6.2 6.8C10.5 11.2 10.5 20.8 6.2 25.2"
            stroke="#ffffff"
            strokeWidth="1.4"
            strokeLinecap="round"
          />
          <path
            d="M25.8 6.8C21.5 11.2 21.5 20.8 25.8 25.2"
            stroke="#ffffff"
            strokeWidth="1.4"
            strokeLinecap="round"
          />
        </svg>
        <span className="font-display text-lg tracking-[0.06em] text-white sm:text-xl">
          {EVENT_META.brand}
        </span>
      </button>

      {/* Right: Event metadata + Sound toggle */}
      <div className="pointer-events-auto relative z-10 flex items-center gap-3 sm:gap-5">
        <div
          className={`hidden items-center gap-2 font-mono text-[10px] tracking-[0.18em] uppercase sm:flex ${
            isCheckout ? 'text-white/85' : 'text-white/75'
          }`}
        >
          <span>{EVENT_META.title}</span>
          <span aria-hidden="true" className="text-white/35">
            ·
          </span>
          <span>{EVENT_META.date}</span>
          <span aria-hidden="true" className="text-white/35">
            ·
          </span>
          <span>{EVENT_META.time}</span>
        </div>

        <button
          type="button"
          onClick={onToggleSound}
          aria-pressed={soundEnabled}
          aria-label={soundEnabled ? 'Mute sound' : 'Enable sound'}
          className="flex items-center gap-1.5 rounded-sm border border-white/25 bg-[#060c1f]/70 px-2.5 py-1.5 font-mono text-[10px] font-bold tracking-[0.14em] text-white backdrop-blur-md transition-colors hover:border-[#1964ff] hover:bg-[#0b4bff]/35 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1964ff]"
        >
          {soundEnabled ? (
            <Volume2 className="h-3.5 w-3.5 text-[#5aa0ff]" aria-hidden="true" />
          ) : (
            <VolumeX className="h-3.5 w-3.5 text-white/60" aria-hidden="true" />
          )}
          <span>{soundEnabled ? 'SOUND ON' : 'SOUND OFF'}</span>
        </button>
      </div>
    </header>
  );
};

export default TopHud;
