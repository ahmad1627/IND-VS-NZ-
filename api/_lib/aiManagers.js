const { spawnSync } = require('node:child_process');
const crypto = require('node:crypto');
const path = require('node:path');
const teamComposition = require('./teamComposition');

const ROLES = ['WK', 'BAT', 'AR', 'BOWL'];
const MINIMUM = [1, 3, 1, 3];
const MAXIMUM = [4, 6, 4, 6];

const AI_MANAGER_PROFILES = [
  { key: 'ai_hamza_tariq', full_name: 'Hamza Tariq', fantasy_team_name: 'Lahore Qalandars Legends', email: 'hamza.tariq@cricketpk.com' },
  { key: 'ai_zainab_malik', full_name: 'Zainab Malik', fantasy_team_name: 'Karachi Kings Strikers', email: 'zainab.malik@cricketpk.com' },
  { key: 'ai_bilal_ahmed', full_name: 'Bilal Ahmed', fantasy_team_name: 'Peshawar Zalmi Titans', email: 'bilal.ahmed@cricketpk.com' },
  { key: 'ai_ayesha_siddiqui', full_name: 'Ayesha Siddiqui', fantasy_team_name: 'Islamabad United Hawks', email: 'ayesha.siddiqui@cricketpk.com' },
  { key: 'ai_usman_farooq', full_name: 'Usman Farooq', fantasy_team_name: 'Multan Sultans Royals', email: 'usman.farooq@cricketpk.com' },
  { key: 'ai_saadullah_khan', full_name: 'Saadullah Khan', fantasy_team_name: 'Quetta Gladiators Force', email: 'saadullah.khan@cricketpk.com' },
  { key: 'ai_hira_nadeem', full_name: 'Hira Nadeem', fantasy_team_name: 'Rawalpindi Express XI', email: 'hira.nadeem@cricketpk.com' },
  { key: 'ai_fawad_raza', full_name: 'Fawad Raza', fantasy_team_name: 'Sialkot Stallions Elite', email: 'fawad.raza@cricketpk.com' },
  { key: 'ai_maham_javed', full_name: 'Maham Javed', fantasy_team_name: 'Faisalabad Wolves Pro', email: 'maham.javed@cricketpk.com' },
  { key: 'ai_daniyal_sheikh', full_name: 'Daniyal Sheikh', fantasy_team_name: 'Gujranwala Giants XI', email: 'daniyal.sheikh@cricketpk.com' }
];

