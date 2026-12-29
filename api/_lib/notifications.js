const express = require('express');
const db = require('./database');
const { authMiddleware, adminMiddleware, optionalAuthMiddleware } = require('./auth');
const { getVapidKeys, sendWebPush, buildMatchReminderPayload } = require('./webPush');

const router = express.Router();

const TWENTY_MIN_MS = 20 * 60 * 1000;

function isRealUser(u) {
  if (!u || u.is_removed) return false;
  if (u.is_ai) return false;
  const email = String(u.email || '').toLowerCase().trim();
  if (!email) return false;
  if (email.endsWith('@ai.fantasy.local') || email.endsWith('@ind-sl-ai.local') || email.endsWith('.ai')) {
    return false;
  }
  return true;
}

function ensureNotificationStores(database) {
  if (!Array.isArray(database.pushSubscriptions)) database.pushSubscriptions = [];
  if (!Array.isArray(database.notificationInbox)) database.notificationInbox = [];
  if (!database.sentMatchAlerts || typeof database.sentMatchAlerts !== 'object') database.sentMatchAlerts = {};
}

function getNextTargetMatch(database, preferredMatchId = null) {
  const matches = database.getMatches ? database.getMatches() : database.matches || [];
  if (preferredMatchId) {
    const found = matches.find((m) => Number(m.id) === Number(preferredMatchId));
    if (found) return found;
  }
  const active = database.getActiveMatch ? database.getActiveMatch() : matches.find((m) => m.is_active);
  if (active && active.status !== 'COMPLETED') return active;
  return matches.find((m) => m.status !== 'COMPLETED') || matches[0] || null;
}

function getMatchAlertStatus(database, match, nowMs = Date.now()) {
  ensureNotificationStores(database);
  if (!match) return null;
  const targetMs = Date.parse(match.match_date);
  const validDate = Number.isFinite(targetMs);
  const msRemaining = validDate ? Math.max(0, targetMs - nowMs) : 0;
  const minutesRemaining = validDate ? Math.ceil(msRemaining / 60000) : 0;
  const in20MinWindow = validDate && msRemaining > 0 && msRemaining <= TWENTY_MIN_MS && match.status !== 'COMPLETED';
  const sentRecord = database.sentMatchAlerts[String(match.id)] || null;
  return {
    match_id: match.id,
    title: match.title,
    team_a: match.team_a,
    team_b: match.team_b,
    venue: match.venue,
    match_date: match.match_date,
    status: match.status,
    ms_remaining: msRemaining,
    minutes_remaining: minutesRemaining,
    in_20_min_window: in20MinWindow,
    auto_alert_sent: Boolean(sentRecord),
    sent_at: sentRecord?.sent_at || null,
    last_trigger: sentRecord?.trigger || null,
    last_summary: sentRecord?.summary || null
  };
}

async function broadcastMatchReminder(database, match, options = {}) {
  ensureNotificationStores(database);
  const {
    trigger = 'auto-20min',
    onlyWithoutTeam = false,
    customTitle = '',
    customBody = '',
    markAutoSent = false
  } = options;

  const nowMs = Date.now();
  const targetMs = Date.parse(match.match_date);
  const msRemaining = Number.isFinite(targetMs) ? Math.max(0, targetMs - nowMs) : 0;
  const minutesRemaining = Math.max(0, Math.ceil(msRemaining / 60000));
  const vapidKeys = getVapidKeys(database);

  const realUsers = database.users.filter(isRealUser);
  let recipientsCount = 0;
  let skippedHasTeam = 0;
  let pushSentCount = 0;
  let pushFailedCount = 0;
  const expiredEndpoints = new Set();
  const inboxEntries = [];

  const pushPromises = [];

  for (const user of realUsers) {
    const hasSavedTeam = Boolean(database.getFantasyTeam(user.id, match.id));
    if (onlyWithoutTeam && hasSavedTeam) {
      skippedHasTeam += 1;
      continue;
    }

    recipientsCount += 1;
    const payload = buildMatchReminderPayload({
      match,
      user,
      hasSavedTeam,
      minutesRemaining: trigger === 'auto-20min' ? Math.min(20, Math.max(1, minutesRemaining)) : minutesRemaining,
      customTitle,
      customBody
    });

    inboxEntries.push({
      id: `notif-${match.id}-${user.id}-${nowMs}`,
      match_id: match.id,
      user_id: user.id,
      email: user.email,
      fantasy_team_name: user.fantasy_team_name || user.full_name || 'Fantasy XI',
      has_saved_team: hasSavedTeam,
      title: payload.title,
      body: payload.body,
      trigger,
      minutes_remaining: payload.data.minutesRemaining,
      created_at: new Date(nowMs).toISOString()
    });

    const userSubs = database.pushSubscriptions.filter(
      (s) => Number(s.user_id) === Number(user.id) || (s.email && s.email.toLowerCase() === user.email.toLowerCase())
    );

    for (const sub of userSubs) {
      pushPromises.push(
        sendWebPush(sub, payload, vapidKeys).then((result) => {
          if (result.ok) {
            pushSentCount += 1;
          } else {
            pushFailedCount += 1;
            if (result.expired) expiredEndpoints.add(sub.endpoint);
          }
        })
      );
    }
  }

  if (pushPromises.length > 0) {
    await Promise.allSettled(pushPromises);
  }

  if (expiredEndpoints.size > 0) {
    database.pushSubscriptions = database.pushSubscriptions.filter((s) => !expiredEndpoints.has(s.endpoint));
  }

  // Save personalized in-app notifications (visible even when browser notifications are denied)
  if (inboxEntries.length > 0) {
    database.notificationInbox = [...inboxEntries, ...database.notificationInbox].slice(0, 200);
  }

  const summary = {
    match_id: match.id,
    match_title: match.title,
    trigger,
    only_without_team: Boolean(onlyWithoutTeam),
    recipients_count: recipientsCount,
    skipped_has_team: skippedHasTeam,
    push_sent_count: pushSentCount,
    push_failed_count: pushFailedCount,
    expired_removed: expiredEndpoints.size,
    sent_at: new Date(nowMs).toISOString()
  };

  if (markAutoSent) {
    database.sentMatchAlerts[String(match.id)] = {
      sent_at: summary.sent_at,
      trigger,
      summary
    };
  }

  return summary;
}

