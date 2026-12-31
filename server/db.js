import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DATA_DIR = path.join(__dirname, 'data');
const STORE_PATH = path.join(DATA_DIR, 'store.json');

// Mirror of src/lib/arenaGeometry.ts constants so server remains zero-build ESM.
const LOWER_RX_INNER = 20.5;
const LOWER_RZ_INNER = 14.5;
const LOWER_RX_OUTER = 34.5;
const LOWER_RZ_OUTER = 28.0;
const LOWER_Y_BASE = 1.1;
const LOWER_Y_TOP = 9.2;

export const ARENA_ROWS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J'];
export const SEATS_PER_ROW = 16;
export const SERVICE_FEE = 1500;

export const EDITION_FEES = {
  mobile: 0,
  paper: 1200,
  collector: 4000,
};

export const BASE_SECTIONS = [
  { id: '101', index: 1, label: 'SECTION 101', tier: 'lower', tierLabel: 'Lower bowl', angleRad: -Math.PI / 2, arcSpanRad: (Math.PI * 2) / 12, priceFrom: 28500, distanceMeters: 14, elevationMeters: 4, viewingAngleDeg: 0, gate: 1, rows: ARENA_ROWS, seatsPerRow: SEATS_PER_ROW, description: 'Center sideline opposite broadcast desk.' },
  { id: '102', index: 2, label: 'SECTION 102', tier: 'lower', tierLabel: 'Lower bowl', angleRad: -Math.PI / 2 + Math.PI / 6, arcSpanRad: (Math.PI * 2) / 12, priceFrom: 24500, distanceMeters: 15, elevationMeters: 4, viewingAngleDeg: 28, gate: 1, rows: ARENA_ROWS, seatsPerRow: SEATS_PER_ROW, description: 'Right wing lower bowl overlooking the east arc.' },
  { id: '103', index: 3, label: 'SECTION 103', tier: 'lower', tierLabel: 'Lower bowl', angleRad: -Math.PI / 2 + (2 * Math.PI) / 6, arcSpanRad: (Math.PI * 2) / 12, priceFrom: 19900, distanceMeters: 18, elevationMeters: 5, viewingAngleDeg: 58, gate: 1, rows: ARENA_ROWS, seatsPerRow: SEATS_PER_ROW, description: 'Corner angle behind the east three-point line.' },
  { id: '104', index: 4, label: 'SECTION 104', tier: 'lower', tierLabel: 'Lower bowl', angleRad: 0, arcSpanRad: (Math.PI * 2) / 12, priceFrom: 21500, distanceMeters: 17, elevationMeters: 4, viewingAngleDeg: 90, gate: 2, rows: ARENA_ROWS, seatsPerRow: SEATS_PER_ROW, description: 'Direct baseline behind the NEW basket.' },
  { id: '105', index: 5, label: 'SECTION 105', tier: 'lower', tierLabel: 'Lower bowl', angleRad: Math.PI / 6, arcSpanRad: (Math.PI * 2) / 12, priceFrom: 20500, distanceMeters: 18, elevationMeters: 5, viewingAngleDeg: 62, gate: 2, rows: ARENA_ROWS, seatsPerRow: SEATS_PER_ROW, description: 'South-east corner facing the slam dunk rim.' },
  { id: '106', index: 6, label: 'SECTION 106', tier: 'lower', tierLabel: 'Lower bowl', angleRad: (2 * Math.PI) / 6, arcSpanRad: (Math.PI * 2) / 12, priceFrom: 25900, distanceMeters: 15, elevationMeters: 4, viewingAngleDeg: 32, gate: 2, rows: ARENA_ROWS, seatsPerRow: SEATS_PER_ROW, description: 'Near-side wing with full view of the home bench.' },
  { id: '107', index: 7, label: 'SECTION 107', tier: 'lower', tierLabel: 'Lower bowl', angleRad: Math.PI / 2, arcSpanRad: (Math.PI * 2) / 12, priceFrom: 31900, distanceMeters: 13, elevationMeters: 4, viewingAngleDeg: 0, gate: 3, rows: ARENA_ROWS, seatsPerRow: SEATS_PER_ROW, description: 'Prime dead-center sideline behind the scorer table.' },
  { id: '108', index: 8, label: 'SECTION 108', tier: 'lower', tierLabel: 'Lower bowl', angleRad: Math.PI / 2 + Math.PI / 6, arcSpanRad: (Math.PI * 2) / 12, priceFrom: 26500, distanceMeters: 15, elevationMeters: 4, viewingAngleDeg: 26, gate: 3, rows: ARENA_ROWS, seatsPerRow: SEATS_PER_ROW, description: 'Sideline west wing with clear lane sightlines.' },
  { id: '109', index: 9, label: 'SECTION 109', tier: 'lower', tierLabel: 'Lower bowl', angleRad: Math.PI / 2 + (2 * Math.PI) / 6, arcSpanRad: (Math.PI * 2) / 12, priceFrom: 20900, distanceMeters: 18, elevationMeters: 5, viewingAngleDeg: 58, gate: 4, rows: ARENA_ROWS, seatsPerRow: SEATS_PER_ROW, description: 'South-west corner looking straight down the paint.' },
  { id: '110', index: 10, label: 'SECTION 110', tier: 'lower', tierLabel: 'Lower bowl', angleRad: Math.PI, arcSpanRad: (Math.PI * 2) / 12, priceFrom: 22000, distanceMeters: 17, elevationMeters: 4, viewingAngleDeg: 90, gate: 4, rows: ARENA_ROWS, seatsPerRow: SEATS_PER_ROW, description: 'Baseline endzone directly behind the OLD basket.' },
  { id: '111', index: 11, label: 'SECTION 111', tier: 'lower', tierLabel: 'Lower bowl', angleRad: Math.PI + Math.PI / 6, arcSpanRad: (Math.PI * 2) / 12, priceFrom: 26500, distanceMeters: 15, elevationMeters: 5, viewingAngleDeg: 32, gate: 3, rows: ARENA_ROWS, seatsPerRow: SEATS_PER_ROW, description: 'Signature lower-bowl angle facing the showcase rim.' },
  { id: '112', index: 12, label: 'SECTION 112', tier: 'lower', tierLabel: 'Lower bowl', angleRad: Math.PI + (2 * Math.PI) / 6, arcSpanRad: (Math.PI * 2) / 12, priceFrom: 25500, distanceMeters: 15, elevationMeters: 4, viewingAngleDeg: 28, gate: 4, rows: ARENA_ROWS, seatsPerRow: SEATS_PER_ROW, description: 'North-west sideline overlooking the OLD bench.' },
];

