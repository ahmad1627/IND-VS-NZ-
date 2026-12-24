import React, { useState, useEffect } from 'react';
import { Bell, Send, CheckCircle2, Smartphone, Users, Clock, RefreshCw } from 'lucide-react';
import api from '../api';

export default function NotificationAdminCard({ matchId }) {
  const [overview, setOverview] = useState(null);
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [onlyWithoutTeam, setOnlyWithoutTeam] = useState(false);
  const [feedback, setFeedback] = useState(null);

  const loadOverview = async () => {
    setLoading(true);
    try {
      const res = await api.get('/notifications/admin/overview', {
        params: { match_id: matchId || undefined, _t: Date.now() }
      });
      setOverview(res.data);
    } catch (err) {
      setFeedback({ type: 'error', text: err.response?.data?.detail || 'Could not load notification status.' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOverview();
  }, [matchId]);

  const handleBroadcast = async () => {
    setSending(true);
    setFeedback(null);
    try {
      const res = await api.post('/notifications/admin/send', {
        match_id: overview?.match?.match_id || matchId,
        only_without_team: onlyWithoutTeam
      });
      const s = res.data?.summary || {};
      setFeedback({
        type: 'success',
        text: `Alert sent to ${s.recipients_count || 0} registered user(s) • ${s.push_sent_count || 0} mobile push delivered${s.skipped_has_team ? ` (${s.skipped_has_team} already had teams)` : ''}.`
      });
      loadOverview();
    } catch (err) {
      setFeedback({ type: 'error', text: err.response?.data?.detail || 'Failed to send notification.' });
    } finally {
      setSending(false);
    }
  };

  const handleTestMe = async () => {
    setSending(true);
    setFeedback(null);
    try {
      const res = await api.post('/notifications/test-me', {
        match_id: overview?.match?.match_id || matchId
      });
      setFeedback({
        type: 'success',
        text: `Test sent to your device(s): ${res.data?.push_sent || 0}/${res.data?.devices_found || 0} push delivered.`
      });
    } catch (err) {
      setFeedback({ type: 'error', text: err.response?.data?.detail || 'Test failed.' });
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="mb-6 bg-[#111F24] border border-[#2A3C40] rounded-2xl p-4 sm:p-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-[#C7EF69]/15 border border-[#C7EF69]/40 flex items-center justify-center">
            <Bell className="w-4 h-4 text-[#C7EF69]" />
          </div>
          <div>
            <h3 className="text-sm font-black text-[#F3F4EC] uppercase tracking-wider">
              20-Min Post-Toss Notification Center
            </h3>
            <p className="text-[11px] text-[#A5B4B0]">
              Auto-alerts registered fantasy emails &amp; teams 20 mins before match start. Countdown stays visible even if notifications are denied.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={loadOverview}
          disabled={loading}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#192A30] border border-[#2A3C40] text-xs font-bold text-[#A5B4B0] hover:text-[#F3F4EC] self-start sm:self-auto"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 mb-4">
        <div className="bg-[#0A1419] border border-[#2A3C40] rounded-xl p-3">
          <div className="text-[10px] font-bold uppercase text-[#A5B4B0] flex items-center gap-1">
            <Users className="w-3 h-3 text-[#C7EF69]" /> Registered Emails
          </div>
          <div className="text-lg font-black text-[#F3F4EC] tabular-nums mt-0.5">
            {overview?.total_registered_users ?? '—'}
          </div>
        </div>
        <div className="bg-[#0A1419] border border-[#2A3C40] rounded-xl p-3">
          <div className="text-[10px] font-bold uppercase text-[#A5B4B0] flex items-center gap-1">
            <Smartphone className="w-3 h-3 text-[#E8AC67]" /> Push Devices
          </div>
          <div className="text-lg font-black text-[#E8AC67] tabular-nums mt-0.5">
            {overview?.total_push_devices ?? '—'}
          </div>
        </div>
        <div className="bg-[#0A1419] border border-[#2A3C40] rounded-xl p-3">
          <div className="text-[10px] font-bold uppercase text-[#A5B4B0] flex items-center gap-1">
            <Clock className="w-3 h-3 text-amber-400" /> Team Pending
          </div>
          <div className="text-lg font-black text-[#F3F4EC] tabular-nums mt-0.5">
            {overview?.total_without_team ?? '—'}
          </div>
        </div>
        <div className="bg-[#0A1419] border border-[#2A3C40] rounded-xl p-3">
          <div className="text-[10px] font-bold uppercase text-[#A5B4B0] flex items-center gap-1">
            <CheckCircle2 className="w-3 h-3 text-[#C7EF69]" /> Auto-Alert Status
          </div>
          <div className="text-xs font-black text-[#C7EF69] mt-1">
            {overview?.match?.auto_alert_sent
              ? 'Sent Automatically'
              : overview?.match?.in_20_min_window
                ? 'In 20m Window!'
                : 'Armed (20m prior)'}
          </div>
        </div>
      </div>

      {/* Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
        <label className="inline-flex items-center gap-2 text-xs text-[#D1D5DB] cursor-pointer">
          <input
            type="checkbox"
            checked={onlyWithoutTeam}
            onChange={(e) => setOnlyWithoutTeam(e.target.checked)}
            className="rounded border-[#2A3C40] accent-[#C7EF69]"
          />
          <span>Only notify registered users who haven’t submitted a team yet</span>
        </label>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleTestMe}
            disabled={sending}
            className="px-3 py-2 rounded-xl bg-[#192A30] border border-[#2A3C40] text-xs font-bold text-[#F3F4EC] hover:bg-[#2A3C40]"
          >
            Test My Device
          </button>
          <button
            type="button"
            onClick={handleBroadcast}
            disabled={sending || !overview?.match}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#C7EF69] hover:bg-[#2eb365] text-[#0B1709] text-xs font-black uppercase tracking-wider"
          >
            <Send className="w-3.5 h-3.5" />
            {sending ? 'Sending…' : 'Send 20m Alert Now'}
          </button>
        </div>
      </div>

      {feedback && (
        <div
          className={`mb-4 px-3 py-2 rounded-xl text-xs font-bold border ${
            feedback.type === 'success'
              ? 'bg-[#C7EF69]/10 text-[#C7EF69] border-[#C7EF69]/40'
              : 'bg-red-500/10 text-red-300 border-red-500/40'
          }`}
        >
          {feedback.text}
        </div>
      )}

      {/* Registered Users Recipient List */}
      {Array.isArray(overview?.recipients) && overview.recipients.length > 0 && (
        <div className="max-h-48 overflow-y-auto rounded-xl border border-[#2A3C40] bg-[#0A1419]">
          <table className="w-full text-left text-xs">
            <thead className="sticky top-0 bg-[#111F24] border-b border-[#2A3C40] text-[10px] uppercase text-[#A5B4B0]">
              <tr>
                <th className="px-3 py-2 font-bold">Fantasy Team</th>
                <th className="px-3 py-2 font-bold">Registered Email</th>
                <th className="px-3 py-2 font-bold text-center">Team</th>
                <th className="px-3 py-2 font-bold text-center">Push</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#192A30]">
              {overview.recipients.map((r) => (
                <tr key={r.user_id}>
                  <td className="px-3 py-2 font-bold text-[#F3F4EC] truncate max-w-[140px]">
                    {r.fantasy_team_name}
                  </td>
                  <td className="px-3 py-2 text-[#A5B4B0] truncate max-w-[180px]">{r.email}</td>
                  <td className="px-3 py-2 text-center">
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        r.has_saved_team
                          ? 'bg-[#C7EF69]/15 text-[#C7EF69]'
                          : 'bg-[#E8AC67]/15 text-[#E8AC67]'
                      }`}
                    >
                      {r.has_saved_team ? 'Saved' : 'Pending'}
                    </span>
                  </td>
                  <td className="px-3 py-2 text-center">
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        r.push_subscribed
                          ? 'bg-[#C7EF69]/15 text-[#C7EF69]'
                          : 'bg-[#192A30] text-[#A5B4B0]'
                      }`}
                    >
                      {r.push_subscribed ? `${r.device_count} On` : 'In-App'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
