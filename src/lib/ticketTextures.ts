import * as THREE from 'three';

const textureCache = new Map<string, THREE.CanvasTexture>();

function makeCanvas(width: number, height: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function finalizeTexture(
  key: string,
  canvas: HTMLCanvasElement,
  options?: {
    srgb?: boolean;
    repeatX?: number;
    repeatY?: number;
    wrapS?: THREE.Wrapping;
    wrapT?: THREE.Wrapping;
    anisotropy?: number;
  }
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = options?.srgb === false ? THREE.NoColorSpace : THREE.SRGBColorSpace;
  tex.wrapS = options?.wrapS ?? THREE.ClampToEdgeWrapping;
  tex.wrapT = options?.wrapT ?? THREE.ClampToEdgeWrapping;
  if (options?.repeatX !== undefined || options?.repeatY !== undefined) {
    tex.repeat.set(options?.repeatX ?? 1, options?.repeatY ?? 1);
  }
  tex.anisotropy = options?.anisotropy ?? 8;
  tex.needsUpdate = true;
  textureCache.set(key, tex);
  return tex;
}

/**
 * Deterministic PRNG for procedural textures.
 */
function seeded(seed: number): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

/**
 * Detailed maple hardwood basketball court (28x15m inside 36x22m electric-blue apron).
 */
export function createCourtTexture(): THREE.CanvasTexture {
  const key = 'court-v1';
  if (textureCache.has(key)) return textureCache.get(key)!;

  const W = 2048;
  const H = 1024;
  const [canvas, ctx] = makeCanvas(W, H);
  const rand = seeded(4207);

  // Outer electric-blue apron
  const apronGrad = ctx.createLinearGradient(0, 0, W, H);
  apronGrad.addColorStop(0, '#0735c8');
  apronGrad.addColorStop(0.5, '#0b4bff');
  apronGrad.addColorStop(1, '#062da8');
  ctx.fillStyle = apronGrad;
  ctx.fillRect(0, 0, W, H);

  // Court rectangle mapping (28m x 15m inside 36m x 22m apron)
  const padX = ((36 - 28) / 2 / 36) * W;
  const padY = ((22 - 15) / 2 / 22) * H;
  const cw = W - padX * 2;
  const ch = H - padY * 2;

  // Clip to maple hardwood court
  ctx.save();
  ctx.beginPath();
  ctx.rect(padX, padY, cw, ch);
  ctx.clip();

  // Base warm honey maple
  const woodBase = ctx.createLinearGradient(padX, padY, padX, padY + ch);
  woodBase.addColorStop(0, '#d8aa72');
  woodBase.addColorStop(0.5, '#e3ba82');
  woodBase.addColorStop(1, '#cf9d63');
  ctx.fillStyle = woodBase;
  ctx.fillRect(padX, padY, cw, ch);

  // Staggered maple hardwood planks running horizontally
  const plankRows = 56;
  const plankH = ch / plankRows;
  for (let r = 0; r < plankRows; r++) {
    const y = padY + r * plankH;
    let x = padX - rand() * 80;
    while (x < padX + cw) {
      const plankW = 55 + rand() * 95;
      const shade = (rand() - 0.5) * 26;
      const red = Math.min(245, Math.max(170, Math.round(218 + shade)));
      const green = Math.min(210, Math.max(125, Math.round(174 + shade * 0.85)));
      const blue = Math.min(155, Math.max(78, Math.round(118 + shade * 0.65)));
      ctx.fillStyle = `rgb(${red},${green},${blue})`;
      ctx.fillRect(x, y, plankW, plankH + 0.5);

      // Subtle wood grain streaks
      ctx.fillStyle = `rgba(120, 72, 30, ${0.04 + rand() * 0.05})`;
      ctx.fillRect(x + 2, y + rand() * plankH * 0.7, plankW - 4, 1.2);

      // Faint seam
      ctx.strokeStyle = 'rgba(110, 65, 28, 0.16)';
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x, y + plankH);
      ctx.stroke();

      x += plankW;
    }
    ctx.strokeStyle = 'rgba(115, 70, 32, 0.14)';
    ctx.lineWidth = 0.7;
    ctx.beginPath();
    ctx.moveTo(padX, y);
    ctx.lineTo(padX + cw, y);
    ctx.stroke();
  }

  // Overhead varnish spotlight sheen
  const sheen = ctx.createRadialGradient(W / 2, H / 2, 40, W / 2, H / 2, cw * 0.58);
  sheen.addColorStop(0, 'rgba(255, 248, 232, 0.22)');
  sheen.addColorStop(0.55, 'rgba(255, 240, 210, 0.06)');
  sheen.addColorStop(1, 'rgba(10, 20, 45, 0.16)');
  ctx.fillStyle = sheen;
  ctx.fillRect(padX, padY, cw, ch);

  // Subtle scale helpers (meters -> px)
  const mx = (m: number) => padX + (m / 28) * cw;
  const my = (m: number) => padY + ((m + 7.5) / 15) * ch;
  const pxPerMeter = cw / 28;

  // Painted keys (both ends)
  const keyLen = 5.8;
  const keyWidth = 4.9;
  // West key (OLD)
  ctx.fillStyle = '#0b4bff';
  ctx.fillRect(mx(0), my(-keyWidth / 2), keyLen * pxPerMeter, keyWidth * pxPerMeter);
  // East key (NEW)
  ctx.fillRect(mx(28 - keyLen), my(-keyWidth / 2), keyLen * pxPerMeter, keyWidth * pxPerMeter);

  // Subtle key accent border
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  ctx.fillRect(mx(0), my(-keyWidth / 2), keyLen * pxPerMeter, 8);
  ctx.fillRect(mx(0), my(keyWidth / 2) - 8, keyLen * pxPerMeter, 8);
  ctx.fillRect(mx(28 - keyLen), my(-keyWidth / 2), keyLen * pxPerMeter, 8);
  ctx.fillRect(mx(28 - keyLen), my(keyWidth / 2) - 8, keyLen * pxPerMeter, 8);

  // Center circle cobalt blue fill
  ctx.fillStyle = '#0b4bff';
  ctx.beginPath();
  ctx.arc(mx(14), my(0), 2.15 * pxPerMeter, 0, Math.PI * 2);
  ctx.fill();

  // Inner red ring for iconic OLD AT NEW contrast
  ctx.strokeStyle = '#ff3b30';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.arc(mx(14), my(0), 1.92 * pxPerMeter, 0, Math.PI * 2);
  ctx.stroke();

  // Basketball seam lines inside center circle
  ctx.strokeStyle = 'rgba(255,255,255,0.22)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(mx(14) - 1.3 * pxPerMeter, my(0), 1.8 * pxPerMeter, -0.78, 0.78);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(mx(14) + 1.3 * pxPerMeter, my(0), 1.8 * pxPerMeter, Math.PI - 0.78, Math.PI + 0.78);
  ctx.stroke();

  // Crisp white regulation court lines
  ctx.strokeStyle = '#f8fbff';
  ctx.lineWidth = 5;

  // Half-court line
  ctx.beginPath();
  ctx.moveTo(mx(14), my(-7.5));
  ctx.lineTo(mx(14), my(7.5));
  ctx.stroke();

  // Center circle outer stroke
  ctx.beginPath();
  ctx.arc(mx(14), my(0), 2.15 * pxPerMeter, 0, Math.PI * 2);
  ctx.stroke();

  // Key outlines
  ctx.strokeRect(mx(0), my(-keyWidth / 2), keyLen * pxPerMeter, keyWidth * pxPerMeter);
  ctx.strokeRect(mx(28 - keyLen), my(-keyWidth / 2), keyLen * pxPerMeter, keyWidth * pxPerMeter);

  // Free throw semicircles
  ctx.beginPath();
  ctx.arc(mx(keyLen), my(0), 1.8 * pxPerMeter, -Math.PI / 2, Math.PI / 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(mx(28 - keyLen), my(0), 1.8 * pxPerMeter, Math.PI / 2, -Math.PI / 2);
  ctx.stroke();

  // Dashed inner free throw semicircles
  ctx.setLineDash([12, 12]);
  ctx.beginPath();
  ctx.arc(mx(keyLen), my(0), 1.8 * pxPerMeter, Math.PI / 2, -Math.PI / 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(mx(28 - keyLen), my(0), 1.8 * pxPerMeter, -Math.PI / 2, Math.PI / 2);
  ctx.stroke();
  ctx.setLineDash([]);

  // Restricted area arcs
  ctx.beginPath();
  ctx.arc(mx(1.575), my(0), 1.25 * pxPerMeter, -Math.PI / 2, Math.PI / 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(mx(28 - 1.575), my(0), 1.25 * pxPerMeter, Math.PI / 2, -Math.PI / 2);
  ctx.stroke();

  // Three-point arcs + straight corner sidelines
  const r3 = 6.75 * pxPerMeter;
  const hoopW = mx(1.575);
  const hoopE = mx(28 - 1.575);
  const straightY = my(6.6);
  const dy3 = Math.abs(straightY - my(0));
  const dx3 = Math.sqrt(Math.max(1, r3 * r3 - dy3 * dy3));
  const theta3 = Math.atan2(dy3, dx3);

  ctx.beginPath();
  ctx.moveTo(mx(0), my(-6.6));
  ctx.lineTo(hoopW + dx3, my(-6.6));
  ctx.arc(hoopW, my(0), r3, -theta3, theta3);
  ctx.lineTo(mx(0), my(6.6));
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(mx(28), my(-6.6));
  ctx.lineTo(hoopE - dx3, my(-6.6));
  ctx.arc(hoopE, my(0), r3, Math.PI + theta3, Math.PI - theta3, true);
  ctx.lineTo(mx(28), my(6.6));
  ctx.stroke();

  // Hash marks along key sides
  const hashXs = [1.75, 2.65, 3.55, 4.45];
  for (const hx of hashXs) {
    ctx.beginPath();
    ctx.moveTo(mx(hx), my(-keyWidth / 2));
    ctx.lineTo(mx(hx), my(-keyWidth / 2 - 0.28));
    ctx.moveTo(mx(hx), my(keyWidth / 2));
    ctx.lineTo(mx(hx), my(keyWidth / 2 + 0.28));
    ctx.moveTo(mx(28 - hx), my(-keyWidth / 2));
    ctx.lineTo(mx(28 - hx), my(-keyWidth / 2 - 0.28));
    ctx.moveTo(mx(28 - hx), my(keyWidth / 2));
    ctx.lineTo(mx(28 - hx), my(keyWidth / 2 + 0.28));
    ctx.stroke();
  }

  // Center-court bold OLD AT NEW wordmark
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 58px Impact, "Arial Narrow", sans-serif';
  ctx.fillText('OLD', mx(14), my(-0.78));
  ctx.font = '900 58px Impact, "Arial Narrow", sans-serif';
  ctx.fillText('NEW', mx(14), my(0.78));

  // Red AT badge pill centered
  ctx.fillStyle = '#ff3b30';
  ctx.beginPath();
  ctx.arc(mx(14), my(0), 30, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 22px monospace';
  ctx.fillText('AT', mx(14), my(0) + 1);

  ctx.restore();

  // Outer crisp white boundary border
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 7;
  ctx.strokeRect(padX, padY, cw, ch);

  // Subtle court apron markings: PARQUET baseline text
  ctx.save();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '900 68px Impact, "Arial Narrow", sans-serif';

  // West baseline
  ctx.save();
  ctx.translate(padX * 0.5, H / 2);
  ctx.rotate(-Math.PI / 2);
  ctx.fillText('PARQUET   ·   OLD', 0, 0);
  ctx.restore();

  // East baseline
  ctx.save();
  ctx.translate(W - padX * 0.5, H / 2);
  ctx.rotate(Math.PI / 2);
  ctx.fillText('PARQUET   ·   NEW', 0, 0);
  ctx.restore();

  // Sideline wordmarks
  ctx.font = '800 32px Impact, "Arial Narrow", sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.72)';
  ctx.fillText('OLD AT NEW  ·  THE ALL-TIME GAME', W / 2, padY * 0.5);
  ctx.save();
  ctx.translate(W / 2, H - padY * 0.5);
  ctx.rotate(Math.PI);
  ctx.fillText('PARQUET ARENA  ·  TRY THE SEAT, THEN BUY IT.', 0, 0);
  ctx.restore();
  ctx.restore();

  return finalizeTexture(key, canvas, { anisotropy: 16 });
}

/**
 * High-res dark ocean/continent night Earth texture with golden-amber sprawling metropolitan light clusters.
 */
export function createEarthNightTexture(): THREE.CanvasTexture {
  const key = 'earth-night-v1';
  if (textureCache.has(key)) return textureCache.get(key)!;

  const W = 2048;
  const H = 1024;
  const [canvas, ctx] = makeCanvas(W, H);
  const rand = seeded(9001);

  // Deep ocean gradient
  const ocean = ctx.createLinearGradient(0, 0, 0, H);
  ocean.addColorStop(0, '#020714');
  ocean.addColorStop(0.5, '#030d24');
  ocean.addColorStop(1, '#01050f');
  ctx.fillStyle = ocean;
  ctx.fillRect(0, 0, W, H);

  // Stylized landmass silhouettes with faint cyan coastal edge
  const landmasses = [
    { x: 0.5, y: 0.44, rx: 0.22, ry: 0.22 },
    { x: 0.23, y: 0.4, rx: 0.14, ry: 0.18 },
    { x: 0.78, y: 0.48, rx: 0.16, ry: 0.2 },
    { x: 0.31, y: 0.7, rx: 0.08, ry: 0.14 },
    { x: 0.56, y: 0.68, rx: 0.1, ry: 0.14 },
  ];

  for (const lm of landmasses) {
    const cx = lm.x * W;
    const cy = lm.y * H;
    const rx = lm.rx * W;
    const ry = lm.ry * H;

    ctx.save();
    ctx.beginPath();
    for (let i = 0; i <= 48; i++) {
      const a = (i / 48) * Math.PI * 2;
      const wobble = 0.84 + Math.sin(a * 5 + lm.x * 11) * 0.11 + Math.cos(a * 3 + lm.y * 7) * 0.08;
      const px = cx + Math.cos(a) * rx * wobble;
      const py = cy + Math.sin(a) * ry * wobble;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();

    const landGrad = ctx.createRadialGradient(cx, cy, 10, cx, cy, Math.max(rx, ry));
    landGrad.addColorStop(0, '#0a1936');
    landGrad.addColorStop(0.7, '#061129');
    landGrad.addColorStop(1, '#040b1d');
    ctx.fillStyle = landGrad;
    ctx.fill();

    // Faint electric cyan coastline glow
    ctx.strokeStyle = 'rgba(46, 155, 255, 0.22)';
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.restore();
  }

  // Primary glowing golden-amber metropolitan hub centered near visible hemisphere (x~0.5, y~0.42)
  const hubs = [
    { x: 0.50, y: 0.42, r: 190, density: 420 }, // Hero arena city cluster
    { x: 0.43, y: 0.36, r: 110, density: 180 },
    { x: 0.58, y: 0.48, r: 130, density: 220 },
    { x: 0.47, y: 0.52, r: 95, density: 130 },
    { x: 0.25, y: 0.38, r: 120, density: 170 },
    { x: 0.77, y: 0.46, r: 125, density: 180 },
    { x: 0.31, y: 0.67, r: 75, density: 90 },
    { x: 0.57, y: 0.66, r: 80, density: 95 },
  ];

  // Warm ambient city glow washes
  for (const h of hubs) {
    const cx = h.x * W;
    const cy = h.y * H;
    const g = ctx.createRadialGradient(cx, cy, 2, cx, cy, h.r);
    g.addColorStop(0, 'rgba(255, 210, 120, 0.55)');
    g.addColorStop(0.28, 'rgba(255, 165, 65, 0.24)');
    g.addColorStop(0.65, 'rgba(255, 120, 40, 0.06)');
    g.addColorStop(1, 'rgba(255, 100, 30, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(cx, cy, h.r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Radiating highway light filaments connecting hubs
  ctx.lineWidth = 1.4;
  for (let i = 0; i < 4; i++) {
    for (let j = i + 1; j < 4; j++) {
      const a = hubs[i];
      const b = hubs[j];
      ctx.strokeStyle = 'rgba(255, 185, 92, 0.28)';
      ctx.beginPath();
      ctx.moveTo(a.x * W, a.y * H);
      ctx.quadraticCurveTo(
        ((a.x + b.x) * 0.5 + (rand() - 0.5) * 0.04) * W,
        ((a.y + b.y) * 0.5 + (rand() - 0.5) * 0.04) * H,
        b.x * W,
        b.y * H
      );
      ctx.stroke();
    }
  }

  // Fine city light dots
  for (const h of hubs) {
    const cx = h.x * W;
    const cy = h.y * H;
    for (let i = 0; i < h.density; i++) {
      const dist = Math.pow(rand(), 1.65) * h.r;
      const angle = rand() * Math.PI * 2;
      const px = cx + Math.cos(angle) * dist;
      const py = cy + Math.sin(angle) * dist * 0.85;
      const size = 0.7 + rand() * 2.1;
      const bright = 1 - dist / h.r;
      const isWhiteCore = rand() < bright * 0.45;
      ctx.fillStyle = isWhiteCore
        ? `rgba(255, 245, 215, ${0.45 + bright * 0.5})`
        : `rgba(255, ${Math.round(145 + rand() * 65)}, ${Math.round(50 + rand() * 45)}, ${0.3 + bright * 0.6})`;
      ctx.beginPath();
      ctx.arc(px, py, size, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Subtle electric-blue arena beacon pinpoint in the hero cluster
  const beaconX = 0.5 * W;
  const beaconY = 0.42 * H;
  const bg = ctx.createRadialGradient(beaconX, beaconY, 1, beaconX, beaconY, 18);
  bg.addColorStop(0, 'rgba(200, 235, 255, 0.95)');
  bg.addColorStop(0.35, 'rgba(11, 75, 255, 0.65)');
  bg.addColorStop(1, 'rgba(11, 75, 255, 0)');
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.arc(beaconX, beaconY, 18, 0, Math.PI * 2);
  ctx.fill();

  return finalizeTexture(key, canvas, {
    wrapS: THREE.RepeatWrapping,
    wrapT: THREE.ClampToEdgeWrapping,
    anisotropy: 8,
  });
}

/**
 * Iconic blue-and-white diagonal-striped rounded-square / basketball PARQUET arena roof logo.
 */
export function createArenaRoofTexture(): THREE.CanvasTexture {
  const key = 'arena-roof-v1';
  if (textureCache.has(key)) return textureCache.get(key)!;

  const S = 1024;
  const [canvas, ctx] = makeCanvas(S, S);
  const cx = S / 2;
  const cy = S / 2;

  // Deep metallic navy stadium dome background
  const bg = ctx.createRadialGradient(cx, cy, 40, cx, cy, S * 0.52);
  bg.addColorStop(0, '#102454');
  bg.addColorStop(0.7, '#091536');
  bg.addColorStop(1, '#040a1d');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, S, S);

  // Concentric crisp white/blue promenade roof rings
  const rings = [
    { r: 486, w: 12, color: 'rgba(255,255,255,0.28)' },
    { r: 460, w: 5, color: '#1b6cff' },
    { r: 425, w: 18, color: 'rgba(255,255,255,0.88)' },
    { r: 382, w: 10, color: '#0b4bff' },
    { r: 344, w: 4, color: 'rgba(255,255,255,0.45)' },
  ];
  for (const ring of rings) {
    ctx.strokeStyle = ring.color;
    ctx.lineWidth = ring.w;
    ctx.beginPath();
    ctx.arc(cx, cy, ring.r, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Radial roof rib lines
  ctx.strokeStyle = 'rgba(130, 180, 255, 0.16)';
  ctx.lineWidth = 3;
  for (let i = 0; i < 36; i++) {
    const a = (i / 36) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * 265, cy + Math.sin(a) * 265);
    ctx.lineTo(cx + Math.cos(a) * 490, cy + Math.sin(a) * 490);
    ctx.stroke();
  }

  // Central electric-blue disc holding the rounded-square diagonal-striped PARQUET logo
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, 315, 0, Math.PI * 2);
  ctx.fillStyle = '#0735b8';
  ctx.fill();
  ctx.lineWidth = 10;
  ctx.strokeStyle = '#ffffff';
  ctx.stroke();
  ctx.clip();

  // Bold diagonal blue & white stripes across the rounded dome cap
  ctx.translate(cx, cy);
  ctx.rotate(-Math.PI / 5);
  const stripeW = 48;
  for (let x = -480; x < 480; x += stripeW * 2) {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(x, -480, stripeW, 960);
    ctx.fillStyle = '#0b4bff';
    ctx.fillRect(x + stripeW, -480, stripeW, 960);
  }
  ctx.restore();

  // Rounded-square crisp white & cobalt frame cutout around the wordmark
  ctx.save();
  const boxW = 440;
  const boxH = 148;
  const bx = cx - boxW / 2;
  const by = cy - boxH / 2;
  const rad = 28;
  ctx.beginPath();
  ctx.roundRect(bx, by, boxW, boxH, rad);
  ctx.fillStyle = '#06133a';
  ctx.fill();
  ctx.lineWidth = 10;
  ctx.strokeStyle = '#ffffff';
  ctx.stroke();

  // Basketball red accent dot above wordmark
  ctx.fillStyle = '#ff3b30';
  ctx.beginPath();
  ctx.arc(cx, by - 46, 20, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 4;
  ctx.stroke();

  // Bold PARQUET roof typography
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '900 88px Impact, "Arial Narrow", sans-serif';
  ctx.fillText('PARQUET', cx, cy + 4);
  ctx.restore();

  return finalizeTexture(key, canvas, { anisotropy: 16 });
}

/**
 * Electric blue & cobalt LED ribbon board texture with bright white scrolling typography.
 */
export function createRibbonTexture(): THREE.CanvasTexture {
  const key = 'ribbon-v1';
  if (textureCache.has(key)) return textureCache.get(key)!;

  const W = 2048;
  const H = 128;
  const [canvas, ctx] = makeCanvas(W, H);

  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#042594');
  bg.addColorStop(0.5, '#0b4bff');
  bg.addColorStop(1, '#031d73');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Subtle top/bottom LED edge glow bars
  ctx.fillStyle = '#6ec6ff';
  ctx.fillRect(0, 0, W, 6);
  ctx.fillRect(0, H - 6, W, 6);

  // Scrolling typography
  const text =
    'THE ALL-TIME GAME   ·   OLD AT NEW   ·   TRY THE SEAT, THEN BUY IT.   ·   PARQUET   ·   ';
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.font = '900 54px Impact, "Arial Narrow", sans-serif';
  ctx.fillText(text, 24, H / 2 + 2);
  ctx.fillText(text, 1048, H / 2 + 2);

  // Subtle LED dot matrix scanlines
  ctx.fillStyle = 'rgba(0, 10, 40, 0.16)';
  for (let y = 0; y < H; y += 6) {
    ctx.fillRect(0, y, W, 2);
  }

  return finalizeTexture(key, canvas, {
    wrapS: THREE.RepeatWrapping,
    wrapT: THREE.ClampToEdgeWrapping,
    repeatX: 4,
    repeatY: 1,
    anisotropy: 8,
  });
}

/**
 * High-contrast stadium seating wordmark texture (e.g. `PARQUET` or `OLD AT NEW`) for upper bowl.
 */
export function createBowlWordmarkTexture(text: string): THREE.CanvasTexture {
  const key = `bowl-wordmark-${text}`;
  if (textureCache.has(key)) return textureCache.get(key)!;

  const W = 1024;
  const H = 256;
  const [canvas, ctx] = makeCanvas(W, H);

  ctx.fillStyle = '#0934a8';
  ctx.fillRect(0, 0, W, H);

  // Faint dark riser stripes simulating stadium seat rows
  for (let y = 0; y < H; y += 22) {
    ctx.fillStyle = 'rgba(4, 16, 54, 0.36)';
    ctx.fillRect(0, y, W, 5);
  }

  ctx.fillStyle = 'rgba(255, 255, 255, 0.94)';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '900 138px Impact, "Arial Narrow", sans-serif';
  ctx.fillText(text.toUpperCase(), W / 2, H / 2 + 6);

  // Subtle horizontal seat cuts over the lettering
  for (let y = 0; y < H; y += 22) {
    ctx.fillStyle = 'rgba(6, 20, 68, 0.25)';
    ctx.fillRect(0, y, W, 3);
  }

  return finalizeTexture(key, canvas, { anisotropy: 8 });
}

/**
 * Crisp cobalt-blue LED scoreboard face reading `{sectionId} {row} {seatNumber}` plus broadcast bar.
 */
export function createScoreboardTexture(
  sectionId: string,
  row: string,
  seatNumber: number,
  slamDunkActive: boolean
): THREE.CanvasTexture {
  const key = `scoreboard-${sectionId}-${row}-${seatNumber}-${slamDunkActive ? 'dunk' : 'live'}`;
  if (textureCache.has(key)) return textureCache.get(key)!;

  const W = 1024;
  const H = 512;
  const [canvas, ctx] = makeCanvas(W, H);

  // Cobalt LED background
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#041a66');
  bg.addColorStop(0.55, '#0b4bff');
  bg.addColorStop(1, '#062078');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Frame border
  ctx.strokeStyle = 'rgba(255,255,255,0.45)';
  ctx.lineWidth = 10;
  ctx.strokeRect(14, 14, W - 28, H - 28);

  // Top label bar
  ctx.fillStyle = slamDunkActive ? '#ff3b30' : '#061542';
  ctx.fillRect(19, 19, W - 38, 74);

  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '700 32px monospace';
  ctx.fillText(
    slamDunkActive ? '★  SLAM DUNK  ·  NO. 23 THE FLIGHT  ★' : 'PARQUET ARENA  ·  NOW VIEWING',
    W / 2,
    56
  );

  // Giant bold white digits: e.g. "111 H 5"
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 206px Impact, "Arial Narrow", sans-serif';
  ctx.fillText(`${sectionId} ${row} ${seatNumber}`, W / 2, 248);

  // Column micro-labels right under digits
  ctx.fillStyle = 'rgba(215, 232, 255, 0.85)';
  ctx.font = '700 24px monospace';
  ctx.fillText('SECTION     ·     ROW     ·     SEAT', W / 2, 360);

  // Subtle red/white broadcast scorebar at bottom
  const barY = 408;
  const barH = 74;
  ctx.fillStyle = '#071230';
  ctx.fillRect(42, barY, W - 84, barH);

  // OLD block
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(42, barY, 260, barH);
  ctx.fillStyle = '#0b1020';
  ctx.font = '900 42px Impact, "Arial Narrow", sans-serif';
  ctx.fillText('OLD   63', 172, barY + barH / 2 + 2);

  // NEW block
  ctx.fillStyle = '#0b4bff';
  ctx.fillRect(302, barY, 260, barH);
  ctx.fillStyle = '#ffffff';
  ctx.fillText('NEW   58', 432, barY + barH / 2 + 2);

  // Quarter / Clock block
  ctx.fillStyle = '#ff3b30';
  ctx.fillRect(562, barY, 420, barH);
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 36px monospace';
  ctx.fillText('Q4  7:31   |   24', 772, barY + barH / 2 + 2);

  // Subtle LED pixel scanlines
  ctx.fillStyle = 'rgba(0,0,0,0.12)';
  for (let y = 0; y < H; y += 6) {
    ctx.fillRect(0, y, W, 2);
  }

  return finalizeTexture(key, canvas, { anisotropy: 8 });
}

/**
 * Dark navy skyscraper glass window grid with subtle amber/warm-white/cool-blue lit office windows.
 */
export function createCityFacadeTexture(): THREE.CanvasTexture {
  const key = 'city-facade-v1';
  if (textureCache.has(key)) return textureCache.get(key)!;

  const S = 512;
  const [canvas, ctx] = makeCanvas(S, S);
  const rand = seeded(1337);

  ctx.fillStyle = '#060c1f';
  ctx.fillRect(0, 0, S, S);

  const cols = 16;
  const rows = 28;
  const cw = S / cols;
  const rh = S / rows;

  for (let r = 0; r < rows; r++) {
    const floorLitProb = 0.22 + (rand() < 0.22 ? 0.3 : 0);
    for (let c = 0; c < cols; c++) {
      const x = c * cw + 4;
      const y = r * rh + 3;
      const w = cw - 8;
      const h = rh - 6;

      if (rand() < floorLitProb) {
        const pick = rand();
        if (pick < 0.48) {
          ctx.fillStyle = `rgba(255, ${188 + Math.round(rand() * 42)}, ${95 + Math.round(rand() * 55)}, ${0.55 + rand() * 0.4})`;
        } else if (pick < 0.8) {
          ctx.fillStyle = `rgba(255, 244, 224, ${0.45 + rand() * 0.45})`;
        } else {
          ctx.fillStyle = `rgba(120, 195, 255, ${0.45 + rand() * 0.45})`;
        }
      } else {
        ctx.fillStyle = 'rgba(18, 32, 68, 0.55)';
      }
      ctx.fillRect(x, y, w, h);
    }
  }

  return finalizeTexture(key, canvas, {
    wrapS: THREE.RepeatWrapping,
    wrapT: THREE.RepeatWrapping,
    repeatX: 1,
    repeatY: 2,
    anisotropy: 4,
  });
}

/**
 * Radial glowing city road / plaza ground texture for the night city scene.
 */
export function createCityGroundTexture(): THREE.CanvasTexture {
  const key = 'city-ground-v1';
  if (textureCache.has(key)) return textureCache.get(key)!;

  const S = 1024;
  const [canvas, ctx] = makeCanvas(S, S);
  const cx = S / 2;
  const cy = S / 2;
  const rand = seeded(7711);

  ctx.fillStyle = '#030714';
  ctx.fillRect(0, 0, S, S);

  // Warm ambient city glow surrounding the stadium
  const ambient = ctx.createRadialGradient(cx, cy, 40, cx, cy, S * 0.48);
  ambient.addColorStop(0, 'rgba(30, 88, 255, 0.42)');
  ambient.addColorStop(0.24, 'rgba(255, 168, 72, 0.25)');
  ambient.addColorStop(0.55, 'rgba(255, 128, 38, 0.08)');
  ambient.addColorStop(1, 'rgba(3, 7, 20, 0)');
  ctx.fillStyle = ambient;
  ctx.fillRect(0, 0, S, S);

  // Orthogonal faint downtown street grid
  ctx.strokeStyle = 'rgba(255, 180, 92, 0.14)';
  ctx.lineWidth = 2;
  for (let i = 0; i <= 24; i++) {
    const p = (i / 24) * S;
    ctx.beginPath();
    ctx.moveTo(p, 0);
    ctx.lineTo(p, S);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, p);
    ctx.lineTo(S, p);
    ctx.stroke();
  }

  // Radiating golden/amber arterial roads outward from the stadium plaza
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const g = ctx.createLinearGradient(
      cx + Math.cos(a) * 110,
      cy + Math.sin(a) * 110,
      cx + Math.cos(a) * 510,
      cy + Math.sin(a) * 510
    );
    g.addColorStop(0, 'rgba(255, 224, 150, 0.85)');
    g.addColorStop(0.35, 'rgba(255, 168, 62, 0.52)');
    g.addColorStop(1, 'rgba(255, 110, 28, 0)');
    ctx.strokeStyle = g;
    ctx.lineWidth = i % 2 === 0 ? 5.5 : 3;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * 95, cy + Math.sin(a) * 95);
    ctx.lineTo(cx + Math.cos(a) * 510, cy + Math.sin(a) * 510);
    ctx.stroke();
  }

  // Concentric plaza ring roads
  const ringRadii = [122, 165, 225, 310];
  for (let i = 0; i < ringRadii.length; i++) {
    ctx.strokeStyle =
      i === 0
        ? 'rgba(130, 195, 255, 0.85)'
        : i === 1
          ? 'rgba(255, 255, 255, 0.55)'
          : 'rgba(255, 182, 85, 0.34)';
    ctx.lineWidth = i === 0 ? 6 : 3.5;
    ctx.beginPath();
    ctx.ellipse(cx, cy, ringRadii[i] * 1.12, ringRadii[i] * 0.96, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Tiny warm streetlights scattered along arterials & blocks
  for (let i = 0; i < 650; i++) {
    const r = 130 + rand() * 365;
    const a = rand() * Math.PI * 2;
    const x = cx + Math.cos(a) * r;
    const y = cy + Math.sin(a) * r;
    ctx.fillStyle = `rgba(255, ${180 + Math.round(rand() * 65)}, 100, ${0.3 + rand() * 0.55})`;
    ctx.beginPath();
    ctx.arc(x, y, 1 + rand() * 1.8, 0, Math.PI * 2);
    ctx.fill();
  }

  return finalizeTexture(key, canvas, { anisotropy: 8 });
}

/**
 * Soft radial glow sprite texture for sunrise lens flare and flash sparks.
 */
export function createGlowSpriteTexture(
  key: string,
  innerColor = 'rgba(255,250,225,1)',
  midColor = 'rgba(255,180,75,0.45)',
  outerColor = 'rgba(255,120,20,0)'
): THREE.CanvasTexture {
  if (textureCache.has(key)) return textureCache.get(key)!;

  const S = 256;
  const [canvas, ctx] = makeCanvas(S, S);
  const cx = S / 2;
  const cy = S / 2;

  const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, S / 2);
  g.addColorStop(0, innerColor);
  g.addColorStop(0.2, midColor);
  g.addColorStop(0.6, outerColor);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, S, S);

  // Subtle horizontal anamorphic flare streak
  const streak = ctx.createLinearGradient(0, cy, S, cy);
  streak.addColorStop(0, 'rgba(255,255,255,0)');
  streak.addColorStop(0.5, 'rgba(255,230,175,0.42)');
  streak.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = streak;
  ctx.fillRect(0, cy - 3, S, 6);

  return finalizeTexture(key, canvas, { anisotropy: 2 });
}
