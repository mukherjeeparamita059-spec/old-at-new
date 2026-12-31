import React from 'react';
import { EVENT_META } from '../types/arena';

export interface MiniStubProps {
  sectionId: string;
  row?: string;
  seatNumber?: number;
  onClick?: () => void;
  className?: string;
}

export const MiniStub: React.FC<MiniStubProps> = ({
  sectionId,
  row,
  seatNumber,
  onClick,
  className,
}) => {
  const hasRow = Boolean(row);
  const hasSeat = typeof seatNumber === 'number' && !Number.isNaN(seatNumber);

  const labelParts = [`Section ${sectionId}`];
  if (hasRow) labelParts.push(`Row ${row}`);
  if (hasSeat) labelParts.push(`Seat ${seatNumber}`);

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={!onClick}
      aria-label={`Ticket stub: ${labelParts.join(', ')}`}
      className={[
        'group fixed bottom-4 right-4 z-30 flex items-stretch overflow-hidden rounded-[2px] border border-black/15 bg-[#f7f5f0] text-[#0b0e16] shadow-[0_14px_34px_rgba(0,0,0,0.55)] transition-transform duration-200 sm:bottom-6 sm:right-6',
        onClick
          ? 'cursor-pointer hover:-translate-y-0.5 hover:shadow-[0_18px_38px_rgba(11,75,255,0.28)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1964ff]'
          : 'cursor-default',
        className ?? '',
      ]
        .filter(Boolean)
        .join(' ')}
    >
      {/* Subtle paper grain sheen */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-b from-white/70 via-transparent to-black/[0.04]"
      />

      {/* Left vertical barcode strip */}
      <div className="relative flex w-5 shrink-0 items-center justify-center border-r border-dashed border-black/20 bg-[#efece3] px-1 py-2">
        <div className="barcode-vertical h-full w-2.5 opacity-90" />
      </div>

      {/* Section / Row / Seat readout cells */}
      <div className="relative flex items-stretch divide-x divide-black/15">
        <div className="flex flex-col justify-center px-3 py-2 text-left">
          <span className="font-mono text-[8px] leading-none tracking-[0.16em] text-black/45">
            SEC
          </span>
          <span className="font-display text-2xl leading-none tracking-tight text-[#0b0e16] sm:text-[26px]">
            {sectionId}
          </span>
        </div>

        {hasRow && (
          <div className="flex flex-col justify-center px-2.5 py-2 text-left">
            <span className="font-mono text-[8px] leading-none tracking-[0.16em] text-black/45">
              ROW
            </span>
            <span className="font-display text-2xl leading-none tracking-tight text-[#0b0e16] sm:text-[26px]">
              {row}
            </span>
          </div>
        )}

        {hasSeat && (
          <div className="flex flex-col justify-center px-2.5 py-2 text-left">
            <span className="font-mono text-[8px] leading-none tracking-[0.16em] text-black/45">
              SEAT
            </span>
            <span className="font-display text-2xl leading-none tracking-tight text-[#0b4bff] sm:text-[26px]">
              {seatNumber}
            </span>
          </div>
        )}
      </div>

      {/* Tiny electric-blue edge tag */}
      <div className="relative flex w-5 shrink-0 flex-col items-center justify-center bg-[#0b4bff] px-0.5 text-white">
        <span
          className="font-mono text-[7px] font-bold tracking-[0.2em] text-white/95"
          style={{ writingMode: 'vertical-rl', transform: 'rotate(180deg)' }}
        >
          {EVENT_META.dateShort}
        </span>
      </div>

      {/* Punch notches top & bottom on barcode seam */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -top-1.5 left-[14px] h-3 w-3 rounded-full bg-[#03050a]"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-1.5 left-[14px] h-3 w-3 rounded-full bg-[#03050a]"
      />
    </button>
  );
};

export default MiniStub;
