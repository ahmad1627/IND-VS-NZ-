import React, { useState, useEffect } from 'react';
import { Calendar, MapPin, Lock, CheckCircle2, PlayCircle, Clock, Timer } from 'lucide-react';
import { pairing, format, teams } from '../utils/competition';
import { teamBadgeStyle } from '../utils/teamColors';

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

  const dateLabel = (value, timezone) => {
    try {
      return new Date(value).toLocaleString('en-US', {
        weekday: 'short',
        day: 'numeric',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit',
        timeZone: timezone || 'Asia/Kolkata',
        timeZoneName: 'short',
      });
    } catch {
      return new Date(value).toUTCString();
    }
  };

  return (
    <section
      aria-label="Series fixtures"
      className="fixture-carousel-shell w-full p-3.5 sm:p-5 mb-5"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 mb-3.5">
        <div className="flex items-center gap-2 min-w-0">
          <Calendar className="w-4 h-4 text-[#C7EF69] shrink-0" />
          <h2 className="text-xs sm:text-sm font-extrabold uppercase tracking-wider text-[#F3F4EC] truncate">
            {pairing} • {format} Fixtures
          </h2>
        </div>
        <span className="text-[11px] text-[#788985] font-medium">
          Select a fixture to view squad &amp; points
        </span>
      </div>

      {/* Horizontal scroll on small screens, 3-col grid on md+ */}
      <div className="flex md:grid md:grid-cols-3 gap-3 overflow-x-auto md:overflow-visible pb-1 md:pb-0 snap-x snap-mandatory">
        {matches.map((match) => {
          const selected = selectedMatch?.id === match.id;
          const completed = match.status === 'COMPLETED';
          const adminOpen = match.selection_override === 'OPEN';
          const open = adminOpen || Boolean(match.is_selectable);
          const locked = match.selection_override === 'LOCKED' || (!adminOpen && Boolean(match.is_locked));
          const countdown = !completed ? formatCountdown(match.match_date, now) : null;
          const teamAName = teams[match.team_a] || match.team_a;
          const teamBName = teams[match.team_b] || match.team_b;
          const teamAColor = teamBadgeStyle[match.team_a]?.primary || '#2563EB';
          const teamBColor = teamBadgeStyle[match.team_b]?.primary || '#F5C542';

          return (
            <button
              type="button"
              aria-pressed={selected}
              key={match.id}
              onClick={() => onSelectMatch(match)}
              className="fixture-card text-left p-3.5 sm:p-4 flex flex-col justify-between min-w-[270px] max-w-[310px] md:min-w-0 md:max-w-none flex-1 snap-start shrink-0 md:shrink"
            >
              {/* Match number & status badge */}
              <div className="flex justify-between items-center gap-2 mb-3">
                <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#A5B4B0]">
                  {format} {match.match_number}
                </span>

                {completed ? (
                  <span className="fs-pill fs-pill-copper text-[10px]">
                    <CheckCircle2 className="w-3 h-3" /> Final
                  </span>
                ) : match.status === 'LIVE' ? (
                  <span className="fs-pill fs-pill-urgent text-[10px]">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#F07869]" />
                    LIVE {open ? '· Open' : '· Locked'}
                  </span>
                ) : open ? (
                  <span className="fs-pill fs-pill-lime text-[10px]">
                    <PlayCircle className="w-3 h-3" /> Open
                  </span>
                ) : match.status === 'MATCH_ENDED' ? (
                  <span className="fs-pill fs-pill-copper text-[10px]">
                    Awaiting Final
                  </span>
                ) : locked ? (
                  <span className="fs-pill text-[10px]">
                    <Lock className="w-3 h-3" /> Locked
                  </span>
                ) : match.team_selection_disabled ? (
                  <span className="fs-pill text-[10px]">
                    Pending
                  </span>
                ) : (
                  <span className="fs-pill text-[10px]">
                    Upcoming
                  </span>
                )}
              </div>

              {/* Clean team pairing */}
              <div className="flex items-center justify-between gap-2 py-1.5">
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className="w-7 h-7 rounded-full flex items-center justify-center text-[10px] font-black text-white shrink-0 border border-white/10"
                    style={{ backgroundColor: teamAColor }}
                    aria-hidden="true"
                  >
                    {match.team_a}
                  </span>
                  <div className="min-w-0">
                    <div className="text-sm font-extrabold text-[#F3F4EC] truncate">{teamAName}</div>
                  </div>
                </div>

                <span className="text-[10px] font-bold text-[#788985] uppercase tracking-widest shrink-0">
                  vs
                </span>

                <div className="flex items-center gap-2 min-w-0 justify-end">
                  <div className="min-w-0 text-right">
                    <div className="text-sm font-extrabold text-[#F3F4EC] truncate">{teamBName}</div>
                  </div>
                  <span
                    className="w-7 h-7 rounded-full flex items-center justify-center text-[10px] font-black text-white shrink-0 border border-white/10"
                    style={{ backgroundColor: teamBColor }}
                    aria-hidden="true"
                  >
                    {match.team_b}
                  </span>
                </div>
              </div>

              {/* Countdown */}
              {countdown && (
                <div className="mt-2.5 flex items-center gap-1.5 text-[11px] font-bold tabular-nums text-[#C7EF69]">
                  <Timer className="w-3.5 h-3.5 shrink-0" />
                  <span>{countdown}</span>
                </div>
              )}

              {/* Venue & local time */}
              <div className="border-t border-[#2A3C40] pt-2.5 mt-3 space-y-1 text-[11px] text-[#788985]">
                <div className="flex items-start gap-1.5 text-[#A5B4B0] tabular-nums">
                  <Clock className="w-3.5 h-3.5 text-[#788985] shrink-0 mt-0.5" />
                  <span className="leading-snug">
                    <span className="block">{dateLabel(match.match_date, match.local_timezone)}</span>
                    <span className="block text-[#788985]">{dateLabel(match.match_date, 'Asia/Karachi')}</span>
                  </span>
                </div>
                {match.venue && (
                  <div className="flex items-center gap-1.5 text-[#788985]">
                    <MapPin className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">{match.venue}</span>
                  </div>
                )}
              </div>

              {match.winner_team && (
                <div className="mt-2.5 px-2.5 py-1.5 rounded-lg bg-[#E8AC67]/10 border border-[#E8AC67]/30 text-[11px] text-[#E8AC67] font-bold truncate">
                  Winner: {match.winner_team}
                  {match.scorecard_summary ? ` (${match.scorecard_summary})` : ''}
                </div>
              )}
            </button>
          );
        })}
      </div>
    </section>
  );
};

export default FixtureCarousel;