const PLAYER_PROFILES = {
  "Ishan Kishan": {
    "base": 82,
    "pp_bat": 1.0,
    "spin": 0.0,
    "pace": 0.0,
    "death": 0.0,
    "finisher": 0.2,
    "diff": 0.2
  },
  "Prabhsimran Singh": {
    "base": 74,
    "pp_bat": 1.0,
    "spin": 0.0,
    "pace": 0.0,
    "death": 0.0,
    "finisher": 0.1,
    "diff": 0.8
  },
  "Shreyas Iyer": {
    "base": 88,
    "pp_bat": 0.3,
    "spin": 0.4,
    "pace": 0.0,
    "death": 0.0,
    "finisher": 0.3,
    "diff": 0.1
  },
  "Tilak Varma": {
    "base": 87,
    "pp_bat": 0.4,
    "spin": 0.3,
    "pace": 0.0,
    "death": 0.0,
    "finisher": 0.5,
    "diff": 0.2
  },
  "Vaibhav Sooryavanshi": {
    "base": 72,
    "pp_bat": 0.9,
    "spin": 0.0,
    "pace": 0.0,
    "death": 0.0,
    "finisher": 0.2,
    "diff": 1.0
  },
  "Abhishek Sharma": {
    "base": 86,
    "pp_bat": 1.0,
    "spin": 0.4,
    "pace": 0.0,
    "death": 0.0,
    "finisher": 0.3,
    "diff": 0.4
  },
  "Axar Patel": {
    "base": 85,
    "pp_bat": 0.0,
    "spin": 1.0,
    "pace": 0.0,
    "death": 0.2,
    "finisher": 0.6,
    "diff": 0.2
  },
  "Shahbaz Ahmed": {
    "base": 75,
    "pp_bat": 0.0,
    "spin": 0.8,
    "pace": 0.0,
    "death": 0.1,
    "finisher": 0.5,
    "diff": 0.7
  },
  "Naman Dhir": {
    "base": 73,
    "pp_bat": 0.2,
    "spin": 0.4,
    "pace": 0.0,
    "death": 0.0,
    "finisher": 0.7,
    "diff": 0.9
  },
  "Shivam Dube": {
    "base": 83,
    "pp_bat": 0.0,
    "spin": 0.1,
    "pace": 0.3,
    "death": 0.2,
    "finisher": 1.0,
    "diff": 0.5
  },
  "Varun Chakaravarthy": {
    "base": 86,
    "pp_bat": 0.0,
    "spin": 1.0,
    "pace": 0.0,
    "death": 0.4,
    "finisher": 0.0,
    "diff": 0.3
  },
  "Arshdeep Singh": {
    "base": 88,
    "pp_bat": 0.0,
    "spin": 0.0,
    "pace": 1.0,
    "death": 1.0,
    "finisher": 0.0,
    "diff": 0.1
  },
  "Prince Yadav": {
    "base": 71,
    "pp_bat": 0.0,
    "spin": 0.0,
    "pace": 0.9,
    "death": 0.6,
    "finisher": 0.0,
    "diff": 1.0
  },
  "Mohammed Siraj": {
    "base": 84,
    "pp_bat": 0.0,
    "spin": 0.0,
    "pace": 1.0,
    "death": 0.6,
    "finisher": 0.0,
    "diff": 0.2
  },
  "Gurnoor Brar": {
    "base": 70,
    "pp_bat": 0.0,
    "spin": 0.0,
    "pace": 0.9,
    "death": 0.5,
    "finisher": 0.0,
    "diff": 0.9
  },
  "Kusal Mendis": {
    "base": 83,
    "pp_bat": 0.9,
    "spin": 0.0,
    "pace": 0.0,
    "death": 0.0,
    "finisher": 0.2,
    "diff": 0.2
  },
  "Lahiru Udara": {
    "base": 70,
    "pp_bat": 0.7,
    "spin": 0.0,
    "pace": 0.0,
    "death": 0.0,
    "finisher": 0.2,
    "diff": 0.9
  },
  "Pathum Nissanka": {
    "base": 86,
    "pp_bat": 1.0,
    "spin": 0.0,
    "pace": 0.0,
    "death": 0.0,
    "finisher": 0.2,
    "diff": 0.2
  },
  "Sineth Jayawardena": {
    "base": 71,
    "pp_bat": 0.5,
    "spin": 0.0,
    "pace": 0.0,
    "death": 0.0,
    "finisher": 0.4,
    "diff": 1.0
  },
  "Kamindu Mendis": {
    "base": 84,
    "pp_bat": 0.2,
    "spin": 0.8,
    "pace": 0.0,
    "death": 0.1,
    "finisher": 0.6,
    "diff": 0.3
  },
  "Chamindu Wickramasinghe": {
    "base": 74,
    "pp_bat": 0.1,
    "spin": 0.0,
    "pace": 0.8,
    "death": 0.4,
    "finisher": 0.6,
    "diff": 0.8
  },
  "Dasun Shanaka": {
    "base": 80,
    "pp_bat": 0.0,
    "spin": 0.0,
    "pace": 0.5,
    "death": 0.4,
    "finisher": 1.0,
    "diff": 0.4
  },
  "Janith Liyanage": {
    "base": 75,
    "pp_bat": 0.1,
    "spin": 0.1,
    "pace": 0.5,
    "death": 0.2,
    "finisher": 0.7,
    "diff": 0.8
  },
  "Vijayakanth Viyaskanth": {
    "base": 76,
    "pp_bat": 0.0,
    "spin": 1.0,
    "pace": 0.0,
    "death": 0.2,
    "finisher": 0.0,
    "diff": 0.8
  },
  "Tharindu Rathnayake": {
    "base": 73,
    "pp_bat": 0.0,
    "spin": 0.9,
    "pace": 0.0,
    "death": 0.1,
    "finisher": 0.0,
    "diff": 0.9
  },
  "Maheesh Theekshana": {
    "base": 84,
    "pp_bat": 0.0,
    "spin": 1.0,
    "pace": 0.0,
    "death": 0.5,
    "finisher": 0.0,
    "diff": 0.2
  },
  "Dushmantha Chameera": {
    "base": 81,
    "pp_bat": 0.0,
    "spin": 0.0,
    "pace": 1.0,
    "death": 0.7,
    "finisher": 0.0,
    "diff": 0.3
  },
  "Binura Fernando": {
    "base": 77,
    "pp_bat": 0.0,
    "spin": 0.0,
    "pace": 0.9,
    "death": 0.6,
    "finisher": 0.0,
    "diff": 0.6
  },
  "Nuwan Thushara": {
    "base": 82,
    "pp_bat": 0.0,
    "spin": 0.0,
    "pace": 0.9,
    "death": 1.0,
    "finisher": 0.0,
    "diff": 0.4
  },
  "Eshan Malinga": {
    "base": 76,
    "pp_bat": 0.0,
    "spin": 0.0,
    "pace": 0.9,
    "death": 0.8,
    "finisher": 0.0,
    "diff": 0.8
  }
};

