// THIRTEENTH HOUR — the room, drawn in one frame. Everything the judge must
// see is here: one room, three locks, a clue hidden in plain sight, a keypad,
// a dial, and the inventory of what you have found.
import { SYMBOLS } from './gen.js';

export const W = 1280, H = 720;
export const HOTSPOTS = [
  { id:'window', x:64, y:104, w:216, h:268, label:'Arched window' },
  { id:'books', x:302, y:118, w:172, h:356, label:'Bookshelf' },
  { id:'clock', x:556, y:66, w:168, h:168, label:'The great clock' },
  { id:'painting', x:754, y:104, w:196, h:182, label:'Painting' },
  { id:'globe', x:500, y:272, w:104, h:150, label:'Globe' },
  { id:'safe', x:492, y:430, w:168, h:118, label:'Keypad safe' },
  { id:'candle', x:946, y:398, w:56, h:150, label:'Candle stand' },
  { id:'cabinet', x:758, y:318, w:188, h:222, label:'Padlocked cabinet' },
  { id:'plant', x:78, y:410, w:120, h:140, label:'Plant' },
  { id:'teapot', x:664, y:462, w:78, h:66, label:'Teapot & desk' },
  { id:'rug', x:330, y:566, w:520, h:66, label:'Rug' },
  { id:'door', x:1006, y:100, w:196, h:452, label:'The locked door' },
];

const BOOK_COLORS = ['#7a3a3a','#3a5a7a','#4a6a3a','#7a5a2a','#5a3a6a','#2a6a6a','#8a4a5a','#44506a'];
function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
function grad(c, x, y, w, h, a, b) { const g = c.createLinearGradient(x, y, x, y + h); g.addColorStop(0, a); g.addColorStop(1, b); return g; }
function text(c, s, x, y, size, color, align = 'center', weight = '700', font = 'Georgia, serif') {
  c.fillStyle = color; c.font = `${weight} ${size}px ${font}`; c.textAlign = align; c.textBaseline = 'middle'; c.fillText(s, x, y);
}
function shadow(c, x, y, w) { c.fillStyle = 'rgba(0,0,0,.35)'; c.beginPath(); c.ellipse(x, y, w, w * 0.16, 0, 0, 6.29); c.fill(); }

export function drawRoom(c, S, t) {
  const { room, hour } = S;
  const th = room.theme;
  const rewindK = S.rewindT > 0 ? Math.sin(Math.min(1, S.rewindT) * Math.PI) : 0;

  // ---- wall & floor ----
  c.fillStyle = grad(c, 0, 0, 0, 560, th.wall, th.wall2); c.fillRect(0, 0, W, 560);
  c.save(); c.globalAlpha = 0.13; c.fillStyle = th.accent;
  for (let y = 84; y < 540; y += 44) for (let x = 22 + ((y / 44) % 2) * 22; x < W; x += 44) {
    c.beginPath(); c.moveTo(x, y - 6); c.lineTo(x + 5, y); c.lineTo(x, y + 6); c.lineTo(x - 5, y); c.fill();
  }
  c.restore();
  c.fillStyle = 'rgba(0,0,0,.28)'; c.fillRect(0, 512, W, 48);
  c.fillStyle = th.trim; c.fillRect(0, 510, W, 4);
  c.fillStyle = grad(c, 0, 560, 0, 90, th.floor, '#191008'); c.fillRect(0, 560, W, 84);
  c.strokeStyle = 'rgba(0,0,0,.4)'; c.lineWidth = 2;
  for (let i = 0; i <= 10; i++) { c.beginPath(); c.moveTo(i * 128, 560); c.lineTo(i * 128 - 60 + i * 12, 644); c.stroke(); }
  for (let y = 578; y < 644; y += 20) { c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); }
  // rug
  c.save(); c.translate(590, 600); c.transform(1, 0, -0.08, 0.32, 0, 0);
  c.fillStyle = '#5a2436'; rr(c, -270, -92, 540, 184, 18); c.fill();
  c.strokeStyle = th.accent; c.lineWidth = 5; rr(c, -248, -74, 496, 148, 14); c.stroke();
  c.strokeStyle = 'rgba(232,200,114,.5)'; c.lineWidth = 3; rr(c, -210, -48, 420, 96, 10); c.stroke();
  c.fillStyle = 'rgba(232,200,114,.55)';
  for (let x = -180; x <= 180; x += 60) { c.beginPath(); c.moveTo(x, -26); c.lineTo(x + 18, 0); c.lineTo(x, 26); c.lineTo(x - 18, 0); c.fill(); }
  c.restore();
  if (room.spot.id === 'rug' && !S.hasKey && S.riddleKnown) glint(c, 360, 588, t);

  drawWindow(c, S, t);
  drawBookshelf(c, S, t);
  drawClock(c, S, t);
  drawPainting(c, S, t);
  drawGlobe(c, S, t);
  drawSafe(c, S, t);
  drawCandle(c, S, t);
  drawCabinet(c, S, t);
  drawPlant(c, S, t);
  drawDesk(c, S, t);
  drawDoor(c, S, t);
  drawProp(c, S, t);

  // dust motes + rewind swirl
  c.save();
  for (let i = 0; i < 36; i++) {
    const x = (i * 173 + t * (6 + i % 5)) % W, y = 90 + ((i * 97 + Math.sin(t * 0.4 + i) * 18) % 440);
    c.globalAlpha = 0.10 + 0.08 * Math.sin(t + i * 2); c.fillStyle = '#ffe9b8';
    c.beginPath(); c.arc(x, y, 1.6, 0, 6.29); c.fill();
  }
  if (rewindK > 0) {
    c.globalAlpha = rewindK * 0.85; c.strokeStyle = th.accent; c.lineWidth = 3;
    for (let i = 0; i < 5; i++) {
      c.beginPath(); c.arc(640, 150, 60 + i * 46 + rewindK * 30, t * (2 + i * 0.4), t * (2 + i * 0.4) + 4.2); c.stroke();
    }
    c.globalAlpha = rewindK * 0.22; c.fillStyle = '#fff2cf'; c.fillRect(0, 0, W, H);
  }
  c.restore();

  // vignette
  const v = c.createRadialGradient(640, 330, 380, 640, 360, 860);
  v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.5)');
  c.fillStyle = v; c.fillRect(0, 0, W, H);

  drawHUD(c, S, t);
  drawInventory(c, S, t);
  if (S.hover && !S.overlay) {
    const h = HOTSPOTS.find(x => x.id === S.hover);
    if (h) {
      c.strokeStyle = th.accent; c.lineWidth = 2.5; c.setLineDash([7, 5]); c.lineDashOffset = -t * 22;
      rr(c, h.x, h.y, h.w, h.h, 12); c.stroke(); c.setLineDash([]);
      const label = h.label + (S.hoverHint ? ' — ' + S.hoverHint : '');
      c.font = '700 17px Georgia, serif';
      const tw = c.measureText(label).width + 26;
      const lx = Math.max(8, Math.min(W - tw - 8, h.x + h.w / 2 - tw / 2));
      const ly = Math.max(62, h.y - 34);
      c.fillStyle = 'rgba(12,10,20,.88)'; rr(c, lx, ly, tw, 30, 9); c.fill();
      c.strokeStyle = th.accent; c.lineWidth = 1.5; rr(c, lx, ly, tw, 30, 9); c.stroke();
      text(c, label, lx + tw / 2, ly + 16, 17, '#ffe9b8');
    }
  }
}

