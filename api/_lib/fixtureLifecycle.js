const ended = m => ['MATCH_ENDED', 'COMPLETED'].includes(m.status);

function rotate(db) {
  const current = db.getMatches().find(m => !ended(m));
  for (const m of db.matches) m.is_active = m === current;
  require('./aiManagers').ensureAiManagers(db);
}

function finishCricket(db, m, source) {
  if (ended(m) || !m.is_active) return false;
  m.status = 'MATCH_ENDED';
  m.ended_source = source;
  if (m.selection_override !== 'OPEN') {
    m.is_locked = true;
    m.selection_override = 'LOCKED';
    m.admin_unlocked = false;
  }
  rotate(db);
  return true;
}

function sync(db, feed) {
  if (feed?.state !== 'available') return false;
  let changed = false;
  for (const m of db.getMatches()) {
    if (!m.is_active || ended(m)) continue;
    const candidates = feed.matches.filter(row => m.provider_match_id
      ? row.id === m.provider_match_id
      : row.date === m.match_date.slice(0, 10));
    if (candidates.length !== 1) continue;
    const row = candidates[0];
    if (db.matches.some(other => other.id !== m.id && (other.provider_match_id === row.id ||
        (!m.provider_match_id && other.match_date.slice(0, 10) === row.date)))) continue;
    if (!m.provider_match_id) { m.provider_match_id = row.id; changed = true; }
    if (row.ended) {
      if (finishCricket(db, m, 'provider')) changed = true;
    } else if (row.started && m.status !== 'LIVE') {
      m.status = 'LIVE';
      changed = true;
    }
  }
  return changed;
}

module.exports = { ended, rotate, finishCricket, sync };
