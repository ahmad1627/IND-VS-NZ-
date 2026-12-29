import React, { useState, useMemo } from 'react';
import {
  Plus,
  Minus,
  Search,
  Eye,
  Lock,
  CheckCircle2,
  ArrowRight,
  ShieldCheck,
  Users,
  Shield,
} from 'lucide-react';
import { JerseyIcon, getInitials } from './shared/CricketTokens';
import { teamPillClass } from '../utils/teamColors';
import { teams } from '../utils/competition';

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
  const [mobileHint, setMobileHint] = useState('');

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

  // CASE 1: FUTURE FIXTURE LOCKED VIEW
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

  // CASE 2: COMPLETED FIXTURE ARCHIVE VIEW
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

  // CASE 3: ACTIVE MATCH DAY SQUAD BUILDER
  const roleLimits = {
    WK: { min: 1, max: 4, label: 'Wicketkeeper', range: '1 - 4' },
    BAT: { min: 3, max: 6, label: 'Batter', range: '3 - 6' },
    AR: { min: 1, max: 4, label: 'All-Rounder', range: '1 - 4' },
    BOWL: { min: 3, max: 6, label: 'Bowler', range: '3 - 6' },
  };

  const isSquadComplete = selectedPlayers.length === 11;
  const teamABarPct = Math.min(100, Math.round((teamACount / 7) * 100));
  const teamBBarPct = Math.min(100, Math.round((teamBCount / 7) * 100));
  const totalPoolCount = allPlayers?.length || 30;
  const teamAName = teams[teamA] || teamA;
  const teamBName = teams[teamB] || teamB;

  return (
    <div className="team-builder-shell flex flex-col p-4 sm:p-5">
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

      {/* Header Row: Build your XI + 11 / 11 Counter */}
      <div className="flex items-center justify-between gap-3 mb-4">
        <div className="flex items-center gap-2.5 min-w-0">
          <Users className="w-6 h-6 text-[#C7EF69] shrink-0" />
          <h2 className="text-lg sm:text-xl font-extrabold text-[#F3F4EC] tracking-tight truncate">
            Build your XI
          </h2>
        </div>

        <div className="flex items-center gap-2 tabular-nums shrink-0">
          <span className={`text-xl sm:text-2xl font-black leading-none ${isSquadComplete ? 'text-[#C7EF69]' : 'text-[#F3F4EC]'}`}>
            {selectedPlayers.length}
            <span className="text-[#788985] font-bold"> / 11</span>
          </span>
          {isSquadComplete && <CheckCircle2 className="w-5 h-5 text-[#C7EF69] shrink-0" />}
        </div>
      </div>

      {/* Side-by-Side Country Quota Progress Bars */}
      <div className="grid grid-cols-2 gap-3 sm:gap-5 mb-4">
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2 text-xs font-bold tabular-nums">
            <span className="text-[#F3F4EC] truncate">
              {teamAName} ({teamA})
            </span>
            <span className={teamACount > 7 ? 'text-[#F07869]' : 'text-[#F3F4EC]'}>
              {teamACount} / 7
            </span>
          </div>
          <div className="h-2 w-full rounded-full bg-[#0A1419] border border-[#2A3C40] overflow-hidden">
            <div
              className="h-full rounded-full bg-[#2563EB] transition-all duration-150"
              style={{ width: `${teamABarPct}%` }}
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2 text-xs font-bold tabular-nums">
            <span className="text-[#F3F4EC] truncate">
              {teamBName} ({teamB})
            </span>
            <span className={teamBCount > 7 ? 'text-[#F07869]' : 'text-[#F3F4EC]'}>
              {teamBCount} / 7
            </span>
          </div>
          <div className="h-2 w-full rounded-full bg-[#0A1419] border border-[#2A3C40] overflow-hidden">
            <div
              className="h-full rounded-full bg-[#F5C542] transition-all duration-150"
              style={{ width: `${teamBBarPct}%` }}
            />
          </div>
        </div>
      </div>

      {/* Role Switcher Tabs (4 pill cards matching reference) */}
      <div
        className="grid grid-cols-4 gap-2 mb-4"
        role="tablist"
        aria-label="Player roles"
      >
        {Object.entries(roleLimits).map(([role, limit]) => {
          const count = roleCounts[role] || 0;
          const isOver = count > limit.max;
          const isActive = activeRole === role;

          return (
            <button
              type="button"
              key={role}
              role="tab"
              aria-selected={isActive}
              onClick={() => setActiveRole(role)}
              className={`px-2 py-2.5 rounded-xl flex flex-col items-center justify-center border min-h-[54px] transition-colors ${
                isActive
                  ? 'bg-[#C7EF69] border-[#C7EF69] text-[#0B1709]'
                  : 'bg-[#0A1419] border-[#2A3C40] text-[#F3F4EC] hover:border-[#3E5359] hover:bg-[#192A30]'
              }`}
            >
              <span className="text-xs sm:text-sm font-black tracking-wide leading-tight flex items-center gap-1">
                <span>{role}</span>
                {count > 0 && (
                  <span
                    className={`text-[10px] font-extrabold px-1 rounded tabular-nums ${
                      isActive
                        ? 'bg-[#0B1709]/15 text-[#0B1709]'
                        : isOver
                          ? 'text-[#F07869]'
                          : 'text-[#C7EF69]'
                    }`}
                  >
                    {count}
                  </span>
                )}
              </span>
              <span
                className={`text-[10px] font-bold mt-0.5 tabular-nums ${
                  isActive ? 'text-[#0B1709]/80' : 'text-[#788985]'
                }`}
              >
                {limit.range}
              </span>
            </button>
          );
        })}
      </div>

      {/* Filter & Search Row */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 mb-3">
        <div className="flex items-center gap-1.5 shrink-0">
          {['ALL', teamA, teamB].map((t) => (
            <button
              type="button"
              key={t}
              onClick={() => setTeamFilter(t)}
              className={`px-3 py-2 rounded-lg text-xs font-bold border min-h-[38px] transition-colors whitespace-nowrap ${
                teamFilter === t
                  ? 'bg-[#192A30] text-[#E8AC67] border-[#E8AC67]/60'
                  : 'bg-[#0A1419] text-[#A5B4B0] border-[#2A3C40] hover:text-[#F3F4EC] hover:bg-[#192A30]'
              }`}
            >
              {t === 'ALL' ? 'All Teams' : t}
            </button>
          ))}
        </div>

        <div className="relative flex-1 min-w-0">
          <Search className="w-4 h-4 text-[#788985] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            aria-label="Search player"
            placeholder="Search player..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-[#0A1419] border border-[#2A3C40] rounded-lg pl-9 pr-3 py-2 text-xs text-[#F3F4EC] placeholder-[#788985] focus:outline-none focus:border-[#C7EF69] min-h-[38px]"
          />
        </div>

        <span className="hidden sm:inline-flex items-center justify-center px-3 py-2 rounded-lg bg-[#0A1419] border border-[#2A3C40] text-xs font-bold text-[#F3F4EC] tabular-nums whitespace-nowrap shrink-0 min-h-[38px]">
          {totalPoolCount} Players
        </span>
      </div>

      {/* Column Headers (Desktop / Tablet) */}
      <div className="hidden sm:grid grid-cols-[minmax(0,1fr)_68px_56px_116px_56px] items-center gap-2 px-3.5 py-2 text-[11px] font-bold text-[#A5B4B0] border-b border-[#2A3C40] mb-2">
        <span>Player</span>
        <span className="text-center">Team</span>
        <span className="text-center">Role</span>
        <span className="text-center">Status</span>
        <span className="text-center">Action</span>
      </div>

      {/* Player Rows */}
      <div className="space-y-2 max-h-[540px] overflow-y-auto pr-0.5">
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
            const isPlayingXI = Boolean(player.playing_xi_confirmed || player.is_playing_xi);

            return (
              <div
                key={player.id}
                className="player-pick-card rounded-xl px-3 sm:px-3.5 py-2.5 min-h-[66px] sm:min-h-[72px] flex items-center sm:grid sm:grid-cols-[minmax(0,1fr)_68px_56px_116px_56px] justify-between gap-2.5"
                data-team={player.team}
                data-selected={isSelected ? 'true' : 'false'}
              >
                {/* Player Identity */}
                <div className="flex items-center gap-3 sm:gap-3.5 min-w-0 flex-1">
                  <JerseyIcon team={player.team} initials={getInitials(player.name)} size="row" />

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span
                        title={player.name}
                        className="font-bold text-[14px] sm:text-[15px] text-[#F3F4EC] truncate"
                      >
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
                      {isC && (
                        <span className="text-[9px] font-extrabold bg-[#E8AC67] text-[#241305] px-1.5 py-0.5 rounded tabular-nums">
                          {2 * rolePower}× C
                        </span>
                      )}
                      {isVC && (
                        <span className="text-[9px] font-extrabold bg-[#2563EB] text-white px-1.5 py-0.5 rounded tabular-nums">
                          {1.5 * rolePower}× VC
                        </span>
                      )}
                      {isBooster && (
                        <span className="text-[9px] font-extrabold bg-[#8B5CF6] text-white px-1.5 py-0.5 rounded tabular-nums">
                          {3 * rolePower}× BOOST
                        </span>
                      )}
                    </div>

                    {/* Mobile compact metadata row */}
                    <div className="flex sm:hidden items-center gap-1.5 mt-1 text-[11px] text-[#A5B4B0] flex-wrap">
                      <span className={`px-1.5 py-0.5 rounded text-[9px] font-extrabold ${teamPillClass(player.team)}`}>
                        {player.team}
                      </span>
                      <span className="font-bold text-[#A5B4B0]">{player.role}</span>
                      {isPlayingXI && (
                        <span className="text-[#C7EF69] font-bold">• Playing XI</span>
                      )}
                      {isUnavailable && <span className="text-[#F07869] font-bold">• Unavailable</span>}
                      {!isPlayingXI && !isUnavailable && player.availability_status === 'MONITORING' && (
                        <span className="text-[#E8AC67] font-bold">• Monitoring</span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Desktop Team Pill */}
                <div className="hidden sm:flex justify-center">
                  <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-extrabold tracking-wide ${teamPillClass(player.team)}`}>
                    {player.team}
                  </span>
                </div>

                {/* Desktop Role */}
                <div className="hidden sm:flex justify-center text-xs font-extrabold text-[#F3F4EC]">
                  {player.role}
                </div>

                {/* Desktop Status Pill */}
                <div className="hidden sm:flex justify-center">
                  {isUnavailable ? (
                    <span className="px-2.5 py-1 rounded-full bg-[#F07869]/15 border border-[#F07869]/45 text-[#F5968A] text-[10px] font-bold whitespace-nowrap">
                      Unavailable
                    </span>
                  ) : isPlayingXI ? (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#C7EF69]/15 border border-[#C7EF69]/45 text-[#C7EF69] text-[10px] font-bold whitespace-nowrap">
                      <CheckCircle2 className="w-3 h-3 shrink-0" />
                      Playing XI
                    </span>
                  ) : player.availability_status === 'MONITORING' ? (
                    <span className="px-2.5 py-1 rounded-full bg-[#E8AC67]/15 border border-[#E8AC67]/45 text-[#E8AC67] text-[10px] font-bold whitespace-nowrap">
                      Monitoring
                    </span>
                  ) : (
                    <span className="px-3 py-1 rounded-full bg-[#192A30] border border-[#2A3C40] text-[#A5B4B0] text-[10px] font-bold whitespace-nowrap">
                      Available
                    </span>
                  )}
                </div>

                {/* Action Button — >= 44x44px touch target */}
                <div className="flex justify-center shrink-0">
                  {isLocked ? (
                    <span
                      className={`px-2.5 py-1.5 rounded-lg text-[10px] font-bold border shrink-0 ${
                        isSelected
                          ? 'bg-[#C7EF69]/12 border-[#C7EF69]/35 text-[#C7EF69]'
                          : 'bg-[#0A1419] border-[#2A3C40] text-[#788985]'
                      }`}
                    >
                      {isSelected ? 'In XI' : 'Locked'}
                    </span>
                  ) : (
                    <button
                      type="button"
                      aria-label={`${isSelected ? 'Remove' : 'Pick'} ${player.name}`}
                      onClick={() => onTogglePlayer(player)}
                      disabled={isUnavailable && !isSelected}
                      className={`w-11 h-11 min-w-[44px] min-h-[44px] rounded-full flex items-center justify-center shrink-0 disabled:opacity-40 disabled:cursor-not-allowed border transition-colors ${
                        isSelected
                          ? 'bg-[#192A30] hover:bg-[#F07869]/20 text-[#F3F4EC] hover:text-[#F07869] border-[#C7EF69]/65 hover:border-[#F07869]/65'
                          : isUnavailable
                            ? 'bg-[#0A1419] text-[#788985] border-[#2A3C40]'
                            : 'bg-[#0A1419] hover:bg-[#C7EF69] hover:text-[#0B1709] text-[#C7EF69] border-[#3E5359] hover:border-[#C7EF69]'
                      }`}
                      title={isUnavailable ? 'Unavailable' : isSelected ? 'Remove from XI' : 'Add to XI'}
                    >
                      {isSelected ? <Minus className="w-4 h-4 stroke-[2.6]" /> : <Plus className="w-4 h-4 stroke-[2.6]" />}
                    </button>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Inline Mobile Hint */}
      {mobileHint && (
        <p role="status" className="lg:hidden mt-3 px-3 py-2 rounded-lg bg-[#E8AC67]/12 border border-[#E8AC67]/40 text-xs font-semibold text-[#E8AC67]">
          {mobileHint}
        </p>
      )}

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

      {/* Subtle desktop rules link */}
      {onOpenRules && (
        <div className="hidden sm:flex items-center justify-between pt-3 mt-3 border-t border-[#2A3C40] text-[11px] text-[#788985]">
          <span>
            Max 7 per country · WK 1–4 · BAT 3–6 · AR 1–4 · BOWL 3–6
          </span>
          <button
            type="button"
            onClick={onOpenRules}
            className="min-h-0! text-[#A5B4B0] hover:text-[#C7EF69] font-bold inline-flex items-center gap-1"
          >
            <Shield className="w-3.5 h-3.5" />
            Rules
          </button>
        </div>
      )}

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
                setMobileHint('');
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
              onClick={() => setMobileHint(`Pick ${11 - selectedPlayers.length} more players to complete your 11-player squad.`)}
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
