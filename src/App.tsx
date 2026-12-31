import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  type AppStage,
  type DeliveryEdition,
  type ReservationResponse,
  type SeatRecord,
  type SectionInfo,
} from './types/arena';
import { BASE_SECTIONS, getSeatPovPose } from './lib/arenaGeometry';
import {
  ApiError,
  createReservation,
  fetchSectionSeats,
  fetchSections,
} from './lib/api';
import soundEngine from './lib/audio';
import { TopHud } from './components/TopHud';
import { MiniStub } from './components/MiniStub';
import { TicketIntro } from './components/TicketIntro';
import { OrbitHud } from './components/OrbitHud';
import { ArenaHud } from './components/ArenaHud';
import { SectionHud } from './components/SectionHud';
import { SeatPovHud } from './components/SeatPovHud';
import { TicketCheckout } from './components/TicketCheckout';
import { WebGLFallback } from './components/WebGLFallback';
import { ArenaCanvas } from './scene/ArenaCanvas';

function buildFallbackSections(): SectionInfo[] {
  return BASE_SECTIONS.map((s) => ({
    ...s,
    totalSeats: s.rows.length * s.seatsPerRow,
    availableCount: s.id === '111' ? 138 : Math.round(s.rows.length * s.seatsPerRow * 0.8),
  }));
}

