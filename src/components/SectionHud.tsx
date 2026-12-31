import React, { useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Compass,
  Grid3X3,
  Ruler,
  X,
  ArrowRight,
  Loader2,
} from 'lucide-react';
import { formatINR, type SeatRecord, type SectionInfo } from '../types/arena';
import { ARENA_ROWS, SEATS_PER_ROW } from '../lib/arenaGeometry';

export interface SectionHudProps {
  section: SectionInfo;
  sections: SectionInfo[];
  seats: SeatRecord[];
  hoveredSeat: SeatRecord | null;
  selectedSeat: SeatRecord | null;
  loadingSeats?: boolean;
  sectionZoom?: number;
  onSectionZoomChange?: (zoom: number) => void;
  onBackToArena: () => void;
  onStepSection: (direction: -1 | 1) => void;
  onSelectSection?: (sectionId: string) => void;
  onSeatHover: (seat: SeatRecord | null) => void;
  onSeatClick: (seat: SeatRecord) => void;
}

export const SectionHud: React.FC<SectionHudProps> = ({
  section,
  sections,
  seats,
  hoveredSeat,
  selectedSeat,
  loadingSeats = false,
  sectionZoom = 1,
  onSectionZoomChange,
  onBackToArena,
  onStepSection,
  onSeatHover,
  onSeatClick,
}) => {
  const [mapOpen, setMapOpen] = useState(false);

  const activeSeat = hoveredSeat ?? selectedSeat;

  // Group seats by row A-J x 1-16 for the 2D precision seat map
  const seatMatrix = useMemo(() => {
    const map = new Map<string, SeatRecord>();
    for (const s of seats) {
      map.set(`${s.row}-${s.seatNumber}`, s);
    }
    return map;
  }, [seats]);

  const rows = section.rows?.length ? section.rows : ARENA_ROWS;
  const seatsPerRow = section.seatsPerRow || SEATS_PER_ROW;
  const displayIndex = section.index || Math.max(1, sections.findIndex((s) => s.id === section.id) + 1);

  return (
    <div className="pointer-events-none fixed inset-0 z-20 overflow-hidden select-none">
      {/* Subtle left scrim for crisp condensed typography */}
      <div className="pointer-events-none absolute inset-y-0 left-0 w-full max-w-[460px] bg-gradient-to-r from-[#03050a]/78 via-[#03050a]/42 to-transparent" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-[#03050a]/65 to-transparent" />

      {/* Architectural white wireframe HUD corner brackets framing center viewport (ref: f7d55s.jpg) */}
      <div className="pointer-events-none absolute top-[72px] bottom-5 left-4 right-4 sm:top-[76px] sm:bottom-6 sm:left-6 sm:right-6 md:left-8 md:right-8">
        {/* Top-left bracket */}
        <div className="hud-bracket absolute left-0 top-0 h-7 w-7 sm:h-10 sm:w-10 border-l-2 border-t-2" />
        {/* Top-right bracket */}
        <div className="hud-bracket absolute right-0 top-0 h-7 w-7 sm:h-10 sm:w-10 border-r-2 border-t-2" />
        {/* Bottom-left bracket */}
        <div className="hud-bracket absolute bottom-0 left-0 h-7 w-7 sm:h-10 sm:w-10 border-b-2 border-l-2" />
        {/* Bottom-right bracket */}
        <div className="hud-bracket absolute bottom-0 right-0 h-7 w-7 sm:h-10 sm:w-10 border-b-2 border-r-2" />

        {/* Subtle center tick marks */}
        <div className="hidden md:block absolute left-1/2 top-0 -translate-x-1/2 h-2 w-px bg-white/45" />
        <div className="hidden md:block absolute left-1/2 bottom-0 -translate-x-1/2 h-2 w-px bg-white/45" />
        <div className="hidden md:block absolute left-0 top-1/2 -translate-y-1/2 h-px w-2 bg-white/45" />
        <div className="hidden md:block absolute right-0 top-1/2 -translate-y-1/2 h-px w-2 bg-white/45" />
      </div>

      {/* Main HUD content */}
      <div className="relative z-10 flex h-full w-full flex-col justify-between px-6 pb-6 pt-[86px] sm:px-10 sm:pb-8 sm:pt-[94px] md:px-12 md:pb-9">
        {/* Top row */}
        <div className="flex items-start justify-between gap-4">
          {/* Left overlay */}
          <motion.div
            key={section.id}
            initial={{ opacity: 0, x: -16 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
            className="pointer-events-auto max-w-[340px] sm:max-w-[380px]"
          >
            <button
              type="button"
              onClick={onBackToArena}
              className="group mb-4 inline-flex items-center gap-2 rounded-md border border-white/20 bg-[#060c1f]/75 px-3 py-1.5 font-mono text-[11px] uppercase tracking-[0.18em] text-white/90 backdrop-blur-md transition-all hover:border-white/50 hover:bg-[#0b4bff]/30 hover:text-white active:scale-95"
            >
              <ArrowLeft className="h-3.5 w-3.5 transition-transform group-hover:-translate-x-0.5" />
              <span>WHOLE ARENA</span>
            </button>

            <h1 className="font-display text-5xl sm:text-6xl md:text-[72px] uppercase leading-[0.86] tracking-[0.015em] text-white drop-shadow-[0_6px_26px_rgba(0,0,0,0.82)]">
              SECTION {section.id}
            </h1>

            <p className="mt-3 text-xs sm:text-sm leading-relaxed text-slate-100/90 drop-shadow-[0_2px_10px_rgba(0,0,0,0.9)]">
              {section.tierLabel}. {section.availableCount} seats left. From {formatINR(section.priceFrom)}.{' '}
              <span className="text-blue-200/95">
                Point at a seat to open it, click to sit down.
              </span>
            </p>

            {/* Distance & viewing angle badges */}
            <div className="mt-3.5 flex flex-wrap items-center gap-2">
              <div className="inline-flex items-center gap-1.5 rounded border border-white/20 bg-[#060c1f]/80 px-2.5 py-1 font-mono text-[11px] font-bold text-white backdrop-blur-md">
                <Ruler className="h-3 w-3 text-[#5b92ff]" />
                <span>{section.distanceMeters}m</span>
              </div>
              <div className="inline-flex items-center gap-1.5 rounded border border-white/20 bg-[#060c1f]/80 px-2.5 py-1 font-mono text-[11px] font-bold text-white backdrop-blur-md">
                <Compass className="h-3 w-3 text-[#5b92ff]" />
                <span>{section.viewingAngleDeg}°</span>
              </div>
              <div className="inline-flex items-center gap-1.5 rounded border border-white/15 bg-[#060c1f]/70 px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.14em] text-slate-300 backdrop-blur-md">
                <span>GATE {section.gate}</span>
              </div>
            </div>

            {/* Crisp section stepper + Zoom Out / Full / Zoom In controls */}
            <div className="mt-5 flex flex-wrap items-center gap-2">
              <div className="inline-flex items-center overflow-hidden rounded-lg border border-white/25 bg-[#060c1f]/85 shadow-[0_8px_28px_rgba(0,0,0,0.6)] backdrop-blur-md">
                <button
                  type="button"
                  onClick={() => onStepSection(-1)}
                  aria-label="Previous section"
                  className="flex h-10 w-10 items-center justify-center border-r border-white/15 text-white/85 transition-colors hover:bg-[#0b4bff] hover:text-white active:bg-[#0e3ec7]"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>

                <div className="flex items-center gap-2.5 px-4 font-mono text-xs sm:text-sm tracking-[0.12em]">
                  <span className="text-slate-400">{displayIndex}</span>
                  <span className="text-white/30">|</span>
                  <span className="font-bold text-white">{section.id}</span>
                </div>

                <button
                  type="button"
                  onClick={() => onStepSection(1)}
                  aria-label="Next section"
                  className="flex h-10 w-10 items-center justify-center border-l border-white/15 text-white/85 transition-colors hover:bg-[#0b4bff] hover:text-white active:bg-[#0e3ec7]"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>

              {onSectionZoomChange && (
                <div className="inline-flex items-center overflow-hidden rounded-lg border border-white/25 bg-[#060c1f]/85 shadow-[0_8px_28px_rgba(0,0,0,0.6)] backdrop-blur-md">
                  <button
                    type="button"
                    onClick={() => onSectionZoomChange(Math.min(1.65, Math.round((sectionZoom + 0.22) * 100) / 100))}
                    aria-label="Zoom out section view"
                    title="Zoom out to see all lower seats"
                    className="flex h-10 items-center justify-center border-r border-white/15 px-3 font-mono text-xs font-bold text-white transition-colors hover:bg-[#0b4bff]"
                  >
                    −
                  </button>
                  <button
                    type="button"
                    onClick={() => onSectionZoomChange(sectionZoom > 1.25 ? 1 : 1.48)}
                    aria-label="Toggle full section zoom"
                    className="flex h-10 items-center justify-center px-2.5 font-mono text-[10px] font-bold uppercase tracking-[0.1em] text-blue-200 transition-colors hover:bg-[#0b4bff] hover:text-white"
                  >
                    {sectionZoom > 1.25 ? 'ZOOM IN' : 'ZOOM OUT'}
                  </button>
                  <button
                    type="button"
                    onClick={() => onSectionZoomChange(Math.max(0.75, Math.round((sectionZoom - 0.22) * 100) / 100))}
                    aria-label="Zoom in section view"
                    title="Zoom in closer"
                    className="flex h-10 items-center justify-center border-l border-white/15 px-3 font-mono text-xs font-bold text-white transition-colors hover:bg-[#0b4bff]"
                  >
                    +
                  </button>
                </div>
              )}
            </div>
          </motion.div>

          {/* Top-right Seat Map toggle button */}
          <div className="pointer-events-auto flex flex-col items-end gap-3">
            <button
              type="button"
              onClick={() => setMapOpen((prev) => !prev)}
              className={[
                'inline-flex items-center gap-2 rounded-lg border px-3.5 py-2 font-mono text-[11px] uppercase tracking-[0.18em] backdrop-blur-md transition-all active:scale-95',
                mapOpen
                  ? 'border-[#6da0ff] bg-[#0b4bff] text-white shadow-[0_0_20px_rgba(11,75,255,0.55)]'
                  : 'border-white/25 bg-[#060c1f]/82 text-white hover:border-[#3b7bff] hover:bg-[#0b4bff]/25',
              ].join(' ')}
            >
              {mapOpen ? <X className="h-3.5 w-3.5" /> : <Grid3X3 className="h-3.5 w-3.5" />}
              <span>SEAT MAP</span>
            </button>

            {/* Collapsible 2D Precision Seat Map drawer */}
            <AnimatePresence>
              {mapOpen && (
                <motion.div
                  initial={{ opacity: 0, y: -10, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -8, scale: 0.96 }}
                  transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                  className="relative w-[290px] sm:w-[348px] rounded-xl border border-white/20 bg-[#050b1c]/92 p-3 sm:p-3.5 shadow-[0_18px_50px_rgba(0,0,0,0.8)] backdrop-blur-xl"
                >
                  <div className="mb-2 flex items-center justify-between">
                    <span className="font-condensed text-xs font-bold uppercase tracking-[0.18em] text-white">
                      SEC {section.id} · ROWS A–J
                    </span>
                    <span className="font-mono text-[10px] text-blue-300">
                      {section.availableCount} OPEN
                    </span>
                  </div>

                  {/* One-tap smart seat pickers */}
                  <div className="mb-2 flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        const front = seats.find((s) => s.status === 'available' && s.rowIndex <= 2);
                        const fallback = seats.find((s) => s.status === 'available');
                        if (front || fallback) onSeatClick((front ?? fallback)!);
                      }}
                      className="flex-1 rounded border border-[#38bdf8]/40 bg-[#0b4bff]/25 px-2 py-1 font-mono text-[9px] font-bold uppercase tracking-[0.1em] text-sky-200 transition hover:bg-[#0b4bff] hover:text-white"
                    >
                      Closest
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const best = [...seats]
                          .filter((s) => s.status === 'available')
                          .sort((a, b) => a.price - b.price)[0];
                        if (best) onSeatClick(best);
                      }}
                      className="flex-1 rounded border border-emerald-400/35 bg-emerald-500/15 px-2 py-1 font-mono text-[9px] font-bold uppercase tracking-[0.1em] text-emerald-200 transition hover:bg-emerald-500 hover:text-white"
                    >
                      Best Value
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const h5 = seats.find((s) => s.row === 'H' && s.seatNumber === 5 && s.status === 'available');
                        const mid = seats.find((s) => s.status === 'available' && s.rowIndex >= 4 && s.seatNumber >= 6 && s.seatNumber <= 10);
                        if (h5 || mid) onSeatClick((h5 ?? mid)!);
                      }}
                      className="flex-1 rounded border border-white/25 bg-white/10 px-2 py-1 font-mono text-[9px] font-bold uppercase tracking-[0.1em] text-white transition hover:bg-white hover:text-[#060c1f]"
                    >
                      Prime View
                    </button>
                  </div>

                  {/* Court direction indicator */}
                  <div className="mb-2.5 flex items-center justify-center rounded border border-[#1964ff]/45 bg-[#0b4bff]/20 py-1 font-mono text-[9px] uppercase tracking-[0.28em] text-blue-200">
                    ▲ COURT SIDE (FRONT) ▲
                  </div>

                  <div className="relative">
                    {loadingSeats && (
                      <div className="absolute inset-0 z-10 flex items-center justify-center rounded bg-[#050b1c]/75 backdrop-blur-xs">
                        <Loader2 className="h-5 w-5 animate-spin text-[#3b7bff]" />
                      </div>
                    )}

                    <div className="flex flex-col gap-1.5">
                      {rows.map((rowLabel, rIdx) => (
                        <div key={rowLabel} className="flex items-center gap-1">
                          <span className="w-4 shrink-0 text-center font-mono text-[10px] font-bold text-slate-400">
                            {rowLabel}
                          </span>

                          <div
                            className="grid flex-1 gap-[2px]"
                            style={{ gridTemplateColumns: `repeat(${seatsPerRow}, minmax(0, 1fr))` }}
                          >
                            {Array.from({ length: seatsPerRow }, (_, idx) => {
                              const seatNum = idx + 1;
                              const seat = seatMatrix.get(`${rowLabel}-${seatNum}`);
                              const isReserved = !seat || seat.status === 'reserved';
                              const isHovered = hoveredSeat?.id === seat?.id;
                              const isSelected = selectedSeat?.id === seat?.id;
                              const isVip = rIdx <= 2;
                              const isMid = rIdx >= 3 && rIdx <= 6;

                              const fill = isReserved
                                ? '#1e293b'
                                : isSelected
                                  ? '#22d3ee'
                                  : isHovered
                                    ? '#ffffff'
                                    : isVip
                                      ? '#38bdf8'
                                      : isMid
                                        ? '#1d6bff'
                                        : '#0b4bff';

                              const stroke = isReserved
                                ? '#475569'
                                : isSelected || isHovered
                                  ? '#ffffff'
                                  : isVip
                                    ? '#bae6fd'
                                    : '#60a5fa';

                              return (
                                <button
                                  key={seatNum}
                                  type="button"
                                  disabled={isReserved}
                                  onMouseEnter={() => seat && !isReserved && onSeatHover(seat)}
                                  onMouseLeave={() => onSeatHover(null)}
                                  onFocus={() => seat && !isReserved && onSeatHover(seat)}
                                  onBlur={() => onSeatHover(null)}
                                  onClick={() => seat && !isReserved && onSeatClick(seat)}
                                  aria-label={
                                    seat
                                      ? `Row ${seat.row} Seat ${seat.seatNumber} ${formatINR(seat.price)} ${seat.status}`
                                      : `Row ${rowLabel} Seat ${seatNum} unavailable`
                                  }
                                  title={
                                    seat
                                      ? `Row ${seat.row} · Seat ${seat.seatNumber} — ${
                                          seat.status === 'reserved' ? 'RESERVED' : formatINR(seat.price)
                                        }`
                                      : undefined
                                  }
                                  className={[
                                    'relative flex h-4 sm:h-[18px] w-full items-center justify-center transition-transform duration-100',
                                    isReserved
                                      ? 'cursor-not-allowed opacity-45'
                                      : isHovered || isSelected
                                        ? 'z-10 scale-125 drop-shadow-[0_0_6px_rgba(255,255,255,0.95)]'
                                        : 'cursor-pointer hover:z-10 hover:scale-125',
                                  ].join(' ')}
                                >
                                  {/* Miniature Stadium Armchair SVG Icon */}
                                  <svg viewBox="0 0 20 20" className="h-full w-full" aria-hidden="true">
                                    {/* Curved Backrest */}
                                    <path
                                      d="M4 4.5C4 3.1 5.1 2 6.5 2H13.5C14.9 2 16 3.1 16 4.5V11H4V4.5Z"
                                      fill={fill}
                                      stroke={stroke}
                                      strokeWidth="1.2"
                                    />
                                    {/* Left & Right Armrests */}
                                    <rect x="1.5" y="8" width="2.5" height="7" rx="1" fill={fill} stroke={stroke} strokeWidth="0.9" />
                                    <rect x="16" y="8" width="2.5" height="7" rx="1" fill={fill} stroke={stroke} strokeWidth="0.9" />
                                    {/* Seat Cushion Base */}
                                    <rect x="3.5" y="12" width="13" height="5" rx="1.2" fill={fill} stroke={stroke} strokeWidth="1.2" />
                                    {/* Subtle reserved X mark */}
                                    {isReserved && (
                                      <path d="M6.5 5L13.5 11M13.5 5L6.5 11" stroke="#64748b" strokeWidth="1.4" strokeLinecap="round" />
                                    )}
                                  </svg>
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Legend with matching chair icons */}
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-2 font-mono text-[9px] uppercase tracking-[0.12em] text-slate-300">
                    <div className="flex items-center gap-1">
                      <svg viewBox="0 0 20 20" className="h-3.5 w-3.5" aria-hidden="true">
                        <path d="M4 4.5C4 3.1 5.1 2 6.5 2H13.5C14.9 2 16 3.1 16 4.5V11H4V4.5Z" fill="#38bdf8" stroke="#bae6fd" strokeWidth="1.2" />
                        <rect x="3.5" y="12" width="13" height="5" rx="1.2" fill="#38bdf8" stroke="#bae6fd" strokeWidth="1.2" />
                      </svg>
                      <span>VIP</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <svg viewBox="0 0 20 20" className="h-3.5 w-3.5" aria-hidden="true">
                        <path d="M4 4.5C4 3.1 5.1 2 6.5 2H13.5C14.9 2 16 3.1 16 4.5V11H4V4.5Z" fill="#0b4bff" stroke="#60a5fa" strokeWidth="1.2" />
                        <rect x="3.5" y="12" width="13" height="5" rx="1.2" fill="#0b4bff" stroke="#60a5fa" strokeWidth="1.2" />
                      </svg>
                      <span>Open</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <svg viewBox="0 0 20 20" className="h-3.5 w-3.5" aria-hidden="true">
                        <path d="M4 4.5C4 3.1 5.1 2 6.5 2H13.5C14.9 2 16 3.1 16 4.5V11H4V4.5Z" fill="#22d3ee" stroke="#ffffff" strokeWidth="1.4" />
                        <rect x="3.5" y="12" width="13" height="5" rx="1.2" fill="#22d3ee" stroke="#ffffff" strokeWidth="1.4" />
                      </svg>
                      <span>Selected</span>
                    </div>
                    <div className="flex items-center gap-1 opacity-70">
                      <svg viewBox="0 0 20 20" className="h-3.5 w-3.5" aria-hidden="true">
                        <path d="M4 4.5C4 3.1 5.1 2 6.5 2H13.5C14.9 2 16 3.1 16 4.5V11H4V4.5Z" fill="#1e293b" stroke="#475569" strokeWidth="1.2" />
                        <rect x="3.5" y="12" width="13" height="5" rx="1.2" fill="#1e293b" stroke="#475569" strokeWidth="1.2" />
                        <path d="M6.5 5L13.5 11M13.5 5L6.5 11" stroke="#64748b" strokeWidth="1.4" strokeLinecap="round" />
                      </svg>
                      <span>Sold</span>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>

        {/* Bottom row: Live hovered / selected seat readout card */}
        <div className="flex items-end justify-between gap-4">
          <div className="hidden sm:block font-mono text-[10px] uppercase tracking-[0.22em] text-white/55">
            {section.description}
          </div>

          <AnimatePresence mode="wait">
            {activeSeat ? (
              <motion.div
                key={activeSeat.id}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 8 }}
                transition={{ duration: 0.18 }}
                className="pointer-events-auto ml-auto sm:mr-[168px] flex min-w-[260px] sm:min-w-[290px] flex-col gap-2.5 rounded-xl border border-white/25 bg-[#060c1f]/90 p-3.5 shadow-[0_14px_38px_rgba(0,0,0,0.75)] backdrop-blur-xl"
              >
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <div className="font-mono text-[10px] uppercase tracking-[0.2em] text-blue-300">
                      SECTION {activeSeat.sectionId}
                    </div>
                    <div className="font-display text-2xl sm:text-3xl uppercase leading-none tracking-[0.02em] text-white">
                      ROW {activeSeat.row} · SEAT {activeSeat.seatNumber}
                    </div>
                  </div>

                  <span
                    className={[
                      'rounded px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-[0.14em]',
                      activeSeat.status === 'available'
                        ? 'border border-emerald-400/50 bg-emerald-500/20 text-emerald-300'
                        : 'border border-red-400/40 bg-red-500/20 text-red-300',
                    ].join(' ')}
                  >
                    {activeSeat.status === 'available' ? 'AVAILABLE' : 'RESERVED'}
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-2 border-t border-white/10 pt-2 font-mono text-[11px]">
                  <div>
                    <div className="text-[9px] uppercase tracking-[0.16em] text-slate-400">Price</div>
                    <div className="font-bold text-white">{formatINR(activeSeat.price)}</div>
                  </div>
                  <div>
                    <div className="text-[9px] uppercase tracking-[0.16em] text-slate-400">Distance</div>
                    <div className="font-bold text-white">{activeSeat.distanceMeters}m</div>
                  </div>
                  <div>
                    <div className="text-[9px] uppercase tracking-[0.16em] text-slate-400">Elevation</div>
                    <div className="font-bold text-white">{activeSeat.elevationMeters}m</div>
                  </div>
                </div>

                {activeSeat.status === 'available' && (
                  <button
                    type="button"
                    onClick={() => onSeatClick(activeSeat)}
                    className="mt-0.5 flex w-full items-center justify-center gap-2 rounded-lg bg-[#0b4bff] px-3 py-2 font-condensed text-sm font-bold uppercase tracking-[0.14em] text-white transition-all hover:bg-[#1964ff] hover:shadow-[0_0_18px_rgba(11,75,255,0.65)] active:scale-[0.98]"
                  >
                    <span>SIT IN THIS SEAT</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                )}
              </motion.div>
            ) : (
              <motion.div
                key="empty-readout"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="pointer-events-auto ml-auto sm:mr-[168px] rounded-lg border border-white/15 bg-[#060c1f]/75 px-3.5 py-2.5 backdrop-blur-md"
              >
                <div className="font-mono text-[10px] uppercase tracking-[0.2em] text-blue-300">
                  INSPECT SEAT
                </div>
                <div className="mt-0.5 text-xs text-slate-300">
                  Hover a seat in 3D or open <span className="font-semibold text-white">SEAT MAP</span>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
};

export default SectionHud;