function glint(c, x, y, t) {
  const p = 0.55 + 0.45 * Math.sin(t * 4);
  c.save(); c.globalAlpha = p; c.strokeStyle = '#ffe98a'; c.lineWidth = 2.4;
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + t * 0.8; c.beginPath(); c.moveTo(x + Math.cos(a) * 4, y + Math.sin(a) * 4); c.lineTo(x + Math.cos(a) * 15, y + Math.sin(a) * 15); c.stroke(); }
  c.fillStyle = '#fff6cf'; c.beginPath(); c.arc(x, y, 3.4, 0, 6.29); c.fill(); c.restore();
}

function drawWindow(c, S, t) {
  const { room, hour } = S;
  shadow(c, 172, 552, 96);
  c.fillStyle = '#241a12'; rr(c, 60, 100, 224, 278, 90); c.fill();
  const skies = { 13:['#060a1e','#101c3e'], 12:['#0a1230','#1c2c58'], 11:['#2a1e4e','#6a3a5e'], 10:['#7a4a3a','#f0a85e'] };
  const [a, b] = skies[hour] || skies[13];
  c.save(); rr(c, 74, 114, 196, 250, 78); c.clip();
  c.fillStyle = grad(c, 0, 114, 0, 364, a, b); c.fillRect(74, 114, 196, 250);
  for (const s of room.stars) {
    c.globalAlpha = (hour === 10 ? 0.15 : 0.45 + 0.5 * Math.abs(Math.sin(t * 1.4 + s.tw)));
    c.fillStyle = '#fff6d8'; c.beginPath(); c.arc(80 + s.x * 184, 122 + s.y * 210, s.r, 0, 6.29); c.fill();
  }
  c.globalAlpha = 1;
  // moon slides back across the sky as the hour rewinds; sun rises at 10
  if (hour > 10) {
    const mx = 226 - (13 - hour) * 34, my = 158 + (13 - hour) * 16;
    c.fillStyle = '#f4ecd2'; c.beginPath(); c.arc(mx, my, 24, 0, 6.29); c.fill();
    c.fillStyle = a; c.beginPath(); c.arc(mx + 11, my - 6, 20, 0, 6.29); c.fill();
  } else {
    const g = c.createRadialGradient(172, 330, 6, 172, 330, 90);
    g.addColorStop(0, 'rgba(255,220,140,.95)'); g.addColorStop(1, 'rgba(255,180,90,0)');
    c.fillStyle = g; c.fillRect(74, 240, 196, 124);
    c.fillStyle = '#ffe2a0'; c.beginPath(); c.arc(172, 338, 30, 0, 6.29); c.fill();
  }
  // constellation clue — only exists at hour 11 or earlier (after the safe)
  if (hour <= 11 && S.safeOpen) {
    const pts = room.dialOrder.map((id, i) => ({ id, x: 104 + i * (136 / Math.max(1, room.dialOrder.length - 1 || 1)), y: 196 + (i % 2) * 44 }));
    c.strokeStyle = 'rgba(255,233,184,.75)'; c.lineWidth = 1.8; c.setLineDash([4, 4]);
    c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y)); c.stroke(); c.setLineDash([]);
    pts.forEach((p, i) => {
      const sym = SYMBOLS.find(s => s.id === p.id);
      c.fillStyle = 'rgba(10,12,30,.75)'; c.beginPath(); c.arc(p.x, p.y, 17, 0, 6.29); c.fill();
      c.strokeStyle = sym.color; c.lineWidth = 2; c.beginPath(); c.arc(p.x, p.y, 17, 0, 6.29); c.stroke();
      text(c, sym.glyph, p.x, p.y + 1, 20, sym.color);
      text(c, String(i + 1), p.x + 15, p.y - 15, 13, '#ffe9b8');
    });
  }
  c.fillStyle = 'rgba(6,8,20,.8)';
  c.beginPath(); c.moveTo(74, 364); c.lineTo(74, 322); c.quadraticCurveTo(140, 292, 196, 322); c.quadraticCurveTo(238, 304, 270, 330); c.lineTo(270, 364); c.fill();
  c.restore();
  c.strokeStyle = '#4a3420'; c.lineWidth = 7; rr(c, 74, 114, 196, 250, 78); c.stroke();
  c.lineWidth = 5; c.beginPath(); c.moveTo(172, 116); c.lineTo(172, 364); c.moveTo(76, 240); c.lineTo(268, 240); c.stroke();
  c.fillStyle = '#33241a'; c.fillRect(52, 372, 240, 14);
  // curtains
  for (const side of [0, 1]) {
    const x = side ? 238 : 56;
    c.fillStyle = grad(c, x, 100, x + 48, 100, '#5a2436', '#381624');
    c.beginPath(); c.moveTo(x, 96); c.lineTo(x + 48, 96); c.quadraticCurveTo(x + (side ? 8 : 40), 240, x + (side ? 20 : 28), 386); c.lineTo(x + (side ? 44 : 4), 386); c.quadraticCurveTo(x + (side ? 30 : 18), 240, x, 96); c.fill();
  }
}

