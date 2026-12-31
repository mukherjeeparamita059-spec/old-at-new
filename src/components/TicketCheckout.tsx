import React, { useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import QRCode from 'qrcode';
import {
  ArrowLeft,
  Bell,
  Check,
  Copy,
  Loader2,
  MessageSquare,
  Printer,
  RotateCcw,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Ticket,
  AlertCircle,
} from 'lucide-react';
import {
  DELIVERY_OPTIONS,
  EVENT_META,
  SERVICE_FEE,
  formatINR,
  type DeliveryEdition,
  type ReservationResponse,
  type SeatRecord,
  type SectionInfo,
} from '../types/arena';

export interface TicketCheckoutProps {
  section: SectionInfo;
  seat: SeatRecord;
  edition: DeliveryEdition;
  isSubmitting: boolean;
  errorMessage?: string | null;
  reservation: ReservationResponse | null;
  onEditionChange: (edition: DeliveryEdition) => void;
  onBackToSeat: () => void;
  onConfirmBooking: (details: { holderName: string; holderEmail: string }) => void;
  onBookAnother: () => void;
}

const EDITION_ICONS: Record<DeliveryEdition, React.FC<{ className?: string }>> = {
  mobile: Smartphone,
  paper: Ticket,
  collector: Sparkles,
};

/**
 * Colorful radial circular basketball seal badge (red/blue/green/yellow parquet motif from ref 0hi24c.jpg)
 */
const ParquetSealBadge: React.FC<{ className?: string }> = ({ className = '' }) => (
  <svg
    viewBox="0 0 100 100"
    className={className}
    aria-hidden="true"
  >
    <defs>
      <clipPath id="seal-circle">
        <circle cx="50" cy="50" r="46" />
      </clipPath>
    </defs>
    {/* Outer white ring */}
    <circle cx="50" cy="50" r="49" fill="#ffffff" />
    {/* Quadrant colored parquet motif */}
    <g clipPath="url(#seal-circle)">
      <rect x="0" y="0" width="50" height="50" fill="#e5252f" />
      <rect x="50" y="0" width="50" height="50" fill="#0b4bff" />
      <rect x="0" y="50" width="50" height="50" fill="#16a34a" />
      <rect x="50" y="50" width="50" height="50" fill="#facc15" />

      {/* Diagonal radial wedges */}
      <polygon points="50,50 0,25 25,0" fill="#ff7b24" opacity="0.65" />
      <polygon points="50,50 75,0 100,25" fill="#38bdf8" opacity="0.55" />
      <polygon points="50,50 100,75 75,100" fill="#0b4bff" opacity="0.45" />
      <polygon points="50,50 25,100 0,75" fill="#e5252f" opacity="0.4" />

      {/* White basketball seams */}
      <circle cx="50" cy="50" r="44" fill="none" stroke="#ffffff" strokeWidth="3.5" />
      <line x1="50" y1="4" x2="50" y2="96" stroke="#ffffff" strokeWidth="3" />
      <line x1="4" y1="50" x2="96" y2="50" stroke="#ffffff" strokeWidth="3" />
      <path d="M 18 16 Q 50 42 82 16" fill="none" stroke="#ffffff" strokeWidth="3" />
      <path d="M 18 84 Q 50 58 82 84" fill="none" stroke="#ffffff" strokeWidth="3" />
    </g>
    {/* Center badge dot */}
    <circle cx="50" cy="50" r="14" fill="#051646" stroke="#ffffff" strokeWidth="2.5" />
    <text
      x="50"
      y="54"
      textAnchor="middle"
      fill="#ffffff"
      fontSize="11"
      fontWeight="800"
      fontFamily="Barlow Condensed, sans-serif"
      letterSpacing="1"
    >
      PQT
    </text>
  </svg>
);

/**
 * Stylized live arena court preview window inside the ticket (ref: 0hi24c.jpg)
 */
const TicketCourtWindow: React.FC = () => (
  <div className="relative h-full w-full overflow-hidden rounded-sm border border-white/55 bg-[#041447]">
    {/* Animated arena spotlight glows */}
    <motion.div
      animate={{ opacity: [0.5, 0.85, 0.5], scale: [1, 1.08, 1] }}
      transition={{ duration: 4.4, repeat: Infinity, ease: 'easeInOut' }}
      className="pointer-events-none absolute -top-6 left-1/4 h-24 w-28 rounded-full bg-[#3d8bff]/45 blur-xl"
    />
    <motion.div
      animate={{ opacity: [0.45, 0.8, 0.45], scale: [1.05, 0.96, 1.05] }}
      transition={{ duration: 5.2, repeat: Infinity, ease: 'easeInOut' }}
      className="pointer-events-none absolute -bottom-6 right-1/4 h-24 w-28 rounded-full bg-[#0b4bff]/65 blur-xl"
    />

    {/* Subtle upper crowd glow dots */}
    <div
      className="absolute inset-0 opacity-30"
      style={{
        backgroundImage:
          'radial-gradient(rgba(186,216,255,0.75) 1px, transparent 1.2px)',
        backgroundSize: '8px 8px',
      }}
    />

    {/* Isometric blue-tinted basketball court illustration */}
    <svg
      viewBox="0 0 280 120"
      className="relative z-10 h-full w-full"
      preserveAspectRatio="xMidYMid slice"
    >
      {/* Court perspective trapezoid */}
      <polygon
        points="22,102 258,102 222,22 58,22"
        fill="#0d3fd1"
        stroke="rgba(255,255,255,0.78)"
        strokeWidth="1.6"
      />
      {/* Half-court line */}
      <line
        x1="140"
        y1="22"
        x2="140"
        y2="102"
        stroke="rgba(255,255,255,0.78)"
        strokeWidth="1.4"
      />
      {/* Center circle */}
      <ellipse
        cx="140"
        cy="62"
        rx="22"
        ry="15"
        fill="#08277a"
        stroke="rgba(255,255,255,0.85)"
        strokeWidth="1.5"
      />
      {/* Left paint & 3pt arc */}
      <polygon
        points="46,47 92,47 86,77 36,77"
        fill="#07226b"
        stroke="rgba(255,255,255,0.75)"
        strokeWidth="1.2"
      />
      <path
        d="M 52 28 Q 112 62 34 96"
        fill="none"
        stroke="rgba(255,255,255,0.68)"
        strokeWidth="1.3"
      />
      {/* Right paint & 3pt arc */}
      <polygon
        points="188,47 234,47 244,77 194,77"
        fill="#07226b"
        stroke="rgba(255,255,255,0.75)"
        strokeWidth="1.2"
      />
      <path
        d="M 228 28 Q 168 62 246 96"
        fill="none"
        stroke="rgba(255,255,255,0.68)"
        strokeWidth="1.3"
      />
      {/* Live spotlight beams */}
      <polygon points="140,0 75,102 125,102" fill="rgba(160,210,255,0.12)" />
      <polygon points="140,0 155,102 205,102" fill="rgba(160,210,255,0.10)" />
    </svg>

    <div className="absolute bottom-1.5 left-2 z-20 flex items-center gap-1.5 rounded bg-[#030a24]/80 px-1.5 py-0.5 font-mono text-[8px] uppercase tracking-[0.18em] text-blue-100">
      <span className="h-1.5 w-1.5 rounded-full bg-[#38bdf8]" />
      <span>LIVE COURT VIEW</span>
    </div>
  </div>
);

export const TicketCheckout: React.FC<TicketCheckoutProps> = ({
  section,
  seat,
  edition,
  isSubmitting,
  errorMessage,
  reservation,
  onEditionChange,
  onBackToSeat,
  onConfirmBooking,
  onBookAnother,
}) => {
  const [holderName, setHolderName] = useState('');
  const [holderEmail, setHolderEmail] = useState('');
  const [holderPhone, setHolderPhone] = useState('');
  const [pushToast, setPushToast] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState(false);
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [deviceNow, setDeviceNow] = useState<Date>(() => new Date());
  const [collectorSerial, setCollectorSerial] = useState<number>(() => {
    try {
      const saved = parseInt(localStorage.getItem('oan_collector_serial') || '1', 10);
      return Number.isFinite(saved) && saved >= 1 ? saved : 1;
    } catch {
      return 1;
    }
  });
  const [lockedSerial, setLockedSerial] = useState<number | null>(null);

  // Keep device's live current date & time updated every second
  useEffect(() => {
    const timer = window.setInterval(() => setDeviceNow(new Date()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const formattedDeviceDateTime = useMemo(() => {
    const datePart = deviceNow.toLocaleDateString(undefined, {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
    const timePart = deviceNow.toLocaleTimeString(undefined, {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: true,
    });
    return `${datePart.toUpperCase()} · ${timePart.toUpperCase()}`;
  }, [deviceNow]);

  const activeSerial = lockedSerial ?? collectorSerial;
  const collectorSerialLabel = `NO. ${String(activeSerial).padStart(3, '0')} / 500`;

  const activeEditionOption = useMemo(
    () => DELIVERY_OPTIONS.find((opt) => opt.id === edition) ?? DELIVERY_OPTIONS[0],
    [edition]
  );

  const totalPrice = seat.price + activeEditionOption.fee + SERVICE_FEE;

  const displayTicketId =
    reservation?.ticketId || `OAN-${section.id}${seat.row}${seat.seatNumber}-${EVENT_META.time}`;
  const displayHolderName = reservation?.holderName || holderName.trim() || 'GUEST PASS';
  const displayHolderEmail = reservation?.holderEmail || holderEmail.trim() || 'unregistered';

  useEffect(() => {
    const payloadLines = [
      `OLD AT NEW · PARQUET`,
      `TICKET NO: ${displayTicketId}`,
      `HOLDER: ${displayHolderName}`,
      `EMAIL: ${displayHolderEmail}`,
      `SEAT: SEC ${section.id} | ROW ${seat.row} | SEAT ${seat.seatNumber} | GATE ${section.gate}`,
      `EVENT: ${EVENT_META.date} · ${EVENT_META.time}`,
      `EDITION: ${activeEditionOption.shortLabel}`,
    ];
    if (edition === 'collector') {
      payloadLines.push(`COLLECTOR CARD: ${collectorSerialLabel}`);
    }
    payloadLines.push(
      `ISSUED: ${formattedDeviceDateTime}`,
      `TOTAL: ${formatINR(reservation?.totalPrice ?? totalPrice)}`,
      `STATUS: ${reservation ? 'CONFIRMED' : 'PREVIEW'}`
    );
    const payload = payloadLines.join('\n');

    let cancelled = false;
    QRCode.toDataURL(payload, {
      errorCorrectionLevel: 'M',
      margin: 1,
      width: 220,
      color: {
        dark: '#051646',
        light: '#ffffff',
      },
    })
      .then((url) => {
        if (!cancelled) setQrDataUrl(url);
      })
      .catch(() => {
        if (!cancelled) setQrDataUrl('');
      });

    return () => {
      cancelled = true;
    };
  }, [
    displayTicketId,
    displayHolderName,
    displayHolderEmail,
    section.id,
    section.gate,
    seat.row,
    seat.seatNumber,
    activeEditionOption.shortLabel,
    edition,
    collectorSerialLabel,
    formattedDeviceDateTime,
    reservation,
    totalPrice,
  ]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = holderName.trim();
    const cleanEmail = holderEmail.trim();

    if (cleanName.length < 2) {
      setFormError('Please enter the ticket holder name.');
      return;
    }
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setFormError('Please enter a valid email address.');
      return;
    }
    setFormError(null);

    // Auto-increment Collector card serial number & persist in localStorage
    if (edition === 'collector') {
      const assigned = collectorSerial;
      setLockedSerial(assigned);
      const nextSerial = assigned + 1;
      setCollectorSerial(nextSerial);
      try {
        localStorage.setItem('oan_collector_serial', String(nextSerial));
      } catch {
        // Ignore storage errors
      }
    }

    // Request browser notification permission right on user submit gesture
    if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'default') {
      Notification.requestPermission().catch(() => {});
    }

    onConfirmBooking({ holderName: cleanName, holderEmail: cleanEmail });
  };

  const buildConfirmationText = (res: ReservationResponse) => {
    const lines = [
      `OLD AT NEW · PARQUET — BOOKING CONFIRMED`,
      `Ticket ID: ${res.ticketId}`,
      `Holder: ${res.holderName}`,
      `Email: ${res.holderEmail}`,
    ];
    if (holderPhone.trim()) lines.push(`Mobile: ${holderPhone.trim()}`);
    lines.push(
      `Seat: SEC ${res.sectionId} | ROW ${res.row} | SEAT ${res.seatNumber} | GATE ${res.gate}`,
      `Edition: ${res.edition.toUpperCase()}${res.edition === 'collector' ? ` (${collectorSerialLabel})` : ''}`,
      `Event: ${EVENT_META.date} · ${EVENT_META.time}`,
      `Issued: ${formattedDeviceDateTime}`,
      `Total Paid: ${formatINR(res.totalPrice)}`
    );
    return lines.join('\n');
  };

  // Dispatch Push Notification + in-app alert banner whenever a reservation completes
  useEffect(() => {
    if (!reservation) {
      setPushToast(null);
      return;
    }
    const summary = `${reservation.holderName} · ${reservation.ticketId} · SEC ${reservation.sectionId} ROW ${reservation.row} SEAT ${reservation.seatNumber} · ${formatINR(reservation.totalPrice)}${holderPhone.trim() ? ` · Sent to ${holderPhone.trim()}` : ''}`;
    setPushToast(summary);

    try {
      if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'granted') {
        new Notification('OLD AT NEW · Ticket Confirmed!', {
          body: buildConfirmationText(reservation),
        });
      }
    } catch {
      // Notification API unsupported or blocked in iframe
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reservation?.ticketId]);

  const handleCopyTicketId = async () => {
    if (!reservation?.ticketId) return;
    try {
      await navigator.clipboard.writeText(reservation.ticketId);
      setCopiedId(true);
      setTimeout(() => setCopiedId(false), 1800);
    } catch {
      // Clipboard may be unavailable in restricted contexts
    }
  };

  // Edition-specific visual treatments for the ticket frame
  const ticketFrameClass =
    edition === 'collector'
      ? 'p-[3px] bg-gradient-to-br from-[#67e8f9] via-[#a78bfa] to-[#facc15] shadow-[0_0_52px_rgba(99,102,241,0.55),0_24px_65px_rgba(0,0,0,0.65)]'
      : edition === 'paper'
      ? 'p-[6px] bg-[#f4f2ec] shadow-[0_24px_60px_rgba(0,0,0,0.6)]'
      : 'p-0 shadow-[0_0_46px_rgba(11,75,255,0.45),0_24px_65px_rgba(0,0,0,0.65)]';

  return (
    <div className="fixed inset-0 z-30 overflow-y-auto overflow-x-hidden bg-gradient-to-br from-[#051646]/94 via-[#08277a]/90 to-[#041033]/96 backdrop-blur-sm">
      {/* Live Push Notification Toast Banner when booking completes */}
      <AnimatePresence>
        {pushToast && (
          <motion.div
            initial={{ opacity: 0, y: -32 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -24 }}
            className="fixed left-1/2 top-4 z-50 w-[92%] max-w-lg -translate-x-1/2 rounded-xl border border-emerald-400/55 bg-[#06142e]/95 p-3.5 shadow-[0_18px_50px_rgba(0,0,0,0.75)] backdrop-blur-xl print:hidden"
            role="status"
          >
            <div className="flex items-start gap-3">
              <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-emerald-500/20 text-emerald-300">
                <Bell className="h-4 w-4" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="font-mono text-[9.5px] font-bold uppercase tracking-[0.18em] text-emerald-300">
                  TICKET NOTIFICATION DISPATCHED
                </div>
                <p className="mt-0.5 text-xs leading-snug text-white">
                  {pushToast}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPushToast(null)}
                className="font-mono text-[10px] text-slate-400 hover:text-white"
                aria-label="Dismiss notification"
              >
                ✕
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      {/* Giant faint OLD AT NEW display watermark spanning the background */}
      <div className="pointer-events-none fixed inset-0 flex items-center justify-center overflow-hidden">
        <span className="font-display text-[22vw] uppercase leading-none tracking-[-0.02em] text-white/[0.04] whitespace-nowrap">
          OLD AT NEW
        </span>
      </div>

      {/* Atmospheric radial glow */}
      <div className="pointer-events-none fixed inset-0 bg-[radial-gradient(ellipse_60%_50%_at_35%_50%,rgba(25,100,255,0.28),transparent_70%)]" />

      <div className="relative z-10 mx-auto flex min-h-full w-full max-w-[1380px] flex-col justify-center px-5 py-4 sm:px-8 sm:py-4 lg:px-10">
        {/* Top-left header */}
        <div className="flex flex-wrap items-center justify-between gap-4 print:hidden">
          <motion.div
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
          >
            <button
              type="button"
              onClick={onBackToSeat}
              className="group mb-1.5 inline-flex items-center gap-2 rounded-md border border-white/25 bg-white/[0.06] px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.18em] text-white/95 backdrop-blur-md transition-all hover:border-white/55 hover:bg-white/[0.14] active:scale-95"
            >
              <ArrowLeft className="h-3.5 w-3.5 transition-transform group-hover:-translate-x-0.5" />
              <span>BACK TO SEAT</span>
            </button>

            <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
              <h1 className="font-display text-3xl sm:text-4xl md:text-5xl uppercase leading-[0.88] tracking-[0.015em] text-white">
                ROW {seat.row}, SEAT {seat.seatNumber}
              </h1>
              <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-blue-200/90">
                {section.label} · {section.tierLabel} · GATE {section.gate} · {formatINR(seat.price)}
              </p>
            </div>
          </motion.div>

          <div className="hidden md:flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.05] px-3.5 py-1.5 font-mono text-[10px] uppercase tracking-[0.2em] text-blue-100">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-300" />
            <span>{EVENT_META.venue}</span>
          </div>
        </div>

        {/* Main 2-column content: Horizontal Electric-Blue Ticket + Right Sidebar */}
        <div className="my-3 grid grid-cols-1 items-center gap-5 xl:grid-cols-[minmax(0,1fr)_370px] xl:gap-8">
          {/* LEFT: Main Horizontal Electric-Blue Admission Ticket */}
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
            className="mx-auto w-full max-w-[780px]"
          >
            <div
              className={`printable-ticket-root relative rounded-xl transition-all duration-300 ${ticketFrameClass} ${
                edition === 'paper' ? 'printable-paper-cut' : ''
              }`}
            >
              {/* Main Ticket Body + Stub Container */}
              <div className="relative flex flex-col sm:flex-row overflow-hidden rounded-[9px]">
                {/* Holographic sheen overlay for Collector edition */}
                {edition === 'collector' && (
                  <motion.div
                    animate={{ x: ['-120%', '160%'] }}
                    transition={{ duration: 3.8, repeat: Infinity, repeatDelay: 1.5, ease: 'easeInOut' }}
                    className="pointer-events-none absolute inset-y-0 z-30 w-1/3 -skew-x-12 bg-gradient-to-r from-transparent via-white/25 to-transparent print:hidden"
                  />
                )}

                {/* Electric-Blue Main Ticket Face */}
                <div className="relative flex-1 bg-gradient-to-br from-[#0d4eff] via-[#0b4bff] to-[#06299c] p-3 sm:p-4">
                  {/* Collector Edition Gold Top Ribbon */}
                  {edition === 'collector' && (
                    <div className="mb-2 flex items-center justify-between rounded-sm bg-gradient-to-r from-amber-300 via-yellow-200 to-amber-400 px-2.5 py-0.5 font-mono text-[8.5px] font-bold uppercase tracking-[0.2em] text-[#051646]">
                      <span>LIMITED COLLECTOR EDITION</span>
                      <span>{collectorSerialLabel}</span>
                    </div>
                  )}

                  {/* Mobile Edition Digital Header Strip */}
                  {edition === 'mobile' && (
                    <div className="mb-2 flex items-center justify-between font-mono text-[8.5px] uppercase tracking-[0.2em] text-cyan-200">
                      <span>● DIGITAL E-PASS · WALLET READY</span>
                      <span>INSTANT SCAN</span>
                    </div>
                  )}

                  {/* Outer white architectural frame line */}
                  <div className="border-2 border-white/85 p-1">
                    {/* Inner white hairline architectural frame */}
                    <div className="relative border border-white/60 p-3.5 sm:p-4">
                      <div className="flex flex-col sm:flex-row gap-4 sm:gap-5">
                        {/* Left column inside ticket: stacked bold white OLD / AT / NEW */}
                        <div className="flex flex-row sm:flex-col items-baseline sm:items-start justify-between sm:justify-center gap-2 sm:gap-0 sm:pr-4 sm:border-r sm:border-white/30 shrink-0">
                          <span className="font-display text-4xl sm:text-5xl uppercase leading-[0.86] tracking-[0.02em] text-white">
                            OLD
                          </span>
                          <span className="font-mono text-xs sm:text-[13px] font-bold uppercase tracking-[0.28em] text-blue-100 sm:my-1">
                            AT
                          </span>
                          <span className="font-display text-5xl sm:text-6xl uppercase leading-[0.84] tracking-[0.015em] text-white">
                            NEW
                          </span>
                        </div>

                        {/* Right top: Stylized arena court window + overlapping radial seal badge */}
                        <div className="relative flex-1 min-h-[118px] sm:min-h-[132px]">
                          <TicketCourtWindow />
                          {/* Overlapping Parquet colorful radial seal badge */}
                          <ParquetSealBadge className="absolute -right-4 -top-4 sm:-right-5 sm:-top-5 z-20 h-16 w-16 sm:h-[70px] sm:w-[70px] drop-shadow-[0_6px_16px_rgba(0,0,0,0.45)]" />
                        </div>
                      </div>

                      {/* Ticket Holder (Owner Details) Live Strip */}
                      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-white/35 bg-white/[0.08] px-2.5 py-1.5 font-mono">
                        <div className="min-w-0">
                          <span className="block text-[7.5px] uppercase tracking-[0.18em] text-blue-200/85">
                            TICKET HOLDER
                          </span>
                          <span className="block truncate text-xs font-bold uppercase tracking-[0.08em] text-white">
                            {reservation?.holderName || holderName.trim() || 'YOUR NAME HERE'}
                          </span>
                        </div>
                        <div className="min-w-0 text-right">
                          <span className="block text-[7.5px] uppercase tracking-[0.18em] text-blue-200/85">
                            REGISTERED EMAIL
                          </span>
                          <span className="block truncate text-[10px] tracking-[0.04em] text-blue-100">
                            {reservation?.holderEmail || holderEmail.trim() || 'name@email.com'}
                          </span>
                        </div>
                      </div>

                      {/* Bottom metadata grid inside ticket */}
                      <div className="mt-2.5 border-t border-white/45 pt-2.5">
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-3 font-mono text-[10px] sm:text-[11px] uppercase tracking-[0.14em] text-white">
                          <div className="border-r border-white/25 pr-2">
                            <span className="block text-[8px] text-blue-200/80">SECTION</span>
                            <span className="font-bold text-sm">{section.id}</span>
                          </div>
                          <div className="sm:border-r sm:border-white/25 pr-2">
                            <span className="block text-[8px] text-blue-200/80">ROW</span>
                            <span className="font-bold text-sm">{seat.row}</span>
                          </div>
                          <div className="border-r border-white/25 pr-2">
                            <span className="block text-[8px] text-blue-200/80">SEAT</span>
                            <span className="font-bold text-sm">{seat.seatNumber}</span>
                          </div>
                          <div>
                            <span className="block text-[8px] text-blue-200/80">GATE</span>
                            <span className="font-bold text-sm">{section.gate}</span>
                          </div>
                        </div>

                        <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-white/25 pt-1.5 font-mono text-[10px] uppercase tracking-[0.18em] text-blue-100">
                          <span>
                            {EVENT_META.date} <span className="mx-1.5 text-white/45">|</span> {EVENT_META.time}
                          </span>
                          <span className="font-bold text-white">
                            {activeEditionOption.shortLabel}
                          </span>
                        </div>

                        <div className="mt-1 flex flex-wrap items-center justify-between gap-2 font-mono text-[8.5px] uppercase tracking-[0.14em] text-blue-200/80">
                          <span>ISSUED: {formattedDeviceDateTime}</span>
                          <span>ID: {displayTicketId}</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Edition subtle corner stamp */}
                  {edition === 'paper' && (
                    <div className="mt-1.5 flex items-center justify-between font-mono text-[9px] uppercase tracking-[0.2em] text-blue-100/90">
                      <span>✂ CUT ALONG OUTER DASHED LINE</span>
                      <span>400GSM COTTON-RAG DIE-CUT</span>
                    </div>
                  )}
                  {edition === 'collector' && (
                    <div className="mt-1.5 flex items-center justify-between font-mono text-[9px] uppercase tracking-[0.2em] text-amber-200">
                      <span>HOLOGRAPHIC FOIL SERIES</span>
                      <span>ACRYLIC KEEPSAKE READY</span>
                    </div>
                  )}
                </div>

                {/* Perforated Seam with semi-circle notch cutouts */}
                <div className="relative flex sm:flex-col items-center justify-between bg-[#082c9e] sm:bg-transparent">
                  <div className="h-5 w-5 -ml-2.5 sm:ml-0 sm:-mt-2.5 rounded-full bg-[#051646] border border-white/20 shrink-0" />
                  <div className="flex-1 w-full h-px sm:w-px sm:h-full border-t-2 sm:border-t-0 sm:border-l-2 border-dashed border-white/55" />
                  <div className="h-5 w-5 -mr-2.5 sm:mr-0 sm:-mb-2.5 rounded-full bg-[#051646] border border-white/20 shrink-0" />
                </div>

                {/* Attached crisp white ADMIT ONE stub */}
                <div className="ticket-paper relative flex w-full sm:w-[164px] shrink-0 flex-col justify-between p-3.5 text-[#08277a]">
                  <div className="flex items-stretch justify-between gap-2 flex-1">
                    {/* Vertical bold blue ADMIT ONE */}
                    <div className="flex items-center justify-center border-r border-[#08277a]/20 pr-2">
                      <span
                        className="font-display text-lg sm:text-xl uppercase tracking-[0.14em] text-[#0b4bff]"
                        style={{ writingMode: 'vertical-rl', transform: 'rotate(180deg)' }}
                      >
                        ADMIT ONE
                      </span>
                    </div>

                    {/* Stub details */}
                    <div className="flex flex-1 flex-col justify-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.1em]">
                      <div>
                        <div className="text-[8px] text-[#08277a]/60">SECTION</div>
                        <div className="font-display text-2xl leading-none text-[#051646]">
                          {section.id}
                        </div>
                      </div>
                      <div className="flex gap-3">
                        <div>
                          <div className="text-[8px] text-[#08277a]/60">ROW</div>
                          <div className="font-display text-xl leading-none text-[#051646]">
                            {seat.row}
                          </div>
                        </div>
                        <div>
                          <div className="text-[8px] text-[#08277a]/60">SEAT</div>
                          <div className="font-display text-xl leading-none text-[#051646]">
                            {seat.seatNumber}
                          </div>
                        </div>
                      </div>
                      <div className="truncate border-t border-[#08277a]/15 pt-1 text-[8px] font-bold text-[#051646]">
                        {reservation?.holderName || holderName.trim() || 'GUEST PASS'}
                      </div>
                      <div className="text-[8.5px] font-bold text-[#0b4bff]">
                        {EVENT_META.dateShort} · {EVENT_META.time}
                      </div>
                    </div>
                  </div>

                  {/* Real scannable QR code + Barcode strip (all 3 editions) */}
                  <div className="mt-2.5 border-t border-[#08277a]/20 pt-2">
                    {qrDataUrl && (
                      <div className="mb-1.5 flex flex-col items-center justify-center">
                        <div className="rounded border border-[#0b4bff]/35 bg-white p-1 shadow-sm">
                          <img
                            src={qrDataUrl}
                            alt={`Scannable QR code for ticket ${displayTicketId}`}
                            className="h-[74px] w-[74px] sm:h-[82px] sm:w-[82px] object-contain"
                          />
                        </div>
                        <span className="mt-0.5 font-mono text-[6.5px] font-bold uppercase tracking-[0.14em] text-[#08277a]/75">
                          SCAN FOR TICKET INFO
                        </span>
                      </div>
                    )}
                    <div className="barcode-horizontal h-6 w-full rounded-[1px]" />
                    <div className="mt-1 truncate text-center font-mono text-[8px] font-bold tracking-[0.14em] text-[#051646]">
                      {reservation?.barcode || displayTicketId}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Subtle caption under ticket */}
            <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2 px-1 font-mono text-[10px] uppercase tracking-[0.18em] text-blue-200/75 print:hidden">
              <span>{EVENT_META.tagline} · {EVENT_META.brand}</span>
              <span>{EVENT_META.subline}</span>
            </div>
          </motion.div>

          {/* RIGHT SIDEBAR: Edition Picker & Checkout Form OR Confirmed Pass */}
          <motion.div
            initial={{ opacity: 0, x: 18 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.48, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
            className="w-full rounded-2xl border border-white/20 bg-[#041033]/85 p-3.5 sm:p-4 shadow-[0_20px_50px_rgba(0,0,0,0.55)] backdrop-blur-xl print:hidden"
          >
            <AnimatePresence mode="wait">
              {reservation ? (
                <motion.div
                  key="confirmed-pass"
                  initial={{ opacity: 0, scale: 0.96 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.32 }}
                  className="flex flex-col gap-4"
                >
                  <div className="flex items-center gap-3">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-emerald-400/50 bg-emerald-500/20 text-emerald-300">
                      <Check className="h-6 w-6 stroke-[2.5]" />
                    </div>
                    <div>
                      <div className="font-mono text-[10px] uppercase tracking-[0.22em] text-emerald-300">
                        RESERVATION CONFIRMED
                      </div>
                      <h2 className="font-display text-3xl uppercase leading-none text-white">
                        YOU&apos;RE IN.
                      </h2>
                    </div>
                  </div>

                  {/* Ticket ID pill with copy */}
                  <div className="rounded-xl border border-[#3d7eff]/50 bg-[#0b4bff]/20 p-3.5">
                    <div className="font-mono text-[10px] uppercase tracking-[0.2em] text-blue-200">
                      CONFIRMED PASS ID
                    </div>
                    <div className="mt-1 flex items-center justify-between gap-2">
                      <span className="font-mono text-lg sm:text-xl font-bold tracking-[0.06em] text-white">
                        {reservation.ticketId}
                      </span>
                      <button
                        type="button"
                        onClick={handleCopyTicketId}
                        title="Copy Ticket ID"
                        className="inline-flex items-center gap-1 rounded-md border border-white/20 bg-white/10 px-2 py-1 font-mono text-[10px] uppercase text-white transition hover:bg-white/20"
                      >
                        {copiedId ? <Check className="h-3 w-3 text-emerald-300" /> : <Copy className="h-3 w-3" />}
                        <span>{copiedId ? 'COPIED' : 'COPY'}</span>
                      </button>
                    </div>
                  </div>

                  <p className="text-xs leading-relaxed text-slate-200/90">
                    Your seat in <span className="font-semibold text-white">Section {reservation.sectionId}, Row {reservation.row}, Seat {reservation.seatNumber}</span> is permanently reserved for{' '}
                    <span className="font-semibold text-white">{reservation.holderName}</span>. Confirmation sent to{' '}
                    <span className="font-mono text-[11px] text-blue-200">{reservation.holderEmail}</span>.
                  </p>

                  {/* Final receipt breakdown */}
                  <div className="space-y-1.5 rounded-lg border border-white/10 bg-white/[0.03] p-3 font-mono text-[11px]">
                    <div className="flex justify-between text-slate-300">
                      <span>Edition</span>
                      <span className="uppercase text-white">{reservation.edition}</span>
                    </div>
                    <div className="flex justify-between text-slate-300">
                      <span>Seat Price</span>
                      <span>{formatINR(reservation.seatPrice)}</span>
                    </div>
                    <div className="flex justify-between text-slate-300">
                      <span>Edition Fee</span>
                      <span>{reservation.editionFee > 0 ? formatINR(reservation.editionFee) : 'FREE'}</span>
                    </div>
                    <div className="flex justify-between text-slate-300">
                      <span>Service Fee</span>
                      <span>{formatINR(reservation.serviceFee)}</span>
                    </div>
                    <div className="mt-1 flex justify-between border-t border-white/15 pt-2 text-sm font-bold text-white">
                      <span>TOTAL PAID</span>
                      <span>{formatINR(reservation.totalPrice)}</span>
                    </div>
                  </div>

                  <div className="mt-1 flex flex-col gap-2">
                    <div className="grid grid-cols-2 gap-2">
                      <a
                        href={`https://wa.me/${holderPhone.replace(/[^0-9]/g, '')}?text=${encodeURIComponent(
                          buildConfirmationText(reservation)
                        )}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center justify-center gap-1.5 rounded-lg border border-emerald-400/50 bg-emerald-500/20 px-3 py-2 font-mono text-[10px] font-bold uppercase tracking-[0.12em] text-emerald-200 transition hover:bg-emerald-500/35 hover:text-white"
                      >
                        <MessageSquare className="h-3.5 w-3.5" />
                        <span>WHATSAPP</span>
                      </a>
                      <a
                        href={`sms:${holderPhone.replace(/[^0-9+]/g, '')}?body=${encodeURIComponent(
                          buildConfirmationText(reservation)
                        )}`}
                        className="flex items-center justify-center gap-1.5 rounded-lg border border-sky-400/45 bg-sky-500/20 px-3 py-2 font-mono text-[10px] font-bold uppercase tracking-[0.12em] text-sky-200 transition hover:bg-sky-500/35 hover:text-white"
                      >
                        <Bell className="h-3.5 w-3.5" />
                        <span>SEND SMS</span>
                      </a>
                    </div>

                    <button
                      type="button"
                      onClick={() => window.print()}
                      className="flex w-full items-center justify-center gap-2 rounded-lg border border-[#74a6ff] bg-[#0b4bff] px-4 py-2.5 font-condensed text-sm font-extrabold uppercase tracking-[0.16em] text-white shadow-[0_0_24px_rgba(11,75,255,0.55)] transition hover:bg-[#1964ff] active:scale-[0.98]"
                    >
                      <Printer className="h-4 w-4" />
                      <span>PRINT TICKET</span>
                    </button>

                    <button
                      type="button"
                      onClick={onBookAnother}
                      className="flex w-full items-center justify-center gap-2 rounded-lg border border-white/20 bg-white/[0.05] px-4 py-2 font-condensed text-xs font-bold uppercase tracking-[0.16em] text-slate-200 transition hover:border-white/40 hover:bg-white/[0.1] hover:text-white active:scale-[0.98]"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      <span>BOOK ANOTHER SEAT</span>
                    </button>
                  </div>
                </motion.div>
              ) : (
                <motion.form
                  key="checkout-form"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  onSubmit={handleSubmit}
                  className="flex flex-col gap-2.5"
                >
                  <div>
                    <div className="font-mono text-[10px] uppercase tracking-[0.22em] text-blue-300">
                      TICKET FORMAT
                    </div>
                    <h2 className="font-display text-2xl uppercase leading-none text-white">
                      CHOOSE THE EDITION
                    </h2>
                  </div>

                  {/* 3 Edition Option Cards */}
                  <div className="flex flex-col gap-1.5">
                    {DELIVERY_OPTIONS.map((opt) => {
                      const Icon = EDITION_ICONS[opt.id];
                      const active = edition === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => onEditionChange(opt.id)}
                          aria-pressed={active}
                          className={[
                            'group flex w-full items-start gap-2.5 rounded-xl border p-2.5 text-left transition-all duration-150',
                            active
                              ? 'border-[#6da0ff] bg-[#0b4bff]/35 shadow-[0_0_20px_rgba(11,75,255,0.4)]'
                              : 'border-white/15 bg-white/[0.04] hover:border-white/35 hover:bg-white/[0.08]',
                          ].join(' ')}
                        >
                          <div
                            className={[
                              'mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border',
                              active
                                ? 'border-white/50 bg-[#0b4bff] text-white'
                                : 'border-white/15 bg-white/[0.06] text-blue-200',
                            ].join(' ')}
                          >
                            <Icon className="h-3.5 w-3.5" />
                          </div>

                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-condensed text-sm font-extrabold uppercase tracking-[0.12em] text-white">
                                {opt.label}
                              </span>
                              <span
                                className={[
                                  'font-mono text-xs font-bold',
                                  active ? 'text-white' : 'text-blue-200',
                                ].join(' ')}
                              >
                                {opt.fee === 0 ? '+₹0' : `+${formatINR(opt.fee)}`}
                              </span>
                            </div>
                            <p className="mt-0.5 line-clamp-1 text-[10px] leading-snug text-slate-300/85">
                              {opt.description}
                            </p>
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  {/* Holder Name & Email inputs */}
                  <div className="grid grid-cols-1 gap-1.5 border-t border-white/15 pt-2">
                    <div>
                      <label
                        htmlFor="holder-name"
                        className="mb-0.5 block font-mono text-[9px] uppercase tracking-[0.16em] text-blue-200"
                      >
                        Holder Name
                      </label>
                      <input
                        id="holder-name"
                        type="text"
                        required
                        value={holderName}
                        onChange={(e) => {
                          setHolderName(e.target.value);
                          if (formError) setFormError(null);
                        }}
                        placeholder="Jordan Rivers"
                        className="w-full rounded-lg border border-white/20 bg-white/[0.06] px-3 py-1.5 text-xs text-white placeholder-slate-400 outline-none transition focus:border-[#5b92ff] focus:bg-white/[0.1] focus:ring-1 focus:ring-[#5b92ff]"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="holder-email"
                        className="mb-0.5 block font-mono text-[9px] uppercase tracking-[0.16em] text-blue-200"
                      >
                        Email Address
                      </label>
                      <input
                        id="holder-email"
                        type="email"
                        required
                        value={holderEmail}
                        onChange={(e) => {
                          setHolderEmail(e.target.value);
                          if (formError) setFormError(null);
                        }}
                        placeholder="jordan@parquet.arena"
                        className="w-full rounded-lg border border-white/20 bg-white/[0.06] px-3 py-1.5 text-xs text-white placeholder-slate-400 outline-none transition focus:border-[#5b92ff] focus:bg-white/[0.1] focus:ring-1 focus:ring-[#5b92ff]"
                      />
                    </div>
                  </div>

                  {/* Live booking summary */}
                  <div className="space-y-1 rounded-lg border border-white/15 bg-white/[0.04] p-2.5 font-mono text-[10.5px]">
                    <div className="flex justify-between text-slate-300">
                      <span>
                        Seat ({section.id}-{seat.row}-{seat.seatNumber})
                      </span>
                      <span className="text-white">{formatINR(seat.price)}</span>
                    </div>
                    <div className="flex justify-between text-slate-300">
                      <span>{activeEditionOption.label} Edition</span>
                      <span className="text-white">
                        {activeEditionOption.fee === 0 ? 'FREE' : `+${formatINR(activeEditionOption.fee)}`}
                      </span>
                    </div>
                    <div className="flex justify-between text-slate-300">
                      <span>Service Fee</span>
                      <span className="text-white">{formatINR(SERVICE_FEE)}</span>
                    </div>
                    <div className="mt-1 flex justify-between border-t border-white/15 pt-2 text-sm font-bold text-white">
                      <span>TOTAL</span>
                      <span>{formatINR(totalPrice)}</span>
                    </div>
                  </div>

                  {(formError || errorMessage) && (
                    <div
                      role="alert"
                      className="flex items-start gap-2 rounded-lg border border-red-400/45 bg-red-500/20 px-3 py-2 text-xs text-red-200"
                    >
                      <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-red-300" />
                      <span>{formError || errorMessage}</span>
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="flex w-full items-center justify-center gap-2 rounded-lg border border-[#74a6ff] bg-[#0b4bff] px-4 py-3 font-condensed text-sm sm:text-base font-extrabold uppercase tracking-[0.14em] text-white shadow-[0_0_28px_rgba(11,75,255,0.65)] transition-all hover:bg-[#1964ff] hover:shadow-[0_0_36px_rgba(25,100,255,0.9)] disabled:cursor-not-allowed disabled:opacity-65 active:scale-[0.98]"
                  >
                    {isSubmitting ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        <span>RESERVING SEAT...</span>
                      </>
                    ) : (
                      <span>CONFIRM &amp; RESERVE SEAT</span>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="flex w-full items-center justify-center gap-2 rounded-lg border border-white/25 bg-white/[0.06] px-4 py-2 font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-blue-100 transition hover:border-white/50 hover:bg-white/[0.12] hover:text-white active:scale-[0.98]"
                  >
                    <Printer className="h-3.5 w-3.5" />
                    <span>PRINT {activeEditionOption.label} TICKET</span>
                  </button>
                </motion.form>
              )}
            </AnimatePresence>
          </motion.div>
        </div>

        <div className="h-2 print:hidden" />
      </div>
    </div>
  );
};

export default TicketCheckout;
