const assert = require('node:assert/strict');
const { PLAYERS_DATA: p, MATCHES_DATA: m, COMPETITION_ID } = require('../api/_lib/seedData');
const { calculateTeamPoints } = require('../api/_lib/scoringEngine');

assert.equal(COMPETITION_ID,'IND_SL_T20I_2026');
assert.equal(new Set(p.map(x=>x.id)).size,30);
assert.equal(new Set(p.map(x=>x.name)).size,30);
for(const team of ['IND','SL']) assert.equal(p.filter(x=>x.team===team).length,15);
assert.deepEqual(['WK','BAT','AR','BOWL'].map(r=>p.filter(x=>x.role===r).length),[4,5,9,12]);
assert.deepEqual(p.filter(x=>x.is_captain).map(x=>x.name),['Shreyas Iyer','Kusal Mendis']);
assert.deepEqual(m.map(x=>x.id),[1222,1224,1227]);
assert.deepEqual(m.map(x=>x.match_date),[22,24,27].map(day=>`2026-12-${day}T13:30:00.000Z`));
assert.deepEqual(m.map(x=>x.is_active),[true,false,false]);
for(const x of m) {
  assert.equal(x.format,'T20I');
  assert.equal(x.team_a,'IND'); assert.equal(x.team_b,'SL');
  assert.equal(p.filter(player=>player.match_eligibility.includes(x.id)).length,30);
}

// Multiplier tests: Base 10 pts -> C: 20 pts (2X), VC: 15 pts (1.5X), 3X: 30 pts (3X), normal: 10 pts (1X)
const r = calculateTeamPoints({ 501: 10, 502: 10, 503: 10, 504: 10 }, 501, 502, 503);
assert.deepEqual(r.effectivePtsMap, { 501: 20, 502: 15, 503: 30, 504: 10 });
assert.equal(r.totalPoints, 75);

// Mutual exclusivity safety: if the same ID is passed as C and 3X, Captain (2X) takes precedence rather than stacking to 6X.
const noStack = calculateTeamPoints({ 501: 10, 502: 10, 503: 10, 504: 10 }, 501, 502, 501);
assert.deepEqual(noStack.effectivePtsMap, { 501: 20, 502: 15, 503: 10, 504: 10 });
assert.equal(noStack.totalPoints, 55);

console.log('PASS: roster counts, India vs Sri Lanka fixtures, role distribution, and C (2X) / VC (1.5X) / 3X Booster (3X) scoring.');