// Deterministic reserved counts per section (~12% to ~28% of 160 seats).
// Section 111 is pinned to EXACTLY 22 reserved seats -> 138 available seats.
const RESERVED_COUNTS_BY_SECTION = {
  '101': 34,
  '102': 27,
  '103': 21,
  '104': 31,
  '105': 24,
  '106': 36,
  '107': 44,
  '108': 29,
  '109': 20,
  '110': 26,
  '111': 22,
  '112': 30,
};

function seededRandom(seed) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

/**
 * Row-based dynamic pricing (INR):
 * Row A (rowIndex 0) highest, Row J (rowIndex 9) lowest at section.priceFrom.
 * For Section 111 (priceFrom ₹26,500), Row H (rowIndex 7) computes to ₹30,000.
 */
function computeSeatPrice(section, rowIndex) {
  const rowsFromBack = section.rows.length - 1 - rowIndex;
  const raw = section.priceFrom + rowsFromBack * 1750;
  const rounded = Math.round(raw / 100) * 100;
  return Math.max(section.priceFrom, rounded);
}

function computeSeatMetrics(section, rowIndex, seatNumber) {
  const tRow = rowIndex / Math.max(1, ARENA_ROWS.length - 1);
  const usableArc = section.arcSpanRad * 0.80;
  const tSeat = (seatNumber - 1) / Math.max(1, SEATS_PER_ROW - 1) - 0.5;
  const angle = section.angleRad + tSeat * usableArc;

  const rx = LOWER_RX_INNER + tRow * (LOWER_RX_OUTER - LOWER_RX_INNER - 1.2);
  const rz = LOWER_RZ_INNER + tRow * (LOWER_RZ_OUTER - LOWER_RZ_INNER - 1.2);
  const y = LOWER_Y_BASE + tRow * (LOWER_Y_TOP - LOWER_Y_BASE);

  const x = Math.cos(angle) * rx;
  const z = Math.sin(angle) * rz;

  const distanceMeters = Math.max(6, Math.round(Math.hypot(x, z) - 8));
  const elevationMeters = Math.max(1.5, Math.round((y + 1.15) * 10) / 10);

  // Subtle horizontal angle variation across the section width
  const seatOffsetDeg = Math.round(tSeat * 12);
  const viewingAngleDeg = Math.max(0, Math.min(90, section.viewingAngleDeg + seatOffsetDeg));

  return { distanceMeters, elevationMeters, viewingAngleDeg };
}