const AI_MANAGERS = [
  {
    "key": "ai_hamza_tariq",
    "full_name": "Hamza Tariq",
    "fantasy_team_name": "Lahore Qalandars Legends",
    "email": "hamza.tariq@cricketpk.com",
    "strategy": "Pace & All-Rounder Aggressor",
    "booster_match": 1,
    "team_bias": {
      "IND": 3.5,
      "SL": 0.0
    },
    "role_bias": {
      "WK": 0.0,
      "BAT": 0.5,
      "AR": 8.0,
      "BOWL": 6.0
    },
    "weights": {
      "pace": 12.0,
      "death": 8.0,
      "spin": 1.0,
      "pp_bat": 3.0,
      "finisher": 6.0,
      "diff": 1.0
    },
    "form_weight": 0.2
  },
  {
    "key": "ai_zainab_malik",
    "full_name": "Zainab Malik",
    "fantasy_team_name": "Karachi Kings Strikers",
    "email": "zainab.malik@cricketpk.com",
    "strategy": "India Top-Order & Wrist-Spin Core",
    "booster_match": 2,
    "team_bias": {
      "IND": 10.0,
      "SL": -2.0
    },
    "role_bias": {
      "WK": 3.0,
      "BAT": 7.5,
      "AR": 4.0,
      "BOWL": 2.0
    },
    "weights": {
      "pace": 2.0,
      "death": 4.0,
      "spin": 9.0,
      "pp_bat": 8.0,
      "finisher": 4.0,
      "diff": -1.0
    },
    "form_weight": 0.25
  },
  {
    "key": "ai_bilal_ahmed",
    "full_name": "Bilal Ahmed",
    "fantasy_team_name": "Peshawar Zalmi Titans",
    "email": "bilal.ahmed@cricketpk.com",
    "strategy": "Balanced Captaincy Anchors",
    "booster_match": 1,
    "team_bias": {
      "IND": 2.0,
      "SL": 2.0
    },
    "role_bias": {
      "WK": 5.0,
      "BAT": 5.0,
      "AR": 5.0,
      "BOWL": 5.0
    },
    "weights": {
      "pace": 4.0,
      "death": 5.0,
      "spin": 5.0,
      "pp_bat": 7.0,
      "finisher": 4.0,
      "diff": 0.0
    },
    "form_weight": 0.15
  },
  {
    "key": "ai_ayesha_siddiqui",
    "full_name": "Ayesha Siddiqui",
    "fantasy_team_name": "Islamabad United Hawks",
    "email": "ayesha.siddiqui@cricketpk.com",
    "strategy": "Mystery Spin & Middle-Overs Control",
    "booster_match": 3,
    "team_bias": {
      "IND": 2.5,
      "SL": 3.0
    },
    "role_bias": {
      "WK": 2.0,
      "BAT": 4.0,
      "AR": 6.5,
      "BOWL": 7.0
    },
    "weights": {
      "pace": 0.0,
      "death": 3.0,
      "spin": 15.0,
      "pp_bat": 2.0,
      "finisher": 5.0,
      "diff": 2.0
    },
    "form_weight": 0.22
  },
  {
    "key": "ai_usman_farooq",
    "full_name": "Usman Farooq",
    "fantasy_team_name": "Multan Sultans Royals",
    "email": "usman.farooq@cricketpk.com",
    "strategy": "Sri Lanka Value Contrarian",
    "booster_match": 2,
    "team_bias": {
      "IND": -1.5,
      "SL": 9.5
    },
    "role_bias": {
      "WK": 3.0,
      "BAT": 4.5,
      "AR": 6.0,
      "BOWL": 4.5
    },
    "weights": {
      "pace": 5.0,
      "death": 6.0,
      "spin": 6.0,
      "pp_bat": 6.0,
      "finisher": 5.0,
      "diff": 4.0
    },
    "form_weight": -0.05
  },
  {
    "key": "ai_saadullah_khan",
    "full_name": "Saadullah Khan",
    "fantasy_team_name": "Quetta Gladiators Force",
    "email": "saadullah.khan@cricketpk.com",
    "strategy": "Death-Over Wickets & Finishers",
    "booster_match": 1,
    "team_bias": {
      "IND": 3.0,
      "SL": 1.5
    },
    "role_bias": {
      "WK": 0.0,
      "BAT": 2.0,
      "AR": 6.0,
      "BOWL": 8.5
    },
    "weights": {
      "pace": 7.0,
      "death": 14.0,
      "spin": 2.0,
      "pp_bat": 1.0,
      "finisher": 12.0,
      "diff": 2.5
    },
    "form_weight": 0.18
  },
  {
    "key": "ai_hira_nadeem",
    "full_name": "Hira Nadeem",
    "fantasy_team_name": "Rawalpindi Express XI",
    "email": "hira.nadeem@cricketpk.com",
    "strategy": "Powerplay Openers & New-Ball Strike",
    "booster_match": 3,
    "team_bias": {
      "IND": 3.0,
      "SL": 2.0
    },
    "role_bias": {
      "WK": 4.0,
      "BAT": 7.0,
      "AR": 2.0,
      "BOWL": 6.0
    },
    "weights": {
      "pace": 10.0,
      "death": 3.0,
      "spin": 1.0,
      "pp_bat": 14.0,
      "finisher": 1.0,
      "diff": 3.0
    },
    "form_weight": 0.2
  },
  {
    "key": "ai_fawad_raza",
    "full_name": "Fawad Raza",
    "fantasy_team_name": "Sialkot Stallions Elite",
    "email": "fawad.raza@cricketpk.com",
    "strategy": "Dual-Keeper & Four All-Rounders",
    "booster_match": 2,
    "team_bias": {
      "IND": 2.0,
      "SL": 2.5
    },
    "role_bias": {
      "WK": 10.0,
      "BAT": 1.0,
      "AR": 10.5,
      "BOWL": 2.0
    },
    "weights": {
      "pace": 4.0,
      "death": 4.0,
      "spin": 5.0,
      "pp_bat": 5.0,
      "finisher": 6.0,
      "diff": 1.5
    },
    "form_weight": 0.15
  },
  {
    "key": "ai_maham_javed",
    "full_name": "Maham Javed",
    "fantasy_team_name": "Faisalabad Wolves Pro",
    "email": "maham.javed@cricketpk.com",
    "strategy": "Form & Venue Pitch Tactician",
    "booster_match": 1,
    "team_bias": {
      "IND": 4.0,
      "SL": 1.0
    },
    "role_bias": {
      "WK": 2.5,
      "BAT": 5.5,
      "AR": 5.5,
      "BOWL": 4.5
    },
    "weights": {
      "pace": 5.0,
      "death": 6.0,
      "spin": 6.0,
      "pp_bat": 6.0,
      "finisher": 5.0,
      "diff": 0.5
    },
    "form_weight": 0.45
  },
  {
    "key": "ai_daniyal_sheikh",
    "full_name": "Daniyal Sheikh",
    "fantasy_team_name": "Gujranwala Giants XI",
    "email": "daniyal.sheikh@cricketpk.com",
    "strategy": "High-Ceiling Differential Maverick",
    "booster_match": 3,
    "team_bias": {
      "IND": 1.0,
      "SL": 4.0
    },
    "role_bias": {
      "WK": 2.0,
      "BAT": 5.0,
      "AR": 5.5,
      "BOWL": 5.5
    },
    "weights": {
      "pace": 5.0,
      "death": 5.0,
      "spin": 5.0,
      "pp_bat": 5.0,
      "finisher": 6.0,
      "diff": 15.0
    },
    "form_weight": 0.1
  }
];