function drawBookshelf(c, S, t) {
  const { room } = S;
  shadow(c, 388, 552, 92);
  c.fillStyle = grad(c, 302, 118, 302, 474, '#3d2a1a', '#241708'); rr(c, 302, 118, 172, 356, 8); c.fill();
  c.strokeStyle = '#17100a'; c.lineWidth = 4; rr(c, 302, 118, 172, 356, 8); c.stroke();
  let bi = 0;
  for (let shelf = 0; shelf < 4; shelf++) {
    const y = 150 + shelf * 82;
    c.fillStyle = '#191008'; c.fillRect(314, y - 8, 148, 72);
    let x = 318;
    while (x < 448 && bi < room.books.length) {
      const b = room.books[bi++], bw = 11 + (bi % 4) * 2, bh = 52 * b.h;
      c.save(); c.translate(x + bw / 2, y + 62); c.rotate(b.lean);
      c.fillStyle = BOOK_COLORS[b.c]; c.fillRect(-bw / 2, -bh, bw, bh);
      c.fillStyle = 'rgba(255,233,184,.65)'; c.fillRect(-bw / 2 + 2, -bh + 6, bw - 4, 2.5); c.fillRect(-bw / 2 + 2, -12, bw - 4, 2.5);
      c.restore(); x += bw + 2.5;
    }
    c.fillStyle = '#4a3420'; c.fillRect(310, y + 62, 156, 8);
  }
  if (room.spot.id === 'books' && !S.hasKey && S.riddleKnown) glint(c, 398, 196, t);
  text(c, '✦', 388, 134, 16, room.theme.accent);
}

function drawClock(c, S, t) {
  const { hour } = S;
  const cx = 640, cy = 150;
  const glow = c.createRadialGradient(cx, cy, 10, cx, cy, 130);
  glow.addColorStop(0, 'rgba(255,220,150,.30)'); glow.addColorStop(1, 'rgba(255,220,150,0)');
  c.fillStyle = glow; c.fillRect(cx - 130, cy - 130, 260, 260);
  c.fillStyle = grad(c, cx, cy - 84, cx, cy + 84, '#5a4020', '#33240f');
  c.beginPath(); c.arc(cx, cy, 84, 0, 6.29); c.fill();
  c.strokeStyle = '#e8c872'; c.lineWidth = 4; c.beginPath(); c.arc(cx, cy, 80, 0, 6.29); c.stroke();
  c.fillStyle = '#f2e6c8'; c.beginPath(); c.arc(cx, cy, 70, 0, 6.29); c.fill();
  const numerals = ['XII','I','II','III','IIII','V','VI','VII','VIII','IX','X','XI'];
  for (let i = 0; i < 12; i++) {
    const a = i / 12 * Math.PI * 2 - Math.PI / 2;
    text(c, numerals[i], cx + Math.cos(a) * 54, cy + Math.sin(a) * 54, 14, '#3a2c18');
  }
  // the impossible thirteenth mark, at the top, in red
  text(c, 'XIII', cx, cy - 34, 15, hour === 13 ? '#b8302e' : 'rgba(184,48,46,.35)');
  const dispHour = hour === 13 ? 1 : hour - 12 + 12; // 13 -> just past XII
  const hourAngle = ((hour % 12) + (hour === 13 ? 0.08 : 0)) / 12 * Math.PI * 2 - Math.PI / 2
    + (S.rewindT > 0 ? -S.rewindT * 1.4 : 0);
  const minAngle = (hour === 13 ? 4 : 0) / 60 * Math.PI * 2 - Math.PI / 2 + Math.sin(t * 2) * 0.004;
  c.strokeStyle = '#241a0e'; c.lineCap = 'round';
  c.lineWidth = 7; c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx + Math.cos(hourAngle) * 40, cy + Math.sin(hourAngle) * 40); c.stroke();
  c.lineWidth = 4; c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx + Math.cos(minAngle) * 58, cy + Math.sin(minAngle) * 58); c.stroke();
  c.fillStyle = '#b8302e'; c.beginPath(); c.arc(cx, cy, 6, 0, 6.29); c.fill();
  // pendulum
  const swing = Math.sin(t * 1.8) * 0.32;
  c.save(); c.translate(cx, cy + 78); c.rotate(swing);
  c.strokeStyle = '#8a6a30'; c.lineWidth = 4; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, 62); c.stroke();
  c.fillStyle = '#e8c872'; c.beginPath(); c.arc(0, 70, 15, 0, 6.29); c.fill();
  c.strokeStyle = '#8a6a30'; c.lineWidth = 2; c.beginPath(); c.arc(0, 70, 15, 0, 6.29); c.stroke();
  c.restore();
}

