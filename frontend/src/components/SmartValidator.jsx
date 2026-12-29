import React, { useState, useEffect, useRef } from 'react';
import { CheckCircle2, AlertCircle, ShieldCheck, ChevronDown } from 'lucide-react';
import api from '../api';

export default function SmartValidator({
  match,
  players,
  captainId,
  viceCaptainId,
  boosterId,
  errors,
  locked,
  user,
}) {
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState(false);
  const signature = JSON.stringify([
    match?.id,
    players.map((p) => p.id),
    captainId,
    viceCaptainId,
    boosterId,
    locked,
  ]);
  const current = useRef(signature);
  current.current = signature;

  useEffect(() => {
    setResult(null);
  }, [signature]);

  async function verify() {
    const requested = signature;
    setBusy(true);
    try {
      const r = await api.post('/engagement/validate', {
        match_id: match.id,
        player_ids: players.map((p) => p.id),
        captain_id: captainId,
        vice_captain_id: viceCaptainId,
        booster_id: boosterId || null,
      });
      if (current.current === requested) {
        setResult(
          r.data.valid
            ? 'Server validation passed. Ready to submit while selection stays open.'
            : r.data.errors.join(' ')
        );
      }
    } catch (e) {
      if (current.current === requested) {
        setResult(e.response?.data?.detail || 'Validation failed. Please retry.');
      }
    } finally {
      setBusy(false);
    }
  }

  const isReady = !locked && errors.length === 0 && players.length === 11;

  return (
    <details className="rounded-2xl border border-[#2A3C40] bg-[#111F24] px-4 py-3 text-xs group">
      <summary className="flex items-center justify-between gap-3 font-bold text-[#F3F4EC] list-none select-none">
        <div className="flex items-center gap-2.5 min-w-0">
          {isReady ? (
            <CheckCircle2 className="w-4 h-4 text-[#C7EF69] shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 text-[#E8AC67] shrink-0" />
          )}
          <span className="truncate tabular-nums">
            Team readiness · {players.length}/11 ·{' '}
            <span className={isReady ? 'text-[#C7EF69]' : 'text-[#E8AC67]'}>
              {locked ? 'Locked' : errors.length ? 'Incomplete' : 'Ready for server check'}
            </span>
          </span>
        </div>
        <ChevronDown className="w-4 h-4 text-[#A5B4B0] shrink-0 transition-transform group-open:rotate-180" />
      </summary>

      <div className="mt-3 pt-3 border-t border-[#2A3C40] space-y-2.5 text-[#A5B4B0]">
        <p className="font-medium">
          WK 1–4 · BAT 3–6 · AR 1–4 · BOWL 3–6 · Maximum 7 per country
        </p>
        <p className="font-semibold text-[#F3F4EC]">
          Captain: {captainId ? 'Selected' : 'Missing'} · Vice-captain:{' '}
          {viceCaptainId ? 'Selected' : 'Missing'} · 3X Booster:{' '}
          {boosterId ? 'Selected' : 'Optional'}
        </p>

        {errors.length > 0 && (
          <ul className="space-y-1 bg-[#0A1419] border border-[#E8AC67]/35 rounded-xl p-3 text-[#E8AC67]">
            {errors.map((e) => (
              <li key={e} className="flex items-start gap-2">
                <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                <span>{e}</span>
              </li>
            ))}
          </ul>
        )}

        <div className="flex flex-wrap items-center gap-3 pt-1">
          <button
            type="button"
            disabled={busy || !user || !match || locked}
            onClick={verify}
            className="fs-btn fs-btn-outline px-4 py-2 text-xs gap-1.5 min-h-[38px]"
          >
            <ShieldCheck className="w-3.5 h-3.5 text-[#C7EF69]" />
            <span>{busy ? 'Checking…' : 'Check with server'}</span>
          </button>
          {!user && <span className="text-[#788985]">Sign in to verify your draft.</span>}
        </div>

        {result && (
          <p
            role="status"
            className="p-2.5 rounded-lg bg-[#0A1419] border border-[#2A3C40] text-[#C7EF69] font-semibold"
          >
            {result}
          </p>
        )}
      </div>
    </details>
  );
}
