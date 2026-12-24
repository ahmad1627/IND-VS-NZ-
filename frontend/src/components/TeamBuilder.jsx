import React, { useState, useMemo } from 'react';
import { Plus, Check, Search, Eye, Award, Lock, CheckCircle2, ArrowRight, ShieldCheck } from 'lucide-react';
import { teamColors } from '../utils/teamColors';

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
    return (
      <p
        role="status"
        className="team-builder-shell p-5 text-sm font-semibold text-[#E8AC67] text-center"
      >
        {selectedMatch.title} · Fantasy points awaiting finalization.
      </p>
    );
  }

  if (isFutureLocked && isLocked) {
    return (
      <div className="team-builder-shell flex flex-col p-6 sm:p-10 text-center space-y-5">
        <div className="w-14 h-14 rounded-xl bg-[#192A30] border border-[#2A3C40] flex items-center justify-center mx-auto">
          <Lock className="w-7 h-7 text-[#E8AC67]" />
        </div>

        <div>
          <span className="fs-pill text-[10px] uppercase tracking-wider">
            {`FIXTURE NOT OPEN • ${formatFutureDate(selectedMatch.match_date)}`}
          </span>
          <h2 className="text-xl sm:text-2xl font-extrabold text-[#F3F4EC] mt-3">
            {selectedMatch.title || `${teamA} vs ${teamB}`}
          </h2>
          <p className="text-xs text-[#A5B4B0] font-medium mt-1 tabular-nums">
            {selectedMatch.venue} • Scheduled: {formatFutureDate(selectedMatch.match_date)} at{' '}
            {new Date(selectedMatch.match_date).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
          </p>
        </div>

        <div className="bg-[#0A1419] border border-[#2A3C40] rounded-xl p-4 max-w-lg mx-auto text-xs text-[#A5B4B0] space-y-1.5">
          <p className="font-bold text-[#F3F4EC]">Lineup Lock Regulations</p>
          <p className="text-[11px] leading-relaxed">
            This fixture has not been activated for entries yet. Once open, the lineup deadline is the scheduled match start.
          </p>
        </div>

        {activeMatch && (
          <div className="pt-1">
            <button
              type="button"
              onClick={() => onSelectMatch && onSelectMatch(activeMatch)}
              className="fs-btn fs-btn-primary px-5 py-3 text-xs uppercase tracking-wider gap-2 mx-auto"
            >
              <span>Switch to Active Match: {activeMatch.title}</span>
              <ArrowRight className="w-4 h-4 stroke-[2.5]" />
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
      <div className="team-builder-shell flex flex-col p-6 sm:p-10 text-center space-y-5">
        <div className="w-14 h-14 rounded-xl bg-[#192A30] border border-[#2A3C40] flex items-center justify-center mx-auto">
          <CheckCircle2 className="w-7 h-7 text-[#C7EF69]" />
        </div>
        <div>
          <span className="fs-pill fs-pill-copper text-[10px] uppercase tracking-wider">
            MATCH COMPLETED • RESULTS FINALIZED
          </span>
          <h2 className="text-xl sm:text-2xl font-extrabold text-[#F3F4EC] mt-3">
            {selectedMatch.title || `${teamA} vs ${teamB}`}
          </h2>
          <p className="text-xs text-[#C7EF69] font-bold mt-1">
            {selectedMatch.scorecard_summary || `Won by ${selectedMatch.winner_team}`}
          </p>
        </div>
        <p className="text-xs text-[#A5B4B0] max-w-md mx-auto leading-relaxed">
          This match has concluded and its winner has been crowned. Check the Leaderboard tab to view final player points and pitch breakdowns.
        </p>
        {activeMatch && activeMatch.id !== selectedMatch.id && (
          <div className="pt-1">
            <button
              type="button"
              onClick={() => onSelectMatch && onSelectMatch(activeMatch)}
              className="fs-btn fs-btn-primary px-5 py-3 text-xs uppercase tracking-wider gap-2 mx-auto"
            >
              <span>Go to Active Match: {activeMatch.title}</span>
              <ArrowRight className="w-4 h-4 stroke-[2.5]" />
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
  const teamAPct = Math.round((teamACount / 11) * 100);
  const teamBPct = Math.round((teamBCount / 11) * 100);

  return (
    <div className="team-builder-shell flex flex-col p-3.5 sm:p-5">
      {/* Locked Match Notice Banner */}
      {isLocked && (
        <div className="mb-4 p-3.5 rounded-xl bg-[#192A30] border border-[#F07869]/40 text-xs text-[#F3F4EC] flex items-start gap-3">
          <div className="w-8 h-8 rounded-lg bg-[#0A1419] border border-[#2A3C40] text-[#F07869] flex items-center justify-center shrink-0 mt-0.5">
            <Lock className="w-4 h-4 stroke-[2.5]" />
          </div>
          <div className="flex-1 min-w-0">
            <div className="font-extrabold text-[#F07869] uppercase tracking-wider text-[11px]">
              {selectedMatch?.team_selection_disabled
                ? 'Selection Not Open — Qualification Pending'
                : 'Lineups Locked (Deadline / Admin Lock)'}
            </div>
            <p className="text-[11px] text-[#A5B4B0] mt-0.5 leading-relaxed">
              {selectedMatch?.team_selection_disabled
                ? 'The administrator must verify both final teams before opening submissions.'
                : 'Squad selections are frozen for this match. Only squads saved before the deadline count. Points update after verified score entry.'}
            </p>
          </div>
        </div>
      )}

      {/* 11-Slot Progress + Team Balance */}
      <div className="bg-[#0A1419] border border-[#2A3C40] rounded-xl p-3.5 mb-4">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
          <div>
            <div className="flex items-center gap-2">
              <span className="fs-label">Squad Lineup</span>
              {onOpenRules && (
                <button
                  type="button"
                  onClick={onOpenRules}
                  className="min-h-0! text-[10px] font-bold bg-[#192A30] text-[#A5B4B0] hover:text-[#F3F4EC] hover:bg-[#20343A] px-2 py-0.5 rounded-md border border-[#2A3C40] inline-flex items-center gap-1"
                  title="View fantasy scoring rules"
                >
                  <Award className="w-3 h-3 text-[#C7EF69]" />
                  Rules
                </button>
              )}
            </div>
            <div className="flex items-center gap-2 mt-1">
              <span className={`tabular-nums text-2xl font-black leading-none ${isSquadComplete ? 'text-[#C7EF69]' : 'text-[#F3F4EC]'}`}>
                {selectedPlayers.length}
                <span className="text-[#788985] text-sm font-semibold"> / 11</span>
              </span>
              <span className="text-[10px] font-bold text-[#A5B4B0] bg-[#192A30] px-2 py-0.5 rounded border border-[#2A3C40]">
                No Credit Cap
              </span>
            </div>
          </div>

          {/* Team Quota Meter */}
          <div className="flex flex-col items-start sm:items-end w-full sm:w-auto gap-1.5">
            <div className="flex items-center gap-2 text-xs font-bold tabular-nums">
              <span
                className={`px-2.5 py-1 rounded-lg border ${
                  teamACount > 7
                    ? 'bg-[#F07869]/15 border-[#F07869]/50 text-[#F5968A]'
                    : 'bg-[#192A30] border-[#2A3C40] text-[#F3F4EC]'
                }`}
              >
                {teamA}: <span className="text-[#E8AC67] font-extrabold">{teamACount}</span>/7
              </span>
              <span
                className={`px-2.5 py-1 rounded-lg border ${
                  teamBCount > 7
                    ? 'bg-[#F07869]/15 border-[#F07869]/50 text-[#F5968A]'
                    : 'bg-[#192A30] border-[#2A3C40] text-[#F3F4EC]'
                }`}
              >
                {teamB}: <span className="text-[#C7EF69] font-extrabold">{teamBCount}</span>/7
              </span>
            </div>
            <div
              className="w-full max-w-[190px] h-1.5 rounded-full bg-[#111F24] overflow-hidden flex border border-[#2A3C40]"
              title={`${teamA} ${teamACount} vs ${teamB} ${teamBCount} (max 7 per team)`}
            >
              <div className="h-full bg-[#E8AC67] transition-all duration-150" style={{ width: `${teamAPct}%` }} />
              <div className="h-full bg-[#C7EF69] transition-all duration-150 ml-auto" style={{ width: `${teamBPct}%` }} />
            </div>
            <span className="text-[10px] font-medium text-[#788985]">
              Max 7 players per side ({teamACount}-{teamBCount})
            </span>
          </div>
        </div>

        {/* 11-Slot Progress Bar */}
        <div className="grid grid-cols-11 gap-1 h-2 rounded-md p-0.5 bg-[#111F24] border border-[#2A3C40]">
          {Array.from({ length: 11 }).map((_, idx) => {
            const filled = idx < selectedPlayers.length;
            return (
              <div
                key={idx}
                className={`h-full rounded-[3px] transition-colors ${
                  filled ? 'bg-[#C7EF69]' : 'bg-[#192A30]'
                }`}
              />
            );
          })}
        </div>
      </div>

      {/* Role Switcher Tabs */}
      <div
        className="grid grid-cols-4 gap-1 p-1 rounded-xl bg-[#0A1419] border border-[#2A3C40] mb-3.5"
        role="tablist"
        aria-label="Player roles"
      >
        {Object.entries(roleLimits).map(([role, limit]) => {
          const count = roleCounts[role] || 0;
          const isInRange = count >= limit.min && count <= limit.max;
          const isOver = count > limit.max;
          const isActive = activeRole === role;

          return (
            <button
              type="button"
              key={role}
              role="tab"
              aria-selected={isActive}
              onClick={() => setActiveRole(role)}
              className={`px-2 py-2.5 rounded-lg flex flex-col items-center justify-center border min-h-[48px] transition-colors ${
                isActive
                  ? 'bg-[#C7EF69] border-[#C7EF69] text-[#0B1709]'
                  : 'bg-transparent border-transparent text-[#A5B4B0] hover:text-[#F3F4EC] hover:bg-[#192A30]'
              }`}
            >
              <span className="text-xs sm:text-sm font-extrabold tracking-wide flex flex-col sm:flex-row items-center gap-0.5 sm:gap-1.5 leading-tight tabular-nums">
                <span>{role}</span>
                <span
                  className={`text-[10px] sm:text-[11px] font-bold ${
                    isActive
                      ? isOver
                        ? 'text-[#4C0F0B]'
                        : 'text-[#0B1709]'
                      : isOver
                        ? 'text-[#F07869]'
                        : isInRange && count > 0
                          ? 'text-[#C7EF69]'
                          : 'text-[#788985]'
                  }`}
                >
                  {count}/{limit.min}-{limit.max}
                </span>
              </span>
              <span className={`text-[9px] font-semibold hidden sm:block ${isActive ? 'text-[#0B1709]/80' : 'text-[#788985]'}`}>
                {limit.label}
              </span>
            </button>
          );
        })}
      </div>

      {/* Team Filter & Search */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2 mb-3">
        <div className="flex items-center gap-1.5">
          {['ALL', teamA, teamB].map((t) => (
            <button
              type="button"
              key={t}
              onClick={() => setTeamFilter(t)}
              className={`px-3 py-2 rounded-lg text-xs font-bold border min-h-[38px] transition-colors ${
                teamFilter === t
                  ? 'bg-[#192A30] text-[#C7EF69] border-[#C7EF69]/50'
                  : 'bg-[#0A1419] text-[#A5B4B0] border-[#2A3C40] hover:text-[#F3F4EC] hover:bg-[#192A30]'
              }`}
            >
              {t === 'ALL' ? 'All Teams' : t}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-56">
          <Search className="w-3.5 h-3.5 text-[#788985] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            aria-label="Search player"
            placeholder="Search player..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-[#0A1419] border border-[#2A3C40] rounded-lg pl-8 pr-3 py-2 text-xs text-[#F3F4EC] placeholder-[#788985] focus:outline-none focus:border-[#C7EF69] min-h-[38px]"
          />
        </div>
      </div>

      {/* Role Rule Helper */}
      <div className="text-[11px] text-[#788985] mb-2.5 flex items-center justify-between px-0.5">
        <span>
          Pick <strong className="text-[#F3F4EC]">{roleLimits[activeRole].min}–{roleLimits[activeRole].max}</strong> {roleLimits[activeRole].label}s
        </span>
        <span className="tabular-nums font-medium">
          {currentRolePlayers.length} shown
        </span>
      </div>

      {/* Player Rows */}
      <div className="space-y-2 max-h-[520px] overflow-y-auto pr-0.5">
        {currentRolePlayers.length === 0 ? (
          <div className="py-10 text-center text-xs text-[#A5B4B0] bg-[#0A1419] border border-[#2A3C40] rounded-xl">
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
                className="player-pick-card rounded-xl px-3 py-2.5 flex items-center justify-between gap-2.5"
                data-team={player.team}
                data-selected={isSelected ? 'true' : 'false'}
              >
                {/* Left: Initials Crest + Player Info */}
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className={`w-10 h-10 rounded-lg flex flex-col items-center justify-center font-extrabold border shrink-0 leading-none ${teamColors(
                      player.team
                    )}`}
                  >
                    <span className="text-xs tracking-tight">{getInitials(player.name)}</span>
                    <span className="text-[8px] uppercase opacity-90 mt-0.5 tracking-wider">{player.role}</span>
                  </div>

                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="font-bold text-[13px] sm:text-sm text-[#F3F4EC] truncate">
                        {player.name}
                      </span>
                      {player.is_captain && (
                        <span
                          className="text-[9px] font-extrabold bg-[#E8AC67] text-[#241305] px-1.5 py-0.5 rounded"
                          title="National Team Captain"
                        >
                          C
                        </span>
                      )}
                      {rolePower === 2 && !isC && !isVC && !isBooster && (
                        <span className="text-[9px] font-bold text-[#E8AC67] bg-[#E8AC67]/12 border border-[#E8AC67]/40 px-1.5 py-0.5 rounded">
                          2X PWR
                        </span>
                      )}
                      {isC && (
                        <span className="text-[9px] font-extrabold bg-[#E8AC67] text-[#241305] px-1.5 py-0.5 rounded tabular-nums">
                          {2 * rolePower}X C
                        </span>
                      )}
                      {isBooster && (
                        <span className="text-[9px] font-extrabold bg-fuchsia-500 text-white px-1.5 py-0.5 rounded tabular-nums">
                          {3 * rolePower}X BOOST
                        </span>
                      )}
                      {isVC && (
                        <span className="text-[9px] font-extrabold bg-[#2563EB] text-white px-1.5 py-0.5 rounded tabular-nums">
                          {1.5 * rolePower}X VC
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5 mt-0.5 text-[11px] text-[#A5B4B0] flex-wrap">
                      <span className="font-bold text-[#F3F4EC]">{player.team}</span>
                      <span className="text-[#3E5359]">•</span>
                      <span className="text-[#788985]">{roleLimits[player.role].label}</span>
                      {(player.playing_xi_confirmed || player.is_playing_xi) && (
                        <span className="text-[#C7EF69] font-semibold inline-flex items-center gap-1">
                          <span className="w-1.5 h-1.5 rounded-full bg-[#C7EF69]" />
                          Playing XI
                        </span>
                      )}
                      {player.availability_status === 'MONITORING' && (
                        <span className="text-[#E8AC67] font-medium">• Fitness monitoring</span>
                      )}
                      {isUnavailable && <span className="text-[#F07869] font-bold">• Unavailable</span>}
                    </div>
                  </div>
                </div>

                {/* Right: Selection Action */}
                {isLocked ? (
                  <span className={`px-2.5 py-1 rounded-lg text-[10px] font-bold border shrink-0 ${
                    isSelected
                      ? 'bg-[#C7EF69]/12 border-[#C7EF69]/35 text-[#C7EF69]'
                      : 'bg-[#0A1419] border-[#2A3C40] text-[#788985]'
                  }`}>
                    {isSelected ? 'In XI' : 'Locked'}
                  </span>
                ) : (
                  <button
                    type="button"
                    aria-label={`${isSelected ? 'Remove' : 'Pick'} ${player.name}`}
                    onClick={() => onTogglePlayer(player)}
                    disabled={isUnavailable && !isSelected}
                    className={`w-11 h-11 rounded-full flex items-center justify-center shrink-0 disabled:opacity-40 disabled:cursor-not-allowed border transition-colors ${
                      isSelected
                        ? 'bg-[#C7EF69] hover:bg-[#B4E454] text-[#0B1709] border-[#C7EF69]'
                        : isUnavailable
                          ? 'bg-[#0A1419] text-[#788985] border-[#2A3C40]'
                          : 'bg-[#0A1419] hover:bg-[#C7EF69] hover:text-[#0B1709] text-[#C7EF69] border-[#3E5359] hover:border-[#C7EF69]'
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

      {/* Inline Mobile Preview Trigger */}
      <div className="lg:hidden mt-4 pt-3 border-t border-[#2A3C40] pb-16">
        <button
          type="button"
          onClick={onOpenMobilePitch}
          className="fs-btn fs-btn-outline w-full gap-2 text-xs uppercase tracking-wider tabular-nums"
        >
          <Eye className="w-4 h-4 text-[#C7EF69]" />
          <span>Preview Pitch Formation ({selectedPlayers.length}/11)</span>
        </button>
      </div>

      {/* Sticky Mobile Bottom Action Bar */}
      <div className="fixed bottom-[calc(3.75rem+env(safe-area-inset-bottom))] left-0 right-0 z-30 lg:hidden bg-[#0A1419]/95 border-t border-[#2A3C40] px-3 py-2 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={onOpenMobilePitch}
            aria-label="Inspect pitch lineup"
            className="w-11 h-11 rounded-lg bg-[#192A30] border border-[#2A3C40] flex items-center justify-center text-[#C7EF69] shrink-0"
          >
            <Eye className="w-5 h-5" />
          </button>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="text-sm font-extrabold text-[#F3F4EC] tabular-nums">
                {selectedPlayers.length}
                <span className="text-[#788985] text-xs font-semibold"> / 11</span>
              </span>
              {isSquadComplete && (
                <span className="text-[9px] bg-[#C7EF69] text-[#0B1709] font-extrabold px-1.5 py-0.5 rounded uppercase">
                  Ready
                </span>
              )}
            </div>
            <div className="text-[10px] text-[#A5B4B0] font-semibold flex items-center gap-1.5 tabular-nums">
              <span>{teamA}: {teamACount}</span>
              <span className="text-[#3E5359]">•</span>
              <span>{teamB}: {teamBCount}</span>
            </div>
          </div>
        </div>

        <div className="shrink-0">
          {isLocked ? (
            <span className="px-3 py-2 rounded-lg text-xs font-bold bg-[#192A30] border border-[#2A3C40] text-[#A5B4B0] whitespace-nowrap">
              Lineups Frozen
            </span>
          ) : isSquadComplete ? (
            <button
              type="button"
              onClick={() => {
                if (onOpenCaptainModal) {
                  onOpenCaptainModal();
                } else if (onSaveTeam) {
                  onSaveTeam();
                }
              }}
              className="fs-btn fs-btn-primary px-4 py-2.5 text-xs uppercase tracking-wider gap-1.5 whitespace-nowrap"
            >
              <ShieldCheck className="w-4 h-4 stroke-[2.5]" />
              <span>Save Lineup</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => alert(`Pick ${11 - selectedPlayers.length} more players to complete your 11-player squad.`)}
              className="fs-btn fs-btn-outline px-3 py-2 text-xs font-bold uppercase tracking-wider tabular-nums whitespace-nowrap"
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
