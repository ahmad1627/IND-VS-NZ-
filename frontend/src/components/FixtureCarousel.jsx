import React, { useState, useEffect } from 'react';
import { Calendar, MapPin, Lock, CheckCircle2, PlayCircle, Clock, Trophy, Timer } from 'lucide-react';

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
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  const teamInfo = {
    SA: { flag: '🇿🇦', name: 'South Africa', textClass: 'text-[#34D399]', badgeClass: 'border-[#FFB81C]/40 bg-[#08783E]/25 text-emerald-100' },
    BAN: { flag: '🇧🇩', name: 'Bangladesh', textClass: 'text-[#FB7185]', badgeClass: 'border-[#F42A41]/40 bg-[#006A4E]/25 text-rose-100' },
  };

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
    <section className="fixture-carousel-shell w-full rounded-2xl p-4 sm:p-5 mb-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-amber-400/15 border border-amber-400/30 flex items-center justify-center">
            <Calendar className="w-4 h-4 text-amber-400" />
          </div>
          <h2 className="text-sm font-black uppercase tracking-wider text-slate-100">
            South Africa vs Bangladesh • T20I Fixtures
          </h2>
        </div>
        <span className="text-xs text-slate-400 font-medium">
          Compare all 3 fixtures • Live countdowns &amp; stadium time
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
        {matches.map((match) => {
          const selected = selectedMatch?.id === match.id;
          const completed = match.status === 'COMPLETED';
          const adminOpen = match.selection_override === 'OPEN';
          const open = adminOpen || Boolean(match.is_selectable);
          const locked = match.selection_override === 'LOCKED' || (!adminOpen && Boolean(match.is_locked));
          const countdown = !completed ? formatCountdown(match.match_date, now) : null;
          const a = teamInfo[match.team_a] || { flag: '🏏', name: match.team_a, textClass: 'text-blue-400', badgeClass: 'border-slate-700 bg-slate-900 text-slate-200' };
          const b = teamInfo[match.team_b] || { flag: '🏏', name: match.team_b, textClass: 'text-amber-300', badgeClass: 'border-slate-700 bg-slate-900 text-slate-200' };

          return (
            <button
              type="button"
              aria-pressed={selected}
              key={match.id}
              onClick={() => onSelectMatch(match)}
              className={`fixture-card text-left rounded-2xl p-4 flex flex-col justify-between transition-all ${
                selected ? 'ring-1 ring-amber-400/70' : ''
              }`}
            >
              {/* Top Broadcast Row: Match Tag + Status Pill */}
              <div className="flex justify-between items-center gap-2 mb-3">
                <span className="text-xs font-black text-amber-300 flex items-center gap-1.5 tracking-wide">
                  <Trophy className="w-3.5 h-3.5 text-amber-400" />
                  T20I {match.match_number}
                </span>

                <div className="flex items-center gap-1.5">
                  {completed ? (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-slate-800/90 text-slate-200 border border-slate-600/60">
                      <CheckCircle2 className="w-3 h-3 text-emerald-400" /> Final Result
                    </span>
                  ) : match.status === 'LIVE' ? (
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-black bg-red-500/20 text-red-300 border border-red-500/50">
                      <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse" />
                      ● LIVE {open ? '· OPEN' : '· LOCKED'}
                    </span>
                  ) : open ? (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/15 text-emerald-300 border border-emerald-400/40">
                      <PlayCircle className="w-3 h-3" /> Selection Open
                    </span>
                  ) : match.status === 'MATCH_ENDED' ? (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/15 text-amber-200 border border-amber-400/35">
                      Awaiting Finalization
                    </span>
                  ) : locked ? (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/15 text-amber-300 border border-amber-500/40">
                      <Lock className="w-3 h-3" /> Lineup Locked
                    </span>
                  ) : match.team_selection_disabled ? (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/15 text-amber-300 border border-amber-500/40">
                      Awaiting Qualification
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-slate-800/80 text-slate-300 border border-slate-700">
                      Upcoming
                    </span>
                  )}
                </div>
              </div>

              {/* Countdown Strip */}
              {countdown && (
                <div className="mb-3 flex items-center justify-center">
                  <span className="tabular-nums text-[11px] font-mono font-bold text-amber-300 bg-amber-500/10 border border-amber-400/30 px-2.5 py-0.5 rounded-full inline-flex items-center gap-1.5">
                    <Timer className="w-3 h-3 text-amber-400" />
                    {countdown}
                  </span>
                </div>
              )}

              {/* Team Faceoff */}
              <div className="flex items-center justify-between py-2 gap-2">
                <div className="text-center flex-1 min-w-0">
                  <div className="text-2xl mb-1">{a.flag}</div>
                  <div className={`text-sm font-black truncate ${a.textClass}`}>{a.name}</div>
                  <span className={`inline-block mt-1 text-[10px] font-black px-2 py-0.5 rounded border ${a.badgeClass}`}>
                    {match.team_a}
                  </span>
                </div>

                <div className="flex flex-col items-center px-1 shrink-0">
                  <span className="text-[10px] text-amber-400 font-black px-2 py-0.5 rounded-full bg-amber-400/10 border border-amber-400/30">
                    VS
                  </span>
                  <span className="text-[9px] text-slate-400 font-bold mt-1 tracking-wider">T20I</span>
                </div>

                <div className="text-center flex-1 min-w-0">
                  <div className="text-2xl mb-1">{b.flag}</div>
                  <div className={`text-sm font-black truncate ${b.textClass}`}>{b.name}</div>
                  <span className={`inline-block mt-1 text-[10px] font-black px-2 py-0.5 rounded border ${b.badgeClass}`}>
                    {match.team_b}
                  </span>
                </div>
              </div>

              {/* Footer Venue & Time */}
              <div className="border-t border-white/10 pt-2.5 mt-3 space-y-1 text-[11px] text-slate-300">
                <div className="flex items-center gap-1.5 text-amber-200/90 tabular-nums">
                  <Clock className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                  <span className="truncate">
                    {dateLabel(match.match_date, match.local_timezone)} • {dateLabel(match.match_date, 'Asia/Karachi')}
                  </span>
                </div>
                <div className="flex items-center gap-1.5 text-slate-400">
                  <MapPin className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                  <span className="truncate">{match.venue}</span>
                </div>
              </div>

              {match.winner_team && (
                <div className="mt-2.5 px-2.5 py-1 rounded-lg bg-amber-400/10 border border-amber-400/25 text-[11px] text-amber-300 font-bold truncate">
                  Winner: {match.winner_team} ({match.scorecard_summary || 'Result announced'})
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
