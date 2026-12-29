const express = require('express');
const bcrypt = require('bcryptjs');
const db = require('./database');
const { adminMiddleware } = require('./auth');
const { fail, text, integer, deadline, isTeamLocked } = require('./validation');
const { calculatePlayerFantasyPoints, calculateTeamPoints, oversToBalls } = require('./scoringEngine');
const { ended, rotate, finishCricket } = require('./fixtureLifecycle');
const router = express.Router();

router.use(adminMiddleware);

const fields = [
  'runs', 'balls', 'fours', 'sixes', 'maidens', 'runs_conceded',
  'wickets', 'lbw_bowled_count', 'catches', 'stumpings_direct_runouts', 'indirect_runouts'
];

function matchFor(id) {
  const m = db.getMatchById(id);
  if (!m) throw Object.assign(new Error('Match not found'), { status: 404 });
  return m;
}

function rankTeams(teams) {
  teams.sort((a, b) => b.total_points - a.total_points || a.id - b.id);
  let previous;
  let rank;
  teams.forEach((t, i) => {
    if (t.total_points !== previous) rank = i + 1;
    t.rank = rank;
    previous = t.total_points;
  });
}

function standings() {
  const teams = [...new Set(db.matches.flatMap(m => [m.team_a, m.team_b]))];
  const result = (teams.length ? teams : Object.keys(require('./competition.json').teams)).map(team => ({
    team, played: 0, won: 0, lost: 0, tied: 0, no_result: 0, points: 0, nrr: 0,
    forRuns: 0, againstRuns: 0, forBalls: 0, againstBalls: 0
  }));

  for (const m of db.matches.filter(m => m.status === 'COMPLETED')) {
    const a = result.find(s => s.team === m.team_a);
    const b = result.find(s => s.team === m.team_b);
    if (!a || !b) continue;

    a.played++;
    b.played++;

    if (m.result === 'NO_RESULT') {
      a.no_result++; b.no_result++; a.points++; b.points++;
      continue;
    }

    if (m.result === 'TIE') {
      a.tied++; b.tied++; a.points++; b.points++;
    } else {
      const w = m.winner_team === a.team ? a : b;
      const l = w === a ? b : a;
      w.won++;
      w.points += 2;
      l.lost++;
    }

    if (m.innings && m.innings.a && m.innings.b) {
      const x = m.innings.a;
      const y = m.innings.b;
      const allOutBalls = m.format === '50-over' ? 300 : 120;
      const xb = x.nrr_balls ?? (x.wickets === 10 ? (x.quota_overs * 6 || allOutBalls) : x.balls);
      const yb = y.nrr_balls ?? (y.wickets === 10 ? (y.quota_overs * 6 || allOutBalls) : y.balls);
      a.forRuns += x.nrr_runs ?? x.runs;
      a.againstRuns += y.nrr_runs ?? y.runs;
      a.forBalls += xb;
      a.againstBalls += yb;
      b.forRuns += y.nrr_runs ?? y.runs;
      b.againstRuns += x.nrr_runs ?? x.runs;
      b.forBalls += yb;
      b.againstBalls += xb;
    }
  }

  for (const s of result) {
    s.nrr = s.forBalls && s.againstBalls
      ? Number((6 * s.forRuns / s.forBalls - 6 * s.againstRuns / s.againstBalls).toFixed(3))
      : 0;
  }
  db.standings = result;
}

router.get('/matches/:id/stats', (req, res) => {
  const m = matchFor(req.params.id);
  res.json({
    match: { ...m, effective_locked: isTeamLocked(m, null, db.matches) },
    players: db.getPlayersForMatch(m.id),
    stats: db.getPlayerMatchStats(m.id),
    revision: m.score_revision || 0
  });
});

router.post('/matches/:id/config', (req, res) => {
  const m = matchFor(req.params.id);
  if (ended(m) || m.status === 'LIVE' || m.first_delivery_at || db.getPlayerMatchStats(m.id).length) fail('Locked fixtures cannot be rescheduled or reopened.');

  const { match_date, venue, is_active } = req.body;
  const parsed = Date.parse(match_date);
  if (typeof match_date !== 'string' || !Number.isFinite(parsed) || parsed <= Date.now()) {
    fail('Choose a future match start date and time.');
  }

  m.match_date = new Date(parsed).toISOString();
  if (venue !== undefined) m.venue = text(venue, 'Venue', 1, 160);
  if (is_active !== undefined && Boolean(is_active) !== m.is_active) fail('Fixture order controls activation.');

  res.json({ message: 'Match schedule saved.', match: m });
});