// Precomputed valid bcrypt hash so AI user seeding never blocks startup.
const AI_PLACEHOLDER_HASH = '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy';

function isAiManagersEnabled() {
  if (process.env.AI_MANAGERS_ENABLED === 'false') return false;
  if (process.env.AI_MANAGERS_ENABLED === 'true') return true;
  return process.env.NODE_ENV !== 'test';
}

function ensureAiUsers(db) {
  const aiUsers = [];
  for (const profile of AI_MANAGER_PROFILES) {
    let user = db.getUserByEmail(profile.email);
    if (!user) {
      user = db.createUser({
        email: profile.email,
        hashed_password: AI_PLACEHOLDER_HASH,
        full_name: profile.full_name,
        fantasy_team_name: profile.fantasy_team_name,
        is_admin: false
      });
    }
    user.is_ai = true;
    user.ai_key = profile.key;
    user.is_verified = true;
    user.is_removed = false;
    user.full_name = profile.full_name;
    user.fantasy_team_name = profile.fantasy_team_name;
    aiUsers.push(user);
  }
  return aiUsers;
}

function buildPreviousStats(db, currentMatchId) {
  const statsMap = {};
  for (const s of db.playerMatchStats) {
    if (Number(s.match_id) === Number(currentMatchId)) continue;
    const pid = String(s.player_id);
    statsMap[pid] = (statsMap[pid] || 0) + Number(s.fantasy_points || 0);
  }
  return statsMap;
}

