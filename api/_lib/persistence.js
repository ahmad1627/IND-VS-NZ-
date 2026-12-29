require('./config');
const { Redis } = require('@upstash/redis');
const { randomUUID, createHash } = require('crypto');
const { performance } = require('node:perf_hooks');
const fs = require('fs');
const path = require('path');
const db = require('./database');
const hosted = Boolean(process.env.VERCEL) || process.env.REQUIRE_REDIS === 'true';
const LEGACY_STATE_KEY = process.env.LEGACY_GAME_NAMESPACE || 'fantasy-cricket:tri-series:2026';
const DEFAULT_STATE_KEY = 'fantasy-cricket:ind-sl-t20i:2026';
// Never write the new competition over the old default Pakistan-series key.
const configuredStateKey = process.env.GAME_NAMESPACE;
const STATE_KEY = (!configuredStateKey || configuredStateKey === LEGACY_STATE_KEY) ? DEFAULT_STATE_KEY : configuredStateKey;
const url = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL || process.env.REDIS_REST_URL;
const token = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN || process.env.REDIS_REST_TOKEN;
const hasRedis = Boolean(url && token);
const redis = hasRedis ? new Redis({ url, token, automaticDeserialization: false }) : null;
const localPath = path.resolve(process.env.LOCAL_DATA_FILE || path.join(__dirname, '../data/ind-nz-odi.json'));
const legacyLocalPath = path.resolve(process.env.LEGACY_LOCAL_DATA_FILE || path.join(__dirname, '../data/game.json'));
const COMPETITION_ID = require('./competition.json').id;

function freshStateFromLegacy(legacy) {
  db.restore(legacy);
  return db.snapshot();
}
const memoryOnly = process.env.NODE_ENV === 'test' && !process.env.LOCAL_DATA_FILE;
const READ_CACHE_TTL_MS = process.env.NODE_ENV === 'test' ? 0 : 1500;

// Acquire the same lease and read its protected snapshot in one atomic round trip.
const ACQUIRE = "if redis.call('SET',KEYS[2],ARGV[1],'NX','PX',ARGV[2]) then return {1,redis.call('GET',KEYS[1]) or ''} end return {0,''}";
const RELEASE = "if redis.call('GET',KEYS[1]) == ARGV[1] then return redis.call('DEL',KEYS[1]) end return 0";
const COMMIT = "if redis.call('GET',KEYS[2]) ~= ARGV[3] then return 0 end if (redis.call('GET',KEYS[1]) or '') ~= ARGV[1] then return 0 end redis.call('SET',KEYS[1],ARGV[2]); return 1";

function missingConfiguration() {
  const missing = ['JWT_SECRET', 'ADMIN_EMAIL', 'ADMIN_PASSWORD'].filter(k => !process.env[k]);
  if (!hasRedis) missing.push('UPSTASH_REDIS_REST_URL', 'UPSTASH_REDIS_REST_TOKEN');
  if (process.env.JWT_SECRET && process.env.JWT_SECRET.length < 32) missing.push('JWT_SECRET (minimum 32 characters)');
  if (process.env.ADMIN_PASSWORD && process.env.ADMIN_PASSWORD.length < 10) missing.push('ADMIN_PASSWORD (minimum 10 characters)');
  return missing;
}
const pause = ms => new Promise(r => setTimeout(r, ms));

// In-memory read cache + single-flight coalescing so concurrent reads never contend or hammer Redis.
// stateRevision is a content hash of the committed snapshot so ETags match across all serverless instances.
let stateRevision = 'init';
let redisReadCache = null; // { raw, parsed, rev, at }
let inflightRedisRead = null;
let localReadCache = null; // { mtimeMs, parsed, rev }

function computeStateRevision(raw) {
  const str = typeof raw === 'string' ? raw : JSON.stringify(raw);
  return createHash('sha1').update(str).digest('hex').slice(0, 16);
}

function invalidateReadCache() {
  redisReadCache = null;
  localReadCache = null;
}

function updateRedisReadCache(raw, parsed) {
  const rev = computeStateRevision(raw);
  stateRevision = rev;
  if (READ_CACHE_TTL_MS > 0) {
    redisReadCache = { raw, parsed, rev, at: Date.now() };
  } else {
    redisReadCache = null;
  }
  return rev;
}

async function fetchRedisSnapshotCoalesced({ bypassCache = false } = {}) {
  if (!bypassCache && redisReadCache && (Date.now() - redisReadCache.at) < READ_CACHE_TTL_MS) {
    return redisReadCache;
  }
  if (!bypassCache && inflightRedisRead) return inflightRedisRead;

  const reader = (async () => {
    let raw = await redis.get(STATE_KEY);
    if (raw == null) {
      const legacyRaw = await redis.get(LEGACY_STATE_KEY);
      const legacy = legacyRaw == null ? null : (typeof legacyRaw === 'string' ? JSON.parse(legacyRaw) : legacyRaw);
      const initial = JSON.stringify(legacy ? freshStateFromLegacy(legacy) : db.snapshot());
      await redis.set(STATE_KEY, initial, { nx: true });
      raw = await redis.get(STATE_KEY);
    }
    const parsed = typeof raw === 'string' ? JSON.parse(raw) : raw;
    const rev = computeStateRevision(raw);
    stateRevision = rev;
    const entry = { raw, parsed, rev, at: Date.now() };
    if (READ_CACHE_TTL_MS > 0) redisReadCache = entry;
    return entry;
  })();

  if (bypassCache) return reader;

  inflightRedisRead = reader;
  try {
    return await inflightRedisRead;
  } finally {
    inflightRedisRead = null;
  }
}