// Unlimited admin match lock/unlock: works at any time across any match status (future, LIVE, MATCH_ENDED, COMPLETED, inactive).
router.post('/toggle-lock/:id', (req, res) => {
  const m = matchFor(req.params.id);
  const requested = req.body?.locked;
  if (requested !== undefined && typeof requested !== 'boolean') fail('locked must be true or false.');
  const previouslyLocked = isTeamLocked(m, null, db.matches);
  const locked = requested ?? !previouslyLocked;
  const at = new Date().toISOString();
  m.selection_lock_history ||= [];
  m.selection_lock_history.push({ at, admin_id: req.user.id, locked, previous_locked: previouslyLocked, status: m.status });
  m.selection_lock_history = m.selection_lock_history.slice(-100);
  m.is_locked = locked;
  m.admin_unlocked = !locked;
  m.selection_override = locked ? 'LOCKED' : 'OPEN';
  if (!locked) {
    m.team_selection_disabled = false;
    m.qualification_pending = false;
    delete m.booster_locked_at;
    delete m.booster_lock_reason;
    for (const use of db.powerBoosterUses.filter(u => u.match_id === m.id)) {
      delete use.consumed_at;
      use.state = 'RESERVED';
    }
  } else {
    require('./boosterLifecycle').reconcile(db);
  }
  const effectiveLocked = isTeamLocked(m, null, db.matches);
  res.json({
    message: locked
      ? 'Lineups LOCKED by administrator. Team and booster changes are blocked.'
      : 'Lineups UNLOCKED by administrator. Team and booster changes are open until you lock again.',
    is_locked: effectiveLocked,
    effective_locked: effectiveLocked,
    status: m.status,
    selection_override: m.selection_override,
    admin_unlocked: m.admin_unlocked
  });
});

router.post('/matches/:id/activate', (req, res) => {
  const m = matchFor(req.params.id);
  if (!m.is_active || ended(m)) fail('Only the current unfinished fixture can be reopened.');
  if (m.status === 'COMPLETED') fail('Finalized results are protected.');
  if (deadline(m) && !m.qualification_pending) fail('Use Unlock Lineups to reopen this fixture.');
  const afterCutoff = deadline(m);
  if (afterCutoff) {
    m.selection_override = 'OPEN';
    delete m.booster_locked_at;
    delete m.booster_lock_reason;
    m.selection_lock_history ||= [];
    m.selection_lock_history.push({at:new Date().toISOString(),admin_id:req.user.id,locked:false,previous_locked:true});
    m.selection_lock_history = m.selection_lock_history.slice(-100);
    for (const use of db.powerBoosterUses.filter(u => u.match_id === m.id)) { delete use.consumed_at; use.state='RESERVED'; }
  }
  m.is_active = true;
  m.status = 'ACTIVE';
  m.qualification_pending = false;
  m.team_selection_disabled = false;
  m.is_locked = false;
  m.admin_unlocked = true;
  require('./aiManagers').ensureAiManagers(db);
  res.json({ message: `${m.title} is now active and open for squad selection!`, match: m });
});

router.post('/matches/:id/end', (req,res) => {
  const m = matchFor(req.params.id);
  if (!m.is_active && !ended(m)) fail('Only the current match can end.');
  finishCricket(db, m, 'admin');
  res.json({match:m, message:'Cricket match ended. Fantasy points await finalization.'});
});

function innings(value, name, m, method) {
  if (!value || typeof value !== 'object') fail(`${name} innings is required.`);
  const runs = integer(value.runs, `${name} runs`, 0, 1000);
  const wickets = integer(value.wickets, `${name} wickets`, 0, 10);
  const balls = oversToBalls(value.overs);
  const maxOvers = m?.format === '50-over' ? 50 : 20;
  const quota_overs = integer(value.quota_overs ?? maxOvers, 'Allocated overs', 1, maxOvers);
  if (balls < 1 || balls > quota_overs * 6) fail(`Enter 0.1 to ${maxOvers} overs for each innings.`);
  const adjusted = {};
  if (method === 'DLS') {
    adjusted.nrr_runs = integer(value.nrr_runs, 'Official NRR runs', 0, 1000);
    adjusted.nrr_overs = value.nrr_overs;
    adjusted.nrr_balls = oversToBalls(value.nrr_overs);
    if (adjusted.nrr_balls < 1 || adjusted.nrr_balls > maxOvers * 6) fail('Invalid official NRR overs.');
  }
  return { runs, wickets, balls, overs: value.overs, quota_overs, ...adjusted };
}

