import React from 'react';
import { MonitorX, ArrowRight } from 'lucide-react';
import { EVENT_META } from '../types/arena';

export interface WebGLFallbackProps {
  onContinue: () => void;
  message?: string;
}

export const WebGLFallback: React.FC<WebGLFallbackProps> = ({
  onContinue,
  message = 'Your browser or device could not initialize the 3D WebGL arena renderer.',
}) => {
  return (
    <div
      className="relative flex h-full w-full items-center justify-center overflow-hidden bg-[#03050a] px-5"
      role="alert"
    >
      {/* Subtle halftone blue backdrop */}
      <div
        aria-hidden="true"
        className="halftone-blue-glow pointer-events-none absolute top-[55%] left-1/2 h-[42vh] w-[90vw] max-w-[900px] -translate-x-1/2 opacity-65"
      />

      <div className="relative z-10 w-full max-w-md rounded-sm border border-white/15 bg-[#060c1f]/95 p-7 text-center shadow-[0_24px_64px_rgba(0,0,0,0.75)] backdrop-blur-md sm:p-9">
        <div className="mx-auto mb-5 flex h-12 w-12 items-center justify-center rounded-full border border-[#1964ff]/40 bg-[#0b4bff]/20">
          <MonitorX className="h-6 w-6 text-[#5aa0ff]" aria-hidden="true" />
        </div>

        <p className="font-mono text-[10px] tracking-[0.26em] text-[#7ab3ff]">
          {EVENT_META.brand} · {EVENT_META.title}
        </p>

        <h2 className="mt-2 font-display text-3xl tracking-[0.02em] text-white sm:text-4xl">
          3D VIEW UNAVAILABLE
        </h2>

        <p className="mt-3 text-sm leading-relaxed text-white/70">
          {message} You can still browse every section, pick your exact seat on the interactive 2D map, and complete your reservation.
        </p>

        <button
          type="button"
          onClick={onContinue}
          className="mt-7 inline-flex w-full items-center justify-center gap-2 rounded-sm bg-[#0b4bff] px-5 py-3 font-mono text-xs font-bold tracking-[0.18em] text-white transition-colors hover:bg-[#1964ff] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
        >
          <span>CONTINUE TO 2D SEAT SELECTION</span>
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </button>

        <p className="mt-4 font-mono text-[9px] tracking-[0.18em] text-white/40 uppercase">
          {EVENT_META.date} · {EVENT_META.time} · {EVENT_META.venue}
        </p>
      </div>
    </div>
  );
};

export default WebGLFallback;
