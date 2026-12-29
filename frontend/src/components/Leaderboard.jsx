import { pairing } from '../utils/competition';
import React, { useState, useEffect, useMemo } from 'react';
import {
  Trophy,
  Medal,
  Crown,
  Eye,
  Calendar,
  Zap,
  Clock,
  Award,
  Search,
  CheckCircle2,
  Trash2,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import api from '../api';

const getPodiumConfig = (rank, points) => {
  if (!(points > 0)) return null;
  if (rank === 1) {
    return {
      rowBorder: 'border-l-[3px] border-l-[#E8AC67] bg-[#192A30]/60',
      badgeClass: 'bg-[#E8AC67] text-[#0B1709] border border-[#E8AC67]',
      Icon: Crown,
      label: 'Rank 1 Gold',
    };
  }
  if (rank === 2) {
    return {
      rowBorder: 'border-l-[3px] border-l-[#D1D5DB] bg-[#192A30]/40',
      badgeClass: 'bg-[#D1D5DB] text-[#0B1709] border border-[#D1D5DB]',
      Icon: Medal,
      label: 'Rank 2 Silver',
    };
  }
  if (rank === 3) {
    return {
      rowBorder: 'border-l-[3px] border-l-[#D97706] bg-[#192A30]/30',
      badgeClass: 'bg-[#D97706] text-white border border-[#D97706]',
      Icon: Medal,
      label: 'Rank 3 Bronze',
    };
  }
  return null;
};

const Leaderboard = ({ matches, activeMatchId, onInspectTeam, onBuildTeam }) => {
  const { user, token } = useAuth();

  const [viewMode, setViewMode] = useState('overall');
  const [selectedMatchId, setSelectedMatchId] = useState(activeMatchId || matches?.[0]?.id || '');
  const [matchLeaderboardData, setMatchLeaderboardData] = useState([]);
  const [overallData, setOverallData] = useState([]);
  const [matchInfo, setMatchInfo] = useState(null);
  const [overallMeta, setOverallMeta] = useState({ completed_matches: 0, is_series_concluded: false });
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [filterMyTeamOnly, setFilterMyTeamOnly] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [deletingTeamId, setDeletingTeamId] = useState(null);
  const [revision, setRevision] = useState(0);
  const [visibleLimit, setVisibleLimit] = useState(50);

  useEffect(() => {
    if (activeMatchId) setSelectedMatchId(activeMatchId);
    else if (!selectedMatchId && matches?.[0]?.id) setSelectedMatchId(matches[0].id);
  }, [activeMatchId, matches]);

  useEffect(() => {
    let cancelled = false,
      busy = false,
      pending = false;
    const controller = new AbortController();
    setMatchLeaderboardData([]);
    setOverallData([]);
    setMatchInfo(null);
    setLoading(true);
    if (viewMode === 'match' && !selectedMatchId) {
      setLoading(false);
      return;
    }
    const refresh = async () => {
      if (cancelled || document.hidden) return;
      if (busy) {
        pending = true;
        return;
      }
      busy = true;
      try {
        const res = await api.get(
          viewMode === 'overall' ? '/leaderboard/overall' : `/leaderboard?match_id=${selectedMatchId}`,
          { signal: controller.signal, params: { _t: Date.now() } }
        );
        if (cancelled || pending) return;
        if (!Array.isArray(res.data.leaderboard)) throw Error('Invalid response');
        if (viewMode === 'overall') {
          setOverallData(res.data.leaderboard);
          setOverallMeta({
            completed_matches: res.data.completed_matches,
            is_series_concluded: res.data.is_series_concluded,
          });
        } else {
          setMatchLeaderboardData(res.data.leaderboard);
          setMatchInfo(res.data.match);
        }
        setLoadError('');
      } catch (err) {
        if (!cancelled && err.code !== 'ERR_CANCELED')
          setLoadError('Leaderboard could not refresh. Displayed results may be out of date.');
      } finally {
        busy = false;
        if (!cancelled) setLoading(false);
        if (pending && !cancelled) {
          pending = false;
          refresh();
        }
      }
    };
    refresh();
    const timer = setInterval(() => {
      if (!document.hidden) refresh();
    }, 15000);
    const visible = () => {
      if (!document.hidden) refresh();
    };
    window.addEventListener('fantasy-team-saved', refresh);
    window.addEventListener('fantasy-data-changed', refresh);
    document.addEventListener('visibilitychange', visible);
    return () => {
      cancelled = true;
      controller.abort();
      clearInterval(timer);
      window.removeEventListener('fantasy-team-saved', refresh);
      window.removeEventListener('fantasy-data-changed', refresh);
      document.removeEventListener('visibilitychange', visible);
    };
  }, [viewMode, viewMode === 'match' ? selectedMatchId : null, revision, user?.id, token]);

  const handleAdminRemoveTeam = async (teamId, teamName) => {
    if (
      !user?.is_admin ||
      !window.confirm(`Permanently remove the saved lineup for "${teamName}"? Other match lineups are kept.`)
    )
      return;
    setDeletingTeamId(teamId);
    try {
      await api.delete(`/admin/teams/${teamId}`);
      setRevision((n) => n + 1);
    } catch (err) {
      alert(err.response?.data?.detail || 'Could not remove team.');
    } finally {
      setDeletingTeamId(null);
    }
  };

  useEffect(() => {
    setVisibleLimit(50);
  }, [viewMode, selectedMatchId, searchQuery, filterMyTeamOnly]);

  const matchesById = useMemo(() => new Map(matches.map((m) => [m.id, m.match_number])), [matches]);

  const displayedMatchTeams = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return matchLeaderboardData.filter(
      (t) =>
        (!filterMyTeamOnly || !user || String(t.user_id) === String(user.id)) &&
        (!q || `${t.fantasy_team_name || ''} ${t.full_name || ''}`.toLowerCase().includes(q))
    );
  }, [matchLeaderboardData, filterMyTeamOnly, user, searchQuery]);

  const displayedOverallTeams = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return overallData.filter(
      (t) =>
        (!filterMyTeamOnly || !user || String(t.user_id) === String(user.id)) &&
        (!q || `${t.fantasy_team_name || ''} ${t.full_name || ''}`.toLowerCase().includes(q))
    );
  }, [overallData, filterMyTeamOnly, user, searchQuery]);

  const visibleOverallTeams = useMemo(
    () => displayedOverallTeams.slice(0, visibleLimit),
    [displayedOverallTeams, visibleLimit]
  );
  const visibleMatchTeams = useMemo(
    () => displayedMatchTeams.slice(0, visibleLimit),
    [displayedMatchTeams, visibleLimit]
  );

  const isMatchCompleted = matchInfo?.status === 'COMPLETED';

  const cardSurfaceClass = 'bg-[#111F24] border border-[#2A3C40]';

  return (
    <div className="leaderboard-shell w-full max-w-5xl mx-auto space-y-5">
      {viewMode === 'match' && (
        <div className="text-xs text-[#A5B4B0] bg-[#111F24] border border-[#2A3C40] rounded-xl px-4 py-3">
          Fantasy points: admin-verified scorecard · Refreshes every 15 seconds.{' '}
          {matchInfo?.stats_updated_at
            ? `Last saved: ${new Date(matchInfo.stats_updated_at).toLocaleString()}`
            : 'No verified live statistics saved yet.'}
        </div>
      )}

      {loadError && (
        <div
          role="alert"
          className="p-3.5 bg-[#192A30] border border-rose-500/60 rounded-xl text-xs text-rose-200 flex items-center justify-between gap-3"
        >
          <span>{loadError}</span>
          <button
            onClick={() => setRevision((n) => n + 1)}
            className="px-3 py-1 rounded-lg bg-[#C7EF69] hover:bg-[#B4E454] text-[#0B1709] font-bold text-xs"
          >
            Retry
          </button>
        </div>
      )}

      {/* Top Header Card & View Mode Switcher */}
      <div className={`${cardSurfaceClass} rounded-xl p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4`}>
        <div className="min-w-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-lg bg-[#192A30] border border-[#2A3C40] flex items-center justify-center shrink-0">
              <Trophy className="w-5 h-5 text-[#C7EF69]" />
            </div>
            <h2 className="text-base sm:text-xl font-extrabold text-[#F3F4EC] uppercase tracking-wide leading-tight">
              {pairing} Fantasy Leaderboard
            </h2>
          </div>
          <p className="text-xs text-[#A5B4B0] mt-1.5">
            Verified scorecards · Captain 2× · Vice-captain 1.5× · Booster 3×
          </p>
        </div>

        {/* View Mode Switcher */}
        <div className="grid grid-cols-2 w-full md:w-auto md:flex items-center bg-[#0A1419] border border-[#2A3C40] p-1 rounded-lg gap-1">
          <button
            onClick={() => setViewMode('overall')}
            className={`px-2 sm:px-3.5 py-2 sm:py-1.5 rounded-lg text-[11px] sm:text-xs font-bold flex items-center justify-center gap-1.5 text-center leading-tight ${
              viewMode === 'overall'
                ? 'btn-broadcast-cta'
                : 'text-[#A5B4B0] hover:text-[#F3F4EC]'
            }`}
          >
            <Award className="w-3.5 h-3.5 shrink-0" />
            Overall Series Standings
          </button>
          <button
            onClick={() => setViewMode('match')}
            className={`px-2 sm:px-3.5 py-2 sm:py-1.5 rounded-lg text-[11px] sm:text-xs font-bold flex items-center justify-center gap-1.5 text-center leading-tight ${
              viewMode === 'match'
                ? 'btn-broadcast-cta'
                : 'text-[#A5B4B0] hover:text-[#F3F4EC]'
            }`}
          >
            <Calendar className="w-3.5 h-3.5 shrink-0" />
            Match-by-Match
          </button>
        </div>
      </div>

      {/* Quick Action Banner */}
      {onBuildTeam && matches.some((m) => m.is_selectable || (m.is_active && !m.is_locked)) && (
        <div className={`${cardSurfaceClass} rounded-xl p-4 flex flex-col sm:flex-row items-center justify-between gap-3`}>
          <div className="flex items-center gap-3 text-center sm:text-left">
            <div className="w-10 h-10 rounded-lg bg-[#C7EF69] text-[#0B1709] flex items-center justify-center font-bold shrink-0">
              <Zap className="w-5 h-5 stroke-[2.5]" />
            </div>
            <div>
              <div className="flex items-center gap-2 justify-center sm:justify-start flex-wrap">
                <span className="text-sm font-bold text-[#F3F4EC]">
                  The current fixture is open for fantasy team selection
                </span>
                <span className="px-2 py-0.5 rounded-md bg-[#192A30] text-[#A5B4B0] font-bold text-[10px] border border-[#2A3C40]">
                  December 2026
                </span>
              </div>
              <p className="text-xs text-[#A5B4B0] mt-0.5">
                Pick 11 players, Captain (2X), Vice-Captain (1.5X) and 3X Booster.
              </p>
            </div>
          </div>
          <button
            onClick={onBuildTeam}
            className="btn-broadcast-cta w-full sm:w-auto px-5 py-2.5 rounded-lg font-bold text-xs flex items-center justify-center gap-2 shrink-0"
          >
            <Zap className="w-4 h-4" />
            Build / Edit Squad 11
          </button>
        </div>
      )}

      {/* Filter and Match Selector Bar */}
      <div className={`${cardSurfaceClass} rounded-xl p-3.5 flex flex-col sm:flex-row sm:flex-wrap sm:items-center justify-between gap-3`}>
        <div className="relative w-full sm:flex-1 sm:min-w-[200px] sm:max-w-sm">
          <Search className="w-3.5 h-3.5 text-[#A5B4B0] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search manager or team name..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-[#0A1419] border border-[#2A3C40] rounded-lg pl-9 pr-3 py-1.5 text-xs text-[#F3F4EC] placeholder-[#788985] focus:outline-none focus:border-[#C7EF69]"
          />
        </div>

        <div className="flex flex-col min-[420px]:flex-row flex-wrap items-stretch min-[420px]:items-center gap-2 w-full sm:w-auto">
          {user && (
            <button
              onClick={() => setFilterMyTeamOnly(!filterMyTeamOnly)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold border ${
                filterMyTeamOnly
                  ? 'btn-broadcast-cta border-[#C7EF69]'
                  : 'bg-[#192A30] text-[#A5B4B0] border-[#2A3C40] hover:text-[#F3F4EC] hover:bg-[#2A3C40]'
              }`}
            >
              {filterMyTeamOnly ? 'Showing My Team Only ✓' : 'Filter: Show My Team'}
            </button>
          )}

          {viewMode === 'match' && (
            <div className="flex items-center gap-2 w-full min-[420px]:w-auto min-w-0">
              <label className="text-xs font-bold text-[#A5B4B0] shrink-0">Fixture:</label>
              <select
                value={selectedMatchId}
                onChange={(e) => setSelectedMatchId(Number(e.target.value))}
                className="min-w-0 flex-1 sm:flex-none sm:max-w-[280px] bg-[#0A1419] border border-[#2A3C40] rounded-lg px-3 py-1.5 text-xs font-bold text-[#F3F4EC] focus:outline-none focus:border-[#C7EF69] cursor-pointer"
              >
                {matches.map((m) => (
                  <option key={m.id} value={m.id}>
                    T20I {m.match_number}: {m.team_a} vs {m.team_b} ({m.status === 'COMPLETED' ? 'Completed' : m.status})
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>
      </div>

      {/* ======================================================== */}
      {/* MODE 1: OVERALL SERIES STANDINGS */}
      {/* ======================================================== */}
      {viewMode === 'overall' && (
        <div className="space-y-4">
          {/* Tournament Progress Banner */}
          <div className={`${cardSurfaceClass} rounded-xl p-4 sm:p-5 flex flex-col sm:flex-row items-center justify-between gap-4`}>
            <div className="flex items-center gap-3.5 min-w-0 w-full sm:w-auto">
              <div className="w-12 h-12 rounded-lg bg-[#C7EF69] text-[#0B1709] flex items-center justify-center font-bold shrink-0">
                <Trophy className="w-6 h-6 stroke-[2.5]" />
              </div>
              <div className="min-w-0">
                <span className="tabular-nums text-[10px] font-bold uppercase tracking-wider text-[#C7EF69] bg-[#192A30] px-2.5 py-0.5 rounded-md border border-[#2A3C40] inline-block">
                  {overallMeta.completed_matches} OF {matches.length} MATCHES COMPLETED
                </span>
                <h3 className="text-base sm:text-lg font-bold text-[#F3F4EC] mt-1">
                  India vs Sri Lanka Championship Leaderboard
                </h3>
                <p className="text-xs text-[#A5B4B0]">
                  Points from your submitted India vs Sri Lanka teams decide the tournament champion.
                </p>
              </div>
            </div>

            <div className="text-center sm:text-right shrink-0">
              <span className="text-[10px] uppercase font-bold text-[#A5B4B0]">Tournament Status</span>
              <div className="text-xs font-bold text-[#F3F4EC] bg-[#0A1419] px-3 py-1.5 rounded-lg border border-[#2A3C40] mt-0.5">
                {overallMeta.is_series_concluded
                  ? 'Tournament concluded'
                  : overallMeta.completed_matches === 0
                    ? 'Awaiting first finalized scorecard'
                    : 'Series in progress'}
              </div>
            </div>
          </div>

          {/* Real Data-Driven Top-3 Podium (shown only when managers have scored points) */}
          {!loading && (() => {
            const topThree = displayedOverallTeams.filter((t) => Number(t.total_points) > 0).slice(0, 3);
            if (topThree.length < 2) return null;
            const first = topThree[0];
            const second = topThree[1];
            const third = topThree[2];
            const cardFor = (entry, rankNum, accent, heightClass, borderClass) => {
              if (!entry) return <div className="hidden sm:block" />;
              return (
                <button
                  type="button"
                  key={entry.user_id}
                  onClick={() => onInspectTeam && onInspectTeam(entry.team_id || entry.user_id)}
                  className={`w-full text-center flex flex-col items-center justify-end p-3 sm:p-4 rounded-2xl border transition-colors hover:bg-[#192A30] ${borderClass} ${heightClass}`}
                >
                  <div className="relative mb-2">
                    {rankNum === 1 && <Crown className="w-5 h-5 text-[#E8AC67] mx-auto mb-1" />}
                    <div className="w-11 h-11 sm:w-14 sm:h-14 rounded-full border-2 overflow-hidden bg-[#0A1419] flex items-center justify-center mx-auto" style={{ borderColor: accent }}>
                      {entry.avatar_url ? (
                        <img src={entry.avatar_url} alt={entry.full_name} className="w-full h-full object-cover" />
                      ) : (
                        <span className="font-extrabold text-sm sm:text-base" style={{ color: accent }}>
                          {entry.full_name ? entry.full_name.charAt(0).toUpperCase() : 'U'}
                        </span>
                      )}
                    </div>
                    <span
                      className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-black text-[#0A1419] border border-[#0A1419]"
                      style={{ backgroundColor: accent }}
                    >
                      {rankNum}
                    </span>
                  </div>
                  <div className="text-xs sm:text-sm font-extrabold text-[#F3F4EC] truncate max-w-full mt-1">
                    {entry.fantasy_team_name}
                  </div>
                  <div className="text-[10px] text-[#A5B4B0] truncate max-w-full">
                    {entry.full_name}
                  </div>
                  <div className="text-base sm:text-xl font-black tabular-nums mt-1.5" style={{ color: accent }}>
                    {entry.total_points} <span className="text-[10px] font-bold text-[#A5B4B0]">PTS</span>
                  </div>
                </button>
              );
            };
            return (
              <div className={`${cardSurfaceClass} rounded-2xl p-4 sm:p-5`}>
                <div className="grid grid-cols-3 gap-2.5 sm:gap-4 items-end">
                  {cardFor(second, 2, '#D1D5DB', 'bg-[#0A1419]/90 min-h-[148px] sm:min-h-[168px]', 'border-[#D1D5DB]/35')}
                  {cardFor(first, 1, '#E8AC67', 'bg-gradient-to-b from-[#E8AC67]/14 to-[#0A1419] min-h-[168px] sm:min-h-[196px]', 'border-[#E8AC67]/60')}
                  {cardFor(third, 3, '#CD7F32', 'bg-[#0A1419]/90 min-h-[140px] sm:min-h-[156px]', 'border-[#CD7F32]/35')}
                </div>
              </div>
            );
          })()}

          {/* Overall Standings Table */}
          <div className={`${cardSurfaceClass} rounded-xl overflow-hidden`}>
            <div className="px-3 sm:px-4 py-3.5 border-b border-[#2A3C40] flex flex-wrap items-center justify-between gap-1 bg-[#0A1419]">
              <span className="text-xs font-bold uppercase tracking-wider text-[#A5B4B0] tabular-nums">
                All Enrolled Managers ({displayedOverallTeams.length})
              </span>
              <span className="text-[11px] text-[#C7EF69] font-semibold">
                Ranked by fantasy points
              </span>
            </div>

            {loading ? (
              <div className="py-12 text-center text-sm text-[#A5B4B0]">
                Loading tournament standings...
              </div>
            ) : displayedOverallTeams.length === 0 ? (
              <div className="py-12 text-center text-sm text-[#A5B4B0] space-y-3">
                <p>No fantasy squads enrolled yet.</p>
                <p className="text-xs text-[#C7EF69]">
                  Sign up and build your 11-player squad for the {pairing} series.
                </p>
                {onBuildTeam && matches.some((m) => m.is_selectable || (m.is_active && !m.is_locked)) && (
                  <button
                    onClick={onBuildTeam}
                    className="btn-broadcast-cta px-4 py-2 rounded-lg font-bold text-xs"
                  >
                    ⚡ Build Team
                  </button>
                )}
              </div>
            ) : (
              <div>
                {visibleOverallTeams.map((entry) => {
                  const isChampion = entry.is_champion;
                  const isUserTeam = user && entry.user_id === user.id;
                  const podium = getPodiumConfig(entry.rank, entry.total_points);

                  return (
                    <div
                      key={entry.user_id}
                      onClick={() => onInspectTeam && onInspectTeam(entry.team_id || entry.user_id)}
                      className={`leaderboard-row px-3 sm:px-4 py-3 border-b border-[#2A3C40] last:border-b-0 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-3 cursor-pointer min-w-0 ${
                        podium
                          ? podium.rowBorder
                          : isUserTeam
                            ? 'bg-[#192A30]/50 border-l-[3px] border-l-[#C7EF69]'
                            : ''
                      }`}
                    >
                      {/* Left: Rank Badge, Avatar, Info & Mobile Points */}
                      <div className="flex items-center gap-2.5 sm:gap-4 min-w-0 w-full sm:w-auto sm:flex-1">
                        <div
                          className="w-9 h-9 sm:w-10 sm:h-10 rounded-lg flex items-center justify-center font-bold text-sm shrink-0"
                          title={podium ? podium.label : `Rank #${entry.rank}`}
                        >
                          {podium ? (
                            <div
                              className={`w-full h-full rounded-lg flex flex-col items-center justify-center leading-none ${podium.badgeClass}`}
                            >
                              <podium.Icon className="w-3.5 h-3.5 sm:w-4 sm:h-4 stroke-[2.5]" />
                              <span className="text-[9px] font-bold tabular-nums mt-0.5">#{entry.rank}</span>
                            </div>
                          ) : (
                            <div className="w-full h-full rounded-lg bg-[#0A1419] border border-[#2A3C40] text-[#A5B4B0] flex items-center justify-center font-bold text-xs tabular-nums">
                              #{entry.rank}
                            </div>
                          )}
                        </div>

                        <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-full border border-[#3E5359] overflow-hidden shrink-0 bg-[#0A1419] flex items-center justify-center">
                          {entry.avatar_url ? (
                            <img src={entry.avatar_url} alt={entry.full_name} className="w-full h-full object-cover" />
                          ) : (
                            <span className="text-[#C7EF69] font-bold text-xs">
                              {entry.full_name ? entry.full_name.charAt(0).toUpperCase() : 'U'}
                            </span>
                          )}
                        </div>

                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5 min-w-0">
                            <span className="font-bold text-sm sm:text-base text-[#F3F4EC] truncate">
                              {entry.fantasy_team_name}
                            </span>
                            {isUserTeam && (
                              <span className="shrink-0 whitespace-nowrap px-1.5 py-0.5 rounded-md bg-[#C7EF69] text-[#0B1709] font-bold text-[9px] uppercase">
                                YOU
                              </span>
                            )}
                            {isChampion && (
                              <span className="shrink-0 whitespace-nowrap px-1.5 py-0.5 rounded-md bg-[#E8AC67] text-[#0B1709] font-bold text-[9px] uppercase flex items-center gap-1">
                                <Crown className="w-2.5 h-2.5" />
                                <span className="hidden sm:inline">2026 CHAMPION</span>
                                <span className="sm:hidden">#1</span>
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-1.5 min-w-0 text-xs text-[#A5B4B0] mt-0.5">
                            <span className="truncate">
                              <span className="hidden sm:inline">Manager: </span><strong className="text-[#F3F4EC]">{entry.full_name}</strong>
                            </span>
                            {entry.is_verified && (
                              <span className="shrink-0 whitespace-nowrap inline-flex items-center gap-1 text-[10px] text-[#A5B4B0] bg-[#0A1419] px-1.5 py-0.5 rounded-md border border-[#2A3C40] font-semibold">
                                <CheckCircle2 className="w-2.5 h-2.5 text-[#C7EF69]" />
                                <span className="hidden sm:inline">Account</span>
                              </span>
                            )}
                          </div>
                        </div>

                        {/* Mobile-pinned right-aligned Total Points */}
                        <div className="sm:hidden text-right tabular-nums shrink-0 pl-1">
                          <div className={`text-base font-extrabold leading-tight ${entry.rank === 1 && entry.total_points > 0 ? 'text-[#E8AC67]' : 'text-[#F3F4EC]'}`}>
                            {entry.total_points}
                          </div>
                          <span className="text-[9px] text-[#A5B4B0] font-bold uppercase tracking-wide">PTS</span>
                        </div>
                      </div>

                      {/* Right: Matches, Points & View XI */}
                      <div className="flex items-center justify-between sm:justify-end gap-2 min-w-0 w-full sm:w-auto pl-0 sm:pl-0">
                        <div className="lb-chip-scroll items-center tabular-nums min-w-0">
                          {Object.entries(entry.match_scores || {}).map(([mId, score]) => (
                            <span
                              key={mId}
                              className="shrink-0 whitespace-nowrap text-[10px] font-bold px-2 py-0.5 rounded-md bg-[#0A1419] border border-[#2A3C40] text-[#A5B4B0]"
                            >
                              M{matchesById.get(Number(mId)) ?? mId}:{' '}
                              <strong className="text-[#F3F4EC]">{score}</strong>
                            </span>
                          ))}
                          <span className="shrink-0 whitespace-nowrap text-[11px] text-[#A5B4B0] font-semibold">
                            ({entry.matches_played} lineups)
                          </span>
                        </div>

                        <div className="flex items-center justify-end flex-wrap gap-2 shrink-0">
                          <div className="hidden sm:block text-right tabular-nums">
                            <div className={`text-lg sm:text-xl font-extrabold ${entry.rank === 1 && entry.total_points > 0 ? 'text-[#E8AC67]' : 'text-[#F3F4EC]'}`}>
                              {entry.total_points}{' '}
                              <span className="text-xs text-[#A5B4B0] font-semibold">PTS</span>
                            </div>
                            <span className="text-[10px] text-[#A5B4B0] block">Cumulative Total</span>
                          </div>

                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onInspectTeam && onInspectTeam(entry.team_id || entry.user_id);
                            }}
                            className="shrink-0 px-2.5 py-2 sm:py-1.5 rounded-lg bg-[#192A30] hover:bg-[#C7EF69] hover:text-[#0B1709] border border-[#2A3C40] text-[#F3F4EC] text-[11px] font-bold flex items-center gap-1.5"
                            title={`View ${entry.fantasy_team_name} XI`}
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>View XI</span>
                          </button>

                          {user?.is_admin && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleAdminRemoveTeam(
                                  entry.team_id || entry.user_id,
                                  entry.fantasy_team_name,
                                  entry.full_name
                                );
                              }}
                              disabled={deletingTeamId === (entry.team_id || entry.user_id)}
                              title="Admin only: Permanently remove this team from tournament leaderboard"
                              className="px-2.5 py-1.5 rounded-lg bg-red-950/80 hover:bg-red-800 border border-red-500/60 text-red-200 hover:text-white text-[10px] font-bold uppercase tracking-wider flex items-center gap-1"
                            >
                              <Trash2 className="w-3.5 h-3.5 text-red-400" />
                              <span>{deletingTeamId === (entry.team_id || entry.user_id) ? 'Removing...' : 'Remove'}</span>
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
                {displayedOverallTeams.length > visibleLimit && (
                  <div className="p-4 text-center bg-[#0A1419]">
                    <button
                      type="button"
                      onClick={() => setVisibleLimit((n) => n + 50)}
                      className="px-4 py-2 rounded-lg bg-[#192A30] hover:bg-[#2A3C40] text-[#F3F4EC] text-xs font-bold border border-[#2A3C40]"
                    >
                      Show 50 more ({displayedOverallTeams.length - visibleLimit} remaining)
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* MODE 2: MATCH-BY-MATCH LEADERBOARD */}
      {/* ======================================================== */}
      {viewMode === 'match' && (
        <div className="space-y-4">
          {!isMatchCompleted ? (
            <div className={`${cardSurfaceClass} rounded-xl p-4 sm:p-5 flex flex-col sm:flex-row items-center justify-between gap-4`}>
              <div className="flex items-center gap-3.5 min-w-0 w-full sm:w-auto">
                <div className="w-12 h-12 rounded-lg bg-[#192A30] border border-[#2A3C40] flex items-center justify-center shrink-0">
                  <Clock className="w-6 h-6 text-[#C7EF69]" />
                </div>
                <div className="min-w-0">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#C7EF69] bg-[#192A30] px-2.5 py-0.5 rounded-md border border-[#2A3C40] inline-block max-w-full truncate">
                    T20I • {matchInfo?.title || 'India vs Sri Lanka'}
                  </span>
                  <h3 className="text-base sm:text-lg font-bold text-[#F3F4EC] mt-1">
                    {matchInfo?.venue || 'Stadium Venue'}
                  </h3>
                  <p className="text-xs text-[#A5B4B0]">
                    Lineup selections lock at the deadline. Points update after administrator score entry.
                  </p>
                </div>
              </div>

              <div className="text-center sm:text-right shrink-0">
                <span className="text-[10px] uppercase font-bold text-[#A5B4B0]">Match Phase</span>
                <div className="text-xs font-bold text-[#F3F4EC] bg-[#0A1419] px-3 py-1.5 rounded-lg border border-[#2A3C40] mt-0.5 tabular-nums">
                  0 PTS (Pre-Match Registration)
                </div>
              </div>
            </div>
          ) : (
            matchLeaderboardData.length > 0 &&
            matchLeaderboardData[0].total_points > 0 && (
              <div className="relative overflow-hidden bg-[#111F24] border border-[#E8AC67]/60 rounded-xl p-4 sm:p-5">
                <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
                  <div className="flex flex-col sm:flex-row items-center gap-3 sm:gap-4 text-center sm:text-left min-w-0">
                    <div className="w-14 h-14 rounded-xl bg-[#E8AC67] flex items-center justify-center shrink-0">
                      <Crown className="w-8 h-8 text-[#0B1709] stroke-[2.5]" />
                    </div>
                    <div className="min-w-0">
                      <span className="text-[11px] font-bold uppercase tracking-widest text-[#E8AC67] flex items-center gap-1.5 justify-center sm:justify-start">
                        {matchLeaderboardData.filter((t) => t.rank === 1).length > 1
                          ? 'JOINT MATCH WINNERS'
                          : 'MATCH WINNER'}
                      </span>
                      <h3 className="text-xl sm:text-2xl font-extrabold text-[#F3F4EC] break-words">
                        {matchLeaderboardData
                          .filter((t) => t.rank === 1)
                          .map((t) => t.fantasy_team_name)
                          .join(' • ')}
                      </h3>
                      <p className="text-xs text-[#A5B4B0]">
                        Manager: <strong className="text-[#F3F4EC]">{matchLeaderboardData[0].full_name}</strong> • Match:{' '}
                        {matchInfo?.title}
                      </p>
                    </div>
                  </div>

                  <div className="text-center sm:text-right">
                    <span className="text-[10px] uppercase font-bold text-[#A5B4B0]">Winning Score</span>
                    <div className="text-3xl font-extrabold text-[#E8AC67] tabular-nums">
                      {matchLeaderboardData[0].total_points}{' '}
                      <span className="text-sm text-[#A5B4B0]">PTS</span>
                    </div>
                    <button
                      onClick={() => onInspectTeam(matchLeaderboardData[0].team_id)}
                      className="btn-broadcast-cta mt-2 px-3.5 py-1.5 rounded-lg font-bold text-xs uppercase tracking-wider flex items-center gap-1.5 mx-auto sm:ml-auto"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      View Pitch Lineup
                    </button>
                  </div>
                </div>
              </div>
            )
          )}

          {/* Match Leaderboard Table */}
          <div className={`${cardSurfaceClass} rounded-xl overflow-hidden`}>
            <div className="px-3 sm:px-4 py-3.5 border-b border-[#2A3C40] flex flex-col sm:flex-row sm:items-center justify-between gap-1 bg-[#0A1419]">
              <span className="text-xs font-bold uppercase tracking-wider text-[#A5B4B0] tabular-nums">
                Match Lineups ({displayedMatchTeams.length})
              </span>
              <span className="text-[11px] text-[#A5B4B0] font-semibold">
                Tap a team to open its XI
              </span>
            </div>

            {loading ? (
              <div className="py-12 text-center text-sm text-[#A5B4B0]">
                Loading match standings...
              </div>
            ) : displayedMatchTeams.length === 0 ? (
              <div className="py-12 text-center text-sm text-[#A5B4B0] space-y-3">
                <p>No fantasy squads submitted for this fixture yet.</p>
                <p className="text-xs text-[#C7EF69]">
                  Select your 11 players for this game in the Squad Builder to join this leaderboard!
                </p>
                {onBuildTeam && matches.some((m) => m.is_selectable || (m.is_active && !m.is_locked)) && (
                  <button
                    onClick={onBuildTeam}
                    className="btn-broadcast-cta px-4 py-2 rounded-lg font-bold text-xs"
                  >
                    ⚡ Build Team
                  </button>
                )}
              </div>
            ) : (
              <div>
                {visibleMatchTeams.map((team) => {
                  const isFirst = team.rank === 1 && isMatchCompleted && team.total_points > 0;
                  const isUserTeam = user && team.user_id === user.id;
                  const podium = getPodiumConfig(team.rank, team.total_points);

                  return (
                    <div
                      key={team.team_id}
                      onClick={() => onInspectTeam && onInspectTeam(team.team_id || team.user_id)}
                      className={`leaderboard-row px-3 sm:px-4 py-3 border-b border-[#2A3C40] last:border-b-0 flex flex-col min-[480px]:flex-row min-[480px]:items-center justify-between gap-2.5 cursor-pointer min-w-0 ${
                        podium
                          ? podium.rowBorder
                          : isUserTeam
                            ? 'bg-[#192A30]/50 border-l-[3px] border-l-[#C7EF69]'
                            : ''
                      }`}
                    >
                      {/* Rank & User Info */}
                      <div className="flex items-center gap-2 sm:gap-3 min-w-0 w-full min-[480px]:w-auto min-[480px]:flex-1">
                        <div
                          className="w-9 h-9 sm:w-10 sm:h-10 rounded-lg flex items-center justify-center font-bold text-sm shrink-0"
                          title={podium ? podium.label : `Rank #${team.rank}`}
                        >
                          {podium ? (
                            <div
                              className={`w-full h-full rounded-lg flex flex-col items-center justify-center leading-none ${podium.badgeClass}`}
                            >
                              <podium.Icon className="w-3.5 h-3.5 sm:w-4 sm:h-4 stroke-[2.5]" />
                              <span className="text-[9px] font-bold tabular-nums mt-0.5">#{team.rank}</span>
                            </div>
                          ) : (
                            <div className="w-full h-full rounded-lg bg-[#0A1419] border border-[#2A3C40] text-[#A5B4B0] flex items-center justify-center font-bold text-xs tabular-nums">
                              #{team.rank}
                            </div>
                          )}
                        </div>

                        <span
                          className={`hidden sm:inline-flex eng-rank-movement ${
                            team.rank_movement > 0
                              ? 'eng-up'
                              : team.rank_movement < 0
                                ? 'eng-down'
                                : 'eng-neutral'
                          }`}
                          title={
                            team.previous_rank == null
                              ? 'No previous recorded rank'
                              : `Previous rank: ${team.previous_rank}`
                          }
                        >
                          {team.rank_movement == null
                            ? '—'
                            : team.rank_movement > 0
                              ? `▲ ${team.rank_movement}`
                              : team.rank_movement < 0
                                ? `▼ ${Math.abs(team.rank_movement)}`
                                : '• 0'}
                        </span>

                        <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-full border border-[#3E5359] overflow-hidden shrink-0 bg-[#0A1419] flex items-center justify-center">
                          {team.avatar_url ? (
                            <img src={team.avatar_url} alt={team.full_name} className="w-full h-full object-cover" />
                          ) : (
                            <span className="text-[#C7EF69] font-bold text-xs">
                              {team.full_name ? team.full_name.charAt(0).toUpperCase() : 'U'}
                            </span>
                          )}
                        </div>

                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5 min-w-0">
                            <span className="font-bold text-sm sm:text-base text-[#F3F4EC] truncate">
                              {team.fantasy_team_name}
                            </span>
                            {isUserTeam && (
                              <span className="shrink-0 whitespace-nowrap px-1.5 py-0.5 rounded-md bg-[#C7EF69] text-[#0B1709] font-bold text-[9px] uppercase">
                                YOU
                              </span>
                            )}
                            {isFirst && (
                              <span className="shrink-0 whitespace-nowrap px-1.5 py-0.5 rounded-md bg-[#E8AC67] text-[#0B1709] font-bold text-[9px] uppercase">
                                <span className="hidden sm:inline">GOLD WINNER</span>
                                <span className="sm:hidden">#1</span>
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-1.5 min-w-0 text-xs text-[#A5B4B0] mt-0.5">
                            <span className="truncate">
                              <span className="hidden sm:inline">Manager: </span><strong className="text-[#F3F4EC]">{team.full_name}</strong>
                            </span>
                            {team.is_verified && (
                              <span className="shrink-0 whitespace-nowrap inline-flex items-center gap-1 text-[10px] text-[#A5B4B0] bg-[#0A1419] px-1.5 py-0.5 rounded-md border border-[#2A3C40] font-semibold">
                                <CheckCircle2 className="w-2.5 h-2.5 text-[#C7EF69]" />
                                <span className="hidden sm:inline">Account</span>
                              </span>
                            )}
                          </div>
                        </div>

                        {/* Mobile-pinned right-aligned Match Points */}
                        <div className="min-[480px]:hidden text-right tabular-nums shrink-0 pl-1">
                          <div className={`text-base font-extrabold leading-tight ${team.rank === 1 && team.total_points > 0 ? 'text-[#E8AC67]' : 'text-[#F3F4EC]'}`}>
                            {team.total_points}
                          </div>
                          <span className="text-[9px] text-[#A5B4B0] font-bold uppercase tracking-wide">PTS</span>
                        </div>
                      </div>

                      {/* Points & View XI */}
                      <div className="flex items-center justify-between min-[480px]:justify-end flex-wrap gap-2 w-full min-[480px]:w-auto shrink-0">
                        <span className="min-[480px]:hidden inline-flex items-center gap-1.5 text-[10px] text-[#A5B4B0] font-semibold">
                          <span
                            className={`eng-rank-movement ${
                              team.rank_movement > 0
                                ? 'eng-up'
                                : team.rank_movement < 0
                                  ? 'eng-down'
                                  : 'eng-neutral'
                            }`}
                          >
                            {team.rank_movement == null
                              ? '—'
                              : team.rank_movement > 0
                                ? `▲ ${team.rank_movement}`
                                : team.rank_movement < 0
                                  ? `▼ ${Math.abs(team.rank_movement)}`
                                  : '• 0'}
                          </span>
                          {isMatchCompleted ? 'Final score' : 'Pre-match'}
                        </span>

                        <div className="hidden min-[480px]:block text-right tabular-nums">
                          <div className={`text-base sm:text-lg font-extrabold ${team.rank === 1 && team.total_points > 0 ? 'text-[#E8AC67]' : 'text-[#F3F4EC]'}`}>
                            {team.total_points}{' '}
                            <span className="text-xs text-[#A5B4B0] font-semibold">PTS</span>
                          </div>
                          <span className="text-[10px] text-[#A5B4B0] hidden sm:inline">
                            {isMatchCompleted ? 'Final Match Score' : 'Pre-Match (Ready)'}
                          </span>
                        </div>

                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onInspectTeam && onInspectTeam(team.team_id || team.user_id);
                          }}
                          className="shrink-0 px-2.5 py-2 sm:py-1.5 rounded-lg bg-[#192A30] hover:bg-[#C7EF69] hover:text-[#0B1709] border border-[#2A3C40] text-[#F3F4EC] text-[11px] font-bold flex items-center gap-1.5"
                          title={`View ${team.fantasy_team_name} XI`}
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>View XI</span>
                        </button>

                        {user?.is_admin && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleAdminRemoveTeam(
                                team.team_id || team.user_id,
                                team.fantasy_team_name,
                                team.full_name
                              );
                            }}
                            disabled={deletingTeamId === (team.team_id || team.user_id)}
                            title="Admin only: Permanently remove this team from tournament leaderboard"
                            className="px-2.5 py-1.5 rounded-lg bg-red-950/80 hover:bg-red-800 border border-red-500/60 text-red-200 hover:text-white text-[10px] font-bold uppercase tracking-wider flex items-center gap-1"
                          >
                            <Trash2 className="w-3.5 h-3.5 text-red-400" />
                            <span>{deletingTeamId === (team.team_id || team.user_id) ? 'Removing...' : 'Remove'}</span>
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
                {displayedMatchTeams.length > visibleLimit && (
                  <div className="p-4 text-center bg-[#0A1419]">
                    <button
                      type="button"
                      onClick={() => setVisibleLimit((n) => n + 50)}
                      className="px-4 py-2 rounded-lg bg-[#192A30] hover:bg-[#2A3C40] text-[#F3F4EC] text-xs font-bold border border-[#2A3C40]"
                    >
                      Show 50 more ({displayedMatchTeams.length - visibleLimit} remaining)
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default Leaderboard;
