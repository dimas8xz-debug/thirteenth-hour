// THIRTEENTH HOUR — game logic.
// One room, three locks, one impossible hour. Opening a lock rewinds the
// room: 13 -> 12 (painting code appears) -> 11 (constellation appears)
// -> 10 (dawn, out). 60 campaign rooms, a daily room, and a 10-minute rush.
import { THEMES, SYMBOLS, makeRoom, campaignRoom, hashSeed } from './gen.js';
import { drawRoom, HOTSPOTS, W, H } from './art.js';
import { sfx, startAmbience, stopAmbience, isMuted, setMuted } from './audio.js';

const canvas = document.getElementById('game');
const c = canvas.getContext('2d');

let save = { stars: {}, unlocked: 1, escaped: 0, daily: {}, bestRush: 0 };
try { save = Object.assign(save, JSON.parse(localStorage.getItem('th13-save') || '{}')); } catch (e) {}
function persist() { try { localStorage.setItem('th13-save', JSON.stringify(save)); } catch (e) {} }

const S = {
  mode: 'campaign', level: 1, room: null, roomLabel: '',
  hour: 13, riddleKnown: false, hasKey: false,
  cabinetOpen: false, safeOpen: false, doorOpen: false,
  inventory: [], journal: [], message: '', objective: '',
  hover: null, hoverHint: '', overlay: null, // keypad|dial|painting|window|journal|map|win|how
  keypadEntry: '', dialEntered: [], dialSpin: 0,
  elapsed: 0, hintsUsed: 0, startedAt: 0, playing: false,
  rewindT: 0, rushLeft: 0, rushCount: 0, examined: new Set(), wrongCodes: 0,
};
let overlayButtons = [];
let lastTs = performance.now();

function say(msg) { S.message = msg; }
function note(text) { if (!S.journal.includes(text)) S.journal.push(text); }
function give(item) { if (!S.inventory.includes(item)) S.inventory.push(item); }
function take(item) { S.inventory = S.inventory.filter(i => i !== item); }

function objective() {
  if (S.doorOpen) return '✓ You escaped into dawn';
  if (!S.riddleKnown) return 'Find what is hidden in plain sight';
  if (!S.hasKey && !S.cabinetOpen) return 'Follow the riddle — find the brass key';
  if (!S.cabinetOpen) return 'Lock 1 · Open the padlocked cabinet';
  if (!S.safeOpen) return 'Lock 2 · The painting changed at hour XII — read it, open the safe';
  return 'Lock 3 · Read the constellation, turn the door dial in order';
}

