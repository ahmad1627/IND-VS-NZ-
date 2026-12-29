import React, { useState, useEffect, useMemo } from 'react';
import { Clock, Shield, CheckCircle2, Play, Timer, MapPin } from 'lucide-react';
import { pairing, teams } from '../utils/competition';
import { CountryFlag } from './shared/CricketTokens';

const formatMatchDate = (isoString) => {
  try {
    return new Date(isoString).toLocaleDateString('en-US', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  } catch {
    return 'TBD';
  }
};

export default function MatchdayHeader({ match, onCutoffReached, onBuild }) {
  const [timeLeft, setTimeLeft] = useState({ d: 0, h: 0, m: 0, s: 0 });

  useEffect(() => {
    if (!match?.match_date) return undefined;
    let triggered = false;

    const calculate = () => {
      const target = new Date(match.match_date).getTime();
      const diff = Math.max(0, target - Date.now());
      setTimeLeft({
        d: Math.floor(diff / 86400000),
        h: Math.floor((diff / 3600000) % 24),
        m: Math.floor((diff / 60000) % 60),
        s: Math.floor((diff / 1000) % 60),
      });
      if (
        diff === 0 &&
        !triggered &&
        match.selection_override !== 'OPEN' &&
        !match.is_locked &&
        match.status !== 'COMPLETED'
      ) {
        triggered = true;
        onCutoffReached?.();
      }
    };

    calculate();
    const timer = window.setInterval(calculate, 1000);
    return () => window.clearInterval(timer);
  }, [match?.match_date, match?.id, match?.selection_override, match?.is_locked, match?.status, onCutoffReached]);

  const completed = match?.status === 'COMPLETED';
  const disabled = Boolean(match?.team_selection_disabled);
  const locked =
    match?.selection_override === 'LOCKED'
      ? true
      : match?.selection_override === 'OPEN'
        ? false
        : Boolean(match?.is_locked || match?.is_selectable === false);
  const open = Boolean(match && !locked && !disabled && !completed);
  const isPastDate = match?.match_date ? new Date(match.match_date).getTime() <= Date.now() : false;

  const statusInfo = useMemo(() => {
    if (!match) return null;
    if (completed) {
      return {
        label: 'Completed',
        pillClass: 'bg-[#E8AC67] text-[#241305] border-[#E8AC67]',
        icon: CheckCircle2,
      };
    }
    if (disabled) {
      return {
        label: 'Qualification Pending',
        pillClass: 'bg-[#192A30] text-[#A5B4B0] border-[#3E5359]',
        icon: Shield,
      };
    }
    if (locked) {
      return {
        label: 'Lineups Locked',
        pillClass: 'bg-[#F07869]/18 text-[#F5968A] border-[#F07869]/50',
        icon: Shield,
      };
    }
    if (match.selection_override === 'OPEN') {
      return {
        label: 'Selection Open',
        pillClass: 'bg-[#E8AC67] text-[#241305] border-[#E8AC67]',
        icon: Play,
      };
    }
    return {
      label: 'Selection Open',
      pillClass: 'bg-[#C7EF69] text-[#0B1709] border-[#C7EF69]',
      icon: Clock,
    };
  }, [match, completed, disabled, locked]);

  if (!match || !statusInfo) return null;

  const StatusIcon = statusInfo.icon;
  const teamA = match.team_a || 'IND';
  const teamB = match.team_b || 'SL';
  const teamAName = (teams[teamA] || teamA).toUpperCase();
  const teamBName = (teams[teamB] || teamB).toUpperCase();
  const dateLabel = formatMatchDate(match.match_date);

  return (
    <section
      aria-labelledby="matchday-title"
      className="relative mb-4 rounded-2xl border border-[#2A3C40] overflow-hidden bg-[#0E1C22]"
      style={{
        background:
          'linear-gradient(90deg, rgba(23, 62, 130, 0.24) 0%, rgba(14, 28, 34, 0.96) 35%, rgba(14, 28, 34, 0.96) 65%, rgba(23, 70, 162, 0.22) 100%)',
      }}
    >
      <div className="px-4 sm:px-6 py-3.5 sm:py-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3.5">
        {/* Left: Angled Team Matchup Strip */}
        <div className="flex items-center justify-center lg:justify-start gap-2.5 sm:gap-3.5 flex-wrap sm:flex-nowrap min-w-0">
          <div className="inline-flex items-center gap-2.5 px-3.5 sm:px-5 py-2 rounded-lg bg-[#173D8C] border border-[#3B82F6]/60 text-white min-w-0">
            <span className="font-black text-sm sm:text-base tracking-wide whitespace-nowrap">{teamAName}</span>
            <CountryFlag code={teamA} className="w-6 h-4" />
          </div>

          <span className="font-black text-xs sm:text-sm text-[#E8AC67] tracking-widest uppercase shrink-0">
            VS
          </span>

          <div className="inline-flex items-center gap-2.5 px-3.5 sm:px-5 py-2 rounded-lg bg-[#123370] border border-[#F5C542]/55 text-white min-w-0">
            <span className="font-black text-sm sm:text-base tracking-wide whitespace-nowrap">{teamBName}</span>
            <CountryFlag code={teamB} className="w-6 h-4" />
          </div>
        </div>

        {/* Center: Match Title & Venue */}
        <div className="text-center lg:text-left lg:border-l lg:border-[#2A3C40] lg:pl-5 min-w-0 flex-1">
          <h1 id="matchday-title" className="text-sm sm:text-base font-extrabold text-[#F3F4EC] leading-snug truncate">
            {match.title || pairing}
            {match.format && (
              <span className="text-[#A5B4B0] font-semibold"> • Men&apos;s {match.format}</span>
            )}
          </h1>
          <div className="flex flex-wrap items-center justify-center lg:justify-start gap-x-3 gap-y-0.5 text-xs text-[#A5B4B0] mt-0.5">
            {match.venue && (
              <span className="inline-flex items-center gap-1 min-w-0">
                <MapPin className="w-3.5 h-3.5 text-[#C7EF69] shrink-0" />
                <span className="truncate">{match.venue}</span>
              </span>
            )}
            <span className="text-[#788985] tabular-nums hidden sm:inline">• {dateLabel}</span>
          </div>
        </div>

        {/* Right: Status Badge + Live Countdown (only for real future open fixtures) */}
        <div className="flex items-center justify-center lg:justify-end gap-2.5 flex-wrap shrink-0">
          {open && !isPastDate && (
            <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0A1419]/80 border border-[#2A3C40] text-[11px] font-bold text-[#C7EF69] tabular-nums">
              <Timer className="w-3.5 h-3.5 shrink-0" />
              <span>
                {timeLeft.d}d {String(timeLeft.h).padStart(2, '0')}h {String(timeLeft.m).padStart(2, '0')}m {String(timeLeft.s).padStart(2, '0')}s
              </span>
            </div>
          )}

          <span
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border text-[11px] font-extrabold uppercase tracking-wider whitespace-nowrap ${statusInfo.pillClass}`}
          >
            <StatusIcon className="w-3.5 h-3.5 shrink-0" />
            <span>{statusInfo.label}</span>
          </span>

          {open && onBuild && (
            <button
              type="button"
              onClick={onBuild}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#C7EF69] hover:bg-[#B4E454] text-[#0B1709] text-xs font-extrabold whitespace-nowrap transition-colors"
            >
              Build your XI
            </button>
          )}
        </div>
      </div>
    </section>
  );
}