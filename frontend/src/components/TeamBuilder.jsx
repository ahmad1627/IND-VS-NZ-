import { teamColors } from '../utils/teamColors';
import React, { useState, useMemo } from 'react';
import { Plus, Check, Search, Eye, Award, Lock, CheckCircle2, ArrowRight } from 'lucide-react';

const getInitials = (name = '') => {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'PL';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
};

const TeamBuilder = ({
  categorizedPlayers,
  allPlayers,
  selectedPlayers,
  onTogglePlayer,
  onOpenMobilePitch,
  teamA,
  teamB,
  isLocked,
  captainId,
  viceCaptainId,
  boosterId,
  powerBoosterRole,
  onOpenRules,
  selectedMatch,
  activeMatch,
  onSelectMatch,
  onSaveTeam,
  onOpenCaptainModal,
}) => {
  const [activeRole, setActiveRole] = useState('WK');
  const [teamFilter, setTeamFilter] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  const { selectedIds, teamACount, teamBCount, roleCounts } = useMemo(() => {
    const ids = new Set();
    let a = 0;
    let b = 0;
    const roles = { WK: 0, BAT: 0, AR: 0, BOWL: 0 };
    for (const p of selectedPlayers || []) {
      ids.add(p.id);
      if (p.team === teamA) a++;
      if (p.team === teamB) b++;
      if (roles[p.role] !== undefined) roles[p.role]++;
    }
    return { selectedIds: ids, teamACount: a, teamBCount: b, roleCounts: roles };
  }, [selectedPlayers, teamA, teamB]);

  const currentRolePlayers = useMemo(() => {
    const list = categorizedPlayers?.[activeRole] || [];
    const q = searchQuery.trim().toLowerCase();
    return list.filter((p) => {
      const matchesTeam = teamFilter === 'ALL' || p.team === teamFilter;
      const matchesSearch = !q || p.name.toLowerCase().includes(q);
      return matchesTeam && matchesSearch;
    });
  }, [categorizedPlayers, activeRole, teamFilter, searchQuery]);

  const formatFutureDate = (isoString) => {
    try {
      const d = new Date(isoString);
      return d.toLocaleDateString('en-US', {
        weekday: 'long',
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      });
    } catch {
      return isoString || 'Scheduled Date';
    }
  };

  // =========================================================================
  // CASE 1: FUTURE FIXTURE LOCKED VIEW
  // =========================================================================
  const isFutureLocked =
    selectedMatch &&
    !selectedMatch.is_active &&
    !selectedMatch.is_selectable &&
    selectedMatch.status !== 'COMPLETED';

  if (selectedMatch?.status === 'MATCH_ENDED' && isLocked) {
    return <p role="status">{selectedMatch.title} · Fantasy points awaiting finalization.</p>;
  }

  if (isFutureLocked && isLocked) {
    return (
      <div className="team-builder-shell flex flex-col rounded-2xl p-6 sm:p-10 text-center space-y-5">
        <div className="w-16 h-16 rounded-2xl bg-amber-400/10 border border-amber-400/50 flex items-center justify-center mx-auto shadow-lg shadow-amber-400/10">
          <Lock className="w-8 h-8 text-amber-400" />
        </div>

        <div>
          <span className="text-[10px] font-black uppercase tracking-wider text-amber-300 bg-amber-500/10 px-3 py-1 rounded-full border border-amber-400/40">
            {`FIXTURE NOT OPEN • ${formatFutureDate(selectedMatch.match_date)}`}
          </span>
          <h2 className="text-xl sm:text-2xl font-black text-white mt-3">
            {selectedMatch.title || `${teamA} vs ${teamB} (Final)`}
          </h2>
          <p className="text-xs text-slate-300 font-semibold mt-1 tabular-nums">
            {selectedMatch.venue} • Scheduled: {formatFutureDate(selectedMatch.match_date)} at{' '}
            {new Date(selectedMatch.match_date).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
          </p>
        </div>

        <div className="bg-[#060D1A]/70 border border-white/10 rounded-xl p-4 max-w-lg mx-auto text-xs text-slate-300 space-y-2">
          <p className="font-semibold text-white">Daily Fantasy Lineup Lock Regulations:</p>
          <p className="text-[11px] text-slate-300 leading-relaxed">
            This fixture has not been activated for entries. Once open, its lineup deadline is the scheduled match start.
          </p>
        </div>

        {activeMatch && (
          <div className="pt-2">
            <button
              onClick={() => onSelectMatch && onSelectMatch(activeMatch)}
              className="btn-broadcast-cta px-5 py-3 rounded-xl font-black text-xs uppercase tracking-wider transition-all flex items-center gap-2 mx-auto"
            >
              <span>Switch to Active Match: {activeMatch.title} (Open for Squad Selection)</span>
              <ArrowRight className="w-4 h-4 stroke-[3]" />
            </button>
          </div>
        )}
      </div>
    );
  }

  // =========================================================================
  // CASE 2: COMPLETED FIXTURE ARCHIVE VIEW
  // =========================================================================
  const isCompleted = selectedMatch && selectedMatch.status === 'COMPLETED';
  if (isCompleted && isLocked) {
    return (
      <div className="team-builder-shell flex flex-col rounded-2xl p-6 sm:p-10 text-center space-y-5">
        <div className="w-16 h-16 rounded-2xl bg-white/[0.04] border border-white/15 flex items-center justify-center mx-auto shadow-lg">
          <CheckCircle2 className="w-8 h-8 text-emerald-400" />
        </div>
        <div>
          <span className="text-[10px] font-black uppercase tracking-wider text-slate-200 bg-white/[0.05] px-3 py-1 rounded-full border border-white/15">
            MATCH COMPLETED • RESULTS FINALIZED
          </span>
          <h2 className="text-xl sm:text-2xl font-black text-white mt-3">
            {selectedMatch.title || `${teamA} vs ${teamB} (Final)`}
          </h2>
          <p className="text-xs text-amber-300 font-bold mt-1">
            {selectedMatch.scorecard_summary || `Won by ${selectedMatch.winner_team}`}
          </p>
        </div>
        <p className="text-xs text-slate-300 max-w-md mx-auto">
          This match has concluded and its daily winner has been crowned. Check the Leaderboard tab to view final player ratings and pitch breakdowns.
        </p>
        {activeMatch && activeMatch.id !== selectedMatch.id && (
          <div className="pt-2">
            <button
              onClick={() => onSelectMatch && onSelectMatch(activeMatch)}
              className="btn-broadcast-cta px-5 py-3 rounded-xl font-black text-xs uppercase tracking-wider transition-all flex items-center gap-2 mx-auto"
            >
              <span>Go to Active Match: {activeMatch.title} (Build Lineup)</span>
              <ArrowRight className="w-4 h-4 stroke-[3]" />
            </button>
          </div>
        )}
      </div>
    );
  }

  // =========================================================================
  // CASE 3: ACTIVE MATCH DAY SQUAD BUILDER
  // =========================================================================
  const roleLimits = {
    WK: { min: 1, max: 4, label: 'Wicketkeeper' },
    BAT: { min: 3, max: 6, label: 'Batter' },
    AR: { min: 1, max: 4, label: 'All-Rounder' },
    BOWL: { min: 3, max: 6, label: 'Bowler' },
  };

  const isSquadComplete = selectedPlayers.length === 11;
  const totalPicked = Math.max(1, teamACount + teamBCount);
  const teamAPct = Math.round((teamACount / 11) * 100);
  const teamBPct = Math.round((teamBCount / 11) * 100);

  return (
    <div className="team-builder-shell flex flex-col rounded-2xl p-4 sm:p-5">
      {/* Locked Match Notice Banner */}
      {isLocked && (
        <div className="mb-4 p-3.5 rounded-xl bg-amber-950/70 border border-amber-400/60 text-xs text-amber-200 flex items-start gap-3 shadow-lg">
          <div className="w-8 h-8 rounded-lg bg-amber-400 text-[#09111E] flex items-center justify-center font-bold shrink-0 mt-0.5">
            <Lock className="w-4 h-4 stroke-[2.5]" />
          </div>
          <div className="flex-1">
            <div className="font-extrabold text-amber-300 uppercase tracking-wider text-xs">
              {selectedMatch?.team_selection_disabled
                ? 'SELECTION NOT OPEN — QUALIFICATION PENDING'
                : 'LINEUPS STRICTLY LOCKED (Deadline / Admin Lock)'}
            </div>
            <p className="text-[11px] text-slate-300 mt-0.5">
              {selectedMatch?.team_selection_disabled
                ? 'The administrator must verify both final teams before opening submissions.'
                : 'Squad selections are frozen for this match. Only squads saved before the deadline count. Points update after the administrator saves statistics.'}
            </p>
          </div>
        </div>
      )}

      {/* 11-Slot Visual Progress Bar + SA vs BAN Balance Meter */}
      <div className="bg-[#060D1A]/75 border border-white/10 rounded-xl p-3.5 mb-4 shadow-inner">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[11px] uppercase font-black tracking-widest text-slate-300">
                Squad Lineup
              </span>
              {onOpenRules && (
                <button
                  onClick={onOpenRules}
                  className="text-[10px] font-bold bg-amber-400/15 text-amber-300 hover:bg-amber-400/25 px-2.5 py-0.5 rounded-md border border-amber-400/35 flex items-center gap-1 transition-colors"
                  title="View T20I fantasy points breakdown"
                >
                  <Award className="w-3 h-3 text-amber-400" />
                  Scoring Rules
                </button>
              )}
            </div>
            <div className="flex items-center gap-2 mt-1">
              <span className={`tabular-nums text-xl font-black ${isSquadComplete ? 'text-emerald-400' : 'text-amber-400'}`}>
                {selectedPlayers.length}
                <span className="text-slate-400 text-sm font-semibold"> / 11 Players</span>
              </span>
              <span className="text-[10px] font-bold bg-white/[0.05] text-slate-300 px-2 py-0.5 rounded border border-white/10">
                Zero Budget Limit
              </span>
            </div>
          </div>

          {/* SA vs BAN Balance Meter (max 7 per team) */}
          <div className="flex flex-col items-end gap-1">
            <div className="flex items-center gap-2 text-xs font-bold tabular-nums">
              <div
                className={`px-2.5 py-1 rounded-lg border ${
                  teamACount > 7
                    ? 'bg-red-950/80 border-red-500 text-red-300'
                    : 'bg-[#08783E]/25 border-[#FFB81C]/40 text-emerald-100'
                }`}
              >
                {teamA}: <span className="text-[#FFB81C] font-black">{teamACount}</span>/7
              </div>
              <div
                className={`px-2.5 py-1 rounded-lg border ${
                  teamBCount > 7
                    ? 'bg-red-950/80 border-red-500 text-red-300'
                    : 'bg-[#006A4E]/25 border-[#F42A41]/40 text-rose-100'
                }`}
              >
                {teamB}: <span className="text-[#F42A41] font-black">{teamBCount}</span>/7
              </div>
            </div>
            <div className="w-full max-w-[190px] h-1.5 rounded-full bg-slate-900 overflow-hidden flex border border-white/10" title={`${teamA} ${teamACount} vs ${teamB} ${teamBCount} (max 7 per team)`}>
              <div
                className="h-full bg-linear-to-r from-[#08783E] to-[#FFB81C] transition-all duration-300"
                style={{ width: `${teamAPct}%` }}
              />
              <div
                className="h-full bg-linear-to-r from-[#006A4E] to-[#F42A41] transition-all duration-300 ml-auto"
                style={{ width: `${teamBPct}%` }}
              />
            </div>
            <span className="text-[9px] font-semibold text-slate-400 tracking-wide">
              Max 7 players per team ({totalPicked > 0 ? `${teamACount}-${teamBCount}` : '0-0'})
            </span>
          </div>
        </div>

        {/* 11-Slot Visual Progress Segments */}
        <div className="grid grid-cols-11 gap-1.5 h-2.5 rounded-md p-0.5 bg-slate-950/90 border border-white/5">
          {Array.from({ length: 11 }).map((_, idx) => {
            const filled = idx < selectedPlayers.length;
            return (
              <div
                key={idx}
                className={`h-full rounded-sm transition-all duration-300 ${
                  filled
                    ? isSquadComplete
                      ? 'bg-linear-to-r from-emerald-400 to-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.5)]'
                      : 'bg-linear-to-r from-[#FBBF24] to-[#F59E0B] shadow-[0_0_8px_rgba(251,191,36,0.45)]'
                    : 'bg-slate-800/70'
                }`}
              />
            );
          })}
        </div>
      </div>

      {/* ICC / Dream11 Segmented Role Pill Bar */}
      <div className="grid grid-cols-4 gap-1.5 p-1.5 rounded-xl bg-[#060D1A]/85 border border-white/10 mb-4" role="tablist" aria-label="Player roles">
        {Object.entries(roleLimits).map(([role, limit]) => {
          const count = roleCounts[role] || 0;
          const isInRange = count >= limit.min && count <= limit.max;
          const isOver = count > limit.max;
          const isActive = activeRole === role;

          return (
            <button
              key={role}
              role="tab"
              aria-selected={isActive}
              onClick={() => setActiveRole(role)}
              className={`px-2 py-2 rounded-lg flex flex-col items-center justify-center transition-all border ${
                isActive
                  ? 'bg-linear-to-b from-[#162542] to-[#0D172A] border-amber-400/80 text-white shadow-md'
                  : 'bg-transparent border-transparent text-slate-400 hover:text-slate-200 hover:bg-white/[0.04]'
              }`}
            >
              <span className="text-xs sm:text-sm font-black tracking-wide flex items-center gap-1 tabular-nums">
                <span>{role}</span>
                <span
                  className={`text-[11px] font-extrabold ${
                    isOver
                      ? 'text-rose-400'
                      : isInRange && count > 0
                        ? 'text-emerald-400'
                        : isActive
                          ? 'text-amber-300'
                          : 'text-slate-400'
                  }`}
                >
                  {count}/{limit.min}-{limit.max}
                </span>
              </span>
              <span className="text-[9px] font-medium text-slate-400 hidden sm:block">
                {limit.label}
              </span>
            </button>
          );
        })}
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-2 mb-3">
        <div className="flex items-center gap-1.5 w-full sm:w-auto">
          {['ALL', teamA, teamB].map((t) => (
            <button
              key={t}
              onClick={() => setTeamFilter(t)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all border ${
                teamFilter === t
                  ? 'bg-linear-to-r from-[#FBBF24] to-[#F59E0B] text-[#09111E] border-amber-300 shadow-xs'
                  : 'bg-[#060D1A]/75 text-slate-300 border-white/10 hover:bg-white/[0.06]'
              }`}
            >
              {t === 'ALL' ? 'All Teams' : t}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-52">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search player..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-[#060D1A]/80 border border-white/10 rounded-xl pl-8 pr-3 py-1.5 text-xs text-white placeholder-slate-400 focus:outline-none focus:border-amber-400"
          />
        </div>
      </div>

      {/* Role Rule Hint */}
      <div className="text-[11px] text-slate-300/90 mb-2.5 flex items-center justify-between px-1">
        <span>
          Pick between <strong className="text-amber-300">{roleLimits[activeRole].min} and {roleLimits[activeRole].max}</strong> {roleLimits[activeRole].label}s
        </span>
        <span className="text-slate-400 tabular-nums">
          Showing {currentRolePlayers.length} players
        </span>
      </div>

      {/* Sleek Horizontal Athlete Rows */}
      <div className="space-y-2 max-h-[500px] overflow-y-auto pr-1">
        {currentRolePlayers.length === 0 ? (
          <div className="py-8 text-center text-xs text-slate-400">
            No players found for the selected filter.
          </div>
        ) : (
          currentRolePlayers.map((player) => {
            const isSelected = selectedIds.has(player.id);
            const isC = player.id === captainId;
            const isVC = player.id === viceCaptainId;
            const isBooster = player.id === boosterId;
            const rolePower = powerBoosterRole === player.role ? 2 : 1;
            const isUnavailable = player.availability_status === 'OUT';

            return (
              <div
                key={player.id}
                className="player-pick-card px-3.5 py-2.5 rounded-xl flex items-center justify-between gap-3"
                data-team={player.team}
                data-selected={isSelected ? 'true' : 'false'}
              >
                {/* Left: Team-Colored Crest Badge + Athlete Info */}
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className={`w-11 h-11 rounded-xl flex flex-col items-center justify-center font-black border shadow-md shrink-0 leading-none ${teamColors(
                      player.team
                    )}`}
                  >
                    <span className="text-xs tracking-tight">{getInitials(player.name)}</span>
                    <span className="text-[8px] uppercase opacity-85 mt-0.5 tracking-wider">{player.role}</span>
                  </div>

                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="font-extrabold text-sm text-white truncate">
                        {player.name}
                      </span>
                      {player.is_captain && (
                        <span
                          className="text-[9px] font-black bg-amber-400 text-[#09111E] px-1.5 py-0.5 rounded"
                          title="National Team Captain"
                        >
                          C
                        </span>
                      )}
                      {rolePower === 2 && !isC && !isVC && !isBooster && (
                        <span className="text-[9px] font-black text-amber-300 bg-amber-400/10 border border-amber-400/30 px-1.5 py-0.5 rounded-full">
                          2X POWER
                        </span>
                      )}
                      {isC && (
                        <span className="text-[9px] font-black bg-amber-400 text-[#09111E] px-1.5 py-0.5 rounded-full border border-amber-200">
                          {2 * rolePower}X CAPTAIN
                        </span>
                      )}
                      {isBooster && (
                        <span className="text-[9px] font-black bg-fuchsia-500 text-white px-1.5 py-0.5 rounded-full border border-fuchsia-200">
                          {3 * rolePower}X BOOSTER
                        </span>
                      )}
                      {isVC && (
                        <span className="text-[9px] font-black bg-indigo-500 text-white px-1.5 py-0.5 rounded-full border border-indigo-200">
                          {1.5 * rolePower}X VC
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-2 mt-0.5 text-[11px] text-slate-300 flex-wrap">
                      <span className="font-extrabold text-slate-300">{player.team}</span>
                      <span className="text-slate-600">•</span>
                      <span className="text-slate-400">{roleLimits[player.role].label}</span>
                      {(player.playing_xi_confirmed || player.is_playing_xi) && (
                        <span className="text-emerald-400 font-bold inline-flex items-center gap-1">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                          ● Playing XI
                        </span>
                      )}
                      {player.availability_status === 'MONITORING' && (
                        <span className="text-amber-300">• Fitness monitoring</span>
                      )}
                      {isUnavailable && <span className="text-rose-300 font-bold">• Unavailable</span>}
                    </div>
                  </div>
                </div>

                {/* Right: Circular + / ✓ Action Button or Locked State */}
                {isLocked ? (
                  <span className="px-2.5 py-1 rounded-lg text-[10px] font-bold bg-slate-900 border border-white/10 text-slate-300 shrink-0">
                    {isSelected ? 'In Lineup ✓' : 'Locked'}
                  </span>
                ) : (
                  <button
                    type="button"
                    aria-label={`${isSelected ? 'Remove' : 'Pick'} ${player.name}`}
                    onClick={() => onTogglePlayer(player)}
                    disabled={isUnavailable && !isSelected}
                    className={`w-11 h-11 rounded-full flex items-center justify-center transition-all shrink-0 disabled:opacity-40 disabled:cursor-not-allowed border ${
                      isSelected
                        ? 'bg-linear-to-br from-emerald-400 to-emerald-500 hover:brightness-110 text-[#09111E] border-emerald-300 shadow-md shadow-emerald-500/20'
                        : isUnavailable
                          ? 'bg-slate-900 text-slate-500 border-slate-700'
                          : 'bg-white/[0.05] hover:bg-amber-400 hover:text-[#09111E] text-amber-300 border-white/15 hover:border-amber-300'
                    }`}
                    title={isUnavailable ? 'Unavailable' : isSelected ? 'Remove from XI' : 'Add to XI'}
                  >
                    {isSelected ? <Check className="w-4 h-4 stroke-[3]" /> : <Plus className="w-4 h-4 stroke-[3]" />}
                  </button>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* Mobile Drawer Trigger */}
      <div className="lg:hidden mt-4 pt-3 border-t border-white/10 flex items-center gap-2 pb-16">
        <button
          onClick={onOpenMobilePitch}
          className="flex-1 py-3 rounded-xl bg-white/[0.06] hover:bg-white/[0.1] border border-white/10 text-white font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-1.5 shadow tabular-nums"
        >
          <Eye className="w-4 h-4 text-amber-400" />
          Preview Pitch Turf ({selectedPlayers.length}/11)
        </button>
      </div>

      {/* Floating Sticky Mobile Bottom Action Bar */}
      <div className="fixed bottom-14 left-0 right-0 z-30 lg:hidden bg-[#091222]/95 backdrop-blur-xl border-t border-amber-400/50 px-3.5 py-2.5 shadow-2xl flex items-center justify-between">
        <div className="flex items-center gap-2">
          <button
            onClick={onOpenMobilePitch}
            className="w-11 h-11 rounded-xl bg-white/[0.06] border border-white/15 flex items-center justify-center text-slate-200 shadow shrink-0"
            title="Inspect 2D Pitch Lineup"
          >
            <Eye className="w-5 h-5 text-amber-400" />
          </button>
          <div>
            <div className="flex items-center gap-1.5">
              <span className="text-sm font-black text-white tabular-nums">
                {selectedPlayers.length}
                <span className="text-slate-400 text-xs font-semibold"> / 11 Picked</span>
              </span>
              {selectedPlayers.length === 11 && (
                <span className="text-[9px] bg-emerald-400 text-[#09111E] font-black px-1.5 py-0.5 rounded-full uppercase">
                  Ready!
                </span>
              )}
            </div>
            <div className="text-[10px] text-slate-300 font-semibold flex items-center gap-1.5 tabular-nums">
              <span>{teamA}: {teamACount}</span>
              <span>•</span>
              <span>{teamB}: {teamBCount}</span>
            </div>
          </div>
        </div>

        <div>
          {isLocked ? (
            <span className="px-3.5 py-2 rounded-xl text-xs font-bold bg-slate-900 border border-white/10 text-slate-400">
              Lineups Frozen
            </span>
          ) : selectedPlayers.length === 11 ? (
            <button
              onClick={() => {
                if (onOpenCaptainModal) {
                  onOpenCaptainModal();
                } else if (onSaveTeam) {
                  onSaveTeam();
                }
              }}
              className="btn-broadcast-cta px-4 py-2.5 rounded-xl font-black text-xs uppercase tracking-wider flex items-center gap-1.5"
            >
              <span>⚡ Save Lineup</span>
              <ArrowRight className="w-3.5 h-3.5 stroke-[3]" />
            </button>
          ) : (
            <button
              onClick={() => alert(`Pick ${11 - selectedPlayers.length} more players to complete your 11-player squad.`)}
              className="px-3 py-2 rounded-xl bg-white/[0.05] border border-white/15 text-amber-300 font-bold text-xs uppercase tracking-wider tabular-nums"
            >
              Pick {11 - selectedPlayers.length} More
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default TeamBuilder;
