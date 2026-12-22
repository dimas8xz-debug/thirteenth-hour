// THIRTEENTH HOUR — seeded room generation + solver.
// Twist: every lock you open winds the great clock BACK one hour and the room
// rewinds with it. The candle regrows, the plant unblooms, dawn crawls back
// into night — and each clue only exists in one specific hour. You do not
// escape forwards. You escape by rewinding the room to before it was locked.

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export function hashSeed(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

// 12 room themes: palette, keeper, signature prop, ambience root note.
export const THEMES = [
  { id:'observatory', name:'Star Observatory', keeper:'the astronomer', wall:'#1d2a4a', wall2:'#141f38', floor:'#3a2c22', accent:'#e8c872', trim:'#8fb4e8', prop:'telescope', note:220 },
  { id:'library', name:'Midnight Library', keeper:'the librarian', wall:'#3a2430', wall2:'#2a1822', floor:'#402c1c', accent:'#d9a05b', trim:'#a86a4a', prop:'ladder', note:196 },
  { id:'greenhouse', name:'Glass Greenhouse', keeper:'the gardener', wall:'#1e3a2e', wall2:'#142a20', floor:'#33402a', accent:'#9fd98a', trim:'#5fae7a', prop:'fern', note:262 },
  { id:'clockworks', name:'Clockwork Hall', keeper:'the clockmaker', wall:'#33302a', wall2:'#24221c', floor:'#3d3428', accent:'#e0b45c', trim:'#b08a4a', prop:'gears', note:174 },
  { id:'aquarium', name:'Sunken Aquarium', keeper:'the keeper of tides', wall:'#12303e', wall2:'#0c222e', floor:'#1e3440', accent:'#6fd3e0', trim:'#3a8aa8', prop:'porthole', note:185 },
  { id:'atelier', name:'Vanity Atelier', keeper:'the perfumer', wall:'#402838', wall2:'#2e1c28', floor:'#453024', accent:'#e8a0b8', trim:'#c07890', prop:'mirror', note:247 },
  { id:'forge', name:'Ember Forge', keeper:'the smith', wall:'#38241c', wall2:'#281812', floor:'#33261e', accent:'#ff9a4a', trim:'#c05a30', prop:'anvil', note:165 },
  { id:'ice', name:'Ice Palace', keeper:'the winter queen', wall:'#24384e', wall2:'#182838', floor:'#2c4258', accent:'#bfe8ff', trim:'#7ab8d8', prop:'crystal', note:294 },
  { id:'desert', name:'Desert Mirage', keeper:'the caravan master', wall:'#4a3420', wall2:'#382614', floor:'#54402a', accent:'#f0c878', trim:'#c89858', prop:'lanterns', note:208 },
  { id:'moon', name:'Moon Garden', keeper:'the night gardener', wall:'#26204a', wall2:'#1a1638', floor:'#2e2a44', accent:'#c8b8ff', trim:'#8a7ad8', prop:'moonflowers', note:233 },
  { id:'cavern', name:'Crystal Cavern', keeper:'the gem cutter', wall:'#2a2038', wall2:'#1e1628', floor:'#322842', accent:'#7ae0c8', trim:'#9a6ad8', prop:'gems', note:156 },
  { id:'lighthouse', name:'Lighthouse Keeper’s Room', keeper:'the lighthouse keeper', wall:'#2c3440', wall2:'#1e242e', floor:'#3a3230', accent:'#ffd98a', trim:'#d86a4a', prop:'lamp', note:147 },
];

export const HIDING_SPOTS = [
  { id:'plant', label:'the plant pot', riddle:'“The key sleeps where roots drink in the dark.”' },
  { id:'globe', label:'the hollow globe', riddle:'“The key sleeps inside the whole wide world.”' },
  { id:'teapot', label:'the cold teapot', riddle:'“The key sleeps where the last tea went cold.”' },
  { id:'books', label:'the hollow book', riddle:'“The key sleeps in a story with no words.”' },
  { id:'candle', label:'the candle stand', riddle:'“The key sleeps at the foot of the flame.”' },
  { id:'rug', label:'under the rug’s corner', riddle:'“The key sleeps under the floor’s warm blanket.”' },
];

export const SYMBOLS = [
  { id:'moon', glyph:'☾', name:'Moon', color:'#e8e4ff' },
  { id:'star', glyph:'★', name:'Star', color:'#ffd98a' },
  { id:'key', glyph:'⚷', name:'Key', color:'#e8c872' },
  { id:'eye', glyph:'◉', name:'Eye', color:'#8fd3e8' },
  { id:'wave', glyph:'≋', name:'Wave', color:'#6fd3c8' },
  { id:'flame', glyph:'♨', name:'Flame', color:'#ff9a6a' },
  { id:'leaf', glyph:'❦', name:'Leaf', color:'#9fd98a' },
  { id:'bell', glyph:'♪', name:'Bell', color:'#e8a0b8' },
];

// One room = one lock-chain. Stage order is the solver's contract:
// riddle (hour 13) -> brass key -> cabinet padlock (rewind to 12)
// -> painting code appears (hour 12) -> keypad safe (rewind to 11)
// -> constellation order (hour 11) -> door dial (rewind to 10, dawn, out).
export function makeRoom(seed, level = 1) {
  const rnd = mulberry32(seed);
  const theme = THEMES[Math.floor(rnd() * THEMES.length)];
  const spot = HIDING_SPOTS[Math.floor(rnd() * HIDING_SPOTS.length)];
  const codeLen = level >= 41 ? 5 : 4;
  let code = '';
  for (let i = 0; i < codeLen; i++) code += String(Math.floor(rnd() * 10));
  if (/^(\d)\1+$/.test(code)) code = code.slice(0, -1) + String((Number(code[0]) + 3) % 10);
  const pool = SYMBOLS.slice();
  const dialOrder = [];
  const dialLen = level >= 25 ? 4 : 3;
  for (let i = 0; i < dialLen; i++) dialOrder.push(pool.splice(Math.floor(rnd() * pool.length), 1)[0].id);
  const decoys = [];
  const names = ['a stopped pocket watch','a blue glass marble','a dried rose','a brass thimble','a folded map of nowhere','a silver spoon','a music-box key that fits nothing','a portrait of a stranger'];
  for (let i = 0; i < 3; i++) decoys.push(names.splice(Math.floor(rnd() * names.length), 1)[0]);
  const stars = [];
  for (let i = 0; i < 46; i++) stars.push({ x: rnd(), y: rnd() * 0.8, r: 0.6 + rnd() * 1.6, tw: rnd() * 6.28 });
  const books = [];
  for (let i = 0; i < 42; i++) books.push({ h: 0.72 + rnd() * 0.28, c: Math.floor(rnd() * 8), lean: rnd() < 0.08 ? (rnd() - 0.5) * 0.22 : 0 });
  return {
    seed, level, theme, spot, code, codeLen, dialOrder, dialLen, decoys, stars, books,
    parSeconds: 150 + level * 4,
    chain: ['riddle@13', 'brass-key', 'cabinet-padlock→12', 'painting-code@12', 'keypad-safe→11', 'constellation@11', 'door-dial→10'],
  };
}

// Solver: prove the chain is completable in order and every clue is
// reachable in the hour it exists in. Returns a list of failures (empty = ok).
export function solveCheck(room) {
  const fail = [];
  if (!HIDING_SPOTS.some(s => s.id === room.spot.id)) fail.push('key spot not searchable');
  if (!/^\d{4,5}$/.test(room.code)) fail.push('safe code malformed');
  if (new Set(room.dialOrder).size !== room.dialOrder.length) fail.push('dial order repeats a symbol');
  if (!room.dialOrder.every(id => SYMBOLS.some(s => s.id === id))) fail.push('dial symbol unknown');
  // Hour gating: code clue must exist only after cabinet opens (12),
  // constellation only after safe opens (11), door last.
  const idx = Object.fromEntries(room.chain.map((s, i) => [s, i]));
  if (!(idx['riddle@13'] < idx['brass-key'] && idx['brass-key'] < idx['cabinet-padlock→12'])) fail.push('key chain out of order');
  if (!(idx['cabinet-padlock→12'] < idx['painting-code@12'] && idx['painting-code@12'] < idx['keypad-safe→11'])) fail.push('code chain out of order');
  if (!(idx['keypad-safe→11'] < idx['constellation@11'] && idx['constellation@11'] < idx['door-dial→10'])) fail.push('dial chain out of order');
  if (!room.theme || !room.theme.name) fail.push('no theme');
  return fail;
}

export function campaignRoom(level) { // level 1..60
  const themeIdx = (level - 1) % 12;
  const room = makeRoom(hashSeed('thirteenth-hour-campaign-' + level), level);
  room.theme = THEMES[themeIdx]; // campaign tours every theme in order, 5 laps
  room.lap = Math.floor((level - 1) / 12) + 1;
  return room;
}
