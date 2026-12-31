import {
  DELIVERY_OPTIONS,
  SERVICE_FEE,
  type DeliveryEdition,
  type ReservationResponse,
  type SeatRecord,
  type SectionInfo,
} from '../types/arena';
import {
  ARENA_ROWS,
  BASE_SECTIONS,
  LOWER_RX_INNER,
  LOWER_RX_OUTER,
  LOWER_RZ_INNER,
  LOWER_RZ_OUTER,
  LOWER_Y_BASE,
  LOWER_Y_TOP,
  SEATS_PER_ROW,
  seededRandom,
} from './arenaGeometry';

export interface CreateReservationPayload {
  sectionId: string;
  row: string;
  seatNumber: number;
  edition: DeliveryEdition;
  holderName: string;
  holderEmail: string;
}

export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

const LOCAL_STORAGE_KEY = 'old_at_new_store_v1';
const API_BASE = '';
const REQUEST_TIMEOUT_MS = 4000;

let backendConnected = false;

export function isBackendConnected(): boolean {
  return backendConnected;
}

export function getDataSource(): 'api' | 'local' {
  return backendConnected ? 'api' : 'local';
}

// Keep deterministic counts identical to server/db.js for static preview fallback.
const RESERVED_COUNTS_BY_SECTION: Record<string, number> = {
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

interface LocalStore {
  version: number;
  seatsBySection: Record<string, SeatRecord[]>;
  reservations: ReservationResponse[];
}

function computeSeatPrice(priceFrom: number, rowCount: number, rowIndex: number): number {
  const rowsFromBack = rowCount - 1 - rowIndex;
  const raw = priceFrom + rowsFromBack * 1750;
  const rounded = Math.round(raw / 100) * 100;
  return Math.max(priceFrom, rounded);
}

function computeSeatMetrics(
  section: (typeof BASE_SECTIONS)[number],
  rowIndex: number,
  seatNumber: number
) {
  const tRow = rowIndex / Math.max(1, ARENA_ROWS.length - 1);
  const usableArc = section.arcSpanRad * 0.8;
  const tSeat = (seatNumber - 1) / Math.max(1, SEATS_PER_ROW - 1) - 0.5;
  const angle = section.angleRad + tSeat * usableArc;

  const rx = LOWER_RX_INNER + tRow * (LOWER_RX_OUTER - LOWER_RX_INNER - 1.2);
  const rz = LOWER_RZ_INNER + tRow * (LOWER_RZ_OUTER - LOWER_RZ_INNER - 1.2);
  const y = LOWER_Y_BASE + tRow * (LOWER_Y_TOP - LOWER_Y_BASE);

  const x = Math.cos(angle) * rx;
  const z = Math.sin(angle) * rz;

  const distanceMeters = Math.max(6, Math.round(Math.hypot(x, z) - 8));
  const elevationMeters = Math.max(1.5, Math.round((y + 1.15) * 10) / 10);
  const seatOffsetDeg = Math.round(tSeat * 12);
  const viewingAngleDeg = Math.max(0, Math.min(90, section.viewingAngleDeg + seatOffsetDeg));

  return { distanceMeters, elevationMeters, viewingAngleDeg };
}

function pickReservedSeatIds(section: (typeof BASE_SECTIONS)[number], count: number): Set<string> {
  const rng = seededRandom(Number(section.id) * 7919 + 42);
  const candidates: string[] = [];

  for (let r = 0; r < section.rows.length; r++) {
    const row = section.rows[r];
    for (let s = 1; s <= section.seatsPerRow; s++) {
      const seatId = `${section.id}-${row}-${s}`;
      if (seatId === '111-H-5') continue;
      candidates.push(seatId);
    }
  }

  for (let i = candidates.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = candidates[i];
    candidates[i] = candidates[j];
    candidates[j] = tmp;
  }

  return new Set(candidates.slice(0, count));
}

function buildLocalSeed(): LocalStore {
  const seatsBySection: Record<string, SeatRecord[]> = {};

  for (const section of BASE_SECTIONS) {
    const reservedCount = RESERVED_COUNTS_BY_SECTION[section.id] ?? 24;
    const reservedIds = pickReservedSeatIds(section, reservedCount);
    const seats: SeatRecord[] = [];

    for (let rowIndex = 0; rowIndex < section.rows.length; rowIndex++) {
      const row = section.rows[rowIndex];
      const price = computeSeatPrice(section.priceFrom, section.rows.length, rowIndex);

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
    seatsBySection,
    reservations: [],
  };
}

let memoryFallback: LocalStore | null = null;

function readLocalStore(): LocalStore {
  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      const raw = window.localStorage.getItem(LOCAL_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as LocalStore;
        if (parsed && parsed.seatsBySection && Array.isArray(parsed.reservations)) {
          return parsed;
        }
      }
    } catch {
      // Ignore storage access errors and fall back to memory store
    }
  }
  if (!memoryFallback) {
    memoryFallback = buildLocalSeed();
    writeLocalStore(memoryFallback);
  }
  return memoryFallback;
}

