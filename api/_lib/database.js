require('./config');
/** Synchronous game-state model; Upstash Redis persists snapshots on Vercel. */
const bcrypt = require('bcryptjs');
const { COMPETITION_ID, PLAYERS_DATA, MATCHES_DATA, INITIAL_STANDINGS } = require('./seedData');

class Database {
  constructor() {
    this.users = [];
    this.matches = [];
    this.players = [];
    this.standings = [];
    this.fantasyTeams = [];
    this.playerMatchStats = [];
    this.powerBoosterUses = [];
    this.pushSubscriptions = [];
    this.notificationInbox = [];
    this.sentMatchAlerts = {};
    this.vapidKeys = null;
    this.nextUserId = 100;
    this.nextTeamId = 1;
    this.initialized = false;
    this._idx = null;

    this.init();
  }

  _invalidateIndexes() {
    this._idx = null;
  }

  _indexes() {
    if (
      this._idx &&
      this._idx.usersLen === this.users.length &&
      this._idx.matchesLen === this.matches.length &&
      this._idx.playersLen === this.players.length &&
      this._idx.teamsLen === this.fantasyTeams.length &&
      this._idx.statsLen === this.playerMatchStats.length
    ) {
      return this._idx;
    }

    const usersById = new Map();
    const usersByEmail = new Map();
    for (const u of this.users) {
      usersById.set(Number(u.id), u);
      if (typeof u.email === 'string') {
        const clean = u.email.toLowerCase().trim();
        if (!usersByEmail.has(clean)) usersByEmail.set(clean, u);
      }
    }

    const matchesById = new Map();
    const snapshotPlayersByMatch = new Map();
    for (const m of this.matches) {
      matchesById.set(Number(m.id), m);
      if (Array.isArray(m.player_snapshot)) {
        const pMap = new Map();
        for (const p of m.player_snapshot) pMap.set(Number(p.id), p);
        snapshotPlayersByMatch.set(Number(m.id), pMap);
      }
    }

    const playersById = new Map();
    for (const p of this.players) {
      playersById.set(Number(p.id), p);
    }

    const teamsByUserMatch = new Map();
    const teamsByMatch = new Map();
    const teamsByUser = new Map();
    const teamsById = new Map();
    for (const t of this.fantasyTeams) {
      const tId = Number(t.id);
      const uId = Number(t.user_id);
      const mId = Number(t.match_id);
      teamsById.set(tId, t);
      teamsByUserMatch.set(`${uId}:${mId}`, t);
      let mList = teamsByMatch.get(mId);
      if (!mList) { mList = []; teamsByMatch.set(mId, mList); }
      mList.push(t);
      let uList = teamsByUser.get(uId);
      if (!uList) { uList = []; teamsByUser.set(uId, uList); }
      uList.push(t);
    }

    const statsByMatch = new Map();
    for (const s of this.playerMatchStats) {
      const mId = Number(s.match_id);
      let sList = statsByMatch.get(mId);
      if (!sList) { sList = []; statsByMatch.set(mId, sList); }
      sList.push(s);
    }

    this._idx = {
      usersLen: this.users.length,
      matchesLen: this.matches.length,
      playersLen: this.players.length,
      teamsLen: this.fantasyTeams.length,
      statsLen: this.playerMatchStats.length,
      usersById,
      usersByEmail,
      matchesById,
      snapshotPlayersByMatch,
      playersById,
      teamsByUserMatch,
      teamsByMatch,
      teamsByUser,
      teamsById,
      statsByMatch
    };
    return this._idx;
  }

  init() {
    if (this.initialized) return;

    // Seed players
    this.players = JSON.parse(JSON.stringify(PLAYERS_DATA));

    // Seed matches
    this.matches = JSON.parse(JSON.stringify(MATCHES_DATA));

    // Seed standings
    this.standings = JSON.parse(JSON.stringify(INITIAL_STANDINGS));

    // Never expose the fixed-password demo accounts on a public deployment.
    const salt = bcrypt.genSaltSync(10);
    const adminEmail = (process.env.ADMIN_EMAIL || '').toLowerCase().trim();
    const adminPassword = process.env.ADMIN_PASSWORD;
    const owner = adminEmail && adminPassword ? [{
      id: 1,
      email: adminEmail,
      password: adminPassword,
      full_name: 'Ahmad Tahseen',
      fantasy_team_name: 'Lahore Royals XI',
      is_admin: true,
      is_verified: true,
      avatar_url: null
    }] : [];
    this.users = owner.map(u => ({
      ...u,
      password: undefined,
      hashed_password: bcrypt.hashSync(u.password, salt),
      created_at: new Date().toISOString(),
      reset_token: null,
      reset_token_expiry: null,
      oauth_provider: null,
      oauth_id: null
    }));

    this.initialized = true;
    this._invalidateIndexes();
    require('./aiManagers').ensureAiManagers(this);

    console.log('[Node Database] Initial game state prepared.');
  }

