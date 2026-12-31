export type AppStage =
  | 'ticket'
  | 'orbit'
  | 'city'
  | 'arena'
  | 'section'
  | 'seat'
  | 'checkout';

export type DeliveryEdition = 'mobile' | 'paper' | 'collector';

export interface SectionInfo {
  id: string;           // e.g. "111"
  index: number;        // 1..16
  label: string;        // e.g. "SECTION 111"
  tier: 'lower' | 'upper';
  tierLabel: string;    // e.g. "Lower bowl"
  angleRad: number;     // center angle around the court
  arcSpanRad: number;   // angular width
  priceFrom: number;
  distanceMeters: number;
  elevationMeters: number;
  viewingAngleDeg: number;
  gate: number;
  rows: string[];       // e.g. ['A'..'J']
  seatsPerRow: number;  // e.g. 16
  availableCount: number;
  totalSeats: number;
  description: string;
}

export interface SeatRecord {
  id: string;           // e.g. "111-H-5"
  sectionId: string;
  row: string;          // e.g. "H"
  rowIndex: number;     // 0..rows.length-1
  seatNumber: number;   // 1..seatsPerRow
  price: number;
  status: 'available' | 'reserved';
  distanceMeters: number;
  elevationMeters: number;
  viewingAngleDeg: number;
}

export interface DeliveryOption {
  id: DeliveryEdition;
  label: string;
  shortLabel: string;
  subtitle: string;
  description: string;
  fee: number;
}

export interface ReservationResponse {
  ticketId: string;
  sectionId: string;
  row: string;
  seatNumber: number;
  gate: number;
  edition: DeliveryEdition;
  seatPrice: number;
  editionFee: number;
  serviceFee: number;
  totalPrice: number;
  holderName: string;
  holderEmail: string;
  createdAt: string;
  barcode: string;
}

export const EVENT_META = {
  brand: 'PARQUET',
  title: 'OLD AT NEW',
  tagline: 'THE ALL-TIME GAME',
  subline: 'TRY THE SEAT, THEN BUY IT.',
  date: 'FRI. FEB 12',
  time: '9PM',
  dateShort: 'FEB 12',
  ticketNo: 'NO. 001',
  venue: 'PARQUET ARENA · DOWNTOWN',
};

export const DELIVERY_OPTIONS: DeliveryOption[] = [
  {
    id: 'mobile',
    label: 'MOBILE',
    shortLabel: 'MOBILE EDITION',
    subtitle: 'Instant digital pass',
    description: 'Delivered electronically with animated barcode & Apple/Google Wallet pass.',
    fee: 0,
  },
  {
    id: 'paper',
    label: 'PAPER',
    shortLabel: 'PAPER EDITION',
    subtitle: 'Die-cut printed stock',
    description: 'Heavyweight 400gsm cotton-rag physical ticket with perforated ADMIT ONE stub.',
    fee: 1200,
  },
  {
    id: 'collector',
    label: 'COLLECTOR',
    shortLabel: 'COLLECTOR EDITION',
    subtitle: 'Foil-stamped keepsake box',
    description: 'Numbered holographic foil ticket sealed in an acrylic PARQUET display case.',
    fee: 4000,
  },
];

export const SERVICE_FEE = 1500;

export function formatINR(amount: number): string {
  return `₹${Math.round(amount).toLocaleString('en-IN')}`;
}