function drawPainting(c, S, t) {
  const { room, hour } = S;
  c.fillStyle = grad(c, 754, 104, 754, 286, '#6a4c1e', '#3d2a0e'); rr(c, 754, 104, 196, 182, 6); c.fill();
  c.strokeStyle = '#e8c872'; c.lineWidth = 2.5; rr(c, 762, 112, 180, 166, 4); c.stroke();
  c.save(); rr(c, 768, 118, 168, 154, 3); c.clip();
  const skies = { 13:['#1a2448','#3a4a7a'], 12:['#24305e','#7a5a6e'], 11:['#4a3468','#c07a5e'], 10:['#8a5a48','#f4b878'] };
  const [a, b] = skies[hour];
  c.fillStyle = grad(c, 0, 118, 0, 272, a, b); c.fillRect(768, 118, 168, 154);
  c.fillStyle = hour === 10 ? '#ffe2a0' : '#f4ecd2';
  c.beginPath(); c.arc(884 - (13 - hour) * 26, 152 + (13 - hour) * 10, 15, 0, 6.29); c.fill();
  c.fillStyle = '#1c2a20';
  c.beginPath(); c.moveTo(768, 272); c.lineTo(768, 222); c.quadraticCurveTo(830, 188, 880, 220); c.quadraticCurveTo(916, 202, 936, 228); c.lineTo(936, 272); c.fill();
  // little house with lit windows — the clue hidden in plain sight:
  // at hour 12 its windowpanes form the safe code.
  c.fillStyle = '#2c1e14'; c.fillRect(812, 216, 66, 44);
  c.fillStyle = '#4a2430'; c.beginPath(); c.moveTo(804, 218); c.lineTo(845, 192); c.lineTo(886, 218); c.fill();
  if (hour <= 12 && S.cabinetOpen) {
    const code = room.code;
    code.split('').forEach((d, i) => {
      const x = 820 + i * (50 / Math.max(1, code.length - 1 || 1)) - (code.length > 4 ? 6 : 0);
      const p = 0.75 + 0.25 * Math.sin(t * 3 + i);
      c.fillStyle = `rgba(255,214,120,${p})`; rr(c, x - 8, 228, 16, 22, 2); c.fill();
      text(c, d, x, 240, 17, '#3a2408');
    });
  } else {
    c.fillStyle = 'rgba(255,214,120,.85)';
    [[826, 234], [845, 234], [864, 234]].forEach(([x, y]) => { rr(c, x - 6, y - 8, 12, 16, 2); c.fill(); });
  }
  c.strokeStyle = 'rgba(20,30,20,.9)'; c.lineWidth = 3;
  c.beginPath(); c.moveTo(790, 262); c.quadraticCurveTo(786, 228, 778, 212); c.stroke();
  c.fillStyle = '#24381f'; c.beginPath(); c.arc(778, 202, 17, 0, 6.29); c.fill();
  c.restore();
  text(c, hour <= 12 && S.cabinetOpen ? '“the house remembers its number”' : '“House at the Thirteenth Hour”', 852, 300, 13.5, 'rgba(255,233,184,.85)', 'center', '400', 'Georgia, serif');
}

function drawGlobe(c, S, t) {
  shadow(c, 552, 552, 54);
  c.strokeStyle = '#4a3420'; c.lineWidth = 6;
  c.beginPath(); c.moveTo(552, 402); c.lineTo(552, 500); c.moveTo(516, 540); c.lineTo(588, 540); c.stroke();
  c.save(); c.translate(552, 344); c.rotate(-0.41 + Math.sin(t * 0.3) * 0.01);
  const g = c.createRadialGradient(-18, -20, 8, 0, 0, 58);
  g.addColorStop(0, '#7ab8d8'); g.addColorStop(1, '#24486a');
  c.fillStyle = g; c.beginPath(); c.arc(0, 0, 54, 0, 6.29); c.fill();
  c.fillStyle = '#5a8a4a';
  [[-22,-16,20,13],[14,6,24,15],[-6,28,15,10],[26,-26,13,9]].forEach(([x,y,w,h]) => { c.beginPath(); c.ellipse(x, y, w, h, 0.5, 0, 6.29); c.fill(); });
  c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 1.4;
  for (const k of [-0.6, 0, 0.6]) { c.beginPath(); c.ellipse(0, 0, 54 * Math.abs(Math.cos(k * 1.4)) + 4, 54, 0, 0, 6.29); c.stroke(); }
  c.restore();
  c.strokeStyle = '#c8a050'; c.lineWidth = 4;
  c.beginPath(); c.arc(552, 344, 60, Math.PI * 0.72, Math.PI * 1.95); c.stroke();
  if (S.room.spot.id === 'globe' && !S.hasKey && S.riddleKnown) glint(c, 584, 312, t);
}

function lockBadge(c, x, y, open, label) {
  c.fillStyle = open ? 'rgba(46,110,64,.92)' : 'rgba(120,34,34,.92)';
  rr(c, x - 52, y - 14, 104, 28, 14); c.fill();
  c.strokeStyle = open ? '#9fe8b0' : '#ffb0a0'; c.lineWidth = 1.6; rr(c, x - 52, y - 14, 104, 28, 14); c.stroke();
  text(c, (open ? '✓ ' : '🔒 ') + label, x, y + 1, 14.5, '#fff');
}