function deterministicJitter(managerKey, matchId, playerId) {
  const digest = crypto.createHash('sha256').update(`${managerKey}:${matchId}:${playerId}`).digest('hex');
  return ((parseInt(digest.slice(0, 8), 16) % 501) - 250) / 100.0;
}

function venueBias(venue, profile) {
  const v = String(venue || '').toLowerCase();
  if (v.includes('rajkot')) return 4.0 * profile.pp_bat + 3.0 * profile.finisher;
  if (v.includes('cuttack')) return 4.5 * profile.pace + 2.5 * profile.death;
  if (v.includes('pune')) return 5.0 * profile.spin + 2.0 * profile.finisher;
  return 0.0;
}

function scorePlayerForMind(player, manager, matchId, venue, prevStats) {
  const profile = PLAYER_PROFILES[player.name] || {
    base: 74, pp_bat: 0.3, spin: 0.3, pace: 0.3, death: 0.3, finisher: 0.3, diff: 0.4
  };
  let score = Number(profile.base);
  if (player.playing_xi_confirmed === true) score += 12.0;
  if (player.is_captain === true) score += 3.5;
  if (player.is_vice_captain === true) score += 2.0;
  score += manager.team_bias[player.team] || 0.0;
  score += manager.role_bias[player.role] || 0.0;
  for (const [trait, weight] of Object.entries(manager.weights)) {
    score += (profile[trait] || 0.0) * weight;
  }
  score += venueBias(venue, profile);
  const recentPts = Number(prevStats[String(player.id)] ?? prevStats[player.id] ?? 0.0) || 0.0;
  if (recentPts !== 0.0) {
    const capped = Math.max(-30.0, Math.min(120.0, recentPts));
    score += capped * manager.form_weight;
  }
  score += deterministicJitter(manager.key, matchId, player.id);
  return Math.round(score * 10000) / 10000;
}

