import React, { useCallback, useEffect, useRef, useState } from 'react';
import { EVENT_META } from '../types/arena';

export interface TicketIntroProps {
  onTear: () => void;
  onHoverStub?: () => void;
  soundEnabled?: boolean;
}

const SPARKS = [
  { top: '6%', left: '-2px', size: 3, delay: '0s', duration: '1.1s', dx: '-10px', dy: '-14px' },
  { top: '16%', left: '2px', size: 4, delay: '0.25s', duration: '0.95s', dx: '12px', dy: '-18px' },
  { top: '28%', left: '-1px', size: 3, delay: '0.5s', duration: '1.3s', dx: '-14px', dy: '-8px' },
  { top: '41%', left: '1px', size: 5, delay: '0.1s', duration: '1.05s', dx: '16px', dy: '-22px' },
  { top: '53%', left: '-3px', size: 3, delay: '0.7s', duration: '1.2s', dx: '-12px', dy: '-16px' },
  { top: '64%', left: '2px', size: 4, delay: '0.35s', duration: '0.9s', dx: '10px', dy: '-20px' },
  { top: '76%', left: '-1px', size: 3, delay: '0.6s', duration: '1.25s', dx: '-16px', dy: '-12px' },
  { top: '87%', left: '1px', size: 4, delay: '0.18s', duration: '1.0s', dx: '14px', dy: '-15px' },
  { top: '34%', left: '0px', size: 2.5, delay: '0.82s', duration: '1.15s', dx: '8px', dy: '-26px' },
  { top: '58%', left: '0px', size: 2.5, delay: '0.42s', duration: '1.08s', dx: '-8px', dy: '-24px' },
];

const TEAR_THRESHOLD_PX = 82;