router.post('/matches/:id/stats', (req, res) => {
  const m = matchFor(req.params.id);
  const wasCompleted = m.status === 'COMPLETED';

  const { stats, finalize = false, result, winner_team, innings: rawInnings, revision } = req.body;
  if (revision !== (m.score_revision || 0)) {
    throw Object.assign(new Error('Another admin updated these scores. Reload before editing.'), { status: 409 });
  }
  if (typeof finalize !== 'boolean') fail('Invalid finalize value.');

  const roster = db.getPlayersForMatch(m.id);
  if (!Array.isArray(stats)) fail('Submit player statistics.');

  // Auto-pad any missing roster players with non-playing stats
  const submittedIds = new Set((stats || []).map(s => s && Number(s.player_id)));
  const fullStats = [...(stats || [])];
  for (const p of roster) {
    if (!submittedIds.has(Number(p.id))) {
      fullStats.push({
        player_id: p.id,
        played_xi: false,
        dismissed: false,
        runs: 0,
        balls: 0,
        fours: 0,
        sixes: 0,
        overs_bowled: 0,
        maidens: 0,
        runs_conceded: 0,
        wickets: 0,
        lbw_bowled_count: 0,
        catches: 0,
        stumpings_direct_runouts: 0,
        indirect_runouts: 0
      });
    }
  }

  const ids = new Set();
  const rows = fullStats.map(s => {
    if (!s || typeof s !== 'object') fail('Invalid player statistics.');
    const playerId = Number(s.player_id);
    integer(playerId, 'Player ID', 1, Number.MAX_SAFE_INTEGER);
    if (ids.has(playerId)) fail('Duplicate player statistics.');
    ids.add(playerId);

    const p = roster.find(p => Number(p.id) === playerId);
    if (!p) fail('Player is not in this fixture.');
    const playedXiFlag = Boolean(s.played_xi);
    const dismissedFlag = Boolean(s.dismissed);

    const row = { player_id: Number(p.id), played_xi: playedXiFlag, dismissed: dismissedFlag };
    for (const f of fields) {
      const rawVal = s[f] === '' || s[f] == null
        ? 0
        : (typeof s[f] === 'string' && /^\d+$/.test(s[f].trim()) ? Number(s[f].trim()) : s[f]);
      row[f] = integer(rawVal, f, 0, ['wickets', 'lbw_bowled_count', 'maidens', 'catches', 'stumpings_direct_runouts', 'indirect_runouts'].includes(f) ? 10 : 1000);
    }
    const rawOversTrim = s.overs_bowled === '' || s.overs_bowled == null ? '0' : String(s.overs_bowled).trim();
    const rawOvers = rawOversTrim === '' ? 0 : rawOversTrim;
    row.balls_bowled = oversToBalls(rawOvers);
    const maxBowlerOvers = m.format === '50-over' ? 10 : 4;
    if (row.balls_bowled > maxBowlerOvers * 6) fail(`Maximum ${maxBowlerOvers} overs per bowler.`);
    row.overs_bowled = rawOvers;

    if (row.fours * 4 + row.sixes * 6 > row.runs) fail(`${p.name}: boundary runs exceed total runs.`);
    if (row.lbw_bowled_count > row.wickets) fail(`${p.name}: bowled/LBW count exceeds wickets.`);
    if (row.maidens > Math.floor(row.balls_bowled / 6)) fail(`${p.name}: maidens exceed complete overs.`);
    const hasStats = fields.some(f => row[f] > 0) || row.balls_bowled > 0 || row.dismissed;
    if (!row.played_xi && hasStats) {
      row.played_xi = true;
    }

    const score = calculatePlayerFantasyPoints(row, p.role);
    return { ...row, fantasy_points: score.points, points_breakdown: score.breakdown };
  });

  if (finalize) {
    for (const team of [m.team_a, m.team_b]) {
      if (rows.filter(s => s.played_xi && roster.find(p => Number(p.id) === s.player_id)?.team === team).length > 11) {
        fail('Maximum 11 playing players per national team.');
      }
    }
  }

  let ins = null;
  const method = req.body.result_method || 'STANDARD';
  if (!['STANDARD','SUPER_OVER','DLS'].includes(method)) fail('Invalid result method.');
  if (finalize) {
    if (method !== 'STANDARD' && result !== 'WIN') fail('Select the official winning team.');
    if (!['WIN', 'TIE', 'NO_RESULT'].includes(result)) fail('Choose a match result.');
    if (result === 'WIN' && ![m.team_a, m.team_b].includes(winner_team)) fail('Select the winning team.');
    if (result !== 'NO_RESULT') {
      for (const team of [m.team_a, m.team_b]) {
        const playingCount = rows.filter(s => s.played_xi && roster.find(p => p.id === s.player_id).team === team).length;
        if (playingCount !== 11) fail(`Confirm the official playing XI: select exactly 11 ${team} players (currently ${playingCount}).`);
      }
      ins = { a: innings(rawInnings?.a, m.team_a, m, method), b: innings(rawInnings?.b, m.team_b, m, method) };
      if (result === 'TIE' && ins.a.runs !== ins.b.runs) fail('Tied innings must have equal runs.');
      if (method === 'SUPER_OVER' && ins.a.runs !== ins.b.runs) fail('A Super Over requires tied regulation scores.');
      if (method === 'STANDARD' && result === 'WIN' && ((winner_team === m.team_a && ins.a.runs <= ins.b.runs) || (winner_team === m.team_b && ins.b.runs <= ins.a.runs))) {
        fail('Winner must have the higher score.');
      }
    }
  }

  // All validation complete before mutating durable state
  db.savePlayerMatchStats(m.id, rows);
  if (finalize) {
    m.is_locked = true;
    m.selection_override = 'LOCKED';
    m.admin_unlocked = false;
  }
  m.stats_updated_at = new Date().toISOString();
  m.status = (finalize || wasCompleted) ? 'COMPLETED' : ended(m) ? 'MATCH_ENDED' : 'LIVE';
  m.score_revision = (m.score_revision || 0) + 1;

  const points = Object.fromEntries(rows.map(s => [Number(s.player_id), result === 'NO_RESULT' && finalize ? 0 : s.fantasy_points]));
  if (finalize && result === 'NO_RESULT') {
    for (const s of db.getPlayerMatchStats(m.id)) {
      s.fantasy_points = 0;
      s.points_breakdown = { no_result: 0, final_base_pts: 0 };
    }
  }

  const teams = db.getFantasyTeamsByMatch(m.id);
  for (const t of teams) {
    const selected = Object.fromEntries((t.player_ids || []).map(id => [Number(id), points[Number(id)] || 0]));
    const roles = Object.fromEntries((t.player_ids || []).map(id => [Number(id), db.getPlayerForMatch(Number(id), m.id)?.role]));
    t.total_points = calculateTeamPoints(selected, Number(t.captain_id), Number(t.vice_captain_id), t.booster_id ? Number(t.booster_id) : null, t.power_booster_role, roles).totalPoints;
  }
  rankTeams(teams);

  if (finalize) {
    m.is_active = false;
    m.result = result;
    m.result_method = method;
    m.winner_team = result === 'WIN' ? winner_team : null;
    m.innings = ins;
    m.scorecard_summary = result === 'NO_RESULT'
      ? 'No result — fantasy points voided'
      : `${m.team_a} ${ins.a.runs}/${ins.a.wickets} (${ins.a.overs}) • ${m.team_b} ${ins.b.runs}/${ins.b.wickets} (${ins.b.overs}) — ${result === 'TIE' ? 'Tied' : winner_team + ' won'}`;
    
    standings();

    rotate(db);

  }

  require('./engagement').recordMatch(db, m);
  res.json({
    message: finalize
      ? 'Result finalized! Daily Fantasy winner announced & points updated.'
      : wasCompleted
        ? 'Player statistics updated! Finalized leaderboard recalculated immediately.'
        : 'Live statistics saved! All fantasy teams recalculated.',
    revision: m.score_revision
  });
});

