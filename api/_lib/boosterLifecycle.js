// Pure cutoff checks; mutation is reconciled inside the persistence transaction.
const crypto = require('crypto');

function cutoff(match, now = Date.now()) {
  if (!match) return null;
  if (match.selection_override === 'OPEN') return null;
  if (match.selection_override === 'LOCKED') return { at: match.booster_locked_at || new Date(now).toISOString(), reason: match.booster_lock_reason || 'admin_lock' };
  if (match.booster_locked_at) return { at: match.booster_locked_at, reason: match.booster_lock_reason || 'persisted' };
  const scheduled = Date.parse(match.match_date);
  if (Number.isFinite(scheduled) && scheduled <= now) return { at: new Date(scheduled).toISOString(), reason: 'scheduled_start' };
  if (match.first_delivery_at && Date.parse(match.first_delivery_at) <= now) return { at: match.first_delivery_at, reason: 'first_delivery' };
  if (match.is_locked || ['LIVE', 'COMPLETED'].includes(match.status)) return { at: new Date(now).toISOString(), reason: match.is_locked ? 'admin_lock' : 'match_started' };
  return null;
}

function reconcile(db, now = Date.now()) {
  let changed = false;
  for (const match of db.matches) {
    if (match.selection_override === 'OPEN') continue;
    let lock = cutoff(match, now);
    // Existing score records or consumed records are authoritative legacy evidence.
    if (!lock && (db.playerMatchStats.some(s => s.match_id === match.id) || db.powerBoosterUses.some(u => u.match_id === match.id && (u.consumed_at || u.state === 'CONSUMED')))) {
      lock = { at: new Date(now).toISOString(), reason: 'stored_history' };
    }
    if (!lock) continue;
    if (!match.booster_locked_at) { match.booster_locked_at = lock.at; changed = true; }
    if (!match.booster_lock_reason) { match.booster_lock_reason = lock.reason; changed = true; }
    for (const use of db.powerBoosterUses) {
      if (use.match_id !== match.id) continue;
      if (!use.consumed_at) { use.consumed_at = lock.at; changed = true; }
      if (use.state !== 'CONSUMED') { use.state = 'CONSUMED'; changed = true; }
    }
  }
  for (const use of db.powerBoosterUses) {
    if (!use.state) { use.state = 'RESERVED'; changed = true; }
    if (!use.reservation_id) {
      use.reservation_id = crypto.createHash('sha256').update(JSON.stringify([use.user_id, use.match_id, use.role, use.applied_at])).digest('hex');
      changed = true;
    }
  }
  return changed;
}

module.exports = { cutoff, reconcile };