export const TicketIntro: React.FC<TicketIntroProps> = ({
  onTear,
  onHoverStub,
  soundEnabled = true,
}) => {
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [isTorn, setIsTorn] = useState(false);
  const [isHoveringStub, setIsHoveringStub] = useState(false);

  const dragStartRef = useRef<{ x: number; y: number } | null>(null);
  const didDragMoveRef = useRef(false);
  const triggeredRef = useRef(false);
  const tearTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (tearTimerRef.current !== null) {
        window.clearTimeout(tearTimerRef.current);
      }
    };
  }, []);

  const triggerTear = useCallback(() => {
    if (triggeredRef.current) return;
    triggeredRef.current = true;
    setIsDragging(false);
    setIsTorn(true);
    tearTimerRef.current = window.setTimeout(() => {
      onTear();
    }, 620);
  }, [onTear]);

  const handlePointerDown = (e: React.PointerEvent<HTMLElement>) => {
    if (triggeredRef.current) return;
    dragStartRef.current = { x: e.clientX, y: e.clientY };
    didDragMoveRef.current = false;
    setIsDragging(true);
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLElement>) => {
    if (!isDragging || !dragStartRef.current || triggeredRef.current) return;
    const rawX = e.clientX - dragStartRef.current.x;
    const rawY = e.clientY - dragStartRef.current.y;

    if (Math.hypot(rawX, rawY) > 6) {
      didDragMoveRef.current = true;
    }

    const clampedX = Math.max(-8, Math.min(rawX, 175));
    const clampedY = Math.max(-18, Math.min(rawY, 110));
    setDragOffset({ x: clampedX, y: clampedY });

    const pullDistance = Math.max(clampedX, clampedY * 1.15);
    if (pullDistance >= TEAR_THRESHOLD_PX) {
      triggerTear();
    }
  };

  const handlePointerEnd = () => {
    if (triggeredRef.current) return;
    setIsDragging(false);
    dragStartRef.current = null;
    if (!didDragMoveRef.current) {
      // Crisp tap/click rips the ticket immediately
      triggerTear();
    } else {
      // Snap back gently if released below tear threshold
      setDragOffset({ x: 0, y: 0 });
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      triggerTear();
    }
  };

  const pullRatio = Math.min(1, Math.max(0, Math.hypot(Math.max(0, dragOffset.x), Math.max(0, dragOffset.y)) / TEAR_THRESHOLD_PX));
  const stubRotation = isTorn ? 18 : dragOffset.x * 0.08 + dragOffset.y * 0.07;
  const stubTranslateX = isTorn ? 220 : dragOffset.x;
  const stubTranslateY = isTorn ? 115 : dragOffset.y;

  return (
    <section
      className="relative flex h-full w-full flex-col items-center justify-center overflow-hidden bg-[#03050a] px-4 select-none"
      aria-label="OLD AT NEW Admission Ticket"
    >
      {/* Inline spark keyframes scoped for ember perforation effect */}
      <style>{`
        @keyframes emberSparkFloat {
          0% {
            transform: translate3d(0, 0, 0) scale(1);
            opacity: 1;
          }
          100% {
            transform: translate3d(var(--spark-dx, 10px), var(--spark-dy, -18px), 0) scale(0.15);
            opacity: 0;
          }
        }
        @keyframes ticketTearBurst {
          0% { opacity: 0; transform: scaleY(0.6) scaleX(0.4); }
          30% { opacity: 1; transform: scaleY(1.15) scaleX(1.3); }
          100% { opacity: 0; transform: scaleY(1.4) scaleX(2.4); }
        }
      `}</style>

      {/* Deep ambient radial blue glow behind center */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 60% 42% at 50% 56%, rgba(11, 75, 255, 0.24) 0%, rgba(6, 18, 56, 0.12) 48%, rgba(3, 5, 10, 0) 78%)',
        }}
      />

      {/* Prominent radial halftone blue dot matrix directly below the ticket */}
      <div
        aria-hidden="true"
        className="halftone-blue-glow pointer-events-none absolute top-[54%] left-1/2 h-[38vh] w-[92vw] max-w-[980px] -translate-x-1/2 opacity-90"
      />

      {/* Subtle warm ember pool underneath the glowing tear line */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-[52%] left-1/2 h-36 w-56 translate-x-[20%] -translate-y-6 rounded-full blur-3xl transition-opacity duration-300 sm:translate-x-[58%]"
        style={{
          background: 'radial-gradient(circle, rgba(255, 110, 20, 0.42) 0%, rgba(255, 65, 0, 0.08) 60%, transparent 100%)',
          opacity: isTorn ? 1 : 0.65 + pullRatio * 0.35 + (isHoveringStub ? 0.18 : 0),
        }}
      />

      {/* Interactive Ticket Assembly */}
      <div
        role="button"
        tabIndex={0}
        onKeyDown={handleKeyDown}
        onClick={(e) => {
          // Only trigger from clicks on main ticket body; stub uses pointer handlers
          if ((e.target as HTMLElement).closest('[data-ticket-stub="true"]')) return;
          triggerTear();
        }}
        aria-label="Tear the OLD AT NEW admission ticket to enter the arena"
        className={[
          'group relative z-10 w-full max-w-[780px] cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-8 focus-visible:outline-[#1964ff]',
          !isDragging && !isTorn ? 'ticket-float' : '',
        ]
          .filter(Boolean)
          .join(' ')}
      >
        <div
          className={[
            'relative flex w-full items-stretch drop-shadow-[0_28px_60px_rgba(0,0,0,0.85)] transition-transform duration-500 ease-out',
            isTorn ? '-translate-x-3 -rotate-[1.8deg]' : '',
          ]
            .filter(Boolean)
            .join(' ')}
        >
          {/* ================= MAIN PAPER TICKET ================= */}
          <div className="ticket-paper relative flex min-w-0 flex-1 overflow-hidden rounded-l-[2px] text-[#0b0e16]">
            {/* Left vertical barcode strip */}
            <div className="relative flex w-9 shrink-0 flex-col items-center justify-between border-r border-dashed border-[#0b0e16]/25 bg-[#e9e5da] px-1.5 py-3 sm:w-12 sm:py-4">
              <div className="barcode-vertical h-[72%] w-full opacity-95" />
              <span
                className="whitespace-nowrap font-mono text-[7px] font-bold tracking-[0.16em] text-[#0b0e16]/60 sm:text-[8px]"
                style={{ writingMode: 'vertical-rl', transform: 'rotate(180deg)' }}
              >
                001-2026-OAN
              </span>
            </div>

            {/* Ticket Body Content */}
            <div className="relative flex min-w-0 flex-1 flex-col justify-between px-4 py-3 sm:px-7 sm:py-4">
              {/* Top row */}
              <div className="flex items-center justify-between font-mono text-[8px] font-bold tracking-[0.2em] text-[#0b0e16]/75 sm:text-[10px]">
                <span>{EVENT_META.brand} PRESENTS</span>
                <span>{EVENT_META.ticketNo}</span>
              </div>

              {/* Centerpiece: OLD [Blue Basketball w/ Red AT badge] NEW */}
              <div className="my-2 flex items-center justify-center gap-1.5 sm:my-3 sm:gap-3">
                <span className="font-display text-[clamp(2.5rem,9vw,6.2rem)] leading-[0.86] tracking-[-0.025em] text-[#0b0e16]">
                  OLD
                </span>

                {/* Electric-blue basketball SVG with curved seams and red AT circular badge */}
                <div className="relative flex h-[clamp(2.45rem,8vw,5.4rem)] w-[clamp(2.45rem,8vw,5.4rem)] shrink-0 items-center justify-center">
                  <svg
                    viewBox="0 0 120 120"
                    className="h-full w-full drop-shadow-[0_4px_10px_rgba(11,75,255,0.28)]"
                    aria-hidden="true"
                  >
                    <defs>
                      <radialGradient id="bballGrad" cx="35%" cy="30%" r="70%">
                        <stop offset="0%" stopColor="#3b82ff" />
                        <stop offset="55%" stopColor="#0b4bff" />
                        <stop offset="100%" stopColor="#06299a" />
                      </radialGradient>
                    </defs>
                    <circle cx="60" cy="60" r="56" fill="url(#bballGrad)" stroke="#0b0e16" strokeWidth="3.5" />
                    {/* Crisp curved seams */}
                    <path d="M5 60H115" stroke="#0b0e16" strokeWidth="3" />
                    <path d="M60 4V116" stroke="#0b0e16" strokeWidth="3" />
                    <path
                      d="M21 19C42 40 42 80 21 101"
                      fill="none"
                      stroke="#0b0e16"
                      strokeWidth="3"
                    />
                    <path
                      d="M99 19C78 40 78 80 99 101"
                      fill="none"
                      stroke="#0b0e16"
                      strokeWidth="3"
                    />
                    {/* Bright red circular badge reading AT */}
                    <circle cx="60" cy="60" r="24" fill="#e5252f" stroke="#f4f2ec" strokeWidth="3" />
                    <text
                      x="60"
                      y="68"
                      textAnchor="middle"
                      fill="#ffffff"
                      fontFamily='"Anton", Impact, sans-serif'
                      fontSize="24"
                      letterSpacing="0.04em"
                    >
                      AT
                    </text>
                  </svg>
                </div>

                <span className="font-display text-[clamp(2.5rem,9vw,6.2rem)] leading-[0.86] tracking-[-0.025em] text-[#0b0e16]">
                  NEW
                </span>
              </div>

              {/* Bottom metadata row separated by crisp hairline rule */}
              <div className="border-t border-[#0b0e16]/25 pt-2.5 sm:pt-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center divide-x divide-[#0b0e16]/25 font-condensed text-sm font-bold tracking-[0.06em] text-[#0b0e16] sm:text-lg">
                    <span className="pr-2.5 sm:pr-4">{EVENT_META.date}</span>
                    <span className="px-2.5 sm:px-4">{EVENT_META.time}</span>
                    <span className="pl-2.5 sm:pl-4">YOU PICK</span>
                  </div>

                  {/* Red tilted rectangular rubber-stamp border reading VALID */}
                  <span
                    className="inline-block -rotate-6 rounded-[2px] border-[2px] border-[#e5252f] px-2 py-0.5 font-mono text-[9px] font-bold tracking-[0.2em] text-[#e5252f] opacity-90 sm:px-2.5 sm:text-[11px]"
                    style={{
                      boxShadow: 'inset 0 0 0 1px rgba(229,37,47,0.2)',
                    }}
                  >
                    VALID
                  </span>
                </div>

                {/* Microtext underneath bottom row */}
                <div className="mt-1.5 flex items-center justify-between font-mono text-[7px] tracking-[0.16em] text-[#0b0e16]/55 sm:text-[8.5px]">
                  <span>{EVENT_META.tagline}</span>
                  <span>{EVENT_META.subline}</span>
                </div>
              </div>
            </div>

            {/* Semicircular outer left edge punch notch */}
            <span
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 -left-2.5 h-5 w-5 -translate-y-1/2 rounded-full bg-[#03050a]"
            />
          </div>

          {/* ================= GLOWING ORANGE PERFORATION TEAR LINE ================= */}
          <div className="relative z-20 w-[4px] shrink-0 overflow-visible">
            {/* Perforation dashes core */}
            <div
              className="ember-tear-line absolute inset-y-0 left-1/2 w-[3px] -translate-x-1/2"
              style={{
                background:
                  'repeating-linear-gradient(to bottom, #fff5dc 0px, #ff9933 6px, #ff4500 9px, transparent 9px, transparent 13px)',
                boxShadow:
                  isTorn || isHoveringStub || isDragging
                    ? '0 0 18px 4px rgba(255, 115, 25, 0.95), 0 0 38px 10px rgba(255, 65, 0, 0.7)'
                    : '0 0 12px 2px rgba(255, 110, 20, 0.85), 0 0 26px 6px rgba(255, 65, 0, 0.5)',
              }}
            />

            {/* Hot white inner flare on rip */}
            {isTorn && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-[-10px] -left-4 w-9 rounded-full bg-gradient-to-r from-transparent via-[#fff0c2] to-[#ff6200] blur-md"
                style={{ animation: 'ticketTearBurst 0.55s ease-out forwards' }}
              />
            )}

            {/* Animated flying spark particles along the vertical seam */}
            <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-visible">
              {SPARKS.map((spark, idx) => (
                <span
                  key={idx}
                  className="absolute rounded-full bg-[#ffd27d]"
                  style={
                    {
                      top: spark.top,
                      left: spark.left,
                      width: `${spark.size}px`,
                      height: `${spark.size}px`,
                      boxShadow: '0 0 6px 2px rgba(255, 100, 10, 0.95)',
                      '--spark-dx': spark.dx,
                      '--spark-dy': spark.dy,
                      animation: `emberSparkFloat ${spark.duration} ease-out ${spark.delay} infinite`,
                    } as React.CSSProperties
                  }
                />
              ))}
            </div>

            {/* Semicircular punch notches at top & bottom of perforation seam */}
            <span
              aria-hidden="true"
              className="pointer-events-none absolute -top-2.5 left-1/2 h-5 w-5 -translate-x-1/2 rounded-full bg-[#03050a]"
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-2.5 left-1/2 h-5 w-5 -translate-x-1/2 rounded-full bg-[#03050a]"
            />
          </div>

          {/* ================= RIGHT ELECTRIC-BLUE ADMIT ONE STUB ================= */}
          <div
            data-ticket-stub="true"
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerEnd}
            onPointerCancel={handlePointerEnd}
            onMouseEnter={() => {
              setIsHoveringStub(true);
              onHoverStub?.();
            }}
            onMouseLeave={() => setIsHoveringStub(false)}
            style={{
              background: 'linear-gradient(155deg, #1964ff 0%, #0b4bff 52%, #0732bc 100%)',
              transform: `translate3d(${stubTranslateX}px, ${stubTranslateY}px, 0) rotate(${stubRotation}deg)`,
              transformOrigin: 'top left',
              opacity: isTorn ? 0 : 1,
              transition: isDragging
                ? 'none'
                : isTorn
                ? 'transform 0.58s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.48s ease-out 0.1s'
                : 'transform 0.35s cubic-bezier(0.22, 1, 0.36, 1)',
              touchAction: 'none',
            }}
            className="relative flex w-[124px] shrink-0 cursor-grab flex-col justify-between overflow-hidden rounded-r-[2px] px-3.5 py-3 text-white active:cursor-grabbing sm:w-[190px] sm:px-5 sm:py-4"
          >
            {/* Subtle glossy diagonal highlight */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-gradient-to-br from-white/15 via-transparent to-black/20"
            />

            {/* Top edge perforation border micro-label */}
            <div className="relative flex items-center justify-between font-mono text-[7px] tracking-[0.16em] text-white/75 sm:text-[8.5px]">
              <span>SEC · ALL</span>
              <span>{EVENT_META.dateShort}</span>
            </div>

            {/* Stacked massive white ADMIT / ONE */}
            <div className="relative my-auto py-2 pr-1 text-left leading-[0.86]">
              <div className="font-display text-[clamp(1.55rem,4.3vw,2.9rem)] tracking-[0.01em] text-white drop-shadow-[0_2px_6px_rgba(0,0,0,0.22)]">
                ADMIT
              </div>
              <div className="font-display text-[clamp(1.55rem,4.3vw,2.9rem)] tracking-[0.01em] text-white drop-shadow-[0_2px_6px_rgba(0,0,0,0.22)]">
                ONE
              </div>
            </div>

            {/* Bottom row: TEAR TO ENTER + orange arrow */}
            <div className="relative flex items-end justify-between border-t border-white/25 pt-2">
              <span className="font-mono text-[7px] font-bold leading-tight tracking-[0.14em] text-white/90 sm:text-[8.5px]">
                TEAR TO
                <br />
                ENTER
              </span>
              <span
                aria-hidden="true"
                className="font-display text-xl leading-none text-[#ff7b24] drop-shadow-[0_0_8px_rgba(255,123,36,0.75)] transition-transform duration-200 group-hover:translate-x-1 sm:text-2xl"
              >
                →
              </span>
            </div>

            {/* Semicircular outer right edge punch notch */}
            <span
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 -right-2.5 h-5 w-5 -translate-y-1/2 rounded-full bg-[#03050a]"
            />
          </div>
        </div>
      </div>

      {/* Caption directly beneath the ticket */}
      <p className="relative z-10 mt-8 text-center font-mono text-[10px] tracking-[0.26em] text-white/65 uppercase sm:mt-10 sm:text-[11px]">
        {soundEnabled
          ? 'TEAR THE TICKET TO COME IN WITH SOUND'
          : 'TEAR THE TICKET TO ENTER THE ARENA'}
      </p>
      <p className="relative z-10 mt-2 text-center font-mono text-[9px] tracking-[0.18em] text-white/35 uppercase">
        CLICK OR DRAG THE BLUE STUB →
      </p>
    </section>
  );
};

export default TicketIntro;
