import React, { useState, useEffect, useMemo } from 'react';
import { Clock, Shield, CheckCircle2, Play, Timer, ArrowUpRight, Trophy, MapPin, Calendar } from 'lucide-react';
import { series, pairing } from '../utils/competition';
import { teamBadgeStyle } from '../utils/teamColors';

const formatMatchDate = (isoString) => {
  try {
    return new Date(isoString)
      .toLocaleDateString('en-US', {
        weekday: 'short',
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      })
      .toUpperCase();
  } catch {
    return 'TBD';
  }
};

const formatMatchTime = (isoString) => {
  try {
    return new Date(isoString).toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '--:--';
  }
};

export default function MatchdayHeader({ match, onBuild, onLeaderboard, onCutoffReached }) {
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
        : Boolean(match?.is_locked || !match?.is_selectable);
  const open = Boolean(match && !locked && !disabled && !completed);

  const statusInfo = useMemo(() => {
    if (!match) return null;
    if (completed) {
      return {
        label: 'Completed',
        pillClass: 'fs-pill-copper',
        barClass: 'bg-[#E8AC67]',
        helper:
          match.scorecard_summary ||
          (match.winner_team ? `Won by ${match.winner_team}. Check Leaderboard for final points.` : 'Match finished. Check Leaderboard for final points.'),
        icon: CheckCircle2,
      };
    }
    if (disabled) {
      return {
        label: 'Qualification pending',
        pillClass: 'fs-pill',
        barClass: 'bg-[#3E5359]',
        helper: 'Team selection opens once both final squads are verified.',
        icon: Shield,
      };
    }
    if (locked) {
      return {
        label: 'Lineups locked',
        pillClass: 'fs-pill-urgent',
        barClass: 'bg-[#F07869]',
        helper: 'The lineup deadline has passed or this match is locked. Points update after verified score entry.',
        icon: Shield,
      };
    }
    if (match.selection_override === 'OPEN') {
      return {
        label: 'Reopened by admin',
        pillClass: 'fs-pill-lime',
        barClass: 'bg-[#C7EF69]',
        helper: 'Selection is temporarily reopened. Pick 11 players, C (2×), VC (1.5×), and optional 3× Booster.',
        icon: Play,
      };
    }
    return {
      label: 'Selection open',
      pillClass: 'fs-pill-lime',
      barClass: 'bg-[#C7EF69]',
      helper: 'Pick 11 eligible players, Captain (2×), Vice-Captain (1.5×), and optional one-time 3× Booster.',
      icon: Clock,
    };
  }, [match, completed, disabled, locked]);

  if (!match || !statusInfo) return null;

  const StatusIcon = statusInfo.icon;
  const teamA = match.team_a || '';
  const teamB = match.team_b || '';
  const teamAColor = teamBadgeStyle[teamA]?.primary || '#2563EB';
  const teamBColor = teamBadgeStyle[teamB]?.primary || '#F5C542';
  const dateLabel = formatMatchDate(match.match_date);
  const timeLabel = formatMatchTime(match.match_date);
  const countdownUnits = [
    { key: 'd', value: timeLeft.d, label: 'Days' },
    { key: 'h', value: timeLeft.h, label: 'Hrs' },
    { key: 'm', value: timeLeft.m, label: 'Min' },
    { key: 's', value: timeLeft.s, label: 'Sec' },
  ];

  return (
    <section
      aria-labelledby="matchday-title"
      className="fs-panel mb-5 relative overflow-hidden"
    >
      {/* Subtle matchday state bar */}
      <div className={`h-1 w-full ${statusInfo.barClass}`} />

      {/* Subtle directional ambient tint for hero editorial depth */}
      <div
        className="pointer-events-none absolute inset-0 opacity-20"
        style={{
          background: `radial-gradient(circle at 88% 18%, ${open ? 'rgba(199,239,105,0.18)' : 'rgba(232,172,103,0.16)'}, transparent 48%)`,
        }}
      />

      <div className="relative p-4 sm:p-6 lg:p-7">
        {/* Top metadata row: series label + state pill */}
        <div className="flex flex-wrap items-center justify-between gap-2.5 mb-4">
          <div className="flex items-center gap-2 min-w-0">
            <span className="w-1.5 h-1.5 rounded-full bg-[#C7EF69] shrink-0" />
            <span className="fs-label truncate">{series || pairing}</span>
            {match.format && (
              <span className="text-[10px] font-bold text-[#788985] uppercase tracking-wider hidden sm:inline">
                • {match.format}
              </span>
            )}
          </div>
          <span className={`fs-pill ${statusInfo.pillClass} uppercase tracking-wider text-[10px]`}>
            <StatusIcon className="w-3 h-3 shrink-0" />
            <span>{statusInfo.label}</span>
          </span>
        </div>

        {/* Main editorial grid: Fixture left, Countdown / Status right */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-6 items-end">
          <div className="lg:col-span-8 min-w-0 space-y-2.5">
            <h1
              id="matchday-title"
              className="text-2xl sm:text-3xl lg:text-4xl font-black tracking-tight text-[#F3F4EC] leading-[1.08] flex flex-wrap items-center gap-x-3 gap-y-1"
            >
              <span className="inline-flex items-center gap-2.5">
                <span
                  className="w-2.5 h-2.5 rounded-full shrink-0"
                  style={{ backgroundColor: teamAColor }}
                  aria-hidden="true"
                />
                <span>{teamA}</span>
              </span>
              <span className="text-lg sm:text-xl font-bold text-[#788985] uppercase tracking-widest">
                vs
              </span>
              <span className="inline-flex items-center gap-2.5">
                <span
                  className="w-2.5 h-2.5 rounded-full shrink-0"
                  style={{ backgroundColor: teamBColor }}
                  aria-hidden="true"
                />
                <span>{teamB}</span>
              </span>
            </h1>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-[#A5B4B0]">
              <span className="font-semibold text-[#F3F4EC]">{match.title || pairing}</span>
              <span className="inline-flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-[#788985] shrink-0" />
                <span className="tabular-nums">{dateLabel} • {timeLabel}</span>
              </span>
              {match.venue && (
                <span className="inline-flex items-center gap-1.5 min-w-0">
                  <MapPin className="w-3.5 h-3.5 text-[#788985] shrink-0" />
                  <span className="truncate">{match.venue}</span>
                </span>
              )}
            </div>

            <p className="text-xs sm:text-[13px] text-[#A5B4B0] leading-relaxed max-w-2xl">
              {statusInfo.helper}
            </p>
          </div>

          {/* Right column: Countdown or concise status card */}
          <div className="lg:col-span-4 flex flex-col items-stretch sm:items-start lg:items-end gap-3">
            {open ? (
              <div className="bg-[#0A1419]/80 border border-[#2A3C40] rounded-xl px-3.5 py-2.5 w-full sm:w-auto">
                <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-[#A5B4B0] mb-1.5">
                  <Timer className="w-3 h-3 text-[#C7EF69]" />
                  <span>{match.selection_override === 'OPEN' ? 'Scheduled start' : 'Closes in'}</span>
                </div>
                <div className="grid grid-cols-4 gap-2 sm:gap-3 tabular-nums">
                  {countdownUnits.map((unit) => (
                    <div key={unit.key} className="text-center">
                      <div className="text-lg sm:text-xl font-black text-[#F3F4EC] leading-none">
                        {String(unit.value).padStart(2, '0')}
                      </div>
                      <div className="text-[9px] font-bold uppercase tracking-wider text-[#788985] mt-1">
                        {unit.label}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="bg-[#0A1419]/80 border border-[#2A3C40] rounded-xl px-4 py-3 w-full sm:w-auto">
                <div className="text-[10px] font-bold uppercase tracking-wider text-[#788985]">
                  Match Status
                </div>
                <div className={`text-sm font-extrabold mt-0.5 ${completed ? 'text-[#E8AC67]' : locked ? 'text-[#F07869]' : 'text-[#A5B4B0]'}`}>
                  {completed ? 'Finished & Finalized' : locked ? 'Awaiting Score Entry' : 'Squad Verification Pending'}
                </div>
              </div>
            )}

            {/* Single clear primary CTA + optional secondary */}
            <div className="flex flex-wrap items-center gap-2.5 w-full sm:w-auto lg:justify-end">
              {open && onBuild ? (
                <>
                  <button
                    type="button"
                    onClick={onBuild}
                    className="fs-btn fs-btn-primary px-5 py-2.5 gap-2 flex-1 sm:flex-none"
                  >
                    <span>Build your XI</span>
                    <ArrowUpRight className="w-4 h-4 stroke-[2.5]" />
                  </button>
                  {onLeaderboard && (
                    <button
                      type="button"
                      onClick={onLeaderboard}
                      className="fs-btn fs-btn-outline px-4 py-2.5 gap-1.5"
                    >
                      <Trophy className="w-3.5 h-3.5" />
                      <span>Leaderboard</span>
                    </button>
                  )}
                </>
              ) : (
                onLeaderboard && (
                  <button
                    type="button"
                    onClick={onLeaderboard}
                    className="fs-btn fs-btn-primary px-5 py-2.5 gap-2 flex-1 sm:flex-none"
                  >
                    <Trophy className="w-4 h-4" />
                    <span>View Leaderboard</span>
                  </button>
                )
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}