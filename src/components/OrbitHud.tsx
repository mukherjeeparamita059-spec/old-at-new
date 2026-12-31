import React, { useEffect, useState } from 'react';
import { EVENT_META } from '../types/arena';

export interface OrbitHudProps {
  stage: 'orbit' | 'city';
  progress?: number;
  onSkipIntro?: () => void;
}

export const OrbitHud: React.FC<OrbitHudProps> = ({
  stage,
  progress,
  onSkipIntro,
}) => {
  // Internal fallback progress if parent doesn't stream frame-by-frame progress
  const [fallbackProgress, setFallbackProgress] = useState(0);

  useEffect(() => {
    if (typeof progress === 'number') return;
    let rafId = 0;
    const startTime = performance.now();
    const duration = stage === 'orbit' ? 3800 : 3200;

    const tick = (now: number) => {
      const t = Math.min(1, (now - startTime) / duration);
      setFallbackProgress(t);
      if (t < 1) {
        rafId = requestAnimationFrame(tick);
      }
    };

    setFallbackProgress(0);
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [stage, progress]);

  const clamped = Math.max(0, Math.min(1, typeof progress === 'number' ? progress : fallbackProgress));

  // Smoothly interpolate altitude readout:
  // orbit: 3,139 KM -> 42.0 KM (exponential-feel ease)
  // city: 42.0 KM -> 0.2 KM
  let altitudeKm: number;
  if (stage === 'orbit') {
    const eased = 1 - Math.pow(1 - clamped, 2.2);
    altitudeKm = 3139 + (42 - 3139) * eased;
  } else {
    const eased = 1 - Math.pow(1 - clamped, 1.8);
    altitudeKm = 42 + (0.2 - 42) * eased;
  }

  const formattedAltitude =
    altitudeKm >= 100
      ? Math.round(altitudeKm).toLocaleString('en-US')
      : altitudeKm.toFixed(1);

  return (
    <div
      className="pointer-events-none fixed inset-0 z-30 flex flex-col justify-between p-5 sm:p-8"
      aria-live="polite"
    >
      {/* Thin architectural crosshair L-brackets framing the viewport */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-4 sm:inset-7">
        <span className="hud-bracket absolute top-0 left-0 h-5 w-5 border-t border-l" />
        <span className="hud-bracket absolute top-0 right-0 h-5 w-5 border-t border-r" />
        <span className="hud-bracket absolute bottom-0 left-0 h-5 w-5 border-b border-l" />
        <span className="hud-bracket absolute bottom-0 right-0 h-5 w-5 border-b border-r" />
      </div>

      {/* Top spacer so TopHud has clean breathing room */}
      <div className="h-12" />

      {/* Right-side altitude telemetry */}
      <div className="ml-auto flex flex-col items-end pr-2 text-right sm:pr-4">
        <div className="mb-1 flex items-center gap-2 font-mono text-[10px] tracking-[0.26em] text-[#7ab3ff]">
          <span className="inline-block h-1.5 w-1.5 animate-pulse rounded-full bg-[#1964ff]" />
          <span>ALTITUDE</span>
        </div>

        <div className="flex items-baseline gap-2 tabular-nums">
          <span className="font-display text-[clamp(2.4rem,6vw,4.5rem)] leading-none tracking-[0.02em] text-white drop-shadow-[0_4px_24px_rgba(11,75,255,0.45)]">
            {formattedAltitude}
          </span>
          <span className="font-mono text-sm font-bold tracking-[0.18em] text-white/75 sm:text-base">
            KM
          </span>
        </div>

        {/* Thin progress bar */}
        <div className="mt-2 h-[1px] w-32 bg-white/20 sm:w-44">
          <div
            className="h-full bg-[#1964ff] transition-[width] duration-75"
            style={{ width: `${Math.round(clamped * 100)}%` }}
          />
        </div>

        <div className="mt-2 font-mono text-[9px] tracking-[0.2em] text-white/55">
          40.7505° N · 73.9934° W
        </div>
        <div className="mt-0.5 font-mono text-[8px] tracking-[0.22em] text-white/40 uppercase">
          {stage === 'orbit' ? 'ORBITAL APPROACH' : 'DOWNTOWN DESCENT'}
        </div>
      </div>

      {/* Bottom row: Title left, Skip Intro right */}
      <div className="flex items-end justify-between gap-4 pb-1 pl-1 pr-1 sm:pb-2 sm:pl-2 sm:pr-2">
        <div>
          <p className="font-mono text-[10px] tracking-[0.28em] text-white/70 sm:text-[11px]">
            {EVENT_META.tagline}
          </p>
          <h1 className="font-display text-[clamp(2.3rem,7.2vw,5.2rem)] leading-[0.9] tracking-[0.01em] text-white drop-shadow-[0_6px_28px_rgba(0,0,0,0.75)]">
            {EVENT_META.title}
          </h1>
        </div>

        {onSkipIntro && (
          <button
            type="button"
            onClick={onSkipIntro}
            className="pointer-events-auto shrink-0 rounded-sm border border-white/25 bg-[#060c1f]/75 px-3.5 py-2 font-mono text-[10px] font-bold tracking-[0.18em] text-white/90 backdrop-blur-md transition-colors hover:border-[#1964ff] hover:bg-[#0b4bff]/40 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1964ff]"
          >
            SKIP INTRO →
          </button>
        )}
      </div>
    </div>
  );
};

export default OrbitHud;
