import React, { useState, useEffect } from 'react';
import { Calendar, ChevronRight, Lock, CheckCircle2, PlayCircle, Timer } from 'lucide-react';
import { format } from '../utils/competition';

const formatShortDate = (isoString, timezone) => {
  try {
    return new Date(isoString).toLocaleDateString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      timeZone: timezone || 'Asia/Kolkata',
    });
  } catch {
    return 'TBD';
  }
};

const formatCountdown = (isoString, nowMs) => {
  const target = Date.parse(isoString);
  if (!Number.isFinite(target)) return null;
  const diff = Math.max(0, target - nowMs);
  if (diff === 0) return null;
  const days = Math.floor(diff / 86400000);
  const hours = Math.floor((diff / 3600000) % 24);
  const minutes = Math.floor((diff / 60000) % 60);
  const seconds = Math.floor((diff / 1000) % 60);
  return `${days}d ${String(hours).padStart(2, '0')}h ${String(minutes).padStart(2, '0')}m ${String(seconds).padStart(2, '0')}s`;
};

const FixtureCarousel = ({ matches = [], selectedMatch, onSelectMatch }) => {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  if (!matches.length) return null;

  return (
    <section aria-label="Series fixtures" className="w-full mb-5">
      {/* Horizontally scrollable on mobile, crisp 3-col strip on md+ */}
      <div className="flex md:grid md:grid-cols-3 gap-3 overflow-x-auto md:overflow-visible pb-1 md:pb-0 snap-x snap-mandatory">
        {matches.map((match) => {
          const selected = selectedMatch?.id === match.id;
          const completed = match.status === 'COMPLETED';
          const adminOpen = match.selection_override === 'OPEN';
          const open = adminOpen || Boolean(match.is_selectable);
          const locked = match.selection_override === 'LOCKED' || (!adminOpen && Boolean(match.is_locked));
          const countdown = !completed ? formatCountdown(match.match_date, now) : null;
          const shortDate = formatShortDate(match.match_date, match.local_timezone);
          const label = match.title || `${format} ${match.match_number}`;

          return (
            <button
              type="button"
              aria-pressed={selected}
              key={match.id}
              onClick={() => onSelectMatch(match)}
              className="fixture-card text-left px-4 py-3 flex items-center justify-between gap-3 min-w-[270px] max-w-[310px] md:min-w-0 md:max-w-none flex-1 snap-start shrink-0 md:shrink"
            >
              <div className="flex items-start gap-3 min-w-0 flex-1">
                <div
                  className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 border mt-0.5 ${
                    selected
                      ? 'bg-[#C7EF69]/15 border-[#C7EF69]/45 text-[#C7EF69]'
                      : 'bg-[#0A1419] border-[#2A3C40] text-[#A5B4B0]'
                  }`}
                >
                  <Calendar className="w-4 h-4" />
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-[10px] font-extrabold text-[#788985] uppercase tracking-wider shrink-0">
                      {format} {match.match_number}
                    </span>
                    <span className={`text-[13px] font-extrabold truncate tabular-nums ${selected ? 'text-[#F3F4EC]' : 'text-[#F3F4EC]/90'}`}>
                      {label} — {shortDate}
                    </span>
                  </div>

                  {match.venue && (
                    <div className="text-[11px] text-[#A5B4B0] truncate mt-0.5">
                      {match.venue}
                    </div>
                  )}

                  <div className="flex items-center gap-2 mt-1.5 flex-wrap">
                    {completed ? (
                      <span className="inline-flex items-center gap-1 text-[10px] font-bold text-[#E8AC67]">
                        <CheckCircle2 className="w-3 h-3" /> Final
                      </span>
                    ) : match.status === 'LIVE' ? (
                      <span className="inline-flex items-center gap-1 text-[10px] font-bold text-[#F07869]">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#F07869]" />
                        LIVE {open ? '· Open' : '· Locked'}
                      </span>
                    ) : open ? (
                      <span className="inline-flex items-center gap-1 text-[10px] font-bold text-[#C7EF69]">
                        <PlayCircle className="w-3 h-3" /> Open
                      </span>
                    ) : match.status === 'MATCH_ENDED' ? (
                      <span className="inline-flex items-center gap-1 text-[10px] font-bold text-[#E8AC67]">
                        Awaiting Final
                      </span>
                    ) : locked ? (
                      <span className="inline-flex items-center gap-1 text-[10px] font-bold text-[#788985]">
                        <Lock className="w-3 h-3" /> Locked
                      </span>
                    ) : (
                      <span className="text-[10px] font-bold text-[#788985]">Upcoming</span>
                    )}

                    {countdown && (
                      <span className="inline-flex items-center gap-1 text-[10px] font-bold text-[#C7EF69] tabular-nums">
                        <Timer className="w-3 h-3" /> {countdown}
                      </span>
                    )}
                  </div>

                  {match.winner_team && (
                    <div className="text-[10px] font-bold text-[#E8AC67] truncate mt-1">
                      Winner: {match.winner_team}
                    </div>
                  )}
                </div>
              </div>

              <ChevronRight className={`w-4 h-4 shrink-0 ${selected ? 'text-[#C7EF69]' : 'text-[#788985]'}`} />
            </button>
          );
        })}
      </div>
    </section>
  );
};

export default FixtureCarousel;