function isValidXi(ids, pool) {
  if (ids.length !== 11 || new Set(ids).size !== 11 || ids.some(i => !pool.has(i))) return false;
  const rc = { WK: 0, BAT: 0, AR: 0, BOWL: 0 };
  const tc = {};
  for (const id of ids) {
    const p = pool.get(id);
    rc[p.role] = (rc[p.role] || 0) + 1;
    tc[p.team] = (tc[p.team] || 0) + 1;
  }
  const teams = Object.keys(tc);
  return ROLES.every((r, j) => rc[r] >= MINIMUM[j] && rc[r] <= MAXIMUM[j]) && teams.length === 2 && Math.max(...Object.values(tc)) <= 7;
}

function bestXiForMind(pool, scores) {
  const teamSet = new Set();
  for (const p of pool.values()) teamSet.add(p.team);
  const teams = [...teamSet].sort();
  if (teams.length !== 2) return [];

  let states = new Map([['0,0,0,0,0', { score: 0.0, ids: [] }]]);
  const sortedEntries = [...pool.entries()].sort((a, b) => a[0] - b[0]);
  for (const [pid, player] of sortedEntries) {
    const ri = ROLES.indexOf(player.role);
    const isTeamA = player.team === teams[0] ? 1 : 0;
    const pscore = scores[pid];
    const nxt = new Map(states);
    for (const [key, val] of states.entries()) {
      const c = key.split(',').map(Number);
      const total = c[0] + c[1] + c[2] + c[3];
      const ac = c[4] + isTeamA;
      if (total >= 11 || c[ri] >= MAXIMUM[ri] || ac > 7 || (total + 1 - ac) > 7) continue;
      c[ri] += 1;
      c[4] = ac;
      const nkey = c.join(',');
      const candScore = val.score + pscore;
      const prev = nxt.get(nkey);
      if (!prev || candScore > prev.score) {
        nxt.set(nkey, { score: candScore, ids: [...val.ids, pid] });
      }
    }
    states = nxt;
  }

  let best = null;
  for (const v of states.values()) {
    if (isValidXi(v.ids, pool) && (!best || v.score > best.score)) best = v;
  }
  return best ? best.ids : [];
}

function generateAiTeamsJs(payload) {
  const match = payload.match || {};
  const matchId = match.id;
  const venue = match.venue || '';
  const prevStats = payload.previous_stats || {};
  const pool = new Map();

  for (const p of (payload.players || [])) {
    if (!p || typeof p !== 'object') continue;
    if (p.active === false || p.availability_status === 'OUT') continue;
    if (Array.isArray(p.match_eligibility) && matchId != null && !p.match_eligibility.includes(matchId)) continue;
    if (!ROLES.includes(p.role)) continue;
    pool.set(Number(p.id), p);
  }

  const teams = [];
  for (const manager of AI_MANAGERS) {
    const scores = {};
    for (const [pid, p] of pool.entries()) {
      scores[pid] = scorePlayerForMind(p, manager, matchId, venue, prevStats);
    }
    const xi = bestXiForMind(pool, scores);
    if (xi.length !== 11) continue;

    const ranked = [...xi].sort((a, b) => {
      const ba = scores[a] + (['BAT', 'AR', 'WK'].includes(pool.get(a).role) ? 1.5 : 0.0);
      const bb = scores[b] + (['BAT', 'AR', 'WK'].includes(pool.get(b).role) ? 1.5 : 0.0);
      if (bb !== ba) return bb - ba;
      if (scores[b] !== scores[a]) return scores[b] - scores[a];
      return a - b;
    });

    teams.push({
      key: manager.key,
      full_name: manager.full_name,
      fantasy_team_name: manager.fantasy_team_name,
      email: manager.email,
      strategy: manager.strategy,
      player_ids: xi,
      captain_id: ranked[0],
      vice_captain_id: ranked[1],
      booster_id: ranked.length >= 3 ? ranked[2] : null,
      power_booster_role: null
    });
  }
  return { match_id: matchId, match_number: match.match_number || 1, managers_count: AI_MANAGERS.length, teams };
}