async function runAuto20MinCheck(database) {
  ensureNotificationStores(database);
  const nowMs = Date.now();
  const matches = database.getMatches ? database.getMatches() : database.matches || [];
  const results = [];

  for (const match of matches) {
    if (match.status === 'COMPLETED' || match.status === 'MATCH_ENDED') continue;
    const status = getMatchAlertStatus(database, match, nowMs);
    if (status?.in_20_min_window && !status.auto_alert_sent) {
      const summary = await broadcastMatchReminder(database, match, {
        trigger: 'auto-20min',
        onlyWithoutTeam: false,
        markAutoSent: true
      });
      results.push(summary);
    }
  }

  return results;
}

// ==========================================
// PUBLIC & USER ENDPOINTS
// ==========================================

router.get('/vapid-public-key', (req, res) => {
  const keys = getVapidKeys(db);
  res.json({ publicKey: keys.publicKey, configured_via: keys.source });
});

router.post('/subscribe', optionalAuthMiddleware, (req, res) => {
  ensureNotificationStores(db);
  const subscription = req.body?.subscription || req.body;
  const endpoint = String(subscription?.endpoint || '').trim();
  const p256dh = String(subscription?.keys?.p256dh || '').trim();
  const auth = String(subscription?.keys?.auth || '').trim();

  if (!endpoint || !p256dh || !auth) {
    return res.status(400).json({ detail: 'Valid Web Push subscription with endpoint and keys is required.' });
  }

  const user = req.user ? db.getUserById(req.user.id) : null;
  const email = user?.email || (typeof req.body?.email === 'string' ? req.body.email.toLowerCase().trim() : '');
  const nowIso = new Date().toISOString();

  const existingIdx = db.pushSubscriptions.findIndex((s) => s.endpoint === endpoint);
  const record = {
    endpoint,
    keys: { p256dh, auth },
    user_id: user?.id || null,
    email: email || '',
    full_name: user?.full_name || null,
    fantasy_team_name: user?.fantasy_team_name || null,
    user_agent: String(req.headers['user-agent'] || '').slice(0, 180),
    updated_at: nowIso,
    created_at: existingIdx >= 0 ? db.pushSubscriptions[existingIdx].created_at || nowIso : nowIso
  };

  if (existingIdx >= 0) {
    db.pushSubscriptions[existingIdx] = record;
  } else {
    db.pushSubscriptions.push(record);
  }

  res.json({
    subscribed: true,
    email: record.email,
    fantasy_team_name: record.fantasy_team_name,
    updated_at: nowIso
  });
});

router.post('/unsubscribe', (req, res) => {
  ensureNotificationStores(db);
  const endpoint = String(req.body?.endpoint || '').trim();
  if (!endpoint) {
    return res.status(400).json({ detail: 'Endpoint is required to unsubscribe.' });
  }
  const before = db.pushSubscriptions.length;
  db.pushSubscriptions = db.pushSubscriptions.filter((s) => s.endpoint !== endpoint);
  res.json({ unsubscribed: true, removed: before - db.pushSubscriptions.length });
});

