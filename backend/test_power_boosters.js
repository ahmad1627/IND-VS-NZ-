process.env.NODE_ENV='test';
process.env.JWT_SECRET='synthetic-power-test-secret-not-for-deployment';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'fantasy-lock-'));
process.env.LOCAL_DATA_FILE=path.join(tmp,'state.json');
const db=require('../api/_lib/database');
const {calculateTeamPoints}=require('../api/_lib/scoringEngine');
const {cutoff}=require('../api/_lib/boosterLifecycle');
const {deadline}=require('../api/_lib/validation');
const app=require('../api/_lib/app');

for(const m of db.matches) {m.match_date='2099-01-01T00:00:00Z';m.team_selection_disabled=false;m.qualification_pending=false;}

// Scoring engine: C (2X), VC (1.5X), and 3X Booster (3X) apply independently without stacking
assert.equal(calculateTeamPoints({26004: 100}, 26001, 26003, 26004, null).totalPoints, 300);
assert.equal(calculateTeamPoints({26004: 100}, 26004, 26003, 26001, null).totalPoints, 200);
assert.equal(calculateTeamPoints({26004: 100}, 26001, 26004, 26003, null).totalPoints, 150);
assert.equal(calculateTeamPoints({26004: 100}, 26004, 26003, 26004, null).totalPoints, 200);

const now=Date.now();
assert.equal(cutoff({match_date:new Date(now).toISOString()},now).reason,'scheduled_start');
assert.equal(deadline({match_date:'2099-01-01',admin_unlocked:true,first_delivery_at:new Date(now-1000).toISOString()}),true);

const server=app.listen(0,'127.0.0.1',async()=>{
 const base='http://127.0.0.1:'+server.address().port+'/api';let token;
 async function call(url,body){
   const r=await fetch(base+url,{
     method:body===undefined?'GET':'POST',
     headers:{'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},
     ...(body===undefined?{}:{body:JSON.stringify(body)})
   });
   return {status:r.status,data:await r.json()};
 }

 const ids = [26001, 26003, 26004, 26103, 26104, 26006, 26105, 26011, 26012, 26109, 26110];
 try {
  const credentials = { email: 'power@example.test', password: 'Synthetic-power-password', full_name: 'Power Tester', fantasy_team_name: 'Power XI' };
  token = (await call('/auth/signup', credentials)).data.access_token;

  // 1. Reject 3X Booster equal to Captain
  let r = await call('/teams', { match_id: 1222, player_ids: ids, captain_id: 26003, vice_captain_id: 26103, booster_id: 26003 });
  assert.equal(r.status, 400, '3X Booster cannot equal Captain');

  // 2. Reject 3X Booster equal to Vice-Captain
  r = await call('/teams', { match_id: 1222, player_ids: ids, captain_id: 26003, vice_captain_id: 26103, booster_id: 26103 });
  assert.equal(r.status, 400, '3X Booster cannot equal Vice-Captain');

  // 3. Reject 3X Booster outside selected XI
  r = await call('/teams', { match_id: 1222, player_ids: ids, captain_id: 26003, vice_captain_id: 26103, booster_id: 99999 });
  assert.equal(r.status, 400, '3X Booster must belong to selected XI');

  // 4. Accept distinct C, VC, and 3X Booster
  r = await call('/teams', { match_id: 1222, player_ids: ids, captain_id: 26003, vice_captain_id: 26103, booster_id: 26001 });
  assert.equal(r.status, 200, JSON.stringify(r));
  assert.equal(r.data.booster_id, 26001);

  const myTeam = (await call('/teams/my-team?match_id=1222')).data.team;
  assert.equal(myTeam.booster_id, 26001);
  assert.equal(myTeam.players.find(p => p.id === 26001).is_booster, true);
  assert.equal(myTeam.players.find(p => p.id === 26001).multiplier, 3);
  assert.equal(myTeam.players.find(p => p.id === 26003).multiplier, 2);
  assert.equal(myTeam.players.find(p => p.id === 26103).multiplier, 1.5);

  console.log('PASS: independent C (2X), VC (1.5X), and 3X Booster (3X) validation and scoring verified.');
 } catch(e){ console.error(e); process.exitCode=1; } finally { server.close(); fs.rmSync(tmp,{recursive:true,force:true}); }
});
