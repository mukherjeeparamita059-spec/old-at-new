import type { SectionInfo } from '../types/arena';

// Arena coordinate system (1 unit = ~1 metre)
// Court sits at y = 0, oriented along X (length 28m) and Z (width 15m)
export const COURT_LENGTH = 28;
export const COURT_WIDTH = 15;
export const APRON_LENGTH = 36;
export const APRON_WIDTH = 22;

// Stadium oval inner/outer radii for lower & upper bowls
export const LOWER_RX_INNER = 20.5;
export const LOWER_RZ_INNER = 14.5;
export const LOWER_RX_OUTER = 34.5;
export const LOWER_RZ_OUTER = 28.0;
export const LOWER_Y_BASE = 1.1;
export const LOWER_Y_TOP = 9.2;

export const UPPER_RX_INNER = 36.2;
export const UPPER_RZ_INNER = 29.8;
export const UPPER_RX_OUTER = 47.8;
export const UPPER_RZ_OUTER = 41.0;
export const UPPER_Y_BASE = 11.4;
export const UPPER_Y_TOP = 20.8;

export const ARENA_ROWS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J'];
export const SEATS_PER_ROW = 16;

// 12 Lower bowl sections (101-112) arranged cleanly around the oval.
// Section 111 is placed right on the sideline facing center court (angle ~ +1.08 rad / ~62 deg or straight south-west)
// so it matches the iconic diagonal sideline angle from the reference shots.
export const SECTION_COUNT = 12;

export const BASE_SECTIONS: Omit<SectionInfo, 'availableCount' | 'totalSeats'>[] = [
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

export function getSectionById(id: string) {
  return BASE_SECTIONS.find((s) => s.id === id) ?? BASE_SECTIONS[10]; // default 111
}

/**
 * Compute world-space 3D position for a specific seat in the lower bowl.
 */
export function getSeatWorldPosition(
  sectionId: string,
  rowIndex: number,
  seatNumber: number
): { x: number; y: number; z: number; angle: number; lookAtX: number; lookAtY: number; lookAtZ: number } {
  const section = getSectionById(sectionId);
  const tRow = rowIndex / Math.max(1, ARENA_ROWS.length - 1); // 0 = front (A), 1 = back (J)
  const t = 0.08 + tRow * 0.80; // Exact bowl surface parameter
  const usableArc = section.arcSpanRad * 0.78; // leave crisp stair aisles on left/right
  const tSeat = (seatNumber - 1) / Math.max(1, SEATS_PER_ROW - 1) - 0.5; // -0.5..+0.5
  const angle = section.angleRad + tSeat * usableArc;

  const rx = LOWER_RX_INNER + t * (LOWER_RX_OUTER - LOWER_RX_INNER);
  const rz = LOWER_RZ_INNER + t * (LOWER_RZ_OUTER - LOWER_RZ_INNER);
  const y = LOWER_Y_BASE + t * (LOWER_Y_TOP - LOWER_Y_BASE);

  const x = Math.cos(angle) * rx;
  const z = Math.sin(angle) * rz;

  // Look slightly biased toward the center court + slightly toward the active east rim
  const lookAtX = Math.cos(angle) * -2 + 2.2;
  const lookAtY = 1.6;
  const lookAtZ = Math.sin(angle) * -1.2;

  return { x, y, z, angle, lookAtX, lookAtY, lookAtZ };
}

/**
 * Camera preset when inspecting a whole section (matches ref f7d55s.jpg)
 */
export function getSectionCameraPose(sectionId: string): {
  pos: [number, number, number];
  target: [number, number, number];
} {
  const section = getSectionById(sectionId);
  const midRx = (LOWER_RX_INNER + LOWER_RX_OUTER) * 0.48;
  const midRz = (LOWER_RZ_INNER + LOWER_RZ_OUTER) * 0.48;
  const tx = Math.cos(section.angleRad) * midRx;
  const tz = Math.sin(section.angleRad) * midRz;
  const ty = (LOWER_Y_BASE + LOWER_Y_TOP) * 0.46;

  // Position camera strictly INSIDE the court and BELOW the hanging scoreboard (y < 11m)
  // so the LED board NEVER sits between the camera and the lower-bowl seats.
  const camRx = LOWER_RX_INNER * 0.18;
  const camRz = LOWER_RZ_INNER * 0.18;
  const cx = Math.cos(section.angleRad) * camRx;
  const cz = Math.sin(section.angleRad) * camRz;
  const cy = ty + 3.8;

  return { pos: [cx, cy, cz], target: [tx, ty - 0.3, tz] };
}

/**
 * First-person seat camera pose (eye height ~1.25m above row riser)
 */
export function getSeatPovPose(sectionId: string, rowIndex: number, seatNumber: number): {
  pos: [number, number, number];
  target: [number, number, number];
  distanceMeters: number;
  elevationMeters: number;
} {
  const p = getSeatWorldPosition(sectionId, rowIndex, seatNumber);
  const dist = Math.round(Math.hypot(p.x, p.z) - 8);
  const elev = Math.max(1.5, Math.round((p.y + 1.15) * 10) / 10);
  return {
    pos: [p.x, p.y + 1.38, p.z],
    target: [p.lookAtX, p.lookAtY + 0.5, p.lookAtZ],
    distanceMeters: Math.max(6, dist),
    elevationMeters: elev,
  };
}

/**
 * Deterministic pseudo-random helper so crowd colors/reservations remain consistent across renders.
 */
export function seededRandom(seed: number): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}