export default function App() {
  const [stage, setStage] = useState<AppStage>('ticket');
  const [sections, setSections] = useState<SectionInfo[]>(() => buildFallbackSections());
  const [selectedSectionId, setSelectedSectionId] = useState<string>('111');
  const [seats, setSeats] = useState<SeatRecord[]>([]);
  const [loadingSeats, setLoadingSeats] = useState<boolean>(false);
  const [hoveredSeat, setHoveredSeat] = useState<SeatRecord | null>(null);
  const [selectedSeat, setSelectedSeat] = useState<SeatRecord | null>(null);
  const [orbitProgress, setOrbitProgress] = useState<number>(0);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(() => !soundEngine.isMuted());
  const [slamDunkActive, setSlamDunkActive] = useState<boolean>(false);
  const [edition, setEdition] = useState<DeliveryEdition>('mobile');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);
  const [reservation, setReservation] = useState<ReservationResponse | null>(null);
  const [webglUnavailable, setWebglUnavailable] = useState<boolean>(false);
  const [webglError, setWebglError] = useState<string | undefined>(undefined);
  const [fallbackDismissed, setFallbackDismissed] = useState<boolean>(false);
  const [sectionZoom, setSectionZoom] = useState<number>(1.15);

  const dunkTimerRef = useRef<number | null>(null);
  const dunkEndTimerRef = useRef<number | null>(null);

  const clearDunkTimers = useCallback(() => {
    if (dunkTimerRef.current !== null) {
      window.clearTimeout(dunkTimerRef.current);
      dunkTimerRef.current = null;
    }
    if (dunkEndTimerRef.current !== null) {
      window.clearTimeout(dunkEndTimerRef.current);
      dunkEndTimerRef.current = null;
    }
  }, []);

  // Load sections from Express API (or offline fallback)
  const refreshSections = useCallback(async () => {
    try {
      const data = await fetchSections();
      if (data && data.length > 0) {
        setSections(data);
      }
    } catch {
      // Keep fallback sections silently
    }
  }, []);

  useEffect(() => {
    refreshSections();
  }, [refreshSections]);

  // Load seats whenever the active section changes
  const loadSeats = useCallback(async (sectionId: string) => {
    setLoadingSeats(true);
    try {
      const list = await fetchSectionSeats(sectionId);
      setSeats(list);
      setSelectedSeat((prev) => {
        if (prev && prev.sectionId === sectionId) {
          const updated = list.find((s) => s.id === prev.id);
          return updated ?? prev;
        }
        return null;
      });
    } catch {
      setSeats([]);
    } finally {
      setLoadingSeats(false);
    }
  }, []);

  useEffect(() => {
    loadSeats(selectedSectionId);
  }, [selectedSectionId, loadSeats]);

  // Auto-trigger SLAM DUNK highlight when entering Seat POV
  useEffect(() => {
    clearDunkTimers();
    if (stage === 'seat') {
      setSlamDunkActive(false);
      dunkTimerRef.current = window.setTimeout(() => {
        setSlamDunkActive(true);
        soundEngine.playSlamDunk();
        dunkEndTimerRef.current = window.setTimeout(() => {
          setSlamDunkActive(false);
        }, 5500);
      }, 1700);
    } else {
      setSlamDunkActive(false);
    }
    return clearDunkTimers;
  }, [stage, selectedSeat?.id, clearDunkTimers]);

  const currentSection = useMemo(
    () => sections.find((s) => s.id === selectedSectionId) ?? sections[10] ?? sections[0],
    [sections, selectedSectionId]
  );

  // Ensure checkout & seat POV always have a concrete seat object (fallback to 111-H-5 if needed)
  const activeSeat = useMemo<SeatRecord>(() => {
    if (selectedSeat && selectedSeat.sectionId === selectedSectionId) return selectedSeat;
    const preferred =
      seats.find((s) => s.row === 'H' && s.seatNumber === 5 && s.status === 'available') ??
      seats.find((s) => s.status === 'available') ??
      seats[0];
    if (preferred) return preferred;
    return {
      id: `${selectedSectionId}-H-5`,
      sectionId: selectedSectionId,
      row: 'H',
      rowIndex: 7,
      seatNumber: 5,
      price: currentSection.priceFrom + 3500,
      status: 'available',
      distanceMeters: currentSection.distanceMeters,
      elevationMeters: currentSection.elevationMeters,
      viewingAngleDeg: currentSection.viewingAngleDeg,
    };
  }, [selectedSeat, selectedSectionId, seats, currentSection]);

  const seatPose = useMemo(
    () => getSeatPovPose(activeSeat.sectionId, activeSeat.rowIndex, activeSeat.seatNumber),
    [activeSeat]
  );

  // Sound toggle
  const handleToggleSound = useCallback(() => {
    soundEngine.unlock();
    const nextMuted = soundEngine.toggleMute();
    setSoundEnabled(!nextMuted);
    if (!nextMuted) {
      soundEngine.playHoverTick();
    }
  }, []);

  // Screen 1 -> 2: Tear the ticket
  const handleTearTicket = useCallback(() => {
    soundEngine.unlock();
    soundEngine.playTicketTear();
    setOrbitProgress(0);
    setCheckoutError(null);
    setReservation(null);
    if (webglUnavailable) {
      setStage('section');
      return;
    }
    setStage('orbit');
    window.setTimeout(() => {
      soundEngine.playOrbitDive();
    }, 180);
  }, [webglUnavailable]);

  // Automatic stage advances from Orbit -> City -> Arena
  const handleStageAdvance = useCallback((nextStage: AppStage) => {
    setStage(nextStage);
    if (nextStage === 'arena') {
      soundEngine.playArenaReveal();
    }
  }, []);

  const handleSkipIntro = useCallback(() => {
    soundEngine.unlock();
    soundEngine.playArenaReveal();
    setStage('arena');
  }, []);

  // Select section from 3D bowl or bottom HUD bar
  const handleSelectSection = useCallback((sectionId: string) => {
    soundEngine.unlock();
    soundEngine.playHoverTick();
    setSelectedSectionId(sectionId);
    setHoveredSeat(null);
    setCheckoutError(null);
    setReservation(null);
    setStage('section');
  }, []);

  // Step < / > between sections inside Section HUD
  const handleStepSection = useCallback(
    (direction: -1 | 1) => {
      const idx = sections.findIndex((s) => s.id === selectedSectionId);
      const safeIdx = idx >= 0 ? idx : 0;
      const nextIdx = (safeIdx + direction + sections.length) % sections.length;
      const next = sections[nextIdx];
      if (next) {
        soundEngine.playHoverTick();
        setSelectedSectionId(next.id);
        setHoveredSeat(null);
      }
    },
    [sections, selectedSectionId]
  );

  // Hover seat
  const handleSeatHover = useCallback((seat: SeatRecord | null) => {
    setHoveredSeat(seat);
  }, []);

  // Click an individual seat -> sit down in genuine 3D Seat POV
  const handleSeatClick = useCallback((seat: SeatRecord) => {
    if (seat.status === 'reserved') return;
    soundEngine.unlock();
    soundEngine.playSeatSelect();
    setSelectedSeat(seat);
    setHoveredSeat(null);
    setCheckoutError(null);
    setReservation(null);
    setStage('seat');
  }, []);

  // Toggle / replay Slam Dunk highlight
  const handleToggleSlamDunk = useCallback(() => {
    soundEngine.unlock();
    clearDunkTimers();
    if (slamDunkActive) {
      setSlamDunkActive(false);
    } else {
      setSlamDunkActive(true);
      soundEngine.playSlamDunk();
      dunkEndTimerRef.current = window.setTimeout(() => {
        setSlamDunkActive(false);
      }, 5500);
    }
  }, [slamDunkActive, clearDunkTimers]);

  // Confirm & reserve seat via backend API
  const handleConfirmBooking = useCallback(
    async ({ holderName, holderEmail }: { holderName: string; holderEmail: string }) => {
      setIsSubmitting(true);
      setCheckoutError(null);
      try {
        const result = await createReservation({
          sectionId: activeSeat.sectionId,
          row: activeSeat.row,
          seatNumber: activeSeat.seatNumber,
          edition,
          holderName,
          holderEmail,
        });
        setReservation(result);
        soundEngine.playConfirmBooking();
        // Refresh sections & seats so the newly reserved seat locks immediately
        await Promise.all([refreshSections(), loadSeats(activeSeat.sectionId)]);
      } catch (err) {
        if (err instanceof ApiError) {
          setCheckoutError(err.message);
        } else {
          setCheckoutError('Unable to complete reservation right now. Please try again.');
        }
      } finally {
        setIsSubmitting(false);
      }
    },
    [activeSeat, edition, refreshSections, loadSeats]
  );

  // Book another seat after confirmation
  const handleBookAnother = useCallback(() => {
    soundEngine.playHoverTick();
    setReservation(null);
    setCheckoutError(null);
    setSelectedSeat(null);
    setStage('arena');
  }, []);

  const handleResetArenaCamera = useCallback(() => {
    soundEngine.playHoverTick();
    setStage('arena');
  }, []);

  const handleBrandClick = useCallback(() => {
    soundEngine.playHoverTick();
    if (stage === 'ticket') return;
    setReservation(null);
    setCheckoutError(null);
    setStage('arena');
  }, [stage]);

  const show3DScene = stage !== 'ticket' && !webglUnavailable;

  return (
    <div className="relative w-full h-screen overflow-hidden bg-[#03050a] text-white">
      {/* Persistent 3D WebGL Arena Canvas */}
      {show3DScene && (
        <div className="absolute inset-0 z-0">
          <ArenaCanvas
            stage={stage}
            selectedSectionId={selectedSectionId}
            selectedSeat={stage === 'seat' || stage === 'checkout' ? activeSeat : selectedSeat}
            hoveredSeat={hoveredSeat}
            seats={seats}
            slamDunkActive={slamDunkActive}
            sectionZoom={sectionZoom}
            onSectionClick={handleSelectSection}
            onSeatHover={handleSeatHover}
            onSeatClick={handleSeatClick}
            onOrbitProgress={setOrbitProgress}
            onStageAdvance={handleStageAdvance}
            onWebGLUnavailable={(reason) => {
              setWebglError(reason);
              setWebglUnavailable(true);
            }}
          />
        </div>
      )}

      {/* Atmospheric backdrop when WebGL is unavailable so 2D screens never look dead black */}
      {webglUnavailable && stage !== 'ticket' && stage !== 'checkout' && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-0"
          style={{
            background:
              stage === 'seat'
                ? 'radial-gradient(ellipse 80% 55% at 50% 62%, #0e3ec7 0%, #06184c 48%, #03050a 100%)'
                : 'radial-gradient(ellipse 75% 60% at 50% 50%, #0b2d8a 0%, #050f2e 52%, #03050a 100%)',
          }}
        />
      )}

      {/* Subtle cinematic vignette over 3D scenes */}
      {show3DScene && stage !== 'checkout' && (
        <div className="pointer-events-none absolute inset-0 z-10 broadcast-vignette" />
      )}

      {/* Graceful WebGL fallback (shown once; dismissing lets user browse all 2D stages freely) */}
      {webglUnavailable && !fallbackDismissed && stage !== 'ticket' && stage !== 'checkout' && (
        <div className="relative z-40 w-full h-full">
          <WebGLFallback
            message={webglError}
            onContinue={() => {
              setFallbackDismissed(true);
              setStage('section');
            }}
          />
        </div>
      )}

      {/* Persistent Top Bar (hidden on Ticket Intro and Checkout so nothing bleeds behind) */}
      {stage !== 'ticket' && stage !== 'checkout' && (
        <TopHud
          soundEnabled={soundEnabled}
          onToggleSound={handleToggleSound}
          onBrandClick={handleBrandClick}
          stage={stage}
        />
      )}

      {/* Stage Overlays */}
      <AnimatePresence mode="wait">
        {stage === 'ticket' && (
          <motion.div
            key="stage-ticket"
            className="absolute inset-0 z-40"
            initial={{ opacity: 1 }}
            exit={{ opacity: 0, scale: 1.06 }}
            transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
          >
            <TicketIntro
              onTear={handleTearTicket}
              onHoverStub={() => soundEngine.playHoverTick()}
              soundEnabled={soundEnabled}
            />
          </motion.div>
        )}

        {(stage === 'orbit' || stage === 'city') && (
          <motion.div
            key="stage-orbit"
            className="absolute inset-0 z-30 pointer-events-none"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.45 }}
          >
            <OrbitHud
              stage={stage}
              progress={orbitProgress}
              onSkipIntro={handleSkipIntro}
            />
          </motion.div>
        )}

        {stage === 'arena' && (
          <motion.div
            key="stage-arena"
            className="absolute inset-0 z-30 pointer-events-none"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.4 }}
          >
            <ArenaHud
              sections={sections}
              selectedSectionId={selectedSectionId}
              onSelectSection={handleSelectSection}
              onResetCamera={handleResetArenaCamera}
              onBackToTicket={() => setStage('ticket')}
            />
          </motion.div>
        )}

        {stage === 'section' && (
          <motion.div
            key="stage-section"
            className="absolute inset-0 z-30 pointer-events-none"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.35 }}
          >
            <SectionHud
              section={currentSection}
              sections={sections}
              seats={seats}
              hoveredSeat={hoveredSeat}
              selectedSeat={selectedSeat}
              loadingSeats={loadingSeats}
              sectionZoom={sectionZoom}
              onSectionZoomChange={setSectionZoom}
              onBackToArena={() => {
                soundEngine.playHoverTick();
                setHoveredSeat(null);
                setStage('arena');
              }}
              onStepSection={handleStepSection}
              onSelectSection={handleSelectSection}
              onSeatHover={handleSeatHover}
              onSeatClick={handleSeatClick}
            />
          </motion.div>
        )}

        {stage === 'seat' && (
          <motion.div
            key="stage-seat"
            className="absolute inset-0 z-30 pointer-events-none"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.35 }}
          >
            <SeatPovHud
              section={currentSection}
              seat={activeSeat}
              distanceMeters={seatPose.distanceMeters}
              elevationMeters={seatPose.elevationMeters}
              slamDunkActive={slamDunkActive}
              onBackToSection={() => {
                soundEngine.playHoverTick();
                setStage('section');
              }}
              onToggleSlamDunk={handleToggleSlamDunk}
              onProceedToCheckout={() => {
                soundEngine.playSeatSelect();
                setStage('checkout');
              }}
            />
          </motion.div>
        )}

        {stage === 'checkout' && (
          <motion.div
            key="stage-checkout"
            className="absolute inset-0 z-40"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.4 }}
          >
            <TicketCheckout
              section={currentSection}
              seat={activeSeat}
              edition={edition}
              isSubmitting={isSubmitting}
              errorMessage={checkoutError}
              reservation={reservation}
              onEditionChange={(nextEd) => {
                soundEngine.playHoverTick();
                setEdition(nextEd);
              }}
              onBackToSeat={() => {
                soundEngine.playHoverTick();
                setStage('seat');
              }}
              onConfirmBooking={handleConfirmBooking}
              onBookAnother={handleBookAnother}
            />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Bottom-right crisp mini ticket stub preview (shown in arena, section, seat views) */}
      {(stage === 'arena' || stage === 'section' || stage === 'seat') && (
        <MiniStub
          sectionId={selectedSectionId}
          row={stage === 'seat' ? activeSeat.row : hoveredSeat?.row ?? selectedSeat?.row}
          seatNumber={
            stage === 'seat'
              ? activeSeat.seatNumber
              : hoveredSeat?.seatNumber ?? selectedSeat?.seatNumber
          }
          onClick={() => {
            if (stage === 'seat') {
              setStage('checkout');
            } else if (stage === 'arena') {
              setStage('section');
            }
          }}
        />
      )}
    </div>
  );
}
