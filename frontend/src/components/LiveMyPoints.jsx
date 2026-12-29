import React, { useEffect, useState } from 'react';
import { Activity, AlertCircle } from 'lucide-react';
import api from '../api';

// Only reads the saved team. Never overwrites an in-progress selection draft.
export default function LiveMyPoints({ matchId, revision, updatedAt, savedSignature, boosterId, userId }) {
  const [team, setTeam] = useState(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    let busy = false;
    const refresh = () => {
      if (!active || busy || document.hidden) return;
      busy = true;
      api
        .get(`/teams/my-team?match_id=${matchId}`, { signal: controller.signal, params: { _t: Date.now() } })
        .then(({ data }) => {
          if (active) {
            setTeam(data.has_team ? data.team : null);
            setError(false);
          }
        })
        .catch(() => {
          if (active) setError(true);
        })
        .finally(() => {
          busy = false;
        });
    };
    refresh();
    const timer = window.setInterval(refresh, 15000);
    document.addEventListener('visibilitychange', refresh);
    window.addEventListener('fantasy-data-changed', refresh);
    return () => {
      active = false;
      controller.abort();
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', refresh);
      window.removeEventListener('fantasy-data-changed', refresh);
    };
  }, [matchId, revision, savedSignature, boosterId, userId]);

  if (!team && !error) return null;

  return (
    <section
      className="fs-panel p-4 space-y-3 border-[#C7EF69]/40"
      aria-label="Saved XI live fantasy points"
    >
      <div className="flex flex-wrap justify-between items-center gap-3">
        <div>
          <h3 className="text-xs sm:text-sm font-extrabold uppercase tracking-wider text-[#C7EF69] flex items-center gap-1.5">
            <Activity className="w-4 h-4 shrink-0" />
            <span>My XI · Live Fantasy Points</span>
          </h3>
          <p className="text-[11px] text-[#788985] mt-0.5">
            Admin-verified scorecard · Saved team only
          </p>
        </div>
        {team && (
          <strong className="text-2xl font-black text-[#F3F4EC] tabular-nums">
            {team.total_points}{' '}
            <span className="text-xs font-bold text-[#A5B4B0]">pts</span>
          </strong>
        )}
      </div>

      {error && (
        <p role="alert" className="text-[#E8AC67] text-xs font-semibold flex items-center gap-1.5 bg-[#E8AC67]/10 border border-[#E8AC67]/30 rounded-lg px-3 py-2">
          <AlertCircle className="w-3.5 h-3.5 shrink-0" />
          Could not refresh. Displayed points may be out of date.
        </p>
      )}

      {team && (
        <>
          <div className="text-[11px] text-[#A5B4B0] tabular-nums">
            Rank: <strong className="text-[#F3F4EC]">{team.rank ?? '—'}</strong> · Last score save:{' '}
            {updatedAt ? new Date(updatedAt).toLocaleString() : 'Unknown'}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
            {team.players.map((p) => (
              <div
                key={p.id}
                className="flex justify-between items-center gap-2 rounded-lg bg-[#0A1419] border border-[#2A3C40] px-3 py-2 text-xs"
              >
                <span className="text-[#F3F4EC] truncate">
                  {p.name}
                  {p.multiplier !== 1 && (
                    <span className="ml-1.5 text-[10px] font-extrabold text-[#E8AC67] tabular-nums">
                      {p.multiplier}×
                    </span>
                  )}
                </span>
                <strong className="text-[#C7EF69] tabular-nums shrink-0">
                  {p.effective_points} pts
                </strong>
              </div>
            ))}
          </div>
        </>
      )}
    </section>
  );
}
