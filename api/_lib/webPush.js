const crypto = require('crypto');
const https = require('https');
const http = require('http');

function b64urlEncode(buf) {
  return Buffer.from(buf)
    .toString('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/g, '');
}

function b64urlDecode(str) {
  const padded = String(str || '').replace(/-/g, '+').replace(/_/g, '/');
  const padLen = (4 - (padded.length % 4)) % 4;
  return Buffer.from(padded + '='.repeat(padLen), 'base64');
}

function hkdfExtractAndExpand(salt, ikm, info, length) {
  const prk = crypto.createHmac('sha256', salt).update(ikm).digest();
  const t = [];
  let prev = Buffer.alloc(0);
  let total = 0;
  let counter = 1;
  while (total < length) {
    const h = crypto.createHmac('sha256', prk);
    h.update(prev);
    h.update(info);
    h.update(Buffer.from([counter]));
    prev = h.digest();
    t.push(prev);
    total += prev.length;
    counter += 1;
  }
  return Buffer.concat(t).subarray(0, length);
}

/**
 * Generates or retrieves persistent VAPID P-256 keys.
 * Uses env vars (VAPID_PUBLIC_KEY / VAPID_PRIVATE_KEY) when provided,
 * otherwise persists a generated pair in the database snapshot so push
 * works out of the box with zero extra configuration.
 */
function getVapidKeys(db) {
  const envPublic = (process.env.VAPID_PUBLIC_KEY || '').trim();
  const envPrivate = (process.env.VAPID_PRIVATE_KEY || '').trim();
  const subject = (process.env.VAPID_SUBJECT || 'mailto:admin@ind-sl-fantasy.app').trim();

  if (envPublic && envPrivate) {
    return { publicKey: envPublic, privateKey: envPrivate, subject, source: 'env' };
  }

  if (db?.vapidKeys?.publicKey && db?.vapidKeys?.privateKey) {
    return {
      publicKey: db.vapidKeys.publicKey,
      privateKey: db.vapidKeys.privateKey,
      subject,
      source: 'db'
    };
  }

  const ecdh = crypto.createECDH('prime256v1');
  ecdh.generateKeys();
  const generated = {
    publicKey: b64urlEncode(ecdh.getPublicKey()),
    privateKey: b64urlEncode(ecdh.getPrivateKey()),
    subject,
    source: 'generated'
  };

  if (db) {
    db.vapidKeys = {
      publicKey: generated.publicKey,
      privateKey: generated.privateKey,
      created_at: new Date().toISOString()
    };
  }
  return generated;
}

function createVapidAuthHeader(endpoint, vapidKeys) {
  const url = new URL(endpoint);
  const audience = `${url.protocol}//${url.host}`;
  const exp = Math.floor(Date.now() / 1000) + 12 * 60 * 60;

  const header = b64urlEncode(JSON.stringify({ typ: 'JWT', alg: 'ES256' }));
  const payload = b64urlEncode(JSON.stringify({ aud: audience, exp, sub: vapidKeys.subject }));
  const unsigned = `${header}.${payload}`;

  const rawPriv = b64urlDecode(vapidKeys.privateKey);
  const rawPub = b64urlDecode(vapidKeys.publicKey);
  const x = rawPub.subarray(1, 33);
  const y = rawPub.subarray(33, 65);

  const keyObject = crypto.createPrivateKey({
    key: {
      kty: 'EC',
      crv: 'P-256',
      x: b64urlEncode(x),
      y: b64urlEncode(y),
      d: b64urlEncode(rawPriv)
    },
    format: 'jwk'
  });

  const sig = crypto.sign('sha256', Buffer.from(unsigned), {
    key: keyObject,
    dsaEncoding: 'ieee-p1363'
  });

  const jwt = `${unsigned}.${b64urlEncode(sig)}`;
  return `vapid t=${jwt}, k=${vapidKeys.publicKey}`;
}

/**
 * Encrypts a Web Push payload per RFC 8291 (aes128gcm content encoding).
 */
function encryptWebPushPayload(subscription, payloadBuffer) {
  const clientPublicKey = b64urlDecode(subscription.keys.p256dh);
  const authSecret = b64urlDecode(subscription.keys.auth);

  const localEcdh = crypto.createECDH('prime256v1');
  localEcdh.generateKeys();
  const localPublicKey = localEcdh.getPublicKey();
  const sharedSecret = localEcdh.computeSecret(clientPublicKey);

  const salt = crypto.randomBytes(16);

  const keyInfo = Buffer.concat([
    Buffer.from('WebPush: info\0'),
    clientPublicKey,
    localPublicKey
  ]);
  const ikm = hkdfExtractAndExpand(authSecret, sharedSecret, keyInfo, 32);

  const contentEncryptionKey = hkdfExtractAndExpand(
    salt,
    ikm,
    Buffer.from('Content-Encoding: aes128gcm\0'),
    16
  );
  const nonce = hkdfExtractAndExpand(
    salt,
    ikm,
    Buffer.from('Content-Encoding: nonce\0'),
    12
  );

  // RFC 8188 single-record padding delimiter (0x02)
  const padded = Buffer.concat([payloadBuffer, Buffer.from([0x02])]);
  const cipher = crypto.createCipheriv('aes-128-gcm', contentEncryptionKey, nonce);
  const encrypted = Buffer.concat([cipher.update(padded), cipher.final(), cipher.getAuthTag()]);

  const rs = Buffer.alloc(4);
  rs.writeUInt32BE(4096, 0);
  const idlen = Buffer.from([localPublicKey.length]);

  return Buffer.concat([salt, rs, idlen, localPublicKey, encrypted]);
}

function sendHttpRequest(endpoint, headers, body, timeoutMs = 8000) {
  return new Promise((resolve) => {
    let url;
    try {
      url = new URL(endpoint);
    } catch {
      return resolve({ ok: false, status: 0, error: 'Invalid push endpoint URL' });
    }
    const client = url.protocol === 'http:' ? http : https;
    const req = client.request(
      url,
      {
        method: 'POST',
        headers: {
          ...headers,
          'Content-Length': body.length
        },
        timeout: timeoutMs
      },
      (res) => {
        const chunks = [];
        res.on('data', (c) => chunks.push(c));
        res.on('end', () => {
          const status = res.statusCode || 0;
          const ok = status >= 200 && status < 300;
          const expired = status === 404 || status === 410;
          resolve({
            ok,
            expired,
            status,
            error: ok ? null : Buffer.concat(chunks).toString('utf8').slice(0, 200)
          });
        });
      }
    );
    req.on('timeout', () => {
      req.destroy(new Error('Push request timed out'));
    });
    req.on('error', (err) => {
      resolve({ ok: false, expired: false, status: 0, error: err.message });
    });
    req.write(body);
    req.end();
  });
}

async function sendWebPush(subscription, payloadObj, vapidKeys) {
  if (!subscription?.endpoint || !subscription?.keys?.p256dh || !subscription?.keys?.auth) {
    return { ok: false, expired: true, status: 0, error: 'Invalid subscription keys' };
  }

  try {
    const payloadBuffer = Buffer.from(JSON.stringify(payloadObj), 'utf8');
    const body = encryptWebPushPayload(subscription, payloadBuffer);
    const authorization = createVapidAuthHeader(subscription.endpoint, vapidKeys);

    return await sendHttpRequest(
      subscription.endpoint,
      {
        Authorization: authorization,
        'Content-Type': 'application/octet-stream',
        'Content-Encoding': 'aes128gcm',
        TTL: '1800',
        Urgency: 'high'
      },
      body
    );
  } catch (err) {
    return { ok: false, expired: false, status: 0, error: err.message };
  }
}

function buildMatchReminderPayload({
  match,
  user,
  hasSavedTeam,
  minutesRemaining,
  customTitle,
  customBody,
  isTest = false
}) {
  const mins = Math.max(0, Math.round(Number(minutesRemaining ?? 20)));
  const teamName = user?.fantasy_team_name || user?.full_name || 'Champion';
  const matchShort = match ? `${match.team_a} vs ${match.team_b}` : 'Matchday';
  const matchTitle = match?.title || matchShort;

  const title = customTitle
    ? String(customTitle).trim()
    : isTest
      ? `✅ Alerts Active, ${teamName}!`
      : hasSavedTeam
        ? `⚡ ${mins > 0 ? `${mins} Mins Left` : 'Match Starting'} — Final Check!`
        : `🔥 ${mins > 0 ? `${mins} Mins Left` : 'Toss Done'} — Build Your XI!`;

  const body = customBody
    ? String(customBody).trim()
    : isTest
      ? `Your mobile screen will automatically get a 20-minute post-toss alert for ${matchTitle} (${user?.email || 'Registered Manager'}).`
      : hasSavedTeam
        ? `${teamName}, toss window is live for ${matchTitle}. Review your Playing XI, C (2X), VC (1.5X) & 3X Booster before lock!`
        : `${teamName}, only ${mins > 0 ? `${mins} minutes` : 'moments'} left before ${matchTitle} starts! Tap now to make your fantasy team.`;

  return {
    title,
    body,
    icon: '/icon-192.svg',
    badge: '/icon-192.svg',
    tag: isTest ? `fantasy-test-${Date.now()}` : `match-toss-20m-${match?.id || 0}`,
    renotify: true,
    requireInteraction: true,
    vibrate: [140, 60, 140, 60, 220],
    timestamp: Date.now(),
    data: {
      url: match?.id ? `/?tab=builder&match=${match.id}` : '/',
      matchId: match?.id || null,
      matchTitle,
      teamName,
      email: user?.email || '',
      hasSavedTeam: Boolean(hasSavedTeam),
      minutesRemaining: mins,
      isTest: Boolean(isTest)
    },
    actions: [
      { action: 'build', title: hasSavedTeam ? 'Review My XI' : 'Build My XI' },
      { action: 'dismiss', title: 'Dismiss' }
    ]
  };
}

module.exports = {
  getVapidKeys,
  sendWebPush,
  buildMatchReminderPayload
};