  snapshot() {
    return {
      schemaVersion: 7,
      playerManagement: this.playerManagement || { revision: 0, history: [] },
      engagement_v1: this.engagement_v1 || null,
      competition_id: COMPETITION_ID,
      archivedCompetitions: this.archivedCompetitions || [],
      users: this.users,
      players: this.players,
      matches: this.matches,
      standings: this.standings,
      fantasyTeams: this.fantasyTeams,
      powerBoosterUses: this.powerBoosterUses,
      pushSubscriptions: this.pushSubscriptions || [],
      notificationInbox: this.notificationInbox || [],
      sentMatchAlerts: this.sentMatchAlerts || {},
      vapidKeys: this.vapidKeys || null,
      playerMatchStats: this.playerMatchStats,
      nextUserId: this.nextUserId,
      nextTeamId: this.nextTeamId
    };
  }

  restore(state) {
    if (!state || !Array.isArray(state.users) || !Array.isArray(state.matches) ||
        !Array.isArray(state.fantasyTeams) || !Array.isArray(state.playerMatchStats) ||
        !Array.isArray(state.standings)) {
      throw new Error('Stored tournament state is invalid');
    }
    this.engagement_v1 = state.engagement_v1 || null;
    this.playerManagement = state.competition_id === COMPETITION_ID ? (state.playerManagement || { revision: 0, history: [] }) : { revision: 0, history: [] };
    // Retain historical entries and statistics without exposing them in the active series.
    this.archivedCompetitions = state.archivedCompetitions || [];
    if (state.competition_id !== COMPETITION_ID) {
      const { users, archivedCompetitions, ...historical } = state;
      if (!this.archivedCompetitions.some(a => a.competition_id === state.competition_id)) {
        this.archivedCompetitions.push(JSON.parse(JSON.stringify(historical)));
      }
      this.engagement_v1 = state.engagement_v1 ? { ...state.engagement_v1, snapshots: {}, votes: {}, awards: {}, seen: {} } : null;
      this.users = state.users || [];
      this.players = JSON.parse(JSON.stringify(PLAYERS_DATA));
      this.matches = JSON.parse(JSON.stringify(MATCHES_DATA));
      this.standings = JSON.parse(JSON.stringify(INITIAL_STANDINGS));
      this.fantasyTeams = [];
      this.playerMatchStats = [];
      this.powerBoosterUses = [];
      this.nextUserId = state.nextUserId || 100;
      this.nextTeamId = 1;
    } else {
      this.users = state.users;
      if (state.players) this.players = state.players;
      if (!state.schemaVersion) for (const u of this.users) u.is_verified = false;
      this.matches = state.matches;
      this.standings = state.standings;
      this.fantasyTeams = state.fantasyTeams;
      this.powerBoosterUses = Array.isArray(state.powerBoosterUses) ? state.powerBoosterUses : [];
      this.playerMatchStats = state.playerMatchStats;
      this.nextUserId = state.nextUserId;
      this.nextTeamId = state.nextTeamId;
    }

    this.pushSubscriptions = Array.isArray(state.pushSubscriptions) ? state.pushSubscriptions : [];
    this.notificationInbox = Array.isArray(state.notificationInbox) ? state.notificationInbox : [];
    this.sentMatchAlerts = state.sentMatchAlerts && typeof state.sentMatchAlerts === 'object' ? state.sentMatchAlerts : {};
    this.vapidKeys = state.vapidKeys && state.vapidKeys.publicKey ? state.vapidKeys : null;

    this._invalidateIndexes();
    const { usersById } = this._indexes();
    for (const t of this.fantasyTeams) {
      if (!t.fantasy_team_name || !t.full_name) {
        const u = usersById.get(Number(t.user_id));
        if (u) {
          if (!t.fantasy_team_name) t.fantasy_team_name = u.fantasy_team_name || `Team #${t.id}`;
          if (!t.full_name) t.full_name = u.full_name || 'Cricket Fan';
          if (!t.user_email) t.user_email = u.email || '';
          if (!t.avatar_url && u.avatar_url) t.avatar_url = u.avatar_url;
        }
      }
    }

    // Restore stored state without creating teams, accounts, or changing results.
    let maxUserId = Number(this.nextUserId) || 100;
    for (const u of this.users) if (u.id + 1 > maxUserId) maxUserId = u.id + 1;
    this.nextUserId = maxUserId;

    let maxTeamId = Number(this.nextTeamId) || 1;
    for (const t of this.fantasyTeams) if (t.id + 1 > maxTeamId) maxTeamId = t.id + 1;
    this.nextTeamId = maxTeamId;

    require('./aiManagers').ensureAiManagers(this);
  }