function pickReservedSeatIds(section, count) {
  const rng = seededRandom(Number(section.id) * 7919 + 42);
  const candidates = [];

  for (let r = 0; r < section.rows.length; r++) {
    const row = section.rows[r];
    for (let s = 1; s <= section.seatsPerRow; s++) {
      const seatId = `${section.id}-${row}-${s}`;
      // Always keep the showcase seat 111-H-5 available
      if (seatId === '111-H-5') continue;
      candidates.push(seatId);
    }
  }

  // Deterministic Fisher-Yates shuffle
  for (let i = candidates.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = candidates[i];
    candidates[i] = candidates[j];
    candidates[j] = tmp;
  }

  return new Set(candidates.slice(0, count));
}

function buildSeedStore() {
  const seatsBySection = {};

  for (const section of BASE_SECTIONS) {
    const reservedCount = RESERVED_COUNTS_BY_SECTION[section.id] ?? 24;
    const reservedIds = pickReservedSeatIds(section, reservedCount);
    const seats = [];

    for (let rowIndex = 0; rowIndex < section.rows.length; rowIndex++) {
      const row = section.rows[rowIndex];
      const price = computeSeatPrice(section, rowIndex);

      for (let seatNumber = 1; seatNumber <= section.seatsPerRow; seatNumber++) {
        const id = `${section.id}-${row}-${seatNumber}`;
        const metrics = computeSeatMetrics(section, rowIndex, seatNumber);

        seats.push({
          id,
          sectionId: section.id,
          row,
          rowIndex,
          seatNumber,
          price,
          status: reservedIds.has(id) ? 'reserved' : 'available',
          distanceMeters: metrics.distanceMeters,
          elevationMeters: metrics.elevationMeters,
          viewingAngleDeg: metrics.viewingAngleDeg,
        });
      }
    }

    seatsBySection[section.id] = seats;
  }

  return {
    version: 1,
    seededAt: new Date().toISOString(),
    seatsBySection,
    reservations: [],
  };
}

function ensureStoreFile() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(STORE_PATH)) {
    const seeded = buildSeedStore();
    writeStore(seeded);
    return seeded;
  }
  return readStore();
}

function readStore() {
  try {
    const raw = fs.readFileSync(STORE_PATH, 'utf8');
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || !parsed.seatsBySection || !Array.isArray(parsed.reservations)) {
      throw new Error('Malformed store.json');
    }
    return parsed;
  } catch {
    const seeded = buildSeedStore();
    writeStore(seeded);
    return seeded;
  }
}