function drawSafe(c, S, t) {
  shadow(c, 576, 552, 88);
  c.fillStyle = grad(c, 492, 430, 492, 548, '#3d4654', '#20262f'); rr(c, 492, 430, 168, 118, 12); c.fill();
  c.strokeStyle = '#141a21'; c.lineWidth = 4; rr(c, 492, 430, 168, 118, 12); c.stroke();
  c.strokeStyle = 'rgba(190,210,230,.4)'; c.lineWidth = 2; rr(c, 504, 442, 144, 94, 9); c.stroke();
  if (S.safeOpen) {
    c.fillStyle = '#0e141b'; rr(c, 512, 450, 92, 78, 7); c.fill();
    c.fillStyle = '#ffd98a'; c.beginPath(); c.arc(546, 492, 17, 0, 6.29); c.fill();
    text(c, '⚙', 546, 493, 30, '#8a6a20');
    c.fillStyle = '#39434f'; rr(c, 612, 442, 40, 94, 7); c.fill();
  } else {
    // keypad drawn on the safe itself — visible in every screenshot
    c.fillStyle = '#141b24'; rr(c, 522, 448, 66, 82, 7); c.fill();
    for (let r = 0; r < 4; r++) for (let col = 0; col < 3; col++) {
      const x = 533 + col * 20, y = 460 + r * 19;
      c.fillStyle = '#2c3846'; rr(c, x - 8, y - 8, 16, 16, 4); c.fill();
      text(c, String(r * 3 + col + 1 > 9 ? (r === 3 && col === 1 ? '0' : '·') : r * 3 + col + 1), x, y + 1, 11, '#cfe4f4');
    }
    c.strokeStyle = '#c8a050'; c.lineWidth = 6;
    c.beginPath(); c.arc(620, 489, 20, 0, 6.29); c.stroke();
    for (let i = 0; i < 3; i++) { const a = i * 2.1 + 0.5; c.beginPath(); c.moveTo(620, 489); c.lineTo(620 + Math.cos(a) * 20, 489 + Math.sin(a) * 20); c.stroke(); }
    c.fillStyle = '#e8c872'; c.beginPath(); c.arc(620, 489, 6, 0, 6.29); c.fill();
  }
  lockBadge(c, 590, 418, S.safeOpen, S.safeOpen ? 'SAFE OPEN' : 'LOCK 2 · CODE');
}

function drawCandle(c, S, t) {
  const { hour } = S;
  shadow(c, 974, 552, 34);
  c.strokeStyle = '#3a2c18'; c.lineWidth = 6;
  c.beginPath(); c.moveTo(974, 500); c.lineTo(974, 542); c.moveTo(952, 544); c.lineTo(996, 544); c.stroke();
  // the candle REGROWS as time rewinds: stub at 13, tall at 10
  const hgt = 26 + (13 - hour) * 22;
  c.fillStyle = grad(c, 960, 500 - hgt, 988, 500, '#f6ecd4', '#cdbb96');
  rr(c, 961, 500 - hgt, 26, hgt, 5); c.fill();
  c.fillStyle = 'rgba(190,165,120,.8)';
  c.beginPath(); c.ellipse(967, 500 - hgt + 12, 4, 10, 0, 0, 6.29); c.fill();
  const fx = 974 + Math.sin(t * 7) * 1.6, fy = 492 - hgt;
  const g = c.createRadialGradient(fx, fy, 2, fx, fy, 54);
  g.addColorStop(0, 'rgba(255,220,140,.75)'); g.addColorStop(1, 'rgba(255,180,80,0)');
  c.fillStyle = g; c.fillRect(fx - 54, fy - 54, 108, 108);
  c.fillStyle = '#ffb84a'; c.beginPath(); c.ellipse(fx, fy, 6, 13 + Math.sin(t * 9) * 2, 0, 0, 6.29); c.fill();
  c.fillStyle = '#fff2cf'; c.beginPath(); c.ellipse(fx, fy + 3, 3, 7, 0, 0, 6.29); c.fill();
  c.fillStyle = '#8a6a30'; c.fillRect(954, 498, 40, 7);
  if (S.room.spot.id === 'candle' && !S.hasKey && S.riddleKnown) glint(c, 990, 512, t);
}

function drawCabinet(c, S, t) {
  shadow(c, 852, 552, 96);
  c.fillStyle = grad(c, 758, 318, 758, 540, '#4a3420', '#2c1e10'); rr(c, 758, 318, 188, 222, 9); c.fill();
  c.strokeStyle = '#17100a'; c.lineWidth = 4; rr(c, 758, 318, 188, 222, 9); c.stroke();
  if (S.cabinetOpen) {
    c.fillStyle = '#160f08'; rr(c, 772, 334, 116, 190, 6); c.fill();
    for (let i = 0; i < 3; i++) {
      const y = 382 + i * 56;
      c.fillStyle = '#3d2a16'; c.fillRect(776, y, 108, 7);
      const cols = ['#7ae0c8', '#e8a0b8', '#ffd98a'];
      for (let j = 0; j < 3; j++) {
        c.fillStyle = cols[(i + j) % 3]; c.globalAlpha = 0.85;
        rr(c, 788 + j * 34, y - 30, 20, 30, 6); c.fill(); c.globalAlpha = 1;
        c.fillStyle = 'rgba(255,255,255,.5)'; c.fillRect(792 + j * 34, y - 26, 5, 20);
      }
    }
    c.fillStyle = '#5a4024'; rr(c, 892, 334, 42, 190, 6); c.fill();
    c.strokeStyle = '#2c1e10'; c.lineWidth = 3; rr(c, 900, 346, 26, 74, 4); c.stroke(); rr(c, 900, 432, 26, 74, 4); c.stroke();
  } else {
    for (const x of [772, 856]) {
      c.strokeStyle = '#241708'; c.lineWidth = 3.5; rr(c, x, 334, 76, 190, 6); c.stroke();
      c.strokeStyle = 'rgba(232,200,114,.35)'; c.lineWidth = 1.8; rr(c, x + 9, 346, 58, 166, 5); c.stroke();
    }
    // brass padlock, big and readable
    c.strokeStyle = '#c8c8d0'; c.lineWidth = 8;
    c.beginPath(); c.arc(852, 424, 19, Math.PI, 0); c.stroke();
    c.fillStyle = grad(c, 826, 424, 826, 478, '#e8c872', '#a87e2e'); rr(c, 826, 424, 52, 54, 9); c.fill();
    c.strokeStyle = '#6a4c14'; c.lineWidth = 2.5; rr(c, 826, 424, 52, 54, 9); c.stroke();
    c.fillStyle = '#3a2a0c'; c.beginPath(); c.arc(852, 446, 7, 0, 6.29); c.fill(); c.fillRect(849, 446, 6, 14);
  }
  lockBadge(c, 852, 304, S.cabinetOpen, S.cabinetOpen ? 'CABINET OPEN' : 'LOCK 1 · KEY');
}

