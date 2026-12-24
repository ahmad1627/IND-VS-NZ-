import { teamColors } from '../utils/teamColors';
import React, { useState, useEffect, useMemo } from 'react';
import { X, Trophy, Trash2, Lock, Unlock, RotateCcw, LayoutGrid, List } from 'lucide-react';

const UserTeamPitchModal = ({ isOpen, onClose, teamDetails, loading, isAdmin, onRemoveTeam, onLockTeam }) => {
  const [selectedPlayerForBreakdown, setSelectedPlayerForBreakdown] = useState(null);
  const [viewMode, setViewMode] = useState('pitch'); // 'pitch' | 'list'

  useEffect(() => {
    setSelectedPlayerForBreakdown(null);
    setViewMode('pitch');
  }, [teamDetails?.team_id]);

  const allPlayersSorted = useMemo(() => {
    if (!teamDetails?.categorized_players) return [];
    const { WK = [], BAT = [], AR = [], BOWL = [] } = teamDetails.categorized_players;
    return [...WK, ...BAT, ...AR, ...BOWL].sort(
      (a, b) => (Number(b.effective_points) || 0) - (Number(a.effective_points) || 0)
    );
  }, [teamDetails]);

  if (!isOpen) return null;

  if (loading || !teamDetails) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85">
        <div className="bg-[#111F24] border border-[#2A3C40] rounded-xl p-6 text-center text-[#E8AC67] max-w-xs w-full">
          <div role="status" className="text-sm font-bold">Loading fantasy lineup details...</div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close lineup"
            className="mt-4 px-4 py-2 rounded-lg bg-[#192A30] border border-[#2A3C40] text-xs font-bold text-[#F3F4EC] hover:bg-[#2A3C40] inline-flex items-center gap-1.5"
          >
            <X className="w-4 h-4" /> Close
          </button>
        </div>
      </div>
    );
  }

  const {
    fantasy_team_name,
    full_name,
    total_points,
    rank,
    match,
    categorized_players,
  } = teamDetails;

  const wk = categorized_players?.WK || [];
  const bat = categorized_players?.BAT || [];
  const ar = categorized_players?.AR || [];
  const bowl = categorized_players?.BOWL || [];

  // Resolve against the latest response so an open breakdown follows corrections.
  const selectedPlayer = allPlayersSorted.find((p) => p.id === selectedPlayerForBreakdown?.id);

  const getBadgeMeta = (player) => {
    if (player.is_booster) return { label: `${player.multiplier}×`, long: `${player.multiplier}× Booster`, cls: 'bg-fuchsia-500 text-white border-fuchsia-300' };
    if (player.is_captain) return { label: `${player.multiplier}× C`, long: `${player.multiplier}× Captain`, cls: 'bg-[#E8AC67] text-[#0B1709] border-[#E8AC67]' };
    if (player.is_vice_captain) return { label: `${player.multiplier}× VC`, long: `${player.multiplier}× Vice-captain`, cls: 'bg-[#3B82F6] text-white border-[#60A5FA]' };
    if (player.multiplier === 2) return { label: '2×', long: '2× Power', cls: 'bg-[#E8AC67] text-[#0B1709] border-[#E8AC67]' };
    return null;
  };

  const renderPlayerToken = (player) => {
    const isC = player.is_captain;
    const isVC = player.is_vice_captain;
    const isBooster = player.is_booster;
    const isInspected = selectedPlayer?.id === player.id;
    const badge = getBadgeMeta(player);

    return (
      <button
        type="button"
        key={player.id}
        onClick={() => setSelectedPlayerForBreakdown(isInspected ? null : player)}
        aria-pressed={isInspected}
        className={`lineup-token my-1 cursor-pointer focus-visible:outline-none ${isInspected ? 'z-10' : ''}`}
      >
        <div
          className={`relative w-9 h-9 sm:w-14 sm:h-14 rounded-full flex flex-col items-center justify-center font-bold border-2 transition-transform ${
            teamColors(player.team) +
            (isInspected
              ? ' ring-2 ring-[#C7EF69] scale-105'
              : isBooster
                ? ' ring-2 ring-fuchsia-400'
                : isC
                  ? ' ring-2 ring-[#E8AC67]'
                  : isVC
                    ? ' ring-2 ring-[#3B82F6]'
                    : '')
          }`}
        >
          {badge && (
            <span
              className={`absolute -top-2 left-1/2 -translate-x-1/2 whitespace-nowrap font-extrabold text-[7px] sm:text-[9px] px-1 py-px rounded-full border leading-tight ${badge.cls}`}
            >
              {badge.label}
            </span>
          )}
          <span className="text-[8px] sm:text-[11px] font-black leading-none">{player.role}</span>
          <span className="text-[7px] sm:text-[9px] uppercase leading-none mt-0.5 opacity-90">{player.team}</span>
        </div>
        <div className="token-name mt-1 px-1 py-0.5 rounded bg-[#0A1419]/95 border border-[#2A3C40] text-[9px] sm:text-[11px] font-bold text-[#F3F4EC] text-center truncate">
          {player.name.split(' ').slice(-1)[0]}
        </div>
        <div className="mt-0.5 px-1.5 py-px rounded-full bg-[#0A1419] border border-[#E8AC67]/60 text-[9px] sm:text-[10px] font-extrabold text-[#E8AC67] tabular-nums leading-tight">
          {player.effective_points}
        </div>
      </button>
    );
  };

  const renderBreakdown = () => {
    if (!selectedPlayer) {
      return (
        <div className="py-8 text-center text-xs text-[#A5B4B0]">
          Tap any player to see how their points were scored.
        </div>
      );
    }
    const entries = Object.entries(selectedPlayer.stat_summary?.points_breakdown || {}).filter(
      ([key]) => !key.endsWith('_total') && !key.endsWith('_value') && key !== 'final_base_pts'
    );
    return (
      <div className="space-y-2">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="font-bold text-sm text-[#F3F4EC] truncate">{selectedPlayer.name}</div>
            <div className="text-[11px] text-[#A5B4B0] mt-0.5">
              {selectedPlayer.team} · {selectedPlayer.role} · {selectedPlayer.multiplier}×
              {selectedPlayer.is_captain
                ? ' Captain'
                : selectedPlayer.is_vice_captain
                  ? ' Vice-captain'
                  : selectedPlayer.is_booster
                    ? ' Booster'
                    : ''}
            </div>
          </div>
          <div className="text-sm font-extrabold text-[#E8AC67] shrink-0 tabular-nums">
            {selectedPlayer.effective_points} pts
          </div>
        </div>
        <div className="px-2.5 py-1.5 rounded-lg bg-[#0A1419] border border-[#2A3C40] text-xs text-[#F3F4EC] tabular-nums">
          {selectedPlayer.base_points} base × {selectedPlayer.multiplier} ={' '}
          <strong className="text-[#C7EF69]">{selectedPlayer.effective_points} pts</strong>
        </div>
        <div className="max-h-36 lg:max-h-none overflow-y-auto divide-y divide-[#2A3C40]">
          {entries.length > 0 ? (
            entries.map(([key, value]) => (
              <div key={key} className="flex justify-between gap-3 py-1.5 text-xs">
                <span className="capitalize text-[#A5B4B0]">{key.replaceAll('_', ' ')}</span>
                <strong className="text-[#F3F4EC] tabular-nums">{value} pts</strong>
              </div>
            ))
          ) : (
            <div className="py-2 text-xs text-[#A5B4B0]">No stat breakdown recorded yet.</div>
          )}
        </div>
      </div>
    );
  };

  const renderRole = (label, players) => (
    <div className="relative z-10 w-full">
      <span className="block w-fit mx-auto text-[9px] sm:text-[10px] font-bold tracking-widest text-[#F3F4EC] uppercase bg-[#0A1419]/80 border border-[#2A3C40]/70 px-2 py-0.5 rounded mb-1">
        {label} ({players.length})
      </span>
      <div className="lineup-role">{players.map(renderPlayerToken)}</div>
    </div>
  );

  const renderSquadList = () => (
    <div className="flex-1 bg-[#111F24] border border-[#2A3C40] rounded-xl overflow-hidden">
      <div className="px-3 py-2.5 bg-[#0A1419] border-b border-[#2A3C40] flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-[#A5B4B0]">
        <span>Player ({allPlayersSorted.length})</span>
        <span>Points</span>
      </div>
      <div className="divide-y divide-[#2A3C40]">
        {allPlayersSorted.map((player) => {
          const isInspected = selectedPlayer?.id === player.id;
          const badge = getBadgeMeta(player);
          return (
            <button
              type="button"
              key={player.id}
              onClick={() => setSelectedPlayerForBreakdown(isInspected ? null : player)}
              aria-pressed={isInspected}
              className={`w-full text-left px-3 py-2.5 flex items-center justify-between gap-2.5 transition-colors ${
                isInspected ? 'bg-[#192A30]' : 'hover:bg-[#192A30]/50'
              }`}
            >
              <div className="flex items-center gap-2.5 min-w-0 flex-1">
                <div
                  className={`w-9 h-9 rounded-full shrink-0 border flex flex-col items-center justify-center font-bold text-[9px] ${teamColors(player.team)}`}
                >
                  <span className="leading-none">{player.role}</span>
                  <span className="text-[7px] opacity-85 leading-none mt-0.5">{player.team}</span>
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span className="text-sm font-bold text-[#F3F4EC] truncate">{player.name}</span>
                    {badge && (
                      <span
                        className={`shrink-0 whitespace-nowrap text-[9px] font-extrabold px-1.5 py-px rounded border ${badge.cls}`}
                      >
                        {badge.label}
                      </span>
                    )}
                  </div>
                  <div className="text-[11px] text-[#A5B4B0] tabular-nums mt-0.5">
                    Base {player.base_points ?? 0} × {player.multiplier}
                  </div>
                </div>
              </div>
              <div className="text-right shrink-0 tabular-nums">
                <div className="text-sm font-extrabold text-[#E8AC67]">{player.effective_points}</div>
                <div className="text-[9px] text-[#A5B4B0] uppercase font-bold">pts</div>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4 bg-black/85">
      <div className="bg-[#111F24] border border-[#2A3C40] w-full sm:max-w-4xl h-[100dvh] sm:h-auto sm:max-h-[92vh] sm:rounded-2xl flex flex-col overflow-hidden pb-[env(safe-area-inset-bottom)]">
        {/* Header */}
        <div className="p-3 sm:p-4 border-b border-[#2A3C40] bg-[#0A1419] space-y-2.5 shrink-0">
          <div className="flex items-center justify-between gap-2.5">
            <div className="flex items-center gap-2.5 min-w-0 flex-1">
              <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-full border-2 border-[#E8AC67] overflow-hidden shrink-0 bg-[#111F24] flex items-center justify-center">
                {teamDetails.avatar_url ? (
                  <img src={teamDetails.avatar_url} alt={full_name} className="w-full h-full object-cover" />
                ) : (
                  <span className="text-[#C7EF69] font-bold text-sm">
                    {full_name ? full_name.charAt(0).toUpperCase() : 'U'}
                  </span>
                )}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5 min-w-0">
                  <h2 className="text-sm sm:text-lg font-extrabold text-[#F3F4EC] truncate">{fantasy_team_name}</h2>
                  {rank === 1 && (
                    <span className="shrink-0 px-1.5 py-0.5 rounded bg-[#E8AC67] text-[#0B1709] text-[9px] font-extrabold inline-flex items-center gap-0.5">
                      <Trophy className="w-2.5 h-2.5" /> #1
                    </span>
                  )}
                </div>
                <p className="text-[11px] sm:text-xs text-[#A5B4B0] truncate">
                  {full_name}
                  {match?.title ? ` · ${match.title}` : ''}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <div className="text-right tabular-nums">
                <span className="block text-[9px] uppercase font-bold text-[#A5B4B0] leading-none">Total</span>
                <div className="text-lg sm:text-2xl font-extrabold text-[#E8AC67] leading-tight">
                  {total_points} <span className="text-[10px] text-[#A5B4B0] font-semibold">PTS</span>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close lineup"
                className="p-2 rounded-lg bg-[#192A30] border border-[#2A3C40] text-[#A5B4B0] hover:text-[#F3F4EC] hover:bg-[#2A3C40]"
              >
                <X className="w-4 h-4 sm:w-5 sm:h-5" />
              </button>
            </div>
          </div>

          {/* View Switcher + Optional Admin Controls */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="grid grid-cols-2 bg-[#111F24] border border-[#2A3C40] p-0.5 rounded-lg gap-0.5 w-full sm:w-auto">
              <button
                type="button"
                onClick={() => setViewMode('pitch')}
                className={`min-h-0! px-3 py-1.5 rounded-md text-xs font-bold inline-flex items-center justify-center gap-1.5 ${
                  viewMode === 'pitch'
                    ? 'bg-[#C7EF69] text-[#0B1709]'
                    : 'text-[#A5B4B0] hover:text-[#F3F4EC]'
                }`}
              >
                <LayoutGrid className="w-3.5 h-3.5" /> Pitch View
              </button>
              <button
                type="button"
                onClick={() => setViewMode('list')}
                className={`min-h-0! px-3 py-1.5 rounded-md text-xs font-bold inline-flex items-center justify-center gap-1.5 ${
                  viewMode === 'list'
                    ? 'bg-[#C7EF69] text-[#0B1709]'
                    : 'text-[#A5B4B0] hover:text-[#F3F4EC]'
                }`}
              >
                <List className="w-3.5 h-3.5" /> Scorecard ({allPlayersSorted.length})
              </button>
            </div>

            {isAdmin && (
              <div className="flex items-center gap-1.5 flex-wrap">
                {onLockTeam && (
                  <>
                    <span
                      className={`px-2 py-0.5 rounded-md text-[10px] font-bold uppercase border ${
                        teamDetails.lock_override === 'LOCKED'
                          ? 'bg-red-950/80 border-red-500/60 text-red-200'
                          : teamDetails.lock_override === 'OPEN'
                            ? 'bg-emerald-950/80 border-emerald-500/60 text-emerald-200'
                            : 'bg-[#192A30] border-[#2A3C40] text-[#A5B4B0]'
                      }`}
                    >
                      {teamDetails.lock_override === 'LOCKED'
                        ? 'LOCKED'
                        : teamDetails.lock_override === 'OPEN'
                          ? 'UNLOCKED'
                          : 'DEFAULT'}
                    </span>
                    <button
                      type="button"
                      onClick={() => onLockTeam(teamDetails.team_id, 'LOCKED')}
                      className="min-h-0! px-2 py-1 rounded-md bg-red-950/70 border border-red-500/60 text-red-200 text-[10px] font-bold uppercase inline-flex items-center gap-1"
                    >
                      <Lock className="w-3 h-3" /> Lock
                    </button>
                    <button
                      type="button"
                      onClick={() => onLockTeam(teamDetails.team_id, 'OPEN')}
                      className="min-h-0! px-2 py-1 rounded-md bg-emerald-950/70 border border-emerald-500/60 text-emerald-200 text-[10px] font-bold uppercase inline-flex items-center gap-1"
                    >
                      <Unlock className="w-3 h-3" /> Unlock
                    </button>
                    {teamDetails.lock_override && (
                      <button
                        type="button"
                        onClick={() => onLockTeam(teamDetails.team_id, null)}
                        className="min-h-0! px-2 py-1 rounded-md bg-[#192A30] border border-[#2A3C40] text-[#F3F4EC] text-[10px] font-bold uppercase inline-flex items-center gap-1"
                      >
                        <RotateCcw className="w-3 h-3" /> Reset
                      </button>
                    )}
                  </>
                )}
                <button
                  type="button"
                  onClick={() => onRemoveTeam && onRemoveTeam(teamDetails.team_id, fantasy_team_name, full_name)}
                  className="min-h-0! px-2 py-1 rounded-md bg-red-950/90 border border-red-500/70 text-red-200 text-[10px] font-bold uppercase inline-flex items-center gap-1"
                >
                  <Trash2 className="w-3 h-3" /> Remove
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 min-h-0 overflow-y-auto">
          {selectedPlayer ? (
            <div className="lg:hidden sticky top-0 z-30 border-b border-[#2A3C40] bg-[#111F24] px-3 py-2.5 shadow-md">
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#C7EF69]">
                  Player Points Breakdown
                </span>
                <button
                  type="button"
                  onClick={() => setSelectedPlayerForBreakdown(null)}
                  className="min-h-0! px-2 py-1 rounded-md bg-[#192A30] border border-[#2A3C40] text-[#F3F4EC] text-[10px] font-bold inline-flex items-center gap-1"
                  aria-label="Hide player points"
                >
                  <X className="w-3 h-3" /> Hide
                </button>
              </div>
              {renderBreakdown()}
            </div>
          ) : (
            <div className="lg:hidden px-3 pt-2.5 text-center text-[11px] text-[#A5B4B0]">
              Tap any player to inspect their exact points breakdown
            </div>
          )}

          <div className="p-2.5 sm:p-4 pb-5 flex flex-col lg:flex-row gap-3 sm:gap-4">
            {viewMode === 'pitch' ? (
              <div className="flex-1 rounded-xl cricket-turf-bg border-2 sm:border-4 border-[#2A3C40] px-1.5 py-3 sm:p-5 flex flex-col justify-between gap-2 min-h-[460px] sm:min-h-[520px] relative">
                <div className="absolute inset-2 border-2 border-white/20 rounded-[45%] pointer-events-none" />
                <div className="absolute inset-8 border border-dashed border-white/25 rounded-[45%] pointer-events-none" />
                {renderRole('Wicketkeeper', wk)}
                {renderRole('Batters', bat)}
                {renderRole('All-rounders', ar)}
                {renderRole('Bowlers', bowl)}
              </div>
            ) : (
              renderSquadList()
            )}

            <div className="hidden lg:flex w-80 bg-[#0A1419] border border-[#2A3C40] rounded-xl p-4 flex-col">
              <div className="flex items-center justify-between pb-2 border-b border-[#2A3C40] mb-3">
                <span className="text-xs font-bold uppercase tracking-wider text-[#C7EF69]">Player Points</span>
                <span className="text-[10px] text-[#A5B4B0]">Select a player</span>
              </div>
              {renderBreakdown()}
              <div className="mt-auto pt-3 border-t border-[#2A3C40] text-[11px] text-[#A5B4B0]">
                Custom T20I scoring
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default UserTeamPitchModal;