// Serialized write queue for mutations (and rare read-triggered lifecycle commits).
let queue = Promise.resolve();

function runTransactional(req, res, next) {
  const queuedAt = performance.now();
  const timing = {};
  res.set('Cache-Control', 'private, no-store');
  const previous = queue;
  let done;
  queue = new Promise(resolve => { done = resolve; });
  previous.then(async () => {
    timing.queue = performance.now() - queuedAt;
    const storageStarted = performance.now();
    let handlerStarted;
    let lock = null, original = null, before = null, migrating = false;
    const nativeJson = res.json.bind(res);
    const release = async () => { if (lock && redis) { const held = lock; lock = null; await redis.eval(RELEASE, [STATE_KEY + ':lock'], [held]); } };
    let completed = false;
    const finish = async () => { if (completed) return; completed = true; await release().catch(() => {}); done(); };
    res.once('finish', finish);

    try {
      if (redis) {
        {
          lock = randomUUID(); const until = Date.now() + 4000;
          const lockStarted = performance.now();
          let attemptStarted = lockStarted;
          let acquired = await redis.eval(ACQUIRE, [STATE_KEY, STATE_KEY + ':lock'], [lock, 15000]);
          while (Number(acquired[0]) !== 1) {
            if (Date.now() > until) { lock = null; res.set('Retry-After', '2'); res.status(503); return nativeJson({ detail: 'Game is busy. Changes were not saved. Please retry.' }); }
            await pause(50);
            attemptStarted = performance.now();
            acquired = await redis.eval(ACQUIRE, [STATE_KEY, STATE_KEY + ':lock'], [lock, 15000]);
          }
          timing.lock_wait = attemptStarted - lockStarted;
          timing.lease_snapshot = performance.now() - attemptStarted;
          original = acquired[1] || null;
        }
        if (original == null) {
          const legacyRaw = await redis.get(LEGACY_STATE_KEY);
          const legacy = legacyRaw == null ? null : (typeof legacyRaw === 'string' ? JSON.parse(legacyRaw) : legacyRaw);
          const initial = JSON.stringify(legacy ? freshStateFromLegacy(legacy) : db.snapshot());
          await redis.set(STATE_KEY, initial, { nx: true });
          original = await redis.get(STATE_KEY);
        }
        const stored = typeof original === 'string' ? JSON.parse(original) : original;
        migrating = stored.competition_id !== COMPETITION_ID;
        if (migrating) await redis.set(STATE_KEY + ':backup:' + String(stored.competition_id), JSON.stringify(stored), { nx: true });
        db.restore(stored);
      } else if (!memoryOnly) {
        if (fs.existsSync(localPath)) {
          const stored = JSON.parse(fs.readFileSync(localPath, 'utf8'));
          migrating = stored.competition_id !== COMPETITION_ID;
          if (migrating) {
            const backup = localPath + '.before-' + COMPETITION_ID;
            if (!fs.existsSync(backup)) fs.copyFileSync(localPath, backup, fs.constants.COPYFILE_EXCL);
          }
          db.restore(stored);
        } else if (fs.existsSync(legacyLocalPath)) {
          const legacy = JSON.parse(fs.readFileSync(legacyLocalPath, 'utf8'));
          const migrated = JSON.stringify(freshStateFromLegacy(legacy));
          fs.mkdirSync(path.dirname(localPath), { recursive: true });
          fs.writeFileSync(localPath, migrated, { mode: 0o600 });
          db.restore(JSON.parse(migrated));
        }
      }
      timing.storage = performance.now() - storageStarted;
      const snapshotStarted = performance.now();
      before = JSON.stringify(db.snapshot());
      require('./boosterLifecycle').reconcile(db);
      timing.snapshot = performance.now() - snapshotStarted;
      handlerStarted = performance.now();
      let sending = false;
      res.json = body => {
        if (sending) return res; sending = true;
        timing.handler = performance.now() - handlerStarted;
        const serializeStarted = performance.now();
        if (res.statusCode >= 400) {
          db.restore(JSON.parse(before));
          require('./boosterLifecycle').reconcile(db);
        } else {
          require('./boosterLifecycle').reconcile(db);
        }
        const updated = JSON.stringify(db.snapshot());
        const changed = migrating || updated !== before;
        timing.serialize = performance.now() - serializeStarted;
        void (async () => {
          try {
            const commitStarted = performance.now();
            if (changed) {
              if (redis) {
                const result = await redis.eval(COMMIT, [STATE_KEY, STATE_KEY + ':lock'], [typeof original === 'string' ? original : JSON.stringify(original), updated, lock]);
                if (result !== 1) throw Error('Write lease or state changed');
                updateRedisReadCache(updated, db.snapshot());
              } else if (!memoryOnly) {
                fs.mkdirSync(path.dirname(localPath), { recursive: true });
                const temp = localPath + '.tmp'; fs.writeFileSync(temp, updated, { mode: 0o600 }); fs.renameSync(temp, localPath);
                const mtimeMs = fs.statSync(localPath).mtimeMs;
                stateRevision = computeStateRevision(updated);
                localReadCache = { mtimeMs, parsed: db.snapshot(), rev: stateRevision };
              } else {
                stateRevision = computeStateRevision(updated);
              }
            }
            await release().catch(() => {});
            timing.commit_release = performance.now() - commitStarted;
            res.set('Server-Timing', Object.entries(timing).map(([name, ms]) => `${name};dur=${ms.toFixed(2)}`).join(', '));
            nativeJson(body);
          } catch (error) {
            invalidateReadCache();
            db.restore(JSON.parse(before));
            await release().catch(() => {});
            res.status(503); nativeJson({ detail: 'Save could not be confirmed. Reload your team before retrying.' });
          } finally { await finish(); }
        })();
        return res;
      };
      req.stateRevision = stateRevision;
      next();
    } catch (error) {
      if (before) db.restore(JSON.parse(before));
      res.status(503); nativeJson({ detail: 'Game database unavailable. No save was confirmed. Please retry shortly.' });
    } finally {
      if (res.writableEnded) await finish();
    }
  }).catch(() => { done(); if (!res.headersSent) res.status(503).json({ detail: 'Game unavailable. Please retry.' }); });
}