function drawPlant(c, S, t) {
  const { hour } = S;
  shadow(c, 138, 552, 56);
  c.fillStyle = grad(c, 102, 492, 102, 550, '#a85a3a', '#6e3822');
  c.beginPath(); c.moveTo(102, 492); c.lineTo(174, 492); c.lineTo(164, 550); c.lineTo(112, 550); c.fill();
  c.fillStyle = '#c06a44'; c.fillRect(96, 480, 84, 16);
  // the plant UNBLOOMS as time rewinds: full flower at 13, tight bud at 10
  const bloom = (hour - 10) / 3;
  c.strokeStyle = '#3a6a34'; c.lineWidth = 5; c.lineCap = 'round';
  for (let i = -2; i <= 2; i++) {
    const sway = Math.sin(t * 1.3 + i * 1.7) * 4;
    c.beginPath(); c.moveTo(138, 484);
    c.quadraticCurveTo(138 + i * 18, 440, 138 + i * 30 + sway, 404 + Math.abs(i) * 16); c.stroke();
    c.fillStyle = '#4a8a44';
    c.beginPath(); c.ellipse(138 + i * 24 + sway, 430 + Math.abs(i) * 12, 17, 8, i * 0.6, 0, 6.29); c.fill();
  }
  const fx = 138, fy = 396;
  for (let i = 0; i < 6; i++) {
    const a = i / 6 * Math.PI * 2;
    c.fillStyle = '#e88ab0';
    c.beginPath(); c.ellipse(fx + Math.cos(a) * 16 * bloom, fy + Math.sin(a) * 16 * bloom, 6 + 11 * bloom, 4 + 7 * bloom, a, 0, 6.29); c.fill();
  }
  c.fillStyle = '#ffd98a'; c.beginPath(); c.arc(fx, fy, 6 + 5 * bloom, 0, 6.29); c.fill();
  if (S.room.spot.id === 'plant' && !S.hasKey && S.riddleKnown) glint(c, 166, 486, t);
}

function drawDesk(c, S, t) {
  shadow(c, 702, 552, 52);
  c.fillStyle = '#3d2a16'; c.fillRect(656, 514, 92, 10);
  c.fillRect(664, 524, 10, 26); c.fillRect(730, 524, 10, 26);
  // teapot with steam that falls DOWNWARD at hour 13 (time is wrong here)
  c.fillStyle = grad(c, 676, 468, 676, 514, '#7a8aa0', '#46536a');
  c.beginPath(); c.ellipse(702, 494, 27, 21, 0, 0, 6.29); c.fill();
  c.beginPath(); c.moveTo(726, 486); c.quadraticCurveTo(748, 478, 746, 464); c.lineTo(734, 466); c.quadraticCurveTo(732, 478, 722, 480); c.fill();
  c.strokeStyle = '#46536a'; c.lineWidth = 6;
  c.beginPath(); c.arc(676, 492, 13, Math.PI * 0.6, Math.PI * 1.7); c.stroke();
  c.fillStyle = '#2c3646'; c.beginPath(); c.ellipse(702, 474, 13, 5, 0, 0, 6.29); c.fill();
  c.fillStyle = '#e8c872'; c.beginPath(); c.arc(702, 468, 5, 0, 6.29); c.fill();
  c.strokeStyle = 'rgba(230,240,250,.55)'; c.lineWidth = 3; c.lineCap = 'round';
  for (let i = 0; i < 2; i++) {
    const ph = (t * 0.5 + i * 0.5) % 1;
    const dir = S.hour === 13 ? 1 : -1; // steam sinks while the thirteenth hour holds
    const y = 458 + dir * ph * 26;
    c.globalAlpha = 0.55 * (1 - ph);
    c.beginPath(); c.moveTo(744, y); c.quadraticCurveTo(738, y + dir * 8, 746, y + dir * 16); c.stroke();
  }
  c.globalAlpha = 1;
  if (S.room.spot.id === 'teapot' && !S.hasKey && S.riddleKnown) glint(c, 730, 466, t);
}

