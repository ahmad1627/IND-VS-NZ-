const assert = require('node:assert/strict');
const { PLAYERS_DATA: p, MATCHES_DATA: m, COMPETITION_ID } = require('../api/_lib/seedData');
const { calculateTeamPoints } = require('../api/_lib/scoringEngine');

assert.equal(COMPETITION_ID,'SA_BAN_T20I_2026');
assert.equal(new Set(p.map(x=>x.id)).size,30);
assert.equal(new Set(p.map(x=>x.name)).size,30);
for(const team of ['SA','BAN']) assert.equal(p.filter(x=>x.team===team).length,15);
assert.deepEqual(['WK','BAT','AR','BOWL'].map(r=>p.filter(x=>x.role===r).length),[5,9,4,12]);
assert.deepEqual(p.filter(x=>x.is_captain).map(x=>x.name),['Bjorn Fortuin','Litton Das']);
assert.deepEqual(m.map(x=>x.id),[1,2,3]);
assert.deepEqual(m.map(x=>x.match_date),['2026-12-10T16:00:00.000Z','2026-12-12T12:30:00.000Z','2026-12-13T12:30:00.000Z']);
assert.deepEqual(m.map(x=>x.is_active),[true,false,false]);
for(const x of m) {
  assert.equal(x.format,'T20I');
  assert.equal(x.team_a,'SA'); assert.equal(x.team_b,'BAN');
  assert.equal(p.filter(player=>player.match_eligibility.includes(x.id)).length,30);
}

// Multiplier tests: Base 10 pts -> C: 20 pts (2X), VC: 15 pts (1.5X), 3X: 30 pts (3X)
const r = calculateTeamPoints({ 501: 10, 502: 10, 503: 10, 504: 10 }, 501, 502, 503);
assert.deepEqual(r.effectivePtsMap, { 501: 20, 502: 15, 503: 10, 504: 10 });
assert.equal(r.totalPoints, 55);

const triple = calculateTeamPoints({ 501: 10, 502: 10, 503: 10, 504: 10 }, 501, 502, 503, '3X');
assert.deepEqual(triple.effectivePtsMap, { 501: 20, 502: 15, 503: 30, 504: 10 });
assert.equal(triple.totalPoints, 75);

console.log('PASS: roster counts, South Africa vs Bangladesh fixtures, role distribution, and 3X scoring.');
