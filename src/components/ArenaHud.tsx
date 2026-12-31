import React from 'react';
import { motion } from 'framer-motion';
import { RotateCcw, Sparkles, Compass } from 'lucide-react';
import { formatINR, type SectionInfo } from '../types/arena';

export interface ArenaHudProps {
  sections: SectionInfo[];
  selectedSectionId: string;
  onSelectSection: (sectionId: string) => void;
  onResetCamera?: () => void;
  onBackToTicket?: () => void;
}

export const ArenaHud: React.FC<ArenaHudProps> = ({
  sections,
  selectedSectionId,
  onSelectSection,
  onResetCamera,
}) => {
  const activeSection = sections.find((s) => s.id === selectedSectionId);

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between px-5 pb-6 pt-[80px] sm:px-7 sm:pb-7 sm:pt-[86px] select-none">
      {/* Subtle edge scrims for guaranteed legibility over the bright 3D bowl */}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-52 bg-gradient-to-b from-[#03050a]/80 via-[#03050a]/35 to-transparent" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-44 bg-gradient-to-t from-[#03050a]/88 via-[#03050a]/45 to-transparent" />

      {/* Top row: Heading & camera reset */}
      <div className="relative z-10 flex items-start justify-between gap-4">
        <motion.div
          initial={{ opacity: 0, y: -14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
          className="max-w-md"
        >
          <div className="mb-1.5 flex items-center gap-2 font-mono text-[10px] sm:text-[11px] uppercase tracking-[0.26em] text-blue-300/90">
            <span className="inline-block h-1.5 w-1.5 rounded-full bg-[#1964ff] shadow-[0_0_8px_#1964ff]" />
            <span>LOWER BOWL · {sections.length || 12} SECTIONS</span>
          </div>

          <h1 className="font-display text-4xl sm:text-5xl md:text-6xl uppercase leading-[0.9] tracking-[0.02em] text-white drop-shadow-[0_6px_24px_rgba(0,0,0,0.75)]">
            PICK YOUR VIEW
          </h1>

          <p className="mt-2.5 text-xs sm:text-sm leading-relaxed text-slate-200/85 drop-shadow-[0_2px_10px_rgba(0,0,0,0.85)]">
            Drag to orbit, scroll to zoom. Click any lower-bowl section to inspect its seats.
          </p>

          {activeSection && (
            <div className="mt-3 inline-flex items-center gap-2.5 rounded-md border border-white/15 bg-[#060c1f]/75 px-3 py-1.5 backdrop-blur-md">
              <Compass className="h-3.5 w-3.5 text-[#5b92ff]" />
              <span className="font-condensed text-xs font-semibold uppercase tracking-[0.14em] text-white">
                {activeSection.label}
              </span>
              <span className="h-3 w-px bg-white/20" />
              <span className="font-mono text-[11px] text-blue-200">
                {activeSection.availableCount} left · From {formatINR(activeSection.priceFrom)}
              </span>
            </div>
          )}
        </motion.div>

        {onResetCamera && (
          <motion.button
            initial={{ opacity: 0, scale: 0.92 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.4, delay: 0.15 }}
            type="button"
            onClick={onResetCamera}
            title="Reset camera view"
            aria-label="Reset camera view"
            className="pointer-events-auto group flex h-10 w-10 sm:h-11 sm:w-11 shrink-0 items-center justify-center rounded-lg border border-white/20 bg-[#060c1f]/80 text-white/90 backdrop-blur-md transition-all duration-200 hover:border-[#3b7bff] hover:bg-[#0b4bff]/25 hover:text-white hover:shadow-[0_0_18px_rgba(11,75,255,0.45)] active:scale-95"
          >
            <RotateCcw className="h-4 w-4 transition-transform duration-300 group-hover:-rotate-45" />
          </motion.button>
        )}
      </div>

      {/* Bottom centered sleek horizontal section selector bar (101 - 112) */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.55, delay: 0.12, ease: [0.22, 1, 0.36, 1] }}
        className="relative z-10 flex w-full justify-center"
      >
        <div
          className="pointer-events-auto max-w-full overflow-x-auto rounded-xl border border-white/15 bg-[#060c1f]/85 p-1.5 shadow-[0_14px_42px_rgba(0,0,0,0.72)] backdrop-blur-xl"
          role="tablist"
          aria-label="Lower bowl sections"
        >
          <div className="flex items-center gap-1 min-w-max">
            {sections.map((section) => {
              const isActive = section.id === selectedSectionId;
              const isFeatured = section.id === '111';

              return (
                <button
                  key={section.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => onSelectSection(section.id)}
                  className={[
                    'relative flex flex-col items-center justify-center rounded-lg border px-2.5 py-2 sm:px-3.5 sm:py-2 min-w-[54px] sm:min-w-[64px] transition-all duration-200 active:scale-95',
                    isActive
                      ? 'border-[#6da0ff] bg-[#0b4bff] text-white shadow-[0_0_22px_rgba(11,75,255,0.65)]'
                      : 'border-white/10 bg-white/[0.03] text-slate-200 hover:border-white/30 hover:bg-white/[0.09] hover:text-white',
                  ].join(' ')}
                >
                  {isFeatured && (
                    <span
                      title="Featured sideline view"
                      className={[
                        'absolute -top-1.5 right-1 flex items-center gap-0.5 rounded-full px-1 py-[1px] font-mono text-[8px] font-bold uppercase tracking-wider leading-none',
                        isActive
                          ? 'bg-white text-[#0b4bff]'
                          : 'bg-[#0b4bff] text-white shadow-[0_0_8px_rgba(11,75,255,0.8)]',
                      ].join(' ')}
                    >
                      <Sparkles className="h-2 w-2" />
                    </span>
                  )}

                  <span className="font-condensed text-sm sm:text-base font-extrabold leading-none tracking-[0.06em]">
                    {section.id}
                  </span>
                  <span
                    className={[
                      'mt-1 font-mono text-[10px] leading-none tracking-tight',
                      isActive ? 'text-blue-100 font-bold' : 'text-slate-400',
                    ].join(' ')}
                  >
                    {formatINR(section.priceFrom)}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </motion.div>
    </div>
  );
};

export default ArenaHud;