async function runLockFreeRead(req, res, next) {
  const timing = {};
  const storageStarted = performance.now();
  res.set('Cache-Control', 'private, no-store');

  try {
    let migrating = false;
    const reqUrl = req.originalUrl || req.url || '';
    const isAdminRead = reqUrl.includes('/admin/');
    const isFreshPointsRead = reqUrl.includes('/leaderboard') || reqUrl.includes('/teams/my-team');
    const bypassCache = isAdminRead || isFreshPointsRead || Boolean(req.query && ('_t' in req.query || 'fresh' in req.query));
    let currentRev = stateRevision;
    if (redis) {
      const entry = await fetchRedisSnapshotCoalesced({ bypassCache });
      migrating = entry.parsed.competition_id !== COMPETITION_ID;
      if (migrating) {
        return runTransactional(req, res, next);
      }
      currentRev = entry.rev;
      db.restore(entry.parsed);
    } else if (!memoryOnly) {
      if (fs.existsSync(localPath)) {
        const stat = fs.statSync(localPath);
        if (!bypassCache && localReadCache && localReadCache.mtimeMs === stat.mtimeMs) {
          currentRev = localReadCache.rev;
          db.restore(localReadCache.parsed);
        } else {
          const rawLocal = fs.readFileSync(localPath, 'utf8');
          const stored = JSON.parse(rawLocal);
          migrating = stored.competition_id !== COMPETITION_ID;
          if (migrating) return runTransactional(req, res, next);
          currentRev = computeStateRevision(rawLocal);
          stateRevision = currentRev;
          localReadCache = { mtimeMs: stat.mtimeMs, parsed: stored, rev: currentRev };
          db.restore(stored);
        }
      } else if (fs.existsSync(legacyLocalPath)) {
        return runTransactional(req, res, next);
      }
    }

    // If a time-based booster cutoff just triggered and hasn't been persisted yet,
    // upgrade this read to a durable transaction so it commits before confirming.
    if (require('./boosterLifecycle').reconcile(db)) {
      invalidateReadCache();
      return runTransactional(req, res, next);
    }

    timing.storage = performance.now() - storageStarted;
    const handlerStarted = performance.now();
    const nativeJson = res.json.bind(res);
    res.json = body => {
      timing.handler = performance.now() - handlerStarted;
      res.set('Server-Timing', Object.entries(timing).map(([name, ms]) => `${name};dur=${ms.toFixed(2)}`).join(', '));
      return nativeJson(body);
    };
    req.stateRevision = currentRev;
    next();
  } catch (error) {
    res.status(503).json({ detail: 'Game database unavailable. Please retry shortly.' });
  }
}

function persistence(req, res, next) {
  if (req.fantasyPersistenceActive) return next();
  req.fantasyPersistenceActive = true;

  if (hosted && missingConfiguration().length) {
    res.set('Cache-Control', 'private, no-store');
    return res.status(503).json({
      detail: 'Server configuration is incomplete. Administrator must configure credentials and persistent Redis storage.',
      missing_environment_variables: missingConfiguration()
    });
  }

  const isReadMethod = req.method === 'GET' || req.method === 'HEAD';
  if (isReadMethod) {
    return void runLockFreeRead(req, res, next);
  }
  return runTransactional(req, res, next);
}

module.exports = { persistence, missingConfiguration, redis, hasRedis, STATE_KEY, getStateRevision: () => stateRevision };