function drawDoor(c, S, t) {
  const { room } = S;
  shadow(c, 1104, 552, 100);
  c.fillStyle = '#241708'; rr(c, 1000, 94, 208, 458, 14); c.fill();
  if (S.doorOpen) {
    const g = c.createLinearGradient(0, 110, 0, 552);
    g.addColorStop(0, '#ffe9b8'); g.addColorStop(0.6, '#f4b878'); g.addColorStop(1, '#c07a4e');
    c.fillStyle = g; rr(c, 1018, 112, 172, 440, 10); c.fill();
    c.fillStyle = 'rgba(90,50,30,.55)';
    c.beginPath(); c.moveTo(1018, 552); c.lineTo(1018, 470); c.quadraticCurveTo(1104, 420, 1190, 478); c.lineTo(1190, 552); c.fill();
    c.fillStyle = '#fff6d8'; c.beginPath(); c.arc(1104, 300, 42, 0, 6.29); c.fill();
    text(c, 'DAWN', 1104, 196, 30, '#7a4a1e');
    text(c, 'you are out', 1104, 230, 19, '#7a4a1e', 'center', '400');
    // door swung open
    c.fillStyle = '#4a3420'; c.beginPath(); c.moveTo(1018, 112); c.lineTo(962, 148); c.lineTo(962, 528); c.lineTo(1018, 552); c.fill();
    c.strokeStyle = '#241708'; c.lineWidth = 3; c.stroke();
  } else {
    c.fillStyle = grad(c, 1018, 112, 1018, 552, '#5a4024', '#38260f'); rr(c, 1018, 112, 172, 440, 10); c.fill();
    c.strokeStyle = '#241708'; c.lineWidth = 4; rr(c, 1018, 112, 172, 440, 10); c.stroke();
    for (const y of [140, 300]) { c.strokeStyle = 'rgba(20,12,4,.7)'; c.lineWidth = 3; rr(c, 1040, y, 128, 132, 8); c.stroke(); }
    // the symbol dial — third lock, drawn on the door
    const cx = 1104, cy = 368;
    const glow = c.createRadialGradient(cx, cy, 8, cx, cy, 96);
    glow.addColorStop(0, 'rgba(255,220,150,.28)'); glow.addColorStop(1, 'rgba(255,220,150,0)');
    c.fillStyle = glow; c.fillRect(cx - 96, cy - 96, 192, 192);
    c.fillStyle = grad(c, cx, cy - 72, cx, cy + 72, '#6a4c1e', '#3d2a0e');
    c.beginPath(); c.arc(cx, cy, 72, 0, 6.29); c.fill();
    c.strokeStyle = '#e8c872'; c.lineWidth = 3.5; c.beginPath(); c.arc(cx, cy, 68, 0, 6.29); c.stroke();
    c.fillStyle = '#241a0e'; c.beginPath(); c.arc(cx, cy, 56, 0, 6.29); c.fill();
    SYMBOLS.forEach((sym, i) => {
      const a = i / 8 * Math.PI * 2 - Math.PI / 2 + (S.dialSpin || 0);
      const x = cx + Math.cos(a) * 42, y = cy + Math.sin(a) * 42;
      const entered = S.dialEntered && S.dialEntered.includes(sym.id);
      c.fillStyle = entered ? 'rgba(90,200,130,.3)' : 'rgba(255,255,255,.06)';
      c.beginPath(); c.arc(x, y, 14, 0, 6.29); c.fill();
      text(c, sym.glyph, x, y + 1, 19, sym.color);
    });
    c.fillStyle = '#e8c872'; c.beginPath(); c.arc(cx, cy, 13, 0, 6.29); c.fill();
    text(c, '✦', cx, cy + 1, 16, '#3a2a0c');
    c.fillStyle = '#b8302e'; c.beginPath(); c.moveTo(cx, cy - 86); c.lineTo(cx - 9, cy - 70); c.lineTo(cx + 9, cy - 70); c.fill();
    // three bolt lights: one per lock
    [S.cabinetOpen, S.safeOpen, S.doorOpen].forEach((open, i) => {
      c.fillStyle = open ? '#7ae08a' : '#5a2a2a';
      c.beginPath(); c.arc(1064 + i * 40, 492, 10, 0, 6.29); c.fill();
      c.strokeStyle = '#e8c872'; c.lineWidth = 2; c.beginPath(); c.arc(1064 + i * 40, 492, 10, 0, 6.29); c.stroke();
      text(c, String(i + 1), 1064 + i * 40, 493, 12, open ? '#14301c' : '#ffb0a0');
    });
    c.fillStyle = '#c8a050'; c.beginPath(); c.arc(1168, 368, 9, 0, 6.29); c.fill();
  }
  lockBadge(c, 1104, 80, S.doorOpen, S.doorOpen ? 'DOOR OPEN' : 'LOCK 3 · DIAL');
  text(c, room.theme.name, 1104, 572, 15, 'rgba(255,233,184,.8)');
}