  // --- Users ---
  getUserById(id) {
    return this._indexes().usersById.get(Number(id)) || null;
  }

  getUserByEmail(email) {
    if (typeof email !== 'string') return null;
    return this._indexes().usersByEmail.get(email.toLowerCase().trim()) || null;
  }

  getUserByTeamName(name, excludeUserId = null) {
    if (!name) return null;
    const clean = name.toLowerCase().trim();
    return this.users.find(u =>
      u.fantasy_team_name &&
      u.fantasy_team_name.toLowerCase().trim() === clean &&
      (excludeUserId === null || u.id !== excludeUserId)
    ) || null;
  }

  createUser(userData) {
    const newId = this.nextUserId++;
    const user = {
      id: newId,
      email: userData.email.toLowerCase().trim(),
      hashed_password: userData.hashed_password || null,
      full_name: userData.full_name ? userData.full_name.trim() : null,
      fantasy_team_name: userData.fantasy_team_name ? userData.fantasy_team_name.trim() : null,
      avatar_url: userData.avatar_url || null,
      is_admin: Boolean(userData.is_admin),
      is_verified: false,
      oauth_provider: userData.oauth_provider || null,
      oauth_id: userData.oauth_id || null,
      reset_token: null,
      reset_token_expiry: null,
      created_at: new Date().toISOString()
    };
    this.users.push(user);
    this._invalidateIndexes();
    return user;
  }

  updateUser(id, updates) {
    const user = this.getUserById(id);
    if (!user) return null;
    Object.assign(user, updates);
    if (updates.email) this._invalidateIndexes();
    return user;
  }

  // --- Matches ---
  getMatches() {
    return this.matches.sort((a, b) => a.match_number - b.match_number);
  }

  getMatchById(id) {
    const numId = parseInt(id, 10);
    return this._indexes().matchesById.get(numId) || null;
  }

  getActiveMatch() {
    const { ended } = require('./fixtureLifecycle');
    return this.matches
      .filter(m => m.is_active && !ended(m))
      .sort((a, b) => a.match_number - b.match_number)[0] || null;
  }

  updateMatch(id, updates) {
    const match = this.getMatchById(id);
    if (!match) return null;
    Object.assign(match, updates);
    if ('player_snapshot' in updates) this._invalidateIndexes();
    return match;
  }

  // --- Players ---
  getPlayers() {
    return this.players;
  }

  getPlayerById(id) {
    const numId = parseInt(id, 10);
    return this._indexes().playersById.get(numId) || null;
  }

  getPlayerForMatch(id, matchId) {
    const idx = this._indexes();
    const mId = Number(matchId);
    const snapMap = idx.snapshotPlayersByMatch.get(mId);
    if (snapMap) return snapMap.get(Number(id)) || null;
    return idx.playersById.get(Number(id)) || null;
  }

  getPlayersByTeams(teams) {
    const teamSet = new Set(teams.map(t => t.toUpperCase()));
    return this.players.filter(p => teamSet.has(p.team.toUpperCase()));
  }

  getPlayersForMatch(matchId) {
    const id = Number(matchId);
    const match = this.getMatchById(id);
    if (!match) return [];
    return (match.player_snapshot || this.players)
      .filter(player => (player.team === match.team_a || player.team === match.team_b) && player.active !== false && Array.isArray(player.match_eligibility) && player.match_eligibility.includes(id));
  }

  // --- Fantasy Teams ---
  getFantasyTeam(userId, matchId) {
    const uId = parseInt(userId, 10);
    const mId = parseInt(matchId, 10);
    return this._indexes().teamsByUserMatch.get(`${uId}:${mId}`) || null;
  }

  getFantasyTeamById(id) {
    const numId = parseInt(id, 10);
    return this._indexes().teamsById.get(numId) || null;
  }