// Administrative edits share the existing durable, serialized transaction.
const playerManagement = require('./playerManagement');
router.get('/players', (req, res) => res.json(playerManagement.view(db)));
router.post('/players', (req, res) => {
  playerManagement.save(db, req.body, req.user.id);
  res.json({ message: 'Players saved. Future selections updated; locked matches preserved.' });
});
router.post('/players/undo', (req, res) => {
  playerManagement.undo(db, req.body, req.user.id);
  res.json({ message: 'Last player edit restored for editable matches. Locked matches preserved.' });
});

router.get('/users', (req, res) => {
  res.json(db.users.map(u => ({ id: u.id, email: u.email, full_name: u.full_name, fantasy_team_name: u.fantasy_team_name })));
});

router.post('/users/:id/password', (req, res) => {
  const user = db.getUserById(req.params.id);
  if (!user) fail('User not found.');
  const password = req.body.password;
  if (typeof password !== 'string' || password.length < 10) fail('Password must be at least 10 characters.');
  user.hashed_password = bcrypt.hashSync(password, 10);
  user.token_version = (user.token_version || 0) + 1;
  user.reset_token = null;
  user.reset_token_expiry = null;
  res.json({ message: `Password for ${user.email} updated.` });
});

router.post('/reset-tournament', (req, res) => {
  if (req.body?.confirm !== 'RESET') fail('Type RESET to confirm.');
  db.fantasyTeams = [];
  db.playerMatchStats = [];
  db.powerBoosterUses = []; // Only the explicit, confirmed full-tournament reset starts a new inventory.
  const { MATCHES_DATA, INITIAL_STANDINGS } = require('./seedData');
  db.matches = JSON.parse(JSON.stringify(MATCHES_DATA));
  db.standings = JSON.parse(JSON.stringify(INITIAL_STANDINGS));
  res.json({ message: 'Series fixtures, squads and results reset.' });
});

