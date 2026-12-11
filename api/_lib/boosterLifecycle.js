// Pure cutoff checks; mutation is reconciled inside the persistence transaction.
const crypto = require('crypto');

function cutoff(match, now = Date.now()) {
  if (!match) return null;
  if (match.selection_override === 'OPEN') return null;
  if (match.selection_override === 'LOCKED' || match.is_locked) {
    return { at: match.booster_locked_at || new Date(now).toISOString(), reason: match.booster_lock_reason || 'admin_lock' };
  }
  return null;
}

function reconcile(db, now = Date.now()) {
  let changed = false;
  for (const match of db.matches) {
    if (match.selection_override === 'OPEN') continue;
    let lock = cutoff(match, now);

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
