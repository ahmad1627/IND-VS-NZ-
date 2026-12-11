process.env.NODE_ENV='test';
process.env.JWT_SECRET='synthetic-admin-reopen-test-not-production';
const assert=require('node:assert/strict');
const db=require('../api/_lib/database');
const app=require('../api/_lib/app');
const m=db.matches[0];m.match_date='2099-01-01T00:00:00Z';
m.qualification_pending=true; m.team_selection_disabled=true;
const server=app.listen(0,'127.0.0.1',async()=>{
 const base=`http://127.0.0.1:${server.address().port}/api`;let token;
 async function call(path,body){const r=await fetch(base+path,{method:body===undefined?'GET':'POST',headers:{'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},...(body===undefined?{}:{body:JSON.stringify(body)})});return {status:r.status,data:await r.json()};}
 async function ok(path,body){const r=await call(path,body);assert.equal(r.status,200,JSON.stringify(r));return r.data;}
 try{
 const user={email:'user@reopen.test',password:'Synthetic-user-password',full_name:'Test User',fantasy_team_name:'Test XI'};
 const manager={email:'admin@reopen.test',password:'Synthetic-admin-password',full_name:'Test Admin',fantasy_team_name:'Admin XI'};
 const userToken=(await ok('/auth/signup',user)).access_token;
 token=userToken;assert.equal((await call('/admin/toggle-lock/1',{locked:false})).status,403);
 await ok('/auth/signup',manager);db.users.find(u=>u.email===manager.email).is_admin=true;
 const adminToken=(await ok('/auth/login',manager)).access_token;token=adminToken;
 // Admin has unconditional authority to unlock even when qualification_pending or team_selection_disabled is set.
 const initUnlock=await ok('/admin/toggle-lock/1',{locked:false});
 assert.equal(initUnlock.is_locked,false);
 assert.equal(initUnlock.selection_override,'OPEN');
 await ok('/admin/matches/1/activate',{});
 const ids=[501,502,503,603,604,508,607,507,510,610,611];
 const draft={match_id:1,player_ids:ids,captain_id:502,vice_captain_id:603};
 token=userToken;let t=await ok('/teams',draft);
 await ok('/power-boosters/apply',{match_id:1,team_id:t.team_id,lineup_revision:t.lineup_revision,role:'3X',player_id:508});
 token=adminToken;await ok('/admin/toggle-lock/1',{locked:true});
 assert.equal((await ok('/matches'))[0].is_locked,true);
 token=userToken;assert.equal((await call('/teams',draft)).status,400);assert.equal((await ok('/power-boosters?match_id=1')).uses[0].state,'CONSUMED');
 token=adminToken;await ok('/admin/toggle-lock/1',{locked:false});
 token=userToken;let power=await ok('/power-boosters?match_id=1');assert.equal(power.uses[0].state,'RESERVED');assert.equal(power.can_cancel,true);assert.equal(power.uses.length,1);
 await ok('/power-boosters/cancel',{match_id:1,reservation_id:power.uses[0].reservation_id});
 t=await ok('/teams',draft);await ok('/power-boosters/apply',{match_id:1,team_id:t.team_id,lineup_revision:t.lineup_revision,role:'3X',player_id:508});
 // Simulate the scheduled start and real first delivery; then reopen after a verified score save.
 db.matches[0].match_date='2000-01-01T00:00:00Z';db.matches[0].first_delivery_at='2000-01-01T00:00:00Z';
 token=adminToken;await ok('/admin/toggle-lock/1',{locked:true});
 const stats=[{player_id:508,played_xi:true,dismissed:false,runs:50,balls:30,fours:5,sixes:2},{player_id:502,played_xi:true,dismissed:false,runs:25,balls:20,fours:2,sixes:0}];
 await ok('/admin/matches/1/stats',{stats,revision:0});
 token=userToken;const old=(await ok('/teams/my-team?match_id=1')).team;assert.ok(old.total_points>0);assert.equal(old.players.find(p=>p.id===508).multiplier,3);
 token=adminToken;await ok('/admin/toggle-lock/1',{locked:false});const open=(await ok('/matches'))[0];assert.equal(open.is_selectable,true);assert.equal(open.is_locked,false);assert.equal(open.selection_override,'OPEN');
 token=userToken;power=await ok('/power-boosters?match_id=1');assert.equal(power.can_cancel,true);
 await ok('/power-boosters/cancel',{match_id:1,reservation_id:power.uses[0].reservation_id});
 t=await ok('/teams',{...draft,captain_id:508});let updated=(await ok('/teams/my-team?match_id=1')).team;
 await ok('/power-boosters/apply',{match_id:1,team_id:t.team_id,lineup_revision:t.lineup_revision,role:'3X',player_id:502});updated=(await ok('/teams/my-team?match_id=1')).team;
 assert.equal(updated.total_points,updated.players.reduce((n,p)=>n+p.effective_points,0));
 // Unlimited lock/unlock even after COMPLETED finalization (6 consecutive toggles)
 token=adminToken;
 await ok('/admin/toggle-lock/1',{locked:true});
 await ok('/admin/matches/1/stats',{stats,revision:1,finalize:true,result:'NO_RESULT'});
 assert.equal((await ok('/matches'))[0].status,'COMPLETED');
 for (let i=0;i<6;i++) {
   const wantLock = i % 2 === 1;
   const r = await ok('/admin/toggle-lock/1',{locked:wantLock});
   assert.equal(r.is_locked,wantLock);
   assert.equal(r.selection_override, wantLock ? 'LOCKED' : 'OPEN');
 }
 // Match is now OPEN even though status is COMPLETED; user can edit
 token=userToken;
 t=await ok('/teams',draft);
 assert.equal(t.team_id, updated.id);
 // Per-team override precedence: LOCKED overrides OPEN match; OPEN overrides LOCKED match
 token=adminToken;
 const teamList=await ok('/admin/teams?match_id=1');
 assert.ok(teamList.teams.some(x=>x.id===t.team_id));
 await ok(`/admin/teams/${t.team_id}/lock`,{lock_override:'LOCKED'});
 token=userToken;
 assert.equal((await ok('/teams/my-team?match_id=1')).is_locked,true);
 assert.equal((await call('/teams',draft)).status,400);
 token=adminToken;
 await ok('/admin/toggle-lock/1',{locked:true});
 await ok(`/admin/teams/${t.team_id}/lock`,{lock_override:'OPEN'});
 token=userToken;
 assert.equal((await ok('/teams/my-team?match_id=1')).is_locked,false);
 await ok('/teams',draft);
 token=adminToken;
 await ok(`/admin/teams/${t.team_id}/lock`,{lock_override:null});
 token=userToken;
 assert.equal((await ok('/teams/my-team?match_id=1')).is_locked,true);
 assert.ok(db.matches[0].selection_lock_history.length>=6);
 // Auto-progression: when Match 1 (1) is locked, Match 2 (2) automatically becomes selectable for users!
 token=adminToken;
 await ok('/admin/toggle-lock/1',{locked:true});
 const allAfterM1Lock=await ok('/matches');
 assert.equal(allAfterM1Lock[1].id,2);
 assert.equal(allAfterM1Lock[1].is_selectable,true,'Match 2 auto-opens when Match 1 locks');
 // Admin can lock and unlock Match 2 & Match 3 unlimited times even while inactive
 for (const mId of [2,3]) {
   const rLock=await ok(`/admin/toggle-lock/${mId}`,{locked:true});
   assert.equal(rLock.effective_locked,true);
   const rUnlock=await ok(`/admin/toggle-lock/${mId}`,{locked:false});
   assert.equal(rUnlock.effective_locked,false);
   assert.equal(rUnlock.selection_override,'OPEN');
 }
 console.log('PASS admin unlimited authority: unlimited match lock/unlock across COMPLETED/LIVE/pending, per-team LOCKED/OPEN/null precedence, booster & scoring integrity.');
 }catch(e){console.error(e);process.exitCode=1;}finally{server.close();}
});