  getFantasyTeamsByMatch(matchId) {
    const mId = parseInt(matchId, 10);
    return [...(this._indexes().teamsByMatch.get(mId) || [])];
  }

  getFantasyTeamsByUser(userId) {
    const uId = parseInt(userId, 10);
    return [...(this._indexes().teamsByUser.get(uId) || [])];
  }

  saveFantasyTeam({ userId, matchId, playerIds, captainId, viceCaptainId, boosterId, fantasyTeamName, fullName, userEmail, avatarUrl }) {
    const uId = parseInt(userId, 10);
    const mId = parseInt(matchId, 10);
    const cId = captainId ? parseInt(captainId, 10) : null;
    const vcId = viceCaptainId ? parseInt(viceCaptainId, 10) : null;
    const bId = boosterId ? parseInt(boosterId, 10) : null;

    let team = this.getFantasyTeam(uId, mId);
    if (!team) {
      team = {
        id: this.nextTeamId++,
        user_id: uId,
        match_id: mId,
        captain_id: cId,
        vice_captain_id: vcId,
        booster_id: bId,
        player_ids: [...playerIds],
        fantasy_team_name: fantasyTeamName || `Team #${uId}`,
        full_name: fullName || 'Cricket Fan',
        user_email: userEmail || '',
        avatar_url: avatarUrl || null,
        total_points: 0.0,
        rank: null,
        lock_override: null,
        lock_history: [],
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      };
      this.fantasyTeams.push(team);
      this._invalidateIndexes();
    } else {
      team.captain_id = cId;
      team.vice_captain_id = vcId;
      team.booster_id = bId;
      team.player_ids = [...playerIds];
      if (fantasyTeamName) team.fantasy_team_name = fantasyTeamName;
      if (fullName) team.full_name = fullName;
      if (userEmail) team.user_email = userEmail;
      if (avatarUrl !== undefined) team.avatar_url = avatarUrl;
      team.updated_at = new Date().toISOString();
    }

    team.lineup_revision = (team.lineup_revision || 0) + 1;
    team.power_booster_role = null;
    const u = this.getUserById(uId);
    if (u) {
      if (fantasyTeamName) u.fantasy_team_name = fantasyTeamName;
      if (fullName) u.full_name = fullName;
      if (avatarUrl) u.avatar_url = avatarUrl;
      u.is_removed = false;
    }

    return team;
  }

  deleteFantasyTeam(teamId) {
    const id = Number(teamId);
    const target = this._indexes().teamsById.get(id);
    if (!target) return null;
    this.fantasyTeams = this.fantasyTeams.filter(t => t.id !== id);
    this._invalidateIndexes();
    return target;
  }

  // --- Player Match Stats ---
  getPlayerMatchStats(matchId) {
    const mId = parseInt(matchId, 10);
    return [...(this._indexes().statsByMatch.get(mId) || [])];
  }

  savePlayerMatchStats(matchId, statsList) {
    const mId = parseInt(matchId, 10);
    // Remove existing for this match (handles string or number match_id)
    this.playerMatchStats = this.playerMatchStats.filter(s => Number(s.match_id) !== mId);
    for (const stat of statsList) {
      this.playerMatchStats.push({
        ...stat,
        match_id: mId,
        player_id: Number(stat.player_id)
      });
    }
    this._invalidateIndexes();
  }

  // --- Standings ---
  getStandings() {
    return this.standings.sort((a, b) => b.points - a.points || b.nrr - a.nrr || a.team.localeCompare(b.team));
  }

  updateStandings(teamCode, won, nrrDiff = 0.25) {
    const team = this.standings.find(s => s.team === teamCode);
    if (!team) return;
    team.played += 1;
    if (won) {
      team.won += 1;
      team.points += 2;
      team.nrr = parseFloat((team.nrr + nrrDiff).toFixed(2));
    } else {
      team.lost += 1;
      team.nrr = parseFloat((team.nrr - nrrDiff).toFixed(2));
    }
  }

  // --- Reset Tournament ---
  resetTournament() {
    this.matches = JSON.parse(JSON.stringify(MATCHES_DATA));
    this.standings = JSON.parse(JSON.stringify(INITIAL_STANDINGS));
    this.playerMatchStats = [];
    this.powerBoosterUses = [];
    this.fantasyTeams = [];
    this.nextTeamId = 1;
    this._invalidateIndexes();
    require('./aiManagers').ensureAiManagers(this);
    console.log('[Node Database] Tournament reset back to Match 1.');
  }
}

// Singleton database instance
const db = new Database();

module.exports = db;