router.delete('/teams/:teamId', (req, res) => {
  const teamId = parseInt(req.params.teamId, 10);
  if (isNaN(teamId)) {
    return res.status(400).json({ detail: 'Invalid team ID' });
  }

  const removed = db.deleteFantasyTeam(teamId);
  if (!removed) {
    return res.status(404).json({ detail: 'Team not found or already deleted' });
  }

  res.json({
    success: true,
    message: `Team "${removed.fantasy_team_name || removed.id}" permanently removed by administrator.`,
    removed_team: {
      id: removed.id,
      user_id: removed.user_id,
      match_id: removed.match_id,
      fantasy_team_name: removed.fantasy_team_name,
      full_name: removed.full_name
    }
  });
});

router.get('/teams', (req, res) => {
  const matchId = req.query.match_id ? parseInt(req.query.match_id, 10) : null;
  if (req.query.match_id && Number.isNaN(matchId)) fail('Invalid match_id.');
  const matchesById = new Map(db.matches.map(m => [m.id, m]));
  const teams = (matchId ? db.getFantasyTeamsByMatch(matchId) : db.fantasyTeams)
    .filter(t => t.player_ids?.length === 11)
    .map(t => {
      const m = matchesById.get(t.match_id) || null;
      const u = db.getUserById(t.user_id);
      return {
        id: t.id,
        user_id: t.user_id,
        match_id: t.match_id,
        match_title: m?.title || `Match #${t.match_id}`,
        match_status: m?.status || 'UNKNOWN',
        match_selection_override: m?.selection_override || null,
        fantasy_team_name: t.fantasy_team_name || u?.fantasy_team_name || `Team #${t.id}`,
        full_name: t.full_name || u?.full_name || 'Cricket Fan',
        user_email: t.user_email || u?.email || '',
        total_points: t.total_points || 0,
        rank: t.rank ?? null,
        lock_override: t.lock_override || null,
        effective_locked: isTeamLocked(m, t, db.matches),
        lock_history: t.lock_history || []
      };
    });
  res.json({ teams });
});

router.post('/teams/:teamId/lock', (req, res) => {
  const teamId = parseInt(req.params.teamId, 10);
  if (Number.isNaN(teamId)) fail('Invalid team ID.');
  const team = db.getFantasyTeamById(teamId);
  if (!team) return res.status(404).json({ detail: 'Fantasy team not found.' });

  let nextOverride;
  if (req.body && 'lock_override' in req.body) {
    const val = req.body.lock_override;
    if (val !== null && val !== 'LOCKED' && val !== 'OPEN') {
      fail('lock_override must be "LOCKED", "OPEN", or null.');
    }
    nextOverride = val;
  } else if (req.body && 'locked' in req.body) {
    const val = req.body.locked;
    if (val === true) nextOverride = 'LOCKED';
    else if (val === false) nextOverride = 'OPEN';
    else if (val === null) nextOverride = null;
    else fail('locked must be true, false, or null.');
  } else {
    const match = db.getMatchById(team.match_id);
    nextOverride = isTeamLocked(match, team) ? 'OPEN' : 'LOCKED';
  }

  const prev = team.lock_override || null;
  team.lock_override = nextOverride;
  team.lock_history ||= [];
  team.lock_history.push({
    at: new Date().toISOString(),
    admin_id: req.user.id,
    lock_override: nextOverride,
    previous_override: prev
  });
  team.lock_history = team.lock_history.slice(-100);

  const match = db.getMatchById(team.match_id);
  const effectiveLocked = isTeamLocked(match, team, db.matches);
  const label = nextOverride === 'LOCKED'
    ? 'Team LOCKED by administrator.'
    : nextOverride === 'OPEN'
      ? 'Team UNLOCKED by administrator.'
      : 'Team lock reset to Match Default.';

  res.json({
    message: `${label} (${team.fantasy_team_name || `Team #${team.id}`})`,
    team_id: team.id,
    match_id: team.match_id,
    lock_override: team.lock_override,
    effective_locked: effectiveLocked,
    lock_history: team.lock_history
  });
});

module.exports = router;
