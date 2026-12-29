function fail(message){const e=new Error(message);e.status=400;throw e;}
function text(value,name,min=1,max=100){if(typeof value!=='string'||value.trim().length<min||value.trim().length>max)fail(`${name} must contain ${min}–${max} characters.`);return value.trim();}
function avatar(value){
 if(value==null||value==='')return null;
 if(typeof value!=='string'||value.length>200000)fail('Profile image is too large. Choose a smaller image.');
 if(/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(value))return value;
 try{const u=new URL(value);if(u.protocol==='https:' && value.length<=2048)return value;}catch{}
 fail('Use a JPG, PNG, WebP image or HTTPS image URL.');
}
function integer(value,name,min=0,max=1000){if(!Number.isSafeInteger(value)||value<min||value>max)fail(`${name} must be a whole number between ${min} and ${max}.`);return value;}
function deadline(match){
  return Boolean(require('./boosterLifecycle').cutoff(match));
}
function isNextUnlockedFixture(match, allMatches = []){
  if (!match || !Array.isArray(allMatches) || !allMatches.length) return false;
  const ordered = [...allMatches].sort((a, b) => a.match_number - b.match_number);
  const idx = ordered.findIndex(m => m.id === match.id);
  if (idx <= 0) return false;
  const prior = ordered.slice(0, idx);
  return prior.every(m => deadline(m) || (Number.isFinite(Date.parse(m.match_date)) && Date.parse(m.match_date) <= Date.now()) || ['MATCH_ENDED', 'COMPLETED'].includes(m.status));
}
function isTeamLocked(match, team, allMatches = []){
  if (team?.lock_override === 'LOCKED') return true;
  if (team?.lock_override === 'OPEN') return false;
  if (match?.selection_override === 'OPEN') return false;
  if (match?.selection_override === 'LOCKED') return true;
  if (!match || match.team_selection_disabled || match.status === 'COMPLETED') return true;
  if (!match.is_active && !isNextUnlockedFixture(match, allMatches)) return true;
  return deadline(match);
}
module.exports={fail,text,avatar,integer,deadline,isTeamLocked,isNextUnlockedFixture};