function writeLocalStore(store: LocalStore): void {
  memoryFallback = store;
  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      window.localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(store));
    } catch {
      // Ignore quota/privacy mode errors
    }
  }
}

function localGetSections(): SectionInfo[] {
  const store = readLocalStore();
  return BASE_SECTIONS.map((section) => {
    const seats = store.seatsBySection[section.id] ?? [];
    const totalSeats = seats.length;
    const availableCount = seats.reduce((acc, s) => acc + (s.status === 'available' ? 1 : 0), 0);
    return {
      ...section,
      availableCount,
      totalSeats,
    };
  });
}

function localGetSectionSeats(sectionId: string): SeatRecord[] {
  const store = readLocalStore();
  const seats = store.seatsBySection[sectionId];
  if (!seats) {
    throw new ApiError(404, `Section "${sectionId}" not found.`);
  }
  return seats.map((s) => ({ ...s }));
}

function generateLocalTicketSuffix(): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = '';
  for (let i = 0; i < 4; i++) {
    out += alphabet[Math.floor(Math.random() * alphabet.length)];
  }
  return out;
}

function localCreateReservation(payload: CreateReservationPayload): ReservationResponse {
  const store = readLocalStore();
  const secId = payload.sectionId.trim();
  const rowUpper = payload.row.trim().toUpperCase();
  const seatNum = Number(payload.seatNumber);
  const name = payload.holderName.trim();
  const email = payload.holderEmail.trim();

  const section = BASE_SECTIONS.find((s) => s.id === secId);
  if (!section) throw new ApiError(400, `Invalid section "${secId}".`);
  if (!section.rows.includes(rowUpper)) throw new ApiError(400, `Invalid row "${rowUpper}".`);
  if (!Number.isInteger(seatNum) || seatNum < 1 || seatNum > section.seatsPerRow) {
    throw new ApiError(400, `Invalid seat number "${seatNum}".`);
  }
  const editionOpt = DELIVERY_OPTIONS.find((opt) => opt.id === payload.edition);
  if (!editionOpt) throw new ApiError(400, `Invalid edition "${payload.edition}".`);
  if (name.length < 2) throw new ApiError(400, 'Please enter a valid holder name.');
  if (!email.includes('@') || email.length < 5) throw new ApiError(400, 'Please enter a valid email address.');

  const seats = store.seatsBySection[secId];
  const target = seats?.find((s) => s.row === rowUpper && s.seatNumber === seatNum);
  if (!target) throw new ApiError(404, `Seat ${secId}-${rowUpper}-${seatNum} not found.`);
  if (target.status === 'reserved') {
    throw new ApiError(409, `Seat ${secId} Row ${rowUpper} Seat ${seatNum} is already reserved.`);
  }

  const suffix = generateLocalTicketSuffix();
  const ticketId = `OAN-${secId}${rowUpper}${seatNum}-${suffix}`;
  const barcode = `PARQUET-${secId}${rowUpper}${seatNum}-20260212-${suffix}`;
  const seatPrice = target.price;
  const editionFee = editionOpt.fee;
  const serviceFee = SERVICE_FEE;
  const totalPrice = seatPrice + editionFee + serviceFee;

  const reservation: ReservationResponse = {
    ticketId,
    sectionId: secId,
    row: rowUpper,
    seatNumber: seatNum,
    gate: section.gate,
    edition: editionOpt.id,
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
  store.reservations.unshift(reservation);
  writeLocalStore(store);

  return { ...reservation };
}

class NetworkFallbackError extends Error {}

async function apiFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const res = await fetch(`${API_BASE}${path}`, {
      ...init,
      headers: {
        'Content-Type': 'application/json',
        ...(init?.headers ?? {}),
      },
      signal: controller.signal,
    });

    const contentType = res.headers.get('content-type') ?? '';
    const isJson = contentType.includes('application/json');

    // Static hosts / disconnected proxy often return HTML 404 or 502/503/504
    if (!isJson && (res.status === 404 || res.status === 502 || res.status === 503 || res.status === 504)) {
      backendConnected = false;
      throw new NetworkFallbackError(`Backend unavailable (${res.status})`);
    }

    if (!res.ok) {
      backendConnected = true;
      let message = `Request failed (${res.status})`;
      if (isJson) {
        const body = (await res.json()) as { error?: string };
        if (body?.error) message = body.error;
      }
      throw new ApiError(res.status, message);
    }

    backendConnected = true;
    return (await res.json()) as T;
  } catch (err) {
    if (err instanceof ApiError || err instanceof NetworkFallbackError) {
      throw err;
    }
    backendConnected = false;
    throw new NetworkFallbackError(err instanceof Error ? err.message : 'Network error');
  } finally {
    clearTimeout(timeout);
  }
}

