import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowLeft, ArrowRight, Play, RotateCcw } from 'lucide-react';
import { formatINR, type SeatRecord, type SectionInfo } from '../types/arena';

export interface SeatPovHudProps {
  section: SectionInfo;
  seat: SeatRecord;
  distanceMeters: number;
  elevationMeters: number;
  slamDunkActive: boolean;
  onBackToSection: () => void;
  onToggleSlamDunk: () => void;
  onProceedToCheckout: () => void;
}

export const SeatPovHud: React.FC<SeatPovHudProps> = ({
  section,
  seat,
  distanceMeters,
  elevationMeters,
  slamDunkActive,
  onBackToSection,
  onToggleSlamDunk,
  onProceedToCheckout,
}) => {
  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between px-5 pb-6 pt-[80px] sm:px-7 sm:pb-7 sm:pt-[86px] select-none">
      {/* Subtle cinematic scrims so white broadcast typography pops over bright court */}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-44 bg-gradient-to-b from-[#03050a]/72 via-[#03050a]/28 to-transparent" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-56 bg-gradient-to-t from-[#03050a]/88 via-[#03050a]/40 to-transparent" />

      {/* Top Row: Seat info & Live badge */}
      <div className="relative z-10 flex items-start justify-between gap-4">
        <motion.div
          initial={{ opacity: 0, x: -16 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
          className="pointer-events-auto max-w-[340px] sm:max-w-md"
        >
          <button
            type="button"
            onClick={onBackToSection}
            className="group mb-4 inline-flex items-center gap-2 rounded-md border border-white/25 bg-[#060c1f]/75 px-3 py-1.5 font-mono text-[11px] uppercase tracking-[0.18em] text-white/95 backdrop-blur-md transition-all hover:border-white/55 hover:bg-[#0b4bff]/30 active:scale-95"
          >
            <ArrowLeft className="h-3.5 w-3.5 transition-transform group-hover:-translate-x-0.5" />
            <span>SECTION {section.id}</span>
          </button>

          <h1 className="font-display text-5xl sm:text-6xl md:text-[72px] uppercase leading-[0.86] tracking-[0.015em] text-white drop-shadow-[0_6px_26px_rgba(0,0,0,0.85)]">
            <span className="block">ROW {seat.row}</span>
            <span className="block text-blue-100">SEAT {seat.seatNumber}</span>
          </h1>

          <p className="mt-3 text-xs sm:text-sm leading-relaxed text-slate-100/90 drop-shadow-[0_2px_12px_rgba(0,0,0,0.92)]">
            {distanceMeters} metres from the court, {elevationMeters} metres up. Drag to look around, scroll to lean in.
          </p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.1 }}
          className="hidden sm:flex items-center gap-2.5 rounded-lg border border-white/20 bg-[#060c1f]/80 px-3.5 py-2 backdrop-blur-md"
        >
          <span className="relative flex h-2 w-2">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-red-500 opacity-75" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-[#e5252f]" />
          </span>
          <span className="font-mono text-[11px] font-bold uppercase tracking-[0.18em] text-white">
            LIVE POV
          </span>
          <span className="h-3 w-px bg-white/20" />
          <span className="font-mono text-[11px] text-blue-200">
            SEC {section.id} · GATE {section.gate}
          </span>
        </motion.div>
      </div>

      {/* Bottom Row: Broadcast Slam Dunk Lower-Third (left) & Action Bar (right) */}
      <div className="relative z-10 flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
        {/* Broadcast Slam Dunk graphic (ref: jpoqq5.jpg) */}
        <div className="min-h-[120px] sm:min-h-[150px] flex items-end">
          <AnimatePresence>
            {slamDunkActive && (
              <motion.div
                key="slam-dunk-broadcast"
                initial={{ opacity: 0, x: -34, skewX: -4 }}
                animate={{ opacity: 1, x: 0, skewX: 0 }}
                exit={{ opacity: 0, x: -24 }}
                transition={{ duration: 0.38, ease: [0.16, 1, 0.3, 1] }}
                className="flex flex-col items-start"
              >
                {/* Giant bold white SLAM DUNK */}
                <div className="font-display text-5xl sm:text-7xl md:text-[84px] italic uppercase leading-[0.82] tracking-[0.01em] text-white drop-shadow-[0_8px_32px_rgba(0,0,0,0.9)]">
                  SLAM DUNK
                </div>

                {/* Bright red strip badge */}
                <div className="mt-2 inline-flex items-center gap-2 bg-[#e5252f] px-3.5 py-1 shadow-[0_6px_22px_rgba(229,37,47,0.55)]">
                  <span className="h-1.5 w-1.5 rounded-full bg-white" />
                  <span className="font-condensed text-xs sm:text-sm font-extrabold uppercase tracking-[0.2em] text-white">
                    NO. 23 THE FLIGHT
                  </span>
                </div>

                {/* Authentic sports scorebug: OLD 63 | NEW 58 | Q4 7:31 | 24 */}
                <div className="mt-2.5 flex items-stretch overflow-hidden rounded border border-white/25 bg-[#050b1c]/95 shadow-[0_10px_30px_rgba(0,0,0,0.85)] backdrop-blur-md">
                  {/* OLD */}
                  <div className="flex items-center gap-2 border-r border-white/15 px-3 py-1.5">
                    <span className="h-4 w-1 rounded-sm bg-[#e5252f]" />
                    <span className="font-condensed text-xs font-bold uppercase tracking-[0.12em] text-slate-300">
                      OLD
                    </span>
                    <span className="font-mono text-sm sm:text-base font-bold text-white">
                      63
                    </span>
                  </div>

                  {/* NEW */}
                  <div className="flex items-center gap-2 border-r border-white/15 px-3 py-1.5">
                    <span className="h-4 w-1 rounded-sm bg-[#0b4bff]" />
                    <span className="font-condensed text-xs font-bold uppercase tracking-[0.12em] text-blue-200">
                      NEW
                    </span>
                    <span className="font-mono text-sm sm:text-base font-bold text-white">
                      58
                    </span>
                  </div>

                  {/* Game Clock */}
                  <div className="flex items-center gap-1.5 border-r border-white/15 bg-white/[0.04] px-3 py-1.5 font-mono text-xs sm:text-sm font-bold text-white">
                    <span className="text-slate-400">Q4</span>
                    <span>7:31</span>
                  </div>

                  {/* Shot Clock */}
                  <div className="flex items-center justify-center bg-[#e5252f] px-2.5 py-1.5 font-mono text-xs sm:text-sm font-bold text-white">
                    24
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Action Bar */}
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, delay: 0.14, ease: [0.22, 1, 0.36, 1] }}
          className="pointer-events-auto sm:mr-[172px] flex flex-wrap items-center gap-3 sm:gap-3.5"
        >
          <button
            type="button"
            onClick={onToggleSlamDunk}
            className={[
              'inline-flex items-center gap-2 rounded-lg border px-4 py-3 font-condensed text-xs sm:text-sm font-bold uppercase tracking-[0.16em] backdrop-blur-md transition-all active:scale-95',
              slamDunkActive
                ? 'border-[#e5252f]/70 bg-[#e5252f]/20 text-white hover:bg-[#e5252f]/35'
                : 'border-white/25 bg-[#060c1f]/82 text-white hover:border-white/55 hover:bg-white/10',
            ].join(' ')}
          >
            {slamDunkActive ? (
              <RotateCcw className="h-4 w-4 text-[#ff6b72]" />
            ) : (
              <Play className="h-4 w-4 fill-white text-white" />
            )}
            <span>REPLAY DUNK</span>
          </button>

          <button
            type="button"
            onClick={onProceedToCheckout}
            className="group inline-flex items-center gap-2.5 rounded-lg border border-[#74a6ff] bg-[#0b4bff] px-5 sm:px-7 py-3 font-condensed text-sm sm:text-base font-extrabold uppercase tracking-[0.14em] text-white shadow-[0_0_28px_rgba(11,75,255,0.68)] transition-all duration-200 hover:bg-[#1964ff] hover:shadow-[0_0_38px_rgba(25,100,255,0.9)] active:scale-[0.98]"
          >
            <span>GET THIS TICKET · {formatINR(seat.price)}</span>
            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
          </button>
        </motion.div>
      </div>
    </div>
  );
};

export default SeatPovHud;