function runPythonAiManagers(payload) {
  const pythonCmd = process.env.PYTHON_COMMAND || (process.platform === 'win32' ? 'python' : 'python3');
  const scriptPath = path.join(__dirname, '../ai_managers.py');
  try {
    const res = spawnSync(pythonCmd, [scriptPath], {
      input: JSON.stringify(payload),
      encoding: 'utf8',
      timeout: 5000,
      windowsHide: true,
      env: Object.fromEntries(
        Object.entries(process.env).filter(([k]) =>
          /^(PATH|PATHEXT|SYSTEMROOT|WINDIR|HOME|USERPROFILE|TEMP|TMP|LANG|LC_ALL)$/i.test(k)
        )
      )
    });

    if (res.error || res.status !== 0 || !res.stdout) {
      return null;
    }
    return JSON.parse(res.stdout);
  } catch {
    return null;
  }
}

function ensureAiTeamsForMatch(db, match) {
  if (!match || match.status === 'COMPLETED' || match.team_selection_disabled) return false;
  const aiUsers = ensureAiUsers(db);
  const usersByEmail = new Map(aiUsers.map(u => [u.email.toLowerCase(), u]));

  // Fast path: if all 10 AI users already have a valid 11-player team for this match, skip generation.
  const allPresent = aiUsers.every(u => {
    const existing = db.getFantasyTeam(u.id, match.id);
    return existing && Array.isArray(existing.player_ids) && existing.player_ids.length === 11;
  });
  if (allPresent) return false;

  const players = db.getPlayersForMatch(match.id);
  if (!players || players.length < 11) return false;

  const payload = {
    match: {
      id: match.id,
      match_number: match.match_number,
      title: match.title,
      team_a: match.team_a,
      team_b: match.team_b,
      venue: match.venue
    },
    players,
    previous_stats: buildPreviousStats(db, match.id),
    used_boosters: {}
  };

  // Prefer Python when available locally; fall back seamlessly to the identical pure-JS engine on Vercel.
  const pyResult = process.env.VERCEL ? null : runPythonAiManagers(payload);
  const result = (pyResult && Array.isArray(pyResult.teams) && pyResult.teams.length > 0)
    ? pyResult
    : generateAiTeamsJs(payload);

  if (!result || !Array.isArray(result.teams)) return false;

  let changed = false;
  for (const aiTeam of result.teams) {
    const user = usersByEmail.get(String(aiTeam.email || '').toLowerCase());
    if (!user) continue;

    const existingTeam = db.getFantasyTeam(user.id, match.id);
    if (existingTeam && existingTeam.player_ids?.length === 11) continue;

    if (!Array.isArray(aiTeam.player_ids) || aiTeam.player_ids.length !== 11) continue;
    if (teamComposition(db, match, aiTeam.player_ids) !== null) continue;

    const saved = db.saveFantasyTeam({
      userId: user.id,
      matchId: match.id,
      playerIds: aiTeam.player_ids,
      captainId: aiTeam.captain_id,
      viceCaptainId: aiTeam.vice_captain_id,
      boosterId: aiTeam.booster_id || null,
      fantasyTeamName: user.fantasy_team_name,
      fullName: user.full_name,
      userEmail: user.email,
      avatarUrl: user.avatar_url || null
    });

    saved.power_booster_role = null;
    changed = true;
  }

  if (changed) {
    require('./recalculateTeams')(db, match.id);
  }
  return changed;
}

function ensureAiManagers(db, options = {}) {
  if (!options.force && !isAiManagersEnabled()) return false;
  ensureAiUsers(db);
  let anyChanged = false;
  const { isTeamLocked } = require('./validation');
  const allMatches = db.getMatches();
  for (const m of allMatches) {
    if ((m.is_active || !isTeamLocked(m, null, allMatches)) && m.status !== 'COMPLETED') {
      if (ensureAiTeamsForMatch(db, m)) anyChanged = true;
    }
  }
  return anyChanged;
}

module.exports = {
  AI_MANAGER_PROFILES,
  AI_MANAGERS,
  isAiManagersEnabled,
  ensureAiUsers,
  ensureAiTeamsForMatch,
  ensureAiManagers,
  generateAiTeamsJs
};
