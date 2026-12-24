import React, { useState, useEffect, useRef } from 'react';
import { Bell, BellRing, BellOff, ArrowUpRight, CheckCircle2, Flame, Timer, X, Trophy } from 'lucide-react';
import api from '../api';
import { playFantasySound } from '../utils/fantasyAudio';
import {
  getNotificationSupport,
  registerServiceWorker,
  subscribeDeviceToPush,
  showLocalFantasyNotification
} from '../utils/pushNotifications';

const TWENTY_MIN_MS = 20 * 60 * 1000;

function formatCompactCountdown(ms) {
  const safe = Math.max(0, ms);
  const days = Math.floor(safe / 86400000);
  const hours = Math.floor((safe / 3600000) % 24);
  const mins = Math.floor((safe / 60000) % 60);
  const secs = Math.floor((safe / 1000) % 60);

  if (days > 0) {
    return `${days}d ${String(hours).padStart(2, '0')}h ${String(mins).padStart(2, '0')}m`;
  }
  if (hours > 0) {
    return `${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export default function MatchReminderBanner({ match, user, hasSavedTeam, onBuildTeam }) {
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [permission, setPermission] = useState(() => getNotificationSupport().permission);
  const [subscribing, setSubscribing] = useState(false);
  const [statusFeedback, setStatusFeedback] = useState('');
  const [wowAlert, setWowAlert] = useState(null);
  const [popupDismissedForMatch, setPopupDismissedForMatch] = useState(null);
  const lastCronCheckRef = useRef(0);
  const shownLocalAlertKeyRef = useRef('');
  const shownServerAlertIdRef = useRef('');

  // Keep ticking every second so the countdown is ALWAYS live even when notifications are denied
  useEffect(() => {
    const id = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  // Register Service Worker quietly on mount
  useEffect(() => {
    registerServiceWorker();
    setPermission(getNotificationSupport().permission);
  }, []);

  const targetMs = match?.match_date ? Date.parse(match.match_date) : NaN;
  const hasValidDate = Number.isFinite(targetMs);
  const msRemaining = hasValidDate ? Math.max(0, targetMs - nowMs) : 0;
  const isCompleted = match?.status === 'COMPLETED' || match?.status === 'MATCH_ENDED';
  const isLocked = match?.selection_override === 'LOCKED';
  const in20MinWindow = hasValidDate && !isCompleted && !isLocked && msRemaining > 0 && msRemaining <= TWENTY_MIN_MS;
  const minutesRemaining = Math.max(1, Math.ceil(msRemaining / 60000));

  // Progress ring percentage for the final 20 minutes
  const ringProgress = in20MinWindow ? Math.min(1, Math.max(0, msRemaining / TWENTY_MIN_MS)) : 1;
  const radius = 22;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference * (1 - ringProgress);

  // Sync subscription silently when a logged-in user already granted notification permission
  useEffect(() => {
    if (!user?.email) return;
    if (getNotificationSupport().permission === 'granted') {
      subscribeDeviceToPush(user.email).then((res) => {
        if (res.ok) setPermission('granted');
      }).catch(() => {});
    }
  }, [user?.id, user?.email]);

  // Automatic 20-minute window detection: triggers backend cron (once per match) + WOW in-app banner + local notification
  useEffect(() => {
    if (!match?.id || isCompleted) return;

    const triggerCheck = async () => {
      const now = Date.now();
      // If inside 20-min window, fire the idempotent backend auto-broadcast once every 60s max
      if (in20MinWindow && now - lastCronCheckRef.current > 60000) {
        lastCronCheckRef.current = now;
        api.get('/notifications/cron').catch(() => {});
      }

      // Trigger client-side WOW popup & browser notification once per match when <= 20 mins remain
      const localKey = `fantasy_20m_seen_${match.id}_${user?.id || 'guest'}`;
      if (in20MinWindow && shownLocalAlertKeyRef.current !== localKey) {
        shownLocalAlertKeyRef.current = localKey;
        const alreadyDismissed = sessionStorage.getItem(localKey) === '1';
        if (!alreadyDismissed) {
          const teamName = user?.fantasy_team_name || user?.full_name || 'Fantasy Manager';
          const alertObj = {
            id: localKey,
            title: hasSavedTeam
              ? `Final Check, ${teamName}!`
              : `20 Mins Left — Make Your Team!`,
            body: hasSavedTeam
              ? `Toss window is live for ${match.title}. Review your XI, C (2X), VC (1.5X) & 3X Booster before match start.`
              : `Toss is done! ${teamName}, build your 11-player team for ${match.title} before first ball.`,
            teamName,
            email: user?.email || '',
            hasSavedTeam
          };
          setWowAlert(alertObj);
          playFantasySound('success');

          if (getNotificationSupport().permission === 'granted') {
            showLocalFantasyNotification({
              title: hasSavedTeam ? `⚡ ${minutesRemaining} Mins Left — Final Check!` : `🔥 ${minutesRemaining} Mins Left — Build Your XI!`,
              body: alertObj.body,
              url: `/?tab=builder&match=${match.id}`,
              tag: `match-toss-20m-${match.id}`
            });
          }
        }
      }

      // Poll personalized server alert (including manual admin broadcasts!)
      try {
        const res = await api.get('/notifications/status', {
          params: { match_id: match.id, _t: now }
        });
        const serverAlert = res.data?.latest_alert;
        if (serverAlert?.id && shownServerAlertIdRef.current !== serverAlert.id) {
          const seenKey = `fantasy_srv_alert_${serverAlert.id}`;
          shownServerAlertIdRef.current = serverAlert.id;
          if (!localStorage.getItem(seenKey)) {
            setWowAlert({
              id: serverAlert.id,
              seenKey,
              title: serverAlert.title,
              body: serverAlert.body,
              teamName: serverAlert.fantasy_team_name,
              email: serverAlert.email,
              hasSavedTeam: serverAlert.has_saved_team
            });
            playFantasySound('success');
          }
        }
      } catch {
        // Silent network tolerance
      }
    };

    triggerCheck();
    const poll = setInterval(triggerCheck, 45000);
    return () => clearInterval(poll);
  }, [match?.id, match?.title, isCompleted, in20MinWindow, hasSavedTeam, user?.id, user?.email, user?.fantasy_team_name]);

  if (!match || !hasValidDate || isCompleted) return null;

  const handleEnableAlerts = async () => {
    setSubscribing(true);
    setStatusFeedback('');
    try {
      const res = await subscribeDeviceToPush(user?.email || '');
      if (res.ok) {
        setPermission('granted');
        setStatusFeedback('Mobile alerts enabled! You’ll get the 20-min alert automatically.');
        if (user) {
          api.post('/notifications/test-me', { match_id: match.id }).catch(() => {});
        } else {
          showLocalFantasyNotification({
            title: '✅ Toss Alerts Enabled!',
            body: `You’ll be notified 20 minutes before ${match.title} starts.`,
            url: `/?tab=builder&match=${match.id}`,
            tag: `fantasy-enabled-${match.id}`
          });
        }
      } else {
        setPermission(res.permission || getNotificationSupport().permission);
        setStatusFeedback(res.message || 'Countdown stays active here even without notifications.');
      }
    } finally {
      setSubscribing(false);
    }
  };

  const dismissWowAlert = () => {
    if (wowAlert?.seenKey) {
      try { localStorage.setItem(wowAlert.seenKey, '1'); } catch {}
    }
    if (wowAlert?.id) {
      try { sessionStorage.setItem(wowAlert.id, '1'); } catch {}
    }
    setPopupDismissedForMatch(match.id);
    setWowAlert(null);
  };

  const countdownText = formatCompactCountdown(msRemaining);
  const alertsGranted = permission === 'granted';
  const alertsDenied = permission === 'denied';
  const teamLabel = user?.fantasy_team_name || user?.full_name || null;

  return (
    <>
      {/* Always-visible 20-Minute Post-Toss Countdown Bar (works even if notifications are denied!) */}
      <div
        className={`mb-4 rounded-2xl border p-3.5 sm:p-4 transition-all duration-300 ${
          in20MinWindow
            ? 'bg-gradient-to-r from-[#17120A] via-[#111F24] to-[#0C1D14] border-[#E8AC67]/80 shadow-[0_0_28px_rgba(252,234,119,0.18)]'
            : 'bg-[#111F24] border-[#2A3C40]'
        }`}
        role="region"
        aria-label="Match toss countdown and reminder"
      >
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3.5">
          {/* Left: Animated Ring + Match & Team Status */}
          <div className="flex items-center gap-3 min-w-0">
            <div className="relative w-14 h-14 shrink-0 flex items-center justify-center">
              <svg className="w-14 h-14 -rotate-90" viewBox="0 0 56 56">
                <circle
                  cx="28"
                  cy="28"
                  r={radius}
                  fill="#0A1419"
                  stroke="#2A3C40"
                  strokeWidth="4"
                />
                <circle
                  cx="28"
                  cy="28"
                  r={radius}
                  fill="none"
                  stroke={in20MinWindow ? '#E8AC67' : '#C7EF69'}
                  strokeWidth="4"
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  strokeDashoffset={strokeDashoffset}
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                {in20MinWindow ? (
                  <Flame className="w-5 h-5 text-[#E8AC67] animate-pulse" />
                ) : (
                  <Timer className="w-5 h-5 text-[#C7EF69]" />
                )}
              </div>
            </div>

            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5 mb-0.5">
                {in20MinWindow ? (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-[#E8AC67] text-[#0A1419]">
                    <span className="w-1.5 h-1.5 rounded-full bg-red-600 animate-ping" />
                    Toss Window · 20 Min Alert
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-[#192A30] text-[#C7EF69] border border-[#2A3C40]">
                    Auto Alert at 20m Before Start
                  </span>
                )}

                {user && (
                  <span
                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                      hasSavedTeam
                        ? 'bg-[#C7EF69]/15 text-[#C7EF69] border-[#C7EF69]/40'
                        : 'bg-amber-500/15 text-[#E8AC67] border-[#E8AC67]/40'
                    }`}
                  >
                    {hasSavedTeam ? <CheckCircle2 className="w-3 h-3" /> : <Trophy className="w-3 h-3" />}
                    {hasSavedTeam ? 'Team Saved' : 'Team Pending'}
                  </span>
                )}
              </div>

              <p className="text-sm font-extrabold text-[#F3F4EC] truncate">
                {in20MinWindow
                  ? hasSavedTeam
                    ? `Final check before ${match.team_a} vs ${match.team_b} starts!`
                    : `Hurry! Build your Fantasy XI for ${match.team_a} vs ${match.team_b}`
                  : `${match.team_a} vs ${match.team_b} • ${match.venue}`}
              </p>

              <p className="text-[11px] text-[#A5B4B0] truncate">
                {teamLabel ? (
                  <>
                    <span className="text-[#F3F4EC] font-semibold">{teamLabel}</span>
                    {user?.email ? ` · ${user.email}` : ''}
                    {alertsDenied ? ' · Countdown active (notifications off)' : ''}
                  </>
                ) : alertsDenied ? (
                  'Notifications are turned off — live countdown still tracks the match automatically.'
                ) : (
                  'Sign in & allow alerts for automatic mobile notifications 20 mins before start.'
                )}
              </p>
            </div>
          </div>

          {/* Right: Live Ticking Clock + Actions */}
          <div className="flex flex-wrap items-center justify-between md:justify-end gap-2.5 shrink-0">
            <div
              className={`px-3.5 py-2 rounded-xl border text-center tabular-nums min-w-[104px] ${
                in20MinWindow
                  ? 'bg-[#0A1419] border-[#E8AC67]/60'
                  : 'bg-[#0A1419] border-[#2A3C40]'
              }`}
            >
              <div className="text-[9px] uppercase tracking-widest font-bold text-[#A5B4B0]">
                {msRemaining > 0 ? (in20MinWindow ? 'Starts In' : 'Countdown') : 'Match Live'}
              </div>
              <div
                className={`text-lg sm:text-xl font-black font-mono leading-tight ${
                  in20MinWindow ? 'text-[#E8AC67]' : 'text-[#C7EF69]'
                }`}
              >
                {msRemaining > 0 ? countdownText : 'LIVE'}
              </div>
            </div>

            <div className="flex items-center gap-2">
              {alertsGranted ? (
                <span
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-[11px] font-bold bg-[#C7EF69]/15 text-[#C7EF69] border border-[#C7EF69]/40"
                  title="You will receive automatic mobile notifications 20 minutes before match start"
                >
                  <BellRing className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Alerts On</span>
                </span>
              ) : (
                <button
                  type="button"
                  onClick={handleEnableAlerts}
                  disabled={subscribing}
                  className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-[11px] font-bold border transition-colors ${
                    alertsDenied
                      ? 'bg-[#192A30] text-[#A5B4B0] border-[#2A3C40] hover:text-[#F3F4EC]'
                      : 'bg-[#192A30] text-[#E8AC67] border-[#E8AC67]/45 hover:bg-[#E8AC67]/15'
                  }`}
                >
                  {alertsDenied ? <BellOff className="w-3.5 h-3.5" /> : <Bell className="w-3.5 h-3.5" />}
                  <span>
                    {subscribing
                      ? 'Enabling…'
                      : alertsDenied
                        ? 'Alerts Off'
                        : 'Notify Me'}
                  </span>
                </button>
              )}

              <button
                type="button"
                onClick={onBuildTeam}
                className={`inline-flex items-center gap-1 px-3.5 py-2 rounded-xl text-xs font-black uppercase tracking-wider transition-transform active:scale-95 ${
                  in20MinWindow && !hasSavedTeam
                    ? 'bg-[#E8AC67] text-[#0A1419] shadow-lg'
                    : 'bg-[#C7EF69] text-[#0B1709]'
                }`}
              >
                <span>{hasSavedTeam ? 'View XI' : 'Make Team'}</span>
                <ArrowUpRight className="w-3.5 h-3.5 stroke-[2.5]" />
              </button>
            </div>
          </div>
        </div>

        {statusFeedback && (
          <div className="mt-2.5 px-3 py-1.5 rounded-lg bg-[#0A1419] border border-[#2A3C40] text-[11px] text-[#A5B4B0] flex items-center justify-between gap-2">
            <span>{statusFeedback}</span>
            <button
              type="button"
              onClick={() => setStatusFeedback('')}
              className="text-[#A5B4B0] hover:text-[#F3F4EC] text-xs font-bold"
              aria-label="Close message"
            >
              ×
            </button>
          </div>
        )}
      </div>

      {/* Floating WOW Notification Popup (shows even when browser push is denied!) */}
      {wowAlert && popupDismissedForMatch !== match.id && (
        <div
          className="fixed bottom-20 md:bottom-6 right-3 left-3 sm:left-auto sm:w-[390px] z-50 rounded-2xl bg-[#0A1419] border-2 border-[#E8AC67] shadow-[0_18px_50px_rgba(0,0,0,0.85),0_0_30px_rgba(55,198,115,0.28)] overflow-hidden"
          role="alertdialog"
          aria-live="assertive"
          aria-label="Match toss reminder notification"
        >
          {/* Top Emerald/Gold Accent Strip */}
          <div className="h-1.5 w-full bg-gradient-to-r from-[#C7EF69] via-[#E8AC67] to-[#C7EF69]" />

          <div className="p-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-[#E8AC67] to-[#C7EF69] text-[#0A1419] flex items-center justify-center shrink-0 shadow-md">
                  <Flame className="w-6 h-6 stroke-[2.5] animate-pulse" />
                </div>
                <div className="min-w-0">
                  <span className="inline-flex items-center gap-1 text-[9px] font-black uppercase tracking-widest text-[#E8AC67]">
                    <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-ping" />
                    Fantasy Matchday Alert
                  </span>
                  <h3 className="text-base font-black text-[#F3F4EC] leading-tight truncate">
                    {wowAlert.title}
                  </h3>
                </div>
              </div>
              <button
                type="button"
                onClick={dismissWowAlert}
                className="p-1.5 rounded-lg text-[#A5B4B0] hover:text-[#F3F4EC] hover:bg-[#192A30]"
                aria-label="Dismiss reminder"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="mt-2.5 text-xs text-[#D1D5DB] leading-relaxed">
              {wowAlert.body}
            </p>

            {/* Registered Team & Email Badge + Live Timer */}
            <div className="mt-3 p-2.5 rounded-xl bg-[#111F24] border border-[#2A3C40] flex items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="text-[10px] uppercase tracking-wider font-bold text-[#C7EF69] truncate">
                  {wowAlert.teamName || 'Registered Manager'}
                </div>
                {wowAlert.email && (
                  <div className="text-[10px] text-[#A5B4B0] truncate">{wowAlert.email}</div>
                )}
              </div>
              <div className="text-right tabular-nums shrink-0">
                <div className="text-[9px] uppercase font-bold text-[#A5B4B0]">Time Left</div>
                <div className="text-base font-black font-mono text-[#E8AC67]">
                  {msRemaining > 0 ? countdownText : 'NOW'}
                </div>
              </div>
            </div>

            <div className="mt-3 flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  dismissWowAlert();
                  onBuildTeam?.();
                }}
                className="flex-1 py-2.5 px-4 rounded-xl bg-[#C7EF69] hover:bg-[#2eb365] text-[#0B1709] font-black text-xs uppercase tracking-wider flex items-center justify-center gap-1.5 shadow-lg"
              >
                <span>{wowAlert.hasSavedTeam ? 'Review My Team' : 'Make Team Now'}</span>
                <ArrowUpRight className="w-4 h-4 stroke-[2.5]" />
              </button>
              <button
                type="button"
                onClick={dismissWowAlert}
                className="py-2.5 px-3.5 rounded-xl bg-[#192A30] border border-[#2A3C40] text-[#A5B4B0] hover:text-[#F3F4EC] text-xs font-bold"
              >
                Later
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
