import React, { useEffect, useState } from 'react';
import { Activity, Clock, AlertCircle } from 'lucide-react';
import api from '../api';

export default function LiveScores({ match }) {
  const [feed, setFeed] = useState(null);

  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    const load = async () => {
      if (document.hidden) return;
      try {
        const result = await api.get('/live-scores', { signal: controller.signal });
        if (active) setFeed(result.data);
      } catch {
        if (active) {
          setFeed((previous) =>
            previous ? { ...previous, state: 'stale' } : { state: 'unavailable', matches: [] }
          );
        }
      }
    };
    load();
    const timer = window.setInterval(load, 15 * 60 * 1000);
    document.addEventListener('visibilitychange', load);
    return () => {
      active = false;
      controller.abort();
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', load);
    };
  }, []);

  if (!feed || feed.state === 'disabled') return null;

  const date = match?.match_date?.slice(0, 10);
  const candidates = (feed.matches || []).filter((item) =>
    match?.provider_match_id ? item.id === match.provider_match_id : item.date === date
  );
  const current = candidates.length === 1 ? candidates[0] : null;
  const isStale = feed.state === 'stale';
  const isUnavailable = feed.state === 'unavailable';

  return (
    <section
      aria-label="Match scores"
      className="fs-panel mb-4 p-3.5 sm:p-4 text-xs sm:text-sm"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Activity className="w-4 h-4 text-[#E8AC67] shrink-0" />
          <strong className="text-[#F3F4EC] font-extrabold">
            Match scores
          </strong>
          <span className="text-[11px] text-[#788985]">CricketData.org</span>
        </div>

        <span
          className={`fs-pill text-[10px] ${
            isStale || isUnavailable ? 'fs-pill-urgent' : 'fs-pill'
          }`}
        >
          {isStale ? (
            <>
              <AlertCircle className="w-3 h-3" />
              Last known scores
            </>
          ) : isUnavailable ? (
            <>
              <AlertCircle className="w-3 h-3" />
              Unavailable
            </>
          ) : (
            <>
              <Clock className="w-3 h-3" />
              15-min refresh
            </>
          )}
        </span>
      </div>

      {current ? (
        <div className="mt-2.5 space-y-1.5">
          <p className="text-[#A5B4B0] font-medium">{current.status}</p>
          <div className="flex flex-wrap gap-3">
            {current.scores.map((s, i) => (
              <div
                key={i}
                className="px-3 py-1.5 rounded-lg bg-[#192A30] border border-[#2A3C40] text-xs tabular-nums"
              >
                <span className="text-[#A5B4B0]">{s.innings}: </span>
                <strong className="text-[#F3F4EC] font-extrabold">
                  {s.runs}/{s.wickets}
                </strong>
                <span className="text-[#788985]"> ({s.overs} ov)</span>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <p className="mt-2 text-xs text-[#A5B4B0]">
          {isUnavailable || isStale
            ? 'Score service temporarily unavailable. Team selection remains available under the usual match rules.'
            : 'No provider score available for this fixture yet. Team selection remains available under the usual match rules.'}
        </p>
      )}

      {feed.updated_at && (
        <p className="mt-2 text-[11px] text-[#788985] tabular-nums">
          Updated {new Date(feed.updated_at).toLocaleString()} · Fantasy points are verified separately by the administrator.
        </p>
      )}
    </section>
  );
}