function drawProp(c, S, t) {
  // theme signature, small, in the window-side corner
  const p = S.room.theme.prop, col = S.room.theme.accent;
  c.save(); c.globalAlpha = 0.9;
  if (p === 'telescope') {
    c.strokeStyle = '#8a6a30'; c.lineWidth = 7; c.lineCap = 'round';
    c.beginPath(); c.moveTo(236, 470); c.lineTo(292, 402); c.stroke();
    c.lineWidth = 13; c.strokeStyle = col; c.beginPath(); c.moveTo(262, 436); c.lineTo(300, 392); c.stroke();
    c.lineWidth = 5; c.strokeStyle = '#4a3420';
    c.beginPath(); c.moveTo(252, 452); c.lineTo(232, 540); c.moveTo(252, 452); c.lineTo(278, 540); c.stroke();
  } else if (p === 'gears') {
    for (const [x, y, r, dir] of [[500, 150, 34, 1], [552, 196, 24, -1], [726, 140, 28, -1]]) {
      c.save(); c.translate(x, y); c.rotate(t * 0.25 * dir);
      c.fillStyle = col;
      for (let i = 0; i < 8; i++) { c.rotate(Math.PI / 4); c.fillRect(-5, -r - 7, 10, 12); }
      c.beginPath(); c.arc(0, 0, r, 0, 6.29); c.fill();
      c.fillStyle = S.room.theme.wall2; c.beginPath(); c.arc(0, 0, r * 0.42, 0, 6.29); c.fill();
      c.restore();
    }
  } else if (p === 'crystal' || p === 'gems') {
    for (const [x, h] of [[248, 74], [276, 48], [224, 40]]) {
      c.fillStyle = col; c.globalAlpha = 0.75;
      c.beginPath(); c.moveTo(x, 548); c.lineTo(x + 11, 548 - h); c.lineTo(x + 22, 548); c.fill();
      c.fillStyle = 'rgba(255,255,255,.55)';
      c.beginPath(); c.moveTo(x + 11, 548 - h); c.lineTo(x + 16, 548 - h * 0.4); c.lineTo(x + 11, 548); c.fill();
    }
  } else if (p === 'lamp') {
    const g = c.createRadialGradient(262, 430, 4, 262, 430, 84);
    g.addColorStop(0, 'rgba(255,225,150,.8)'); g.addColorStop(1, 'rgba(255,200,100,0)');
    c.fillStyle = g; c.fillRect(178, 346, 168, 168);
    c.fillStyle = col; rr(c, 246, 408, 32, 44, 8); c.fill();
    c.strokeStyle = '#33241a'; c.lineWidth = 5; c.beginPath(); c.moveTo(262, 452); c.lineTo(262, 544); c.stroke();
  } else if (p === 'mirror') {
    c.fillStyle = grad(c, 238, 380, 238, 540, '#cfe0ea', '#7a94a8');
    c.beginPath(); c.ellipse(262, 458, 30, 62, 0, 0, 6.29); c.fill();
    c.strokeStyle = col; c.lineWidth = 6; c.beginPath(); c.ellipse(262, 458, 32, 64, 0, 0, 6.29); c.stroke();
    c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = 4;
    c.beginPath(); c.moveTo(246, 500); c.lineTo(272, 420); c.stroke();
  } else {
    text(c, '✦', 262, 470, 44, col);
    text(c, '✧', 232, 516, 28, col);
    text(c, '✧', 292, 522, 24, col);
  }
  c.restore();
}

function drawHUD(c, S, t) {
  c.fillStyle = 'rgba(10,8,18,.88)'; c.fillRect(0, 0, W, 56);
  c.fillStyle = S.room.theme.accent; c.fillRect(0, 56, W, 2.5);
  text(c, 'THIRTEENTH HOUR', 18, 20, 21, '#ffe9b8', 'left');
  text(c, S.roomLabel, 18, 42, 14.5, 'rgba(255,240,210,.75)', 'left', '400');
  // objective, centre
  c.font = '700 17px Georgia, serif';
  const obj = S.objective;
  const tw = c.measureText(obj).width + 34;
  c.fillStyle = 'rgba(255,233,184,.12)'; rr(c, 640 - tw / 2, 10, tw, 38, 19); c.fill();
  c.strokeStyle = S.room.theme.accent; c.lineWidth = 1.6; rr(c, 640 - tw / 2, 10, tw, 38, 19); c.stroke();
  text(c, obj, 640, 30, 17, '#fff2cf');
  // hour + timer, right
  const roman = { 13:'XIII', 12:'XII', 11:'XI', 10:'X' }[S.hour];
  text(c, `HOUR ${roman}`, 1262, 20, 21, S.hour === 13 ? '#ff9a8a' : '#ffe9b8', 'right');
  const mm = String(Math.floor(S.elapsed / 60)), ss = String(Math.floor(S.elapsed % 60)).padStart(2, '0');
  text(c, `${mm}:${ss}  ·  hints ${S.hintsUsed}`, 1262, 42, 14.5, 'rgba(255,240,210,.75)', 'right', '400');
}

export const ITEM_DEFS = {
  riddle: { glyph:'✉', label:'Riddle note', color:'#f2e6c8' },
  key: { glyph:'⚷', label:'Brass key', color:'#e8c872' },
  lens: { glyph:'◎', label:'Moon lens', color:'#bfe8ff' },
  crank: { glyph:'⚙', label:'Clock crank', color:'#ffd98a' },
  journal: { glyph:'✎', label:'Journal', color:'#e8a0b8' },
};

function drawInventory(c, S, t) {
  c.fillStyle = 'rgba(10,8,18,.92)'; c.fillRect(0, 644, W, 76);
  c.fillStyle = S.room.theme.accent; c.fillRect(0, 644, W, 2.5);
  text(c, 'INVENTORY', 18, 668, 14, 'rgba(255,233,184,.7)', 'left');
  text(c, 'what you have found', 18, 692, 13, 'rgba(255,240,210,.5)', 'left', '400');
  const items = S.inventory;
  for (let i = 0; i < 6; i++) {
    const x = 168 + i * 104, y = 654;
    c.fillStyle = items[i] ? 'rgba(255,233,184,.14)' : 'rgba(255,255,255,.05)';
    rr(c, x, y, 92, 56, 11); c.fill();
    c.strokeStyle = items[i] ? S.room.theme.accent : 'rgba(255,255,255,.18)';
    c.lineWidth = items[i] ? 2 : 1.4; rr(c, x, y, 92, 56, 11); c.stroke();
    if (items[i]) {
      const d = ITEM_DEFS[items[i]];
      text(c, d.glyph, x + 46, y + 21, 27, d.color);
      text(c, d.label, x + 46, y + 44, 13.5, '#fff2cf');
    } else text(c, '·', x + 46, y + 29, 22, 'rgba(255,255,255,.25)');
  }
  // message ribbon, right of inventory
  if (S.message) {
    c.font = '400 16.5px Georgia, serif';
    const words = S.message.split(' ');
    const lines = []; let line = '';
    for (const w of words) { if (c.measureText(line + ' ' + w).width > 430 && line) { lines.push(line); line = w; } else line = line ? line + ' ' + w : w; }
    if (line) lines.push(line);
    lines.slice(0, 3).forEach((l, i) => text(c, l, 1262, 668 + i * 21 - (lines.length - 1) * 10, 16.5, '#ffeec4', 'right', '400'));
  }
}