function startRoom(room, label, mode, level = 1) {
  Object.assign(S, {
    room, roomLabel: label, mode, level, hour: 13,
    riddleKnown: false, hasKey: false, cabinetOpen: false, safeOpen: false, doorOpen: false,
    inventory: ['journal'], journal: [], overlay: null, keypadEntry: '', dialEntered: [],
    elapsed: 0, hintsUsed: 0, playing: true, rewindT: 0, examined: new Set(), wrongCodes: 0,
  });
  say(`Locked in ${room.theme.name}, keeper’s room of ${room.theme.keeper}. The clock reads XIII — an hour that should not exist.`);
  note(`Room: ${room.theme.name}. The clock reads XIII.`);
  startAmbience(room.theme.note, 13);
  updateSoundBtn();
}
function startCampaign(level) { startRoom(campaignRoom(level), `Campaign room ${level}/60 · lap ${Math.ceil(level / 12)}`, 'campaign', level); }
function startDaily() {
  const d = new Date(); const key = `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
  startRoom(makeRoom(hashSeed('th13-daily-' + key), 20), `Daily room · ${key}`, 'daily');
  S.dailyKey = key;
}
function startRush() {
  S.rushLeft = 600; S.rushCount = 0;
  startRoom(makeRoom(hashSeed('th13-rush-' + Date.now()), 12), 'Rush · escape as many rooms as you can', 'rush');
}

function rewind(toHour, msg) {
  S.hour = toHour; S.rewindT = 1;
  sfx.rewind();
  startAmbience(S.room.theme.note, toHour);
  say(msg);
}

function win() {
  S.playing = false;
  const par = S.room.parSeconds;
  let stars = 3;
  if (S.hintsUsed >= 2 || S.elapsed > par * 1.6) stars = 2;
  if (S.hintsUsed >= 4 || S.elapsed > par * 2.6) stars = 1;
  S.winStars = stars;
  save.escaped++;
  if (S.mode === 'campaign') {
    save.stars[S.level] = Math.max(save.stars[S.level] || 0, stars);
    save.unlocked = Math.max(save.unlocked, Math.min(60, S.level + 1));
  }
  if (S.mode === 'daily') save.daily[S.dailyKey] = stars;
  if (S.mode === 'rush') { S.rushCount++; save.bestRush = Math.max(save.bestRush, S.rushCount); }
  persist();
  sfx.escape();
  setTimeout(() => { S.overlay = 'win'; }, 900);
}

// ---------- examining the room ----------
const EXAMINE = {
  window: () => {
    if (S.safeOpen && S.hour <= 11) { S.overlay = 'window'; sfx.examine(); return; }
    say(S.hour === 13
      ? 'Night, held too still. The moon has not moved since you arrived. Steam from the teapot falls downward here.'
      : 'The sky is earlier than it was. Whatever the room is doing, it is doing it backwards.');
    sfx.examine();
  },
  clock: () => {
    if (!S.riddleKnown) {
      S.riddleKnown = true; give('riddle'); sfx.pickup();
      say(`Tucked behind the pendulum: a riddle note. ${S.room.spot.riddle}`);
      note(`Riddle: ${S.room.spot.riddle}`);
    } else say(`The great clock reads hour ${{13:'XIII',12:'XII',11:'XI',10:'X'}[S.hour]}. Its pendulum swings toward yesterday.`);
  },
  painting: () => {
    if (S.cabinetOpen && S.hour <= 12) { S.overlay = 'painting'; sfx.examine(); return; }
    say('“House at the Thirteenth Hour.” A little house, three lit windows. It looks… expectant. As if it is waiting for an earlier hour.');
    sfx.examine();
  },
  books: () => searchSpot('books', 'Rows of atlases of places that never were. One spine is blank.'),
  plant: () => searchSpot('plant', S.hour === 13 ? 'A night-flower in full bloom, though no sun has touched it.' : 'The flower is closing — unblooming, petal by petal, as time rewinds.'),
  globe: () => searchSpot('globe', 'The globe spins slowly the wrong way. Its oceans are labelled with tomorrow’s weather.'),
  teapot: () => searchSpot('teapot', 'Cold tea. The steam sinks instead of rising — time runs backwards in this room.'),
  candle: () => searchSpot('candle', S.hour === 13 ? 'A candle burned to a stub. It will be taller an hour ago.' : 'The candle has regrown. Wax remembers being whole.'),
  rug: () => searchSpot('rug', 'A rug woven with a clock face. Its hands point at XIII.'),
  cabinet: () => {
    if (S.cabinetOpen) { say('Inside: bottled moonlight, pickled starlight, and one empty hook where the moon lens hung.'); return; }
    if (!S.hasKey) { say('Lock 1: a brass padlock. It wants a brass key — the riddle knows where it sleeps.'); sfx.denied(); return; }
    S.cabinetOpen = true; take('key'); give('lens'); sfx.unlock();
    note('Cabinet opened → clock rewound to XII. Took the moon lens.');
    rewind(12, 'The padlock opens — and the great clock winds BACK to XII. The candle regrows. In the painting, the little house’s windows have changed…');
  },
  safe: () => {
    if (S.safeOpen) { say('The safe stands open. The clock crank was its only secret.'); return; }
    S.overlay = 'keypad'; S.keypadEntry = ''; sfx.examine();
  },
  door: () => {
    if (S.doorOpen) return;
    if (!S.safeOpen) { say('Lock 3: a symbol dial with no handle. Something crank-shaped is missing — and the symbols mean nothing yet.'); sfx.denied(); return; }
    S.overlay = 'dial'; S.dialEntered = []; sfx.examine();
  },
};

function searchSpot(id, flavour) {
  if (S.room.spot.id === id && !S.hasKey && !S.cabinetOpen) {
    if (!S.riddleKnown) { say(flavour + ' Something glints, but you would not know to look. Find the riddle first — hidden in plain sight.'); sfx.examine(); return; }
    S.hasKey = true; give('key'); sfx.pickup();
    say(`There — in ${S.room.spot.label}: the brass key, still warm from an hour that has not happened.`);
    note(`Brass key found in ${S.room.spot.label}.`);
    return;
  }
  if (!S.examined.has(id)) {
    S.examined.add(id);
    const decoy = S.room.decoys[S.examined.size % S.room.decoys.length];
    say(flavour + ` You also find ${decoy}. Not a key.`);
  } else say(flavour);
  sfx.examine();
}

function hint() {
  if (!S.playing) return;
  S.hintsUsed++; sfx.hint();
  if (!S.riddleKnown) say('Hint: the riddle is hidden in plain sight — examine the great clock itself.');
  else if (!S.hasKey && !S.cabinetOpen) say(`Hint: the riddle says it plainly — search ${S.room.spot.label}.`);
  else if (!S.cabinetOpen) say('Hint: use the brass key on the padlocked cabinet (right side).');
  else if (!S.safeOpen) say('Hint: at hour XII the painting’s house windows show the safe code. Click the painting, then the safe.');
  else if (!S.doorOpen) say('Hint: at hour XI the window shows a constellation — numbered symbols. Click the window, then turn the door dial in that order.');
}

// ---------- overlays ----------
function panel(x, y, w, h) {
  c.fillStyle = 'rgba(8,6,16,.72)'; c.fillRect(0, 0, W, H);
  const g = c.createLinearGradient(x, y, x, y + h);
  g.addColorStop(0, '#241c34'); g.addColorStop(1, '#161022');
  c.fillStyle = g; rr(x, y, w, h, 18); c.fill();
  c.strokeStyle = S.room ? S.room.theme.accent : '#e8c872'; c.lineWidth = 2.5; rr(x, y, w, h, 18); c.stroke();
}
function rr(x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
function txt(s, x, y, size, color = '#f2e6c8', align = 'center', weight = '700') {
  c.fillStyle = color; c.font = `${weight} ${size}px Georgia, serif`; c.textAlign = align; c.textBaseline = 'middle'; c.fillText(s, x, y);
}
function btn(x, y, w, h, label, fn, opts = {}) {
  c.fillStyle = opts.primary ? '#e8c872' : 'rgba(255,233,184,.1)';
  rr(x, y, w, h, 12); c.fill();
  c.strokeStyle = opts.primary ? '#e8c872' : 'rgba(232,200,114,.7)'; c.lineWidth = 2; rr(x, y, w, h, 12); c.stroke();
  txt(label, x + w / 2, y + h / 2 + 1, opts.size || 19, opts.primary ? '#2c1e08' : '#ffe9b8');
  overlayButtons.push({ x, y, w, h, fn });
}
function closeBtn(x, y) { btn(x, y, 44, 44, '✕', () => { S.overlay = null; sfx.click(); }, { size: 20 }); }

function drawOverlay(t) {
  overlayButtons = [];
  if (!S.overlay) return;
  const room = S.room;
  if (S.overlay === 'keypad') {
    panel(440, 96, 400, 528);
    txt('KEYPAD SAFE', 640, 140, 27, '#ffe9b8');
    txt(`Lock 2 · enter the ${room.codeLen}-digit code`, 640, 172, 17, 'rgba(242,230,200,.75)', 'center', '400');
    txt('the painting’s house remembers it', 640, 196, 15.5, 'rgba(242,230,200,.55)', 'center', '400');
    c.fillStyle = '#0c141c'; rr(520, 218, 240, 58, 10); c.fill();
    c.strokeStyle = '#6fd3e0'; c.lineWidth = 2; rr(520, 218, 240, 58, 10); c.stroke();
    const shown = S.keypadEntry.padEnd(room.codeLen, '·').split('').join(' ');
    txt(shown, 640, 248, 36, '#bfefff');
    const keys = ['1','2','3','4','5','6','7','8','9','C','0','⌫'];
    keys.forEach((k, i) => {
      const x = 512 + (i % 3) * 92, y = 296 + Math.floor(i / 3) * 72;
      btn(x, y, 80, 60, k, () => pressKey(k), { size: 26 });
    });
    closeBtn(782, 112);
  } else if (S.overlay === 'dial') {
    panel(340, 84, 600, 552);
    txt('THE DOOR DIAL', 640, 128, 28, '#ffe9b8');
    txt(`Lock 3 · turn the symbols in constellation order (${room.dialLen})`, 640, 160, 17, 'rgba(242,230,200,.75)', 'center', '400');
    // progress pips
    for (let i = 0; i < room.dialLen; i++) {
      const x = 640 + (i - (room.dialLen - 1) / 2) * 64;
      c.fillStyle = S.dialEntered[i] ? 'rgba(122,224,138,.25)' : 'rgba(255,255,255,.06)';
      c.beginPath(); c.arc(x, 206, 24, 0, 6.29); c.fill();
      c.strokeStyle = S.dialEntered[i] ? '#7ae08a' : 'rgba(232,200,114,.6)'; c.lineWidth = 2;
      c.beginPath(); c.arc(x, 206, 24, 0, 6.29); c.stroke();
      if (S.dialEntered[i]) { const s = SYMBOLS.find(v => v.id === S.dialEntered[i]); txt(s.glyph, x, 207, 26, s.color); }
      else txt(String(i + 1), x, 207, 16, 'rgba(242,230,200,.5)');
    }
    SYMBOLS.forEach((sym, i) => {
      const x = 400 + (i % 4) * 132, y = 262 + Math.floor(i / 4) * 132;
      c.fillStyle = 'rgba(255,233,184,.08)'; rr(x, y, 112, 112, 16); c.fill();
      c.strokeStyle = sym.color; c.lineWidth = 2.2; rr(x, y, 112, 112, 16); c.stroke();
      txt(sym.glyph, x + 56, y + 44, 48, sym.color);
      txt(sym.name, x + 56, y + 86, 17, '#f2e6c8');
      overlayButtons.push({ x, y, w: 112, h: 112, fn: () => pressDial(sym.id) });
    });
    btn(540, 556, 200, 52, 'Reset dial', () => { S.dialEntered = []; sfx.click(); });
    closeBtn(882, 100);
  } else if (S.overlay === 'painting') {
    panel(330, 110, 620, 500);
    txt('“HOUSE AT THE TWELFTH HOUR”', 640, 156, 25, '#ffe9b8');
    txt('At hour XII the little house lights its windows in a number.', 640, 188, 17, 'rgba(242,230,200,.75)', 'center', '400');
    // big house
    c.fillStyle = '#2c1e14'; c.fillRect(500, 330, 280, 170);
    c.fillStyle = '#4a2430'; c.beginPath(); c.moveTo(478, 334); c.lineTo(640, 238); c.lineTo(802, 334); c.fill();
    c.fillStyle = '#f4ecd2'; c.beginPath(); c.arc(820, 230, 30, 0, 6.29); c.fill();
    room.code.split('').forEach((d, i) => {
      const x = 640 + (i - (room.code.length - 1) / 2) * 62;
      const p = 0.8 + 0.2 * Math.sin(t * 3 + i);
      c.fillStyle = `rgba(255,214,120,${p})`; rr(x - 24, 372, 48, 66, 5); c.fill();
      txt(d, x, 406, 46, '#3a2408');
    });
    txt(`The safe code is ${room.code} — noted in your journal.`, 640, 540, 20, '#ffe9b8');
    note(`Safe code from the painting at XII: ${room.code}`);
    closeBtn(892, 126);
  } else if (S.overlay === 'window') {
    panel(330, 110, 620, 500);
    txt('THE CONSTELLATION AT HOUR XI', 640, 156, 25, '#ffe9b8');
    txt('Stars that were not there at XIII, joined in order.', 640, 188, 17, 'rgba(242,230,200,.75)', 'center', '400');
    c.fillStyle = '#0a1230'; rr(380, 216, 520, 240, 14); c.fill();
    for (const s of room.stars) {
      c.globalAlpha = 0.4 + 0.5 * Math.abs(Math.sin(t * 1.4 + s.tw)); c.fillStyle = '#fff6d8';
      c.beginPath(); c.arc(390 + s.x * 500, 226 + s.y * 210, s.r + 0.6, 0, 6.29); c.fill();
    }
    c.globalAlpha = 1;
    const pts = room.dialOrder.map((id, i) => ({ id, x: 470 + i * (340 / Math.max(1, room.dialOrder.length - 1 || 1)), y: 300 + (i % 2) * 76 }));
    c.strokeStyle = 'rgba(255,233,184,.8)'; c.lineWidth = 2.4; c.setLineDash([6, 5]);
    c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y)); c.stroke(); c.setLineDash([]);
    pts.forEach((p, i) => {
      const sym = SYMBOLS.find(s => s.id === p.id);
      c.fillStyle = 'rgba(10,12,30,.85)'; c.beginPath(); c.arc(p.x, p.y, 34, 0, 6.29); c.fill();
      c.strokeStyle = sym.color; c.lineWidth = 3; c.beginPath(); c.arc(p.x, p.y, 34, 0, 6.29); c.stroke();
      txt(sym.glyph, p.x, p.y + 1, 40, sym.color);
      txt(String(i + 1), p.x + 30, p.y - 30, 19, '#ffe9b8');
      txt(sym.name, p.x, p.y + 56, 17, sym.color);
    });
    const order = room.dialOrder.map(id => SYMBOLS.find(s => s.id === id).name).join(' → ');
    txt(`Dial order: ${order}`, 640, 510, 21, '#ffe9b8');
    txt('Noted in your journal. Turn the door dial in this order.', 640, 544, 16.5, 'rgba(242,230,200,.7)', 'center', '400');
    note(`Constellation dial order at XI: ${order}`);
    closeBtn(892, 126);
  } else if (S.overlay === 'journal') {
    panel(360, 92, 560, 536);
    txt('✎ JOURNAL', 640, 136, 27, '#ffe9b8');
    txt('everything the room has told you', 640, 166, 16, 'rgba(242,230,200,.65)', 'center', '400');
    let y = 214;
    if (!S.journal.length) txt('Nothing yet. Examine the room.', 640, y, 18, 'rgba(242,230,200,.7)', 'center', '400');
    for (const line of S.journal) {
      // wrap
      c.font = '400 18.5px Georgia, serif';
      const words = line.split(' '); let cur = '';
      for (const w of words) {
        if (c.measureText(cur + ' ' + w).width > 480 && cur) { txt('· ' + cur, 404, y, 18.5, '#f2e6c8', 'left', '400'); y += 27; cur = w; }
        else cur = cur ? cur + ' ' + w : w;
      }
      if (cur) { txt('· ' + cur, 404, y, 18.5, '#f2e6c8', 'left', '400'); y += 36; }
      if (y > 580) break;
    }
    closeBtn(862, 108);
  } else if (S.overlay === 'map') {
    panel(190, 62, 900, 596);
    txt('CAMPAIGN — 60 LOCKED ROOMS', 640, 106, 28, '#ffe9b8');
    const totalStars = Object.values(save.stars).reduce((a, b) => a + b, 0);
    txt(`12 themes × 5 laps · ★ ${totalStars}/180 · escaped ${save.escaped} rooms · best rush ${save.bestRush}`, 640, 136, 17, 'rgba(242,230,200,.75)', 'center', '400');
    for (let i = 1; i <= 60; i++) {
      const col = (i - 1) % 12, row = Math.floor((i - 1) / 12);
      const x = 232 + col * 69, y = 168 + row * 82;
      const th = THEMES[col], locked = i > save.unlocked, st = save.stars[i] || 0;
      c.fillStyle = locked ? 'rgba(255,255,255,.05)' : th.wall;
      rr(x, y, 60, 70, 11); c.fill();
      c.strokeStyle = locked ? 'rgba(255,255,255,.2)' : th.accent; c.lineWidth = 2; rr(x, y, 60, 70, 11); c.stroke();
      txt(locked ? '🔒' : String(i), x + 30, y + 24, locked ? 19 : 22, locked ? 'rgba(242,230,200,.5)' : '#ffe9b8');
      txt(locked ? '' : '★'.repeat(st) + '☆'.repeat(3 - st), x + 30, y + 50, 14, th.accent);
      if (!locked) overlayButtons.push({ x, y, w: 60, h: 70, fn: () => { sfx.click(); startCampaign(i); } });
    }
    txt('Each lap the codes grow longer and the dial gains a symbol. Rooms are seeded — every one solver-checked.', 640, 614, 15.5, 'rgba(242,230,200,.6)', 'center', '400');
    closeBtn(1032, 78);
  } else if (S.overlay === 'win') {
    panel(340, 130, 600, 460);
    txt('🌅 YOU ESCAPED INTO DAWN', 640, 196, 32, '#ffe9b8');
    txt('The clock rests at X. The room, rewound past its locking,', 640, 238, 18, 'rgba(242,230,200,.8)', 'center', '400');
    txt('never knew it held you.', 640, 264, 18, 'rgba(242,230,200,.8)', 'center', '400');
    txt('★'.repeat(S.winStars || 1) + '☆'.repeat(3 - (S.winStars || 1)), 640, 326, 54, '#ffd98a');
    const mm = Math.floor(S.elapsed / 60), ss = String(Math.floor(S.elapsed % 60)).padStart(2, '0');
    txt(`${S.roomLabel} · time ${mm}:${ss} · hints ${S.hintsUsed} · par ${Math.floor(S.room.parSeconds / 60)}:${String(S.room.parSeconds % 60).padStart(2, '0')}`, 640, 382, 18, '#f2e6c8', 'center', '400');
    if (S.mode === 'rush') txt(`Rush: ${S.rushCount} escaped · ${Math.max(0, Math.ceil(S.rushLeft))}s left`, 640, 414, 18, '#ffe9b8');
    if (S.mode === 'campaign' && S.level < 60) btn(430, 452, 200, 56, `Next room ${S.level + 1} →`, () => startCampaign(S.level + 1), { primary: true });
    else if (S.mode === 'rush' && S.rushLeft > 0) btn(430, 452, 200, 56, 'Next rush room →', () => { const left = S.rushLeft, cnt = S.rushCount; startRoom(makeRoom(hashSeed('th13-rush-' + Date.now()), 12), 'Rush · escape as many rooms as you can', 'rush'); S.rushLeft = left; S.rushCount = cnt; }, { primary: true });
    else btn(430, 452, 200, 56, 'Campaign map', () => { S.overlay = 'map'; }, { primary: true });
    btn(650, 452, 200, 56, 'Replay room', () => {
      if (S.mode === 'campaign') startCampaign(S.level);
      else if (S.mode === 'daily') startDaily();
      else startRush();
    });
  }
}

function pressKey(k) {
  if (k === 'C') { S.keypadEntry = ''; sfx.click(); return; }
  if (k === '⌫') { S.keypadEntry = S.keypadEntry.slice(0, -1); sfx.click(); return; }
  if (S.keypadEntry.length >= S.room.codeLen) return;
  S.keypadEntry += k; sfx.keypad(Number(k));
  if (S.keypadEntry.length === S.room.codeLen) {
    if (S.keypadEntry === S.room.code) {
      S.safeOpen = true; give('crank'); S.overlay = null; sfx.unlock();
      note('Safe opened → clock rewound to XI. Took the clock crank. A constellation appeared in the window.');
      rewind(11, 'The safe clicks open — and the clock winds BACK to XI. Outside, stars rearrange into a constellation that was not there at XIII…');
    } else {
      S.wrongCodes++; sfx.denied();
      say(S.cabinetOpen
        ? 'Wrong code. The painting at hour XII shows the true number — click it and look closely.'
        : 'Wrong code. And you have not even opened the cabinet yet — clues appear hour by hour.');
      setTimeout(() => { S.keypadEntry = ''; }, 450);
    }
  }
}
function pressDial(id) {
  const expect = S.room.dialOrder[S.dialEntered.length];
  S.dialSpin += 0.35;
  if (id === expect) {
    S.dialEntered.push(id); sfx.dial(S.dialEntered.length);
    if (S.dialEntered.length === S.room.dialLen) {
      S.doorOpen = true; S.overlay = null; sfx.unlock();
      note('Door dial turned in constellation order → clock rewound to X. Dawn.');
      rewind(10, 'The last symbol turns. The clock winds BACK to X — and dawn pours through the opening door.');
      win();
    }
  } else {
    S.dialEntered = []; sfx.denied();
    say('The dial shudders and resets. The constellation in the window (hour XI) holds the true order.');
    S.overlay = null;
  }
}

// ---------- input ----------
function canvasPos(e) {
  const r = canvas.getBoundingClientRect();
  return { x: (e.clientX - r.left) / r.width * W, y: (e.clientY - r.top) / r.height * H };
}
canvas.addEventListener('pointermove', e => {
  const p = canvasPos(e);
  if (S.overlay) { S.hover = null; return; }
  const h = HOTSPOTS.find(h => p.x >= h.x && p.x <= h.x + h.w && p.y >= h.y && p.y <= h.y + h.h);
  S.hover = h ? h.id : null;
  S.hoverHint = '';
  if (h) {
    if (h.id === 'cabinet' && !S.cabinetOpen) S.hoverHint = S.hasKey ? 'use brass key' : 'needs brass key';
    if (h.id === 'safe' && !S.safeOpen) S.hoverHint = 'keypad';
    if (h.id === 'door' && !S.doorOpen) S.hoverHint = S.safeOpen ? 'symbol dial' : 'no handle yet';
    if (h.id === 'painting' && S.cabinetOpen) S.hoverHint = 'look closer';
    if (h.id === 'window' && S.safeOpen) S.hoverHint = 'constellation';
    if (h.id === 'clock' && !S.riddleKnown) S.hoverHint = 'something is tucked here';
  }
  canvas.style.cursor = h ? 'pointer' : 'default';
});
canvas.addEventListener('pointerdown', e => {
  const p = canvasPos(e);
  if (S.overlay) {
    const b = overlayButtons.find(b => p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h);
    if (b) b.fn();
    return;
  }
  const h = HOTSPOTS.find(h => p.x >= h.x && p.x <= h.x + h.w && p.y >= h.y && p.y <= h.y + h.h);
  if (h && EXAMINE[h.id]) EXAMINE[h.id]();
});
window.addEventListener('keydown', e => {
  if (e.key === 'Escape') { S.overlay = null; return; }
  if (S.overlay === 'keypad' && /^[0-9]$/.test(e.key)) pressKey(e.key);
  if (S.overlay === 'keypad' && e.key === 'Backspace') pressKey('⌫');
  if (!S.overlay && (e.key === 'h' || e.key === 'H')) hint();
  if (!S.overlay && (e.key === 'j' || e.key === 'J')) { S.overlay = 'journal'; }
});

function updateSoundBtn() {
  document.getElementById('btn-sound').textContent = isMuted() ? '♪ Sound off' : '♪ Sound on';
}
document.getElementById('btn-map').onclick = () => { S.overlay = 'map'; sfx.click(); };
document.getElementById('btn-daily').onclick = () => { sfx.click(); startDaily(); };
document.getElementById('btn-rush').onclick = () => { sfx.click(); startRush(); };
document.getElementById('btn-hint').onclick = () => hint();
document.getElementById('btn-journal').onclick = () => { S.overlay = 'journal'; sfx.click(); };
document.getElementById('btn-sound').onclick = () => { setMuted(!isMuted()); updateSoundBtn(); if (!isMuted()) sfx.click(); };

// ---------- screenshot staging (real renders of the game's own code) ----------
const shot = new URLSearchParams(location.search).get('shot');
startCampaign(1);
if (shot === 'room') {
  EXAMINE.clock(); // riddle found, inventory shows it
  S.hover = 'cabinet'; S.hoverHint = 'needs brass key';
  say(`Tucked behind the pendulum: a riddle note. ${S.room.spot.riddle} Three locks bar the door.`);
} else if (shot === 'keypad') {
  EXAMINE.clock();
  S.hasKey = true; give('key'); EXAMINE.cabinet();
  S.overlay = 'keypad'; S.keypadEntry = S.room.code.slice(0, 2);
} else if (shot === 'dial') {
  EXAMINE.clock(); S.hasKey = true; give('key'); EXAMINE.cabinet();
  S.safeOpen = true; give('crank'); S.hour = 11; S.dialEntered = [S.room.dialOrder[0]];
  S.overlay = 'dial';
} else if (shot === 'map') {
  save.unlocked = Math.max(save.unlocked, 25);
  save.stars = Object.assign({1:3,2:3,3:2,4:3,5:2,6:3,7:3,8:2,9:3,10:3,11:2,12:3}, save.stars);
  S.overlay = 'map';
} else if (shot === 'constellation') {
  EXAMINE.clock(); S.hasKey = true; give('key'); EXAMINE.cabinet();
  S.safeOpen = true; give('crank'); S.hour = 11; S.overlay = 'window';
}

// ---------- main loop ----------
function frame(ts) {
  const dt = Math.min(0.05, (ts - lastTs) / 1000); lastTs = ts;
  const t = ts / 1000;
  if (S.playing && !S.doorOpen) {
    S.elapsed += dt;
    if (S.mode === 'rush') {
      S.rushLeft -= dt;
      if (S.rushLeft <= 0) { S.rushLeft = 0; S.playing = false; say(`Time! You escaped ${S.rushCount} rush rooms. Best: ${save.bestRush}.`); S.overlay = 'map'; }
    }
  }
  if (S.rewindT > 0) S.rewindT = Math.max(0, S.rewindT - dt * 0.55);
  S.objective = objective();
  if (S.mode === 'rush' && S.playing) S.objective += `  ·  ⏳ ${Math.ceil(S.rushLeft)}s · escaped ${S.rushCount}`;
  drawRoom(c, S, t);
  drawOverlay(t);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
