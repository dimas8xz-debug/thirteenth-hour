// THIRTEENTH HOUR autotest: prove every campaign room and 500 extra seeded
// rooms are completable — key spot searchable, code well-formed, dial order
// a true permutation, and the lock chain hour-gated in the right order.
import { makeRoom, campaignRoom, solveCheck, THEMES } from './game/gen.js';

let checked = 0, failures = 0;
const themesSeen = new Set();
for (let level = 1; level <= 60; level++) {
  const room = campaignRoom(level);
  themesSeen.add(room.theme.id);
  const fail = solveCheck(room);
  checked++;
  if (fail.length) { failures++; console.error(`campaign ${level}: ${fail.join('; ')}`); }
  if (level >= 41 && room.codeLen !== 5) { failures++; console.error(`campaign ${level}: expected 5-digit code`); }
  if (level >= 25 && room.dialLen !== 4) { failures++; console.error(`campaign ${level}: expected 4-symbol dial`); }
}
for (let i = 0; i < 500; i++) {
  const room = makeRoom(1000003 * (i + 1) + 77, 1 + (i % 60));
  const fail = solveCheck(room);
  checked++;
  if (fail.length) { failures++; console.error(`seed ${i}: ${fail.join('; ')}`); }
}
if (themesSeen.size !== THEMES.length) { failures++; console.error(`campaign tours ${themesSeen.size}/${THEMES.length} themes`); }
console.log(`THIRTEENTH HOUR autotest: ${checked} rooms solver-checked, ${failures} failures, ${themesSeen.size} themes toured`);
process.exit(failures ? 1 : 0);