function writeStore(store) {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const tmpPath = `${STORE_PATH}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(store, null, 2), 'utf8');
  fs.renameSync(tmpPath, STORE_PATH);
}

// Auto-create store.json on module import / server startup
let storeCache = ensureStoreFile();

function createHttpError(status, message) {
  const err = new Error(message);
  err.status = status;
  return err;
}

function generateTicketSuffix() {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = crypto.randomBytes(4);
  let out = '';
  for (let i = 0; i < 4; i++) {
    out += alphabet[bytes[i] % alphabet.length];
  }
  return out;
}

export function getSections() {
  return BASE_SECTIONS.map((section) => {
    const seats = storeCache.seatsBySection[section.id] ?? [];
    const totalSeats = seats.length;
    const availableCount = seats.reduce((acc, s) => acc + (s.status === 'available' ? 1 : 0), 0);
    return {
      ...section,
      availableCount,
      totalSeats,
    };
  });
}

export function getSectionSeats(sectionId) {
  const normalized = String(sectionId ?? '').trim();
  const seats = storeCache.seatsBySection[normalized];
  if (!seats) {
    return null;
  }
  return seats.map((seat) => ({ ...seat }));
}

export function reserveSeat({ sectionId, row, seatNumber, edition = 'mobile', holderName, holderEmail }) {
  const secId = String(sectionId ?? '').trim();
  const rowUpper = String(row ?? '').trim().toUpperCase();
  const seatNum = Number(seatNumber);
  const editionKey = String(edition ?? 'mobile').trim().toLowerCase();
  const name = String(holderName ?? '').trim();
  const email = String(holderEmail ?? '').trim();

  const section = BASE_SECTIONS.find((s) => s.id === secId);
  if (!section) {
    throw createHttpError(400, `Invalid section "${secId}".`);
  }
  if (!section.rows.includes(rowUpper)) {
    throw createHttpError(400, `Invalid row "${rowUpper}" for section ${secId}.`);
  }
  if (!Number.isInteger(seatNum) || seatNum < 1 || seatNum > section.seatsPerRow) {
    throw createHttpError(400, `Invalid seat number "${seatNumber}". Must be 1-${section.seatsPerRow}.`);
  }
  if (!(editionKey in EDITION_FEES)) {
    throw createHttpError(400, `Invalid delivery edition "${edition}".`);
  }
  if (name.length < 2) {
    throw createHttpError(400, 'Please enter a valid holder name.');
  }
  if (!email.includes('@') || email.length < 5) {
    throw createHttpError(400, 'Please enter a valid email address.');
  }

  const seats = storeCache.seatsBySection[secId];
  const target = seats?.find((s) => s.row === rowUpper && s.seatNumber === seatNum);
  if (!target) {
    throw createHttpError(404, `Seat ${secId}-${rowUpper}-${seatNum} not found.`);
  }
  if (target.status === 'reserved') {
    throw createHttpError(409, `Seat ${secId} Row ${rowUpper} Seat ${seatNum} is already reserved.`);
  }

  const suffix = generateTicketSuffix();
  const ticketId = `OAN-${secId}${rowUpper}${seatNum}-${suffix}`;
  const barcode = `PARQUET-${secId}${rowUpper}${seatNum}-20260212-${suffix}`;
  const seatPrice = target.price;
  const editionFee = EDITION_FEES[editionKey];
  const serviceFee = SERVICE_FEE;
  const totalPrice = seatPrice + editionFee + serviceFee;

  const reservation = {
    ticketId,
    sectionId: secId,
    row: rowUpper,
    seatNumber: seatNum,
    gate: section.gate,
    edition: editionKey,
    seatPrice,
    editionFee,
    serviceFee,
    totalPrice,
    holderName: name,
    holderEmail: email,
    createdAt: new Date().toISOString(),
    barcode,
  };

  target.status = 'reserved';
  storeCache.reservations.unshift(reservation);
  writeStore(storeCache);

  return { ...reservation };
}

export function getReservation(ticketId) {
  const id = String(ticketId ?? '').trim().toUpperCase();
  const found = storeCache.reservations.find((r) => r.ticketId.toUpperCase() === id);
  return found ? { ...found } : null;
}

export function listReservations() {
  return storeCache.reservations.map((r) => ({ ...r }));
}

export function resetStore() {
  storeCache = buildSeedStore();
  writeStore(storeCache);
  return {
    sections: getSections(),
    reservationsCount: storeCache.reservations.length,
    seededAt: storeCache.seededAt,
  };
}
