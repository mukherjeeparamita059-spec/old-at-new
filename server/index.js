import cors from 'cors';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  getReservation,
  getSectionSeats,
  getSections,
  listReservations,
  reserveSeat,
  resetStore,
} from './db.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3001;

app.use(cors());
app.use(express.json());

app.get('/api/health', (_req, res) => {
  const sections = getSections();
  const reservations = listReservations();
  res.json({
    ok: true,
    service: 'old-at-new-api',
    timestamp: new Date().toISOString(),
    sectionsCount: sections.length,
    reservationsCount: reservations.length,
  });
});

app.get('/api/sections', (_req, res) => {
  res.json(getSections());
});

app.get('/api/sections/:id/seats', (req, res) => {
  const seats = getSectionSeats(req.params.id);
  if (!seats) {
    return res.status(404).json({ error: `Section "${req.params.id}" not found.` });
  }
  return res.json(seats);
});

app.get('/api/reservations', (_req, res) => {
  res.json(listReservations());
});

app.get('/api/reservations/:ticketId', (req, res) => {
  const reservation = getReservation(req.params.ticketId);
  if (!reservation) {
    return res.status(404).json({ error: `Reservation "${req.params.ticketId}" not found.` });
  }
  return res.json(reservation);
});

app.post('/api/reservations', (req, res) => {
  try {
    const { sectionId, row, seatNumber, edition, holderName, holderEmail } = req.body ?? {};
    const reservation = reserveSeat({
      sectionId,
      row,
      seatNumber,
      edition,
      holderName,
      holderEmail,
    });
    return res.status(201).json(reservation);
  } catch (err) {
    const status = err?.status ?? 500;
    const message = err?.message ?? 'Failed to reserve seat.';
    return res.status(status).json({ error: message });
  }
});

app.post('/api/dev/reset', (_req, res) => {
  const result = resetStore();
  res.json({
    ok: true,
    sectionsCount: result.sections.length,
    reservationsCount: result.reservationsCount,
    seededAt: result.seededAt,
  });
});

// Unknown API route handler
app.all('/api/*', (req, res) => {
  res.status(404).json({ error: `API route not found: ${req.method} ${req.path}` });
});

// Serve static built frontend from ../dist with SPA fallback when dist exists
const distPath = path.resolve(__dirname, '..', 'dist');
if (fs.existsSync(distPath)) {
  app.use(express.static(distPath));
  app.get('*', (_req, res) => {
    res.sendFile(path.join(distPath, 'index.html'));
  });
}

app.listen(PORT, () => {
  console.log(`[old-at-new] API server listening on http://localhost:${PORT}`);
});
