process.env.NODE_ENV = 'test';
process.env.AI_MANAGERS_ENABLED = 'true';
process.env.JWT_SECRET = 'ai-managers-leaderboard-test-secret-key';

const assert = require('node:assert/strict');
const db = require('../api/_lib/database');
const app = require('../api/_lib/app');
const { rotate, finishCricket } = require('../api/_lib/fixtureLifecycle');

const server = app.listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${server.address().port}/api`;
  const call = async (path, method = 'GET', body = null, token = null) => {
    const headers = { 'Content-Type': 'application/json' };
    if (token) headers.Authorization = `Bearer ${token}`;
    const r = await fetch(base + path, {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined
    });
    return { status: r.status, data: await r.json() };
  };

  try {
    // 1. Verify Match 1 has 10 AI teams on leaderboard
    let lb1 = await call('/leaderboard?match_id=1');
    assert.equal(lb1.status, 200);
    assert.equal(lb1.data.leaderboard.length, 10, 'Match 1 starts with 10 AI teams');

    // 2. Real user signs up with email & password and submits a Match 1 team
    const signup = await call('/auth/signup', 'POST', {
      email: 'real.player@lahore.pk',
      password: 'Password123!',
      full_name: 'Omar Farooq',
      fantasy_team_name: 'Lahore Lions Real XI'
    });
    assert.equal(signup.status, 200);
    const token = signup.data.access_token;

    db.getMatchById(1).match_date = '2099-12-10T16:00:00.000Z';
    db.getMatchById(1).selection_override = 'OPEN';
    db.getMatchById(1).is_locked = false;
    db.getMatchById(1).booster_locked_at = null;
    db.getMatchById(1).booster_lock_reason = null;
    const firstAiTeam = db.getFantasyTeamsByMatch(1)[0];
    const saveTeam = await call('/teams', 'POST', {
      match_id: 1,
      player_ids: firstAiTeam.player_ids,
      captain_id: firstAiTeam.captain_id,
      vice_captain_id: firstAiTeam.vice_captain_id
    }, token);
    assert.equal(saveTeam.status, 200);

    // Real user + 10 AI teams = 11 teams on Match 1 & Overall leaderboard
    lb1 = await call('/leaderboard?match_id=1');
    assert.equal(lb1.data.leaderboard.length, 11);
    const overall = await call('/leaderboard/overall');
    assert.equal(overall.data.leaderboard.length, 11);

    // 3. Rotate to Match 2 and verify all 10 AI teams are auto-selected for Match 2
    const m1 = db.getMatchById(1);
    m1.status = 'COMPLETED';
    rotate(db);
    const lb2 = await call('/leaderboard?match_id=2');
    assert.equal(lb2.status, 200);
    assert.equal(lb2.data.leaderboard.length, 10, 'Match 2 auto-selects 10 AI teams');

    // 4. Rotate to Match 3 and verify all 10 AI teams are auto-selected for Match 3
    const m2 = db.getMatchById(2);
    m2.status = 'COMPLETED';
    rotate(db);
    const lb3 = await call('/leaderboard?match_id=3');
    assert.equal(lb3.status, 200);
    assert.equal(lb3.data.leaderboard.length, 10, 'Match 3 auto-selects 10 AI teams');

    console.log('PASS test_ai_managers.js: 10 AI teams across Match 1/2/3 + real user competition on leaderboard.');
  } catch (err) {
    console.error(err);
    process.exitCode = 1;
  } finally {
    server.close();
  }
});
