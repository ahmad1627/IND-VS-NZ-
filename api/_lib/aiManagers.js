const { spawnSync } = require('node:child_process');
const crypto = require('node:crypto');
const path = require('node:path');
const teamComposition = require('./teamComposition');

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

function runPythonAiManagers(payload) {
  const pythonCmd = process.env.PYTHON_COMMAND || (process.platform === 'win32' ? 'python' : 'python3');
  const scriptPath = path.join(__dirname, '../ai_managers.py');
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
  try {
    return JSON.parse(res.stdout);
  } catch {
    return null;
  }
}

function ensureAiTeamsForMatch(db, match) {
  if (!match || match.status === 'COMPLETED' || match.team_selection_disabled) return false;
  const aiUsers = ensureAiUsers(db);
  const usersByEmail = new Map(aiUsers.map(u => [u.email.toLowerCase(), u]));

  // Fast path: if all 10 AI users already have a valid 11-player team for this match, skip Python call.
  const allPresent = aiUsers.every(u => {
    const existing = db.getFantasyTeam(u.id, match.id);
    return existing && Array.isArray(existing.player_ids) && existing.player_ids.length === 11;
  });
  if (allPresent) return false;

  const players = db.getPlayersForMatch(match.id);
  if (!players || players.length < 11) return false;

  const usedBoosters = {};
  for (const u of aiUsers) {
    const prior = db.powerBoosterUses.find(x => x.user_id === u.id && x.role === '3X' && x.match_id !== match.id);
    if (prior) usedBoosters[u.ai_key] = prior.match_id;
  }

  const result = runPythonAiManagers({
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
    used_boosters: usedBoosters
  });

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
      boosterId: null,
      fantasyTeamName: user.fantasy_team_name,
      fullName: user.full_name,
      userEmail: user.email,
      avatarUrl: user.avatar_url || null
    });

    if (
      aiTeam.power_booster_role === '3X' &&
      Number.isSafeInteger(aiTeam.booster_id) &&
      saved.player_ids.includes(aiTeam.booster_id) &&
      ![saved.captain_id, saved.vice_captain_id].includes(aiTeam.booster_id)
    ) {
      const alreadyUsed = db.powerBoosterUses.some(x => x.user_id === user.id && x.role === '3X');
      if (!alreadyUsed) {
        db.powerBoosterUses.push({
          user_id: user.id,
          match_id: match.id,
          role: '3X',
          player_id: aiTeam.booster_id,
          reservation_id: crypto.randomUUID(),
          state: 'RESERVED',
          applied_at: new Date().toISOString()
        });
        saved.power_booster_role = '3X';
        saved.booster_id = aiTeam.booster_id;
      }
    }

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
  isAiManagersEnabled,
  ensureAiUsers,
  ensureAiTeamsForMatch,
  ensureAiManagers
};
