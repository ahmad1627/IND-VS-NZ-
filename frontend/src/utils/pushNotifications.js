import api from '../api';

function urlBase64ToUint8Array(base64String) {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

export function getNotificationSupport() {
  if (typeof window === 'undefined') {
    return { supported: false, pushSupported: false, permission: 'unsupported' };
  }
  const hasNotification = 'Notification' in window;
  const hasSW = 'serviceWorker' in navigator;
  const hasPush = hasSW && 'PushManager' in window;
  return {
    supported: hasNotification,
    pushSupported: hasPush,
    permission: hasNotification ? Notification.permission : 'unsupported'
  };
}

export async function registerServiceWorker() {
  if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return null;
  try {
    const reg = await navigator.serviceWorker.register('/sw.js', { scope: '/' });
    return reg;
  } catch (err) {
    console.debug('Service Worker registration skipped:', err);
    return null;
  }
}

export async function subscribeDeviceToPush(userEmail = '') {
  const support = getNotificationSupport();
  if (!support.supported) {
    return { ok: false, reason: 'unsupported', message: 'Notifications are not supported in this browser.' };
  }

  let permission = Notification.permission;
  if (permission === 'default') {
    try {
      permission = await Notification.requestPermission();
    } catch {
      return { ok: false, reason: 'error', message: 'Could not request notification permission.' };
    }
  }

  if (permission !== 'granted') {
    return {
      ok: false,
      reason: 'denied',
      permission,
      message: 'Notifications blocked — don’t worry, the live 20-minute countdown still stays active on screen!'
    };
  }

  const reg = await registerServiceWorker();
  if (reg && 'pushManager' in reg) {
    try {
      const keyRes = await api.get('/notifications/vapid-public-key');
      const publicKey = keyRes.data?.publicKey;
      if (publicKey) {
        let sub = await reg.pushManager.getSubscription();
        if (!sub) {
          sub = await reg.pushManager.subscribe({
            userVisibleOnly: true,
            applicationServerKey: urlBase64ToUint8Array(publicKey)
          });
        }
        await api.post('/notifications/subscribe', {
          subscription: sub.toJSON(),
          email: userEmail || undefined
        });
        return { ok: true, permission: 'granted', mode: 'web-push' };
      }
    } catch (err) {
      console.debug('Web Push subscribe fallback to browser Notification API:', err);
    }
  }

  return { ok: true, permission: 'granted', mode: 'browser-only' };
}

export async function unsubscribeDeviceFromPush() {
  try {
    if (!('serviceWorker' in navigator)) return { ok: true };
    const reg = await navigator.serviceWorker.getRegistration('/sw.js');
    const sub = await reg?.pushManager?.getSubscription();
    if (sub) {
      await api.post('/notifications/unsubscribe', { endpoint: sub.endpoint }).catch(() => {});
      await sub.unsubscribe();
    }
    return { ok: true };
  } catch {
    return { ok: false };
  }
}

export async function showLocalFantasyNotification({ title, body, url = '/?tab=builder', tag = 'fantasy-20min-alert' }) {
  if (typeof window === 'undefined' || !('Notification' in window)) return false;
  if (Notification.permission !== 'granted') return false;

  const options = {
    body,
    icon: '/icon-192.svg',
    badge: '/icon-192.svg',
    tag,
    renotify: true,
    requireInteraction: true,
    vibrate: [140, 60, 140, 60, 220],
    data: { url },
    actions: [
      { action: 'build', title: 'Build My XI' },
      { action: 'dismiss', title: 'Later' }
    ]
  };

  try {
    const reg = await navigator.serviceWorker?.getRegistration?.('/sw.js');
    if (reg && reg.showNotification) {
      await reg.showNotification(title, options);
      return true;
    }
    // Fallback for desktop browsers without active SW
    const notif = new Notification(title, { body, icon: '/icon-192.svg', tag });
    notif.onclick = () => {
      window.focus();
      notif.close();
    };
    return true;
  } catch (err) {
    console.debug('Local notification skipped:', err);
    return false;
  }
}