export async function checkHealth(): Promise<boolean> {
  try {
    await apiFetch<{ ok: boolean }>('/api/health');
    return true;
  } catch {
    return false;
  }
}

export async function fetchSections(): Promise<SectionInfo[]> {
  try {
    return await apiFetch<SectionInfo[]>('/api/sections');
  } catch (err) {
    if (err instanceof ApiError) throw err;
    return localGetSections();
  }
}

export async function fetchSectionSeats(sectionId: string): Promise<SeatRecord[]> {
  try {
    return await apiFetch<SeatRecord[]>(`/api/sections/${encodeURIComponent(sectionId)}/seats`);
  } catch (err) {
    if (err instanceof ApiError) throw err;
    return localGetSectionSeats(sectionId);
  }
}

export async function createReservation(payload: CreateReservationPayload): Promise<ReservationResponse> {
  try {
    return await apiFetch<ReservationResponse>('/api/reservations', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  } catch (err) {
    if (err instanceof ApiError) throw err;
    return localCreateReservation(payload);
  }
}

export async function fetchReservations(): Promise<ReservationResponse[]> {
  try {
    return await apiFetch<ReservationResponse[]>('/api/reservations');
  } catch (err) {
    if (err instanceof ApiError) throw err;
    return readLocalStore().reservations.map((r) => ({ ...r }));
  }
}

export async function fetchReservation(ticketId: string): Promise<ReservationResponse | null> {
  try {
    return await apiFetch<ReservationResponse>(`/api/reservations/${encodeURIComponent(ticketId)}`);
  } catch (err) {
    if (err instanceof ApiError) {
      if (err.status === 404) return null;
      throw err;
    }
    const found = readLocalStore().reservations.find(
      (r) => r.ticketId.toUpperCase() === ticketId.trim().toUpperCase()
    );
    return found ? { ...found } : null;
  }
}

export async function resetDemoData(): Promise<void> {
  try {
    await apiFetch<{ ok: boolean }>('/api/dev/reset', { method: 'POST' });
  } catch (err) {
    if (err instanceof ApiError) throw err;
  }
  writeLocalStore(buildLocalSeed());
}
