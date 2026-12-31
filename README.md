# OLD AT NEW · PARQUET — Immersive 3D Basketball Ticket Booking

An interactive 3D basketball ticket-booking experience built with **React**, **TypeScript**, **Vite**, **Tailwind CSS**, **Three.js / React Three Fiber / Drei**, **Framer Motion**, **GSAP**, **Lucide React**, and **Node.js + Express**.

## Experience Flow

1. **Physical Ticket Intro** — Deep black stage with halftone blue glow and a tearable **OLD AT NEW** event ticket featuring a glowing orange perforation line, click or drag-to-tear physics, and procedural Web Audio rip/ember effects.
2. **Orbital Earth Dive** — Curved glowing night Earth horizon (`3,139 KM` altitude telemetry ticking down live), Fresnel atmospheric rim, and sunrise lens flare.
3. **Night-Time City Descent** — Aerial plunge through an illuminated skyscraper grid with golden arterial avenues toward the oval arena topped with the diagonal-striped **PARQUET** roof, which splits open on arrival.
4. **Pick Your View** — Full interactive 3D stadium bowl (12 lower-bowl sections `101–112`, upper bowl with painted `PARQUET` / `OLD AT NEW` lettering, scrolling LED ribbon boards, hardwood court, hoops, players, and optimized instanced crowd).
5. **Section Seating (`SECTION 111`)** — Wireframe corner-bracket HUD, camera swoop into the section, clickable 3D seats synced with a collapsible 2D `A–J × 1–16` precision seat map, live price/distance/angle readout, and section stepper.
6. **First-Person Seat POV (`ROW H SEAT 5`)** — Genuine 3D perspective looking down at the court with drag-to-look-around, scroll-to-lean-in, live hanging scoreboard reading your exact seat, cheering foreground silhouettes, and the **SLAM DUNK (`NO. 23 THE FLIGHT`)** broadcast highlight + scorebug (`OLD 63 | NEW 58 | Q4 7:31 | 24`).
7. **Custom Ticket & Edition Checkout** — Electric-blue **OLD AT NEW** admission ticket with live court preview window, radial basketball seal badge, perforated white **ADMIT ONE** stub, **MOBILE / PAPER / COLLECTOR** edition picker, and real backend reservation locking.

## Running Locally

```bash
npm install

# Run both Express API (port 3001) and Vite dev server (port 5173)
npm run dev:all
```

Or run separately:

```bash
npm run dev:server   # Starts Express API on http://localhost:3001
npm run dev          # Starts Vite frontend on http://localhost:5173
```

### Production Build

```bash
npm run build
npm start            # Serves API + built dist/ on http://localhost:3001
```

## API Endpoints

- `GET /api/health`
- `GET /api/sections`
- `GET /api/sections/:id/seats`
- `GET /api/reservations`
- `GET /api/reservations/:ticketId`
- `POST /api/reservations` — Locks seat in `server/data/store.json`, computes server-side pricing, returns `ticketId` (`OAN-111H5-XXXX`) or `409 Conflict` if already reserved.
- `POST /api/dev/reset` — Restores initial seeded seat state.