router.get('/status', optionalAuthMiddleware, (req, res) => {
  ensureNotificationStores(db);
  const match = getNextTargetMatch(db, req.query.match_id);
  const alertStatus = getMatchAlertStatus(db, match);

  let latestUserAlert = null;
  let hasSavedTeam = false;
  let userSubscribed = false;

  if (req.user) {
    const user = db.getUserById(req.user.id);
    if (user) {
      hasSavedTeam = Boolean(match && db.getFantasyTeam(user.id, match.id));
      userSubscribed = db.pushSubscriptions.some(
        (s) => Number(s.user_id) === Number(user.id) || (s.email && s.email.toLowerCase() === user.email.toLowerCase())
      );
      latestUserAlert = db.notificationInbox.find(
        (n) => Number(n.user_id) === Number(user.id) && (!match || Number(n.match_id) === Number(match.id))
      ) || null;
    }
  }

  res.json({
    server_time: new Date().toISOString(),
    match: alertStatus,
    has_saved_team: hasSavedTeam,
    user_subscribed: userSubscribed,
    latest_alert: latestUserAlert
  });
});

router.post('/test-me', authMiddleware, async (req, res) => {
  ensureNotificationStores(db);
  const user = db.getUserById(req.user.id);
  if (!user) return res.status(404).json({ detail: 'User not found.' });

  const match = getNextTargetMatch(db, req.body?.match_id);
  const hasSavedTeam = Boolean(match && db.getFantasyTeam(user.id, match.id));
  const payload = buildMatchReminderPayload({
    match,
    user,
    hasSavedTeam,
    minutesRemaining: 20,
    isTest: true
  });

  const vapidKeys = getVapidKeys(db);
  const userSubs = db.pushSubscriptions.filter(
    (s) => Number(s.user_id) === Number(user.id) || (s.email && s.email.toLowerCase() === user.email.toLowerCase())
  );

  let sent = 0;
  let failed = 0;
  const expired = new Set();

  for (const sub of userSubs) {
    const result = await sendWebPush(sub, payload, vapidKeys);
    if (result.ok) sent += 1;
    else {
      failed += 1;
      if (result.expired) expired.add(sub.endpoint);
    }
  }

  if (expired.size > 0) {
    db.pushSubscriptions = db.pushSubscriptions.filter((s) => !expired.has(s.endpoint));
  }

  res.json({
    ok: true,
    devices_found: userSubs.length,
    push_sent: sent,
    push_failed: failed,
    preview: payload
  });
});

// Idempotent automated check — can be hit by frontend, local Node timer, or external cron (e.g. cron-job.org every 1 min)
router.get('/cron', async (req, res) => {
  const secret = (process.env.CRON_SECRET || '').trim();
  if (secret) {
    const authHeader = String(req.headers.authorization || '');
    const queryKey = String(req.query.key || '');
    if (authHeader !== `Bearer ${secret}` && queryKey !== secret) {
      return res.status(401).json({ detail: 'Unauthorized cron call.' });
    }
  }

  const triggered = await runAuto20MinCheck(db);
  res.json({
    checked_at: new Date().toISOString(),
    triggered_count: triggered.length,
    triggered
  });
});

// ==========================================
// ADMIN NOTIFICATION DASHBOARD ENDPOINTS
// ==========================================

router.get('/admin/overview', adminMiddleware, (req, res) => {
  ensureNotificationStores(db);
  const match = getNextTargetMatch(db, req.query.match_id);
  const alertStatus = getMatchAlertStatus(db, match);
  const realUsers = db.users.filter(isRealUser);

  const recipients = realUsers.map((u) => {
    const devices = db.pushSubscriptions.filter(
      (s) => Number(s.user_id) === Number(u.id) || (s.email && s.email.toLowerCase() === u.email.toLowerCase())
    );
    const hasTeam = Boolean(match && db.getFantasyTeam(u.id, match.id));
    return {
      user_id: u.id,
      email: u.email,
      full_name: u.full_name || 'Cricket Fan',
      fantasy_team_name: u.fantasy_team_name || 'Unnamed XI',
      has_saved_team: hasTeam,
      push_subscribed: devices.length > 0,
      device_count: devices.length
    };
  });

  const vapidKeys = getVapidKeys(db);

  res.json({
    match: alertStatus,
    vapid_source: vapidKeys.source,
    total_registered_users: recipients.length,
    total_subscribed_users: recipients.filter((r) => r.push_subscribed).length,
    total_push_devices: db.pushSubscriptions.length,
    total_without_team: recipients.filter((r) => !r.has_saved_team).length,
    recipients,
    sent_alerts: db.sentMatchAlerts,
    recent_logs: db.notificationInbox.slice(0, 12)
  });
});

router.post('/admin/send', adminMiddleware, async (req, res) => {
  ensureNotificationStores(db);
  const match = getNextTargetMatch(db, req.body?.match_id);
  if (!match) return res.status(404).json({ detail: 'No match found to notify.' });

  const summary = await broadcastMatchReminder(db, match, {
    trigger: 'admin-manual',
    onlyWithoutTeam: Boolean(req.body?.only_without_team),
    customTitle: req.body?.custom_title || '',
    customBody: req.body?.custom_body || '',
    markAutoSent: Boolean(req.body?.mark_auto_sent)
  });

  res.json({
    ok: true,
    summary
  });
});

router.runAuto20MinCheck = runAuto20MinCheck;
module.exports = router;
