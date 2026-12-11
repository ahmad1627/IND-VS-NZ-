import { pairing } from '../utils/competition';
import React, { useState, useEffect, useMemo } from 'react';
import {
  Trophy,
  Medal,
  Crown,
  Eye,
  Calendar,
  Sparkles,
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
      rowBorder: 'border-l-4 border-l-[#FBBF24] bg-amber-400/[0.06]',
      badgeClass:
        'bg-linear-to-br from-[#FBBF24] to-[#F59E0B] text-[#09111E] border border-amber-200/70 shadow-md shadow-amber-500/20',
      Icon: Crown,
      label: 'Rank 1 Gold',
    };
  }
  if (rank === 2) {
    return {
      rowBorder: 'border-l-4 border-l-slate-300 bg-slate-300/[0.04]',
      badgeClass:
        'bg-linear-to-br from-slate-200 to-slate-400 text-[#09111E] border border-white/60 shadow-md',
      Icon: Medal,
      label: 'Rank 2 Silver',
    };
  }
  if (rank === 3) {
    return {
      rowBorder: 'border-l-4 border-l-amber-600 bg-amber-700/[0.05]',
      badgeClass:
        'bg-linear-to-br from-amber-500 to-amber-700 text-white border border-amber-400/50 shadow-md',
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
          { signal: controller.signal }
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

  const cardSurfaceClass =
    'bg-[#0D172A] border border-slate-400/15 shadow-[0_18px_42px_rgba(0,0,0,0.34),inset_0_1px_0_rgba(255,255,255,0.05)]';

  return (
    <div className="leaderboard-shell w-full max-w-5xl mx-auto space-y-5">
      {viewMode === 'match' && (
        <div className="text-xs text-slate-300 bg-[#0D172A]/90 border border-slate-400/15 rounded-xl px-4 py-3">
          Fantasy points: admin-verified scorecard · Refreshes every 15 seconds.{' '}
          {matchInfo?.stats_updated_at
            ? `Last saved: ${new Date(matchInfo.stats_updated_at).toLocaleString()}`
            : 'No verified live statistics saved yet.'}
        </div>
      )}

      {loadError && (
        <div
          role="alert"
          className="p-3.5 bg-amber-950/60 border border-amber-500/60 rounded-xl text-xs text-amber-200 flex items-center justify-between gap-3"
        >
          <span>{loadError}</span>
          <button
            onClick={() => setRevision((n) => n + 1)}
            className="px-3 py-1 rounded-lg bg-amber-400 text-[#09111E] font-black text-xs"
          >
            Retry
          </button>
        </div>
      )}

      {/* Top Header Card & View Mode Switcher */}
      <div className={`${cardSurfaceClass} rounded-2xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4`}>
        <div>
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-amber-400/15 border border-amber-400/35 flex items-center justify-center">
              <Trophy className="w-5 h-5 text-amber-400" />
            </div>
            <h2 className="text-lg sm:text-xl font-black text-white uppercase tracking-wider">
              {pairing} Fantasy Leaderboard
            </h2>
          </div>
          <p className="text-xs text-slate-400 mt-1.5">
            Points use verified scorecards • Captain 2X • Vice-Captain 1.5X • Optional one-time boosters
          </p>
        </div>

        {/* View Mode Switcher */}
        <div className="flex items-center bg-[#060D1A]/85 border border-white/10 p-1 rounded-xl gap-1">
          <button
            onClick={() => setViewMode('overall')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-black transition-all flex items-center gap-1.5 ${
              viewMode === 'overall'
                ? 'btn-broadcast-cta'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            <Award className="w-3.5 h-3.5" />
            Overall Series Standings
          </button>
          <button
            onClick={() => setViewMode('match')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-black transition-all flex items-center gap-1.5 ${
              viewMode === 'match'
                ? 'btn-broadcast-cta'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            <Calendar className="w-3.5 h-3.5" />
            Match-by-Match
          </button>
        </div>
      </div>

      {/* Quick Action Banner */}
      {onBuildTeam && matches.some((m) => m.is_selectable || (m.is_active && !m.is_locked)) && (
        <div className={`${cardSurfaceClass} rounded-2xl p-4 flex flex-col sm:flex-row items-center justify-between gap-3 border-amber-400/25`}>
          <div className="flex items-center gap-3 text-center sm:text-left">
            <div className="w-10 h-10 rounded-xl bg-linear-to-br from-[#FBBF24] to-[#F59E0B] text-[#09111E] flex items-center justify-center font-black shrink-0 shadow">
              ⚡
            </div>
            <div>
              <div className="flex items-center gap-2 justify-center sm:justify-start flex-wrap">
                <span className="text-sm font-black text-white">
                  The current fixture is open for fantasy team selection
                </span>
                <span className="px-2 py-0.5 rounded-md bg-white/[0.06] text-slate-300 font-bold text-[10px] border border-white/10">
                  December 2026
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                Pick 11 players, Captain and Vice-Captain. Power boosters are optional.
              </p>
            </div>
          </div>
          <button
            onClick={onBuildTeam}
            className="btn-broadcast-cta w-full sm:w-auto px-5 py-2.5 rounded-xl font-black text-xs flex items-center justify-center gap-2 shrink-0"
          >
            <Sparkles className="w-4 h-4" />
            Build / Edit Squad 11
          </button>
        </div>
      )}

      {/* Filter and Match Selector Bar */}
      <div className={`${cardSurfaceClass} rounded-2xl p-3.5 flex flex-wrap items-center justify-between gap-3`}>
        <div className="relative flex-1 min-w-[200px] max-w-sm">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search manager or team name..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-[#060D1A]/85 border border-white/10 rounded-xl pl-9 pr-3 py-1.5 text-xs text-white placeholder-slate-400 focus:outline-none focus:border-amber-400"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {user && (
            <button
              onClick={() => setFilterMyTeamOnly(!filterMyTeamOnly)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all border ${
                filterMyTeamOnly
                  ? 'btn-broadcast-cta border-amber-300'
                  : 'bg-[#060D1A]/80 text-slate-300 border-white/10 hover:bg-white/[0.06]'
              }`}
            >
              {filterMyTeamOnly ? 'Showing My Team Only ✓' : 'Filter: Show My Team'}
            </button>
          )}

          {viewMode === 'match' && (
            <div className="flex items-center gap-2">
              <label className="text-xs font-bold text-slate-300">Fixture:</label>
              <select
                value={selectedMatchId}
                onChange={(e) => setSelectedMatchId(Number(e.target.value))}
                className="bg-[#060D1A]/90 border border-white/15 rounded-xl px-3 py-1.5 text-xs font-bold text-amber-300 focus:outline-none focus:border-amber-400 cursor-pointer"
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
          <div className={`${cardSurfaceClass} rounded-2xl p-5 flex flex-col sm:flex-row items-center justify-between gap-4`}>
            <div className="flex items-center gap-3.5">
              <div className="w-12 h-12 rounded-xl bg-linear-to-br from-[#FBBF24] to-[#F59E0B] text-[#09111E] flex items-center justify-center font-black shadow-md shrink-0">
                <Trophy className="w-6 h-6 stroke-[2.5]" />
              </div>
              <div>
                <span className="tabular-nums text-[10px] font-black uppercase tracking-wider text-amber-300 bg-amber-500/10 px-2.5 py-0.5 rounded border border-amber-400/35">
                  {overallMeta.completed_matches} OF {matches.length} MATCHES COMPLETED
                </span>
                <h3 className="text-base sm:text-lg font-black text-white mt-1">
                  South Africa vs Bangladesh Championship Leaderboard
                </h3>
                <p className="text-xs text-slate-400">
                  Points from your submitted South Africa vs Bangladesh teams decide the tournament champion.
                </p>
              </div>
            </div>

            <div className="text-center sm:text-right shrink-0">
              <span className="text-[10px] uppercase font-bold text-slate-400">Tournament Status</span>
              <div className="text-xs font-black text-amber-300 bg-[#060D1A]/85 px-3 py-1.5 rounded-lg border border-white/10 mt-0.5">
                {overallMeta.is_series_concluded
                  ? 'Tournament concluded'
                  : overallMeta.completed_matches === 0
                    ? 'Awaiting first finalized scorecard'
                    : 'Series in progress'}
              </div>
            </div>
          </div>

          {/* Overall Standings Table */}
          <div className={`${cardSurfaceClass} rounded-2xl overflow-hidden`}>
            <div className="px-4 py-3.5 border-b border-white/10 flex items-center justify-between bg-[#060D1A]/60">
              <span className="text-xs font-extrabold uppercase tracking-wider text-slate-300 tabular-nums">
                All Enrolled Managers ({displayedOverallTeams.length})
              </span>
              <span className="text-[11px] text-amber-400 font-semibold">
                Ranked by fantasy points
              </span>
            </div>

            {loading ? (
              <div className="py-12 text-center text-sm text-amber-300">
                Loading tournament standings...
              </div>
            ) : displayedOverallTeams.length === 0 ? (
              <div className="py-12 text-center text-sm text-slate-400 space-y-3">
                <p>No fantasy squads enrolled yet.</p>
                <p className="text-xs text-amber-400">
                  Sign up and build your 11-player squad for the {pairing} series.
                </p>
                {onBuildTeam && matches.some((m) => m.is_selectable || (m.is_active && !m.is_locked)) && (
                  <button
                    onClick={onBuildTeam}
                    className="btn-broadcast-cta px-4 py-2 rounded-xl font-black text-xs"
                  >
                    ⚡ Build Team
                  </button>
                )}
              </div>
            ) : (
              <div className="divide-y divide-white/[0.06]">
                {visibleOverallTeams.map((entry) => {
                  const isChampion = entry.is_champion;
                  const isUserTeam = user && entry.user_id === user.id;
                  const podium = getPodiumConfig(entry.rank, entry.total_points);

                  return (
                    <div
                      key={entry.user_id}
                      onClick={() => onInspectTeam && onInspectTeam(entry.team_id || entry.user_id)}
                      className={`leaderboard-row px-4 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-all hover:bg-white/[0.04] cursor-pointer ${
                        podium
                          ? podium.rowBorder
                          : isUserTeam
                            ? 'bg-amber-950/25 border-l-4 border-l-amber-400'
                            : ''
                      }`}
                    >
                      {/* Left: Rank Badge, Avatar & Info */}
                      <div className="flex items-center gap-3 sm:gap-4 min-w-0">
                        <div
                          className="w-10 h-10 rounded-xl flex items-center justify-center font-black text-sm shrink-0"
                          title={podium ? podium.label : `Rank #${entry.rank}`}
                        >
                          {podium ? (
                            <div
                              className={`w-full h-full rounded-xl flex flex-col items-center justify-center leading-none ${podium.badgeClass}`}
                            >
                              <podium.Icon className="w-4 h-4 stroke-[2.5]" />
                              <span className="text-[9px] font-black tabular-nums mt-0.5">#{entry.rank}</span>
                            </div>
                          ) : (
                            <div className="w-full h-full rounded-xl bg-[#060D1A]/90 border border-white/10 text-slate-300 flex items-center justify-center font-bold text-xs tabular-nums">
                              #{entry.rank}
                            </div>
                          )}
                        </div>

                        <div className="w-10 h-10 rounded-full border border-amber-400/70 overflow-hidden shrink-0 bg-[#060D1A] flex items-center justify-center shadow">
                          {entry.avatar_url ? (
                            <img src={entry.avatar_url} alt={entry.full_name} className="w-full h-full object-cover" />
                          ) : (
                            <span className="text-amber-300 font-bold text-xs">
                              {entry.full_name ? entry.full_name.charAt(0).toUpperCase() : 'U'}
                            </span>
                          )}
                        </div>

                        <div className="min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-extrabold text-sm sm:text-base text-white truncate">
                              {entry.fantasy_team_name}
                            </span>
                            {isUserTeam && (
                              <span className="px-1.5 py-0.5 rounded bg-amber-400 text-[#09111E] font-black text-[9px] uppercase shadow">
                                YOU
                              </span>
                            )}
                            {isChampion && (
                              <span className="px-1.5 py-0.5 rounded bg-amber-400 text-[#09111E] font-black text-[9px] uppercase shadow flex items-center gap-1">
                                <Sparkles className="w-2.5 h-2.5" />
                                2026 CHAMPION
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-1.5 flex-wrap text-xs text-slate-400 mt-0.5">
                            <span>
                              Manager: <strong className="text-slate-200">{entry.full_name}</strong>
                            </span>
                            {entry.is_verified && (
                              <span className="inline-flex items-center gap-1 text-[10px] text-slate-300 bg-[#060D1A]/80 px-1.5 py-0.5 rounded border border-white/10 font-semibold">
                                <CheckCircle2 className="w-2.5 h-2.5 text-emerald-400" />
                                Account
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Right: Matches, Points & View XI */}
                      <div className="flex items-center justify-between sm:justify-end gap-3 pl-12 sm:pl-0">
                        <div className="flex items-center gap-1.5 flex-wrap tabular-nums">
                          {Object.entries(entry.match_scores || {}).map(([mId, score]) => (
                            <span
                              key={mId}
                              className="text-[10px] font-bold px-2 py-0.5 rounded bg-[#060D1A]/90 border border-white/10 text-slate-300"
                            >
                              M{matchesById.get(Number(mId)) ?? mId}:{' '}
                              <strong className="text-amber-300">{score}</strong>
                            </span>
                          ))}
                          <span className="text-[11px] text-slate-400 font-semibold ml-1">
                            ({entry.matches_played} lineups)
                          </span>
                        </div>

                        <div className="flex items-center gap-2.5 shrink-0">
                          <div className="text-right tabular-nums">
                            <div className="text-lg sm:text-xl font-black text-amber-400">
                              {entry.total_points}{' '}
                              <span className="text-xs text-slate-400 font-semibold">PTS</span>
                            </div>
                            <span className="text-[10px] text-slate-400 block">Cumulative Total</span>
                          </div>

                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onInspectTeam && onInspectTeam(entry.team_id || entry.user_id);
                            }}
                            className="px-2.5 py-1.5 rounded-xl bg-white/[0.05] hover:bg-amber-400 hover:text-[#09111E] border border-white/10 text-slate-200 text-[11px] font-bold flex items-center gap-1.5 transition-colors"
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
                              className="px-2.5 py-1.5 rounded-xl bg-red-950/80 hover:bg-red-800 border border-red-500/60 text-red-200 hover:text-white text-[10px] font-black uppercase tracking-wider transition-all flex items-center gap-1"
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
                  <div className="p-4 text-center bg-[#060D1A]/50">
                    <button
                      type="button"
                      onClick={() => setVisibleLimit((n) => n + 50)}
                      className="px-4 py-2 rounded-xl bg-white/[0.06] hover:bg-white/[0.1] text-amber-300 text-xs font-bold border border-white/10"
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
            <div className={`${cardSurfaceClass} rounded-2xl p-5 flex flex-col sm:flex-row items-center justify-between gap-4`}>
              <div className="flex items-center gap-3.5">
                <div className="w-12 h-12 rounded-xl bg-amber-400/15 border border-amber-400/40 flex items-center justify-center shrink-0">
                  <Clock className="w-6 h-6 text-amber-400" />
                </div>
                <div>
                  <span className="text-[10px] font-black uppercase tracking-wider text-amber-300 bg-amber-500/10 px-2.5 py-0.5 rounded border border-amber-400/35">
                    T20I • {matchInfo?.title || 'South Africa vs Bangladesh'}
                  </span>
                  <h3 className="text-base sm:text-lg font-black text-white mt-1">
                    {matchInfo?.venue || 'Stadium Venue'}
                  </h3>
                  <p className="text-xs text-slate-400">
                    Lineup selections lock at the deadline. Points update after administrator score entry.
                  </p>
                </div>
              </div>

              <div className="text-center sm:text-right shrink-0">
                <span className="text-[10px] uppercase font-bold text-slate-400">Match Phase</span>
                <div className="text-xs font-black text-amber-300 bg-[#060D1A]/85 px-3 py-1.5 rounded-lg border border-white/10 mt-0.5 tabular-nums">
                  0 PTS (Pre-Match Registration)
                </div>
              </div>
            </div>
          ) : (
            matchLeaderboardData.length > 0 &&
            matchLeaderboardData[0].total_points > 0 && (
              <div className="relative overflow-hidden bg-linear-to-r from-amber-500/20 via-[#0D172A] to-amber-500/10 border-2 border-amber-400/80 rounded-2xl p-6 shadow-2xl gold-glow">
                <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
                  <div className="flex items-center gap-4 text-center sm:text-left">
                    <div className="w-16 h-16 rounded-2xl bg-linear-to-br from-[#FBBF24] to-[#F59E0B] flex items-center justify-center shadow-lg shadow-amber-500/30">
                      <Crown className="w-9 h-9 text-[#09111E] stroke-[2.5]" />
                    </div>
                    <div>
                      <span className="text-[11px] font-black uppercase tracking-widest text-amber-300 flex items-center gap-1.5 justify-center sm:justify-start">
                        <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                        {matchLeaderboardData.filter((t) => t.rank === 1).length > 1
                          ? 'JOINT MATCH WINNERS'
                          : 'MATCH WINNER'}
                      </span>
                      <h3 className="text-xl sm:text-2xl font-black text-white">
                        {matchLeaderboardData
                          .filter((t) => t.rank === 1)
                          .map((t) => t.fantasy_team_name)
                          .join(' • ')}
                      </h3>
                      <p className="text-xs text-slate-200">
                        Manager: <strong className="text-white">{matchLeaderboardData[0].full_name}</strong> • Match:{' '}
                        {matchInfo?.title}
                      </p>
                    </div>
                  </div>

                  <div className="text-center sm:text-right">
                    <span className="text-[10px] uppercase font-bold text-slate-300">Winning Score</span>
                    <div className="text-3xl font-black text-amber-400 tabular-nums">
                      {matchLeaderboardData[0].total_points}{' '}
                      <span className="text-sm text-slate-300">PTS</span>
                    </div>
                    <button
                      onClick={() => onInspectTeam(matchLeaderboardData[0].team_id)}
                      className="btn-broadcast-cta mt-2 px-3.5 py-1.5 rounded-xl font-black text-xs uppercase tracking-wider flex items-center gap-1.5 mx-auto sm:ml-auto"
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
          <div className={`${cardSurfaceClass} rounded-2xl overflow-hidden`}>
            <div className="px-4 py-3.5 border-b border-white/10 flex items-center justify-between bg-[#060D1A]/60">
              <span className="text-xs font-extrabold uppercase tracking-wider text-slate-300 tabular-nums">
                Match Lineups ({displayedMatchTeams.length})
              </span>
              <span className="text-[11px] text-slate-400 font-semibold">
                Click any row to inspect 2D pitch formation &amp; breakdown
              </span>
            </div>

            {loading ? (
              <div className="py-12 text-center text-sm text-amber-300">
                Loading match standings...
              </div>
            ) : displayedMatchTeams.length === 0 ? (
              <div className="py-12 text-center text-sm text-slate-400 space-y-3">
                <p>No fantasy squads submitted for this fixture yet.</p>
                <p className="text-xs text-amber-400">
                  Select your 11 players for this game in the Squad Builder to join this leaderboard!
                </p>
                {onBuildTeam && matches.some((m) => m.is_selectable || (m.is_active && !m.is_locked)) && (
                  <button
                    onClick={onBuildTeam}
                    className="btn-broadcast-cta px-4 py-2 rounded-xl font-black text-xs"
                  >
                    ⚡ Build Team
                  </button>
                )}
              </div>
            ) : (
              <div className="divide-y divide-white/[0.06]">
                {visibleMatchTeams.map((team) => {
                  const isFirst = team.rank === 1 && isMatchCompleted && team.total_points > 0;
                  const isUserTeam = user && team.user_id === user.id;
                  const podium = getPodiumConfig(team.rank, team.total_points);

                  return (
                    <div
                      key={team.team_id}
                      onClick={() => onInspectTeam && onInspectTeam(team.team_id || team.user_id)}
                      className={`leaderboard-row px-4 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 cursor-pointer transition-all hover:bg-white/[0.04] ${
                        podium
                          ? podium.rowBorder
                          : isUserTeam
                            ? 'bg-amber-950/25 border-l-4 border-l-amber-400'
                            : ''
                      }`}
                    >
                      {/* Rank & User Info */}
                      <div className="flex items-center gap-3 sm:gap-4 min-w-0">
                        <div
                          className="w-10 h-10 rounded-xl flex items-center justify-center font-black text-sm shrink-0"
                          title={podium ? podium.label : `Rank #${team.rank}`}
                        >
                          {podium ? (
                            <div
                              className={`w-full h-full rounded-xl flex flex-col items-center justify-center leading-none ${podium.badgeClass}`}
                            >
                              <podium.Icon className="w-4 h-4 stroke-[2.5]" />
                              <span className="text-[9px] font-black tabular-nums mt-0.5">#{team.rank}</span>
                            </div>
                          ) : (
                            <div className="w-full h-full rounded-xl bg-[#060D1A]/90 border border-white/10 text-slate-300 flex items-center justify-center font-bold text-xs tabular-nums">
                              #{team.rank}
                            </div>
                          )}
                        </div>

                        <span
                          className={`eng-rank-movement ${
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

                        <div className="w-10 h-10 rounded-full border border-amber-400/70 overflow-hidden shrink-0 bg-[#060D1A] flex items-center justify-center shadow">
                          {team.avatar_url ? (
                            <img src={team.avatar_url} alt={team.full_name} className="w-full h-full object-cover" />
                          ) : (
                            <span className="text-amber-300 font-bold text-xs">
                              {team.full_name ? team.full_name.charAt(0).toUpperCase() : 'U'}
                            </span>
                          )}
                        </div>

                        <div className="min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-extrabold text-sm sm:text-base text-white truncate">
                              {team.fantasy_team_name}
                            </span>
                            {isUserTeam && (
                              <span className="px-1.5 py-0.5 rounded bg-amber-400 text-[#09111E] font-black text-[9px] uppercase shadow">
                                YOU
                              </span>
                            )}
                            {isFirst && (
                              <span className="px-1.5 py-0.5 rounded bg-amber-400 text-[#09111E] font-black text-[9px] uppercase shadow">
                                GOLD WINNER
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-1.5 flex-wrap text-xs text-slate-400 mt-0.5">
                            <span>
                              Manager: <strong className="text-slate-200">{team.full_name}</strong>
                            </span>
                            {team.is_verified && (
                              <span className="inline-flex items-center gap-1 text-[10px] text-slate-300 bg-[#060D1A]/80 px-1.5 py-0.5 rounded border border-white/10 font-semibold">
                                <CheckCircle2 className="w-2.5 h-2.5 text-emerald-400" />
                                Account
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Points & View XI */}
                      <div className="flex items-center justify-between sm:justify-end gap-2.5 pl-12 sm:pl-0 shrink-0">
                        <div className="text-right tabular-nums">
                          <div className="text-base sm:text-lg font-black text-amber-400">
                            {team.total_points}{' '}
                            <span className="text-xs text-slate-400 font-semibold">PTS</span>
                          </div>
                          <span className="text-[10px] text-slate-400 hidden sm:inline">
                            {isMatchCompleted ? 'Final Match Score' : 'Pre-Match (Ready)'}
                          </span>
                        </div>

                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onInspectTeam && onInspectTeam(team.team_id || team.user_id);
                          }}
                          className="px-2.5 py-1.5 rounded-xl bg-white/[0.05] hover:bg-amber-400 hover:text-[#09111E] border border-white/10 text-slate-200 text-[11px] font-bold flex items-center gap-1.5 transition-colors"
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
                            className="px-2.5 py-1.5 rounded-xl bg-red-950/80 hover:bg-red-800 border border-red-500/60 text-red-200 hover:text-white text-[10px] font-black uppercase tracking-wider transition-all flex items-center gap-1"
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
                  <div className="p-4 text-center bg-[#060D1A]/50">
                    <button
                      type="button"
                      onClick={() => setVisibleLimit((n) => n + 50)}
                      className="px-4 py-2 rounded-xl bg-white/[0.06] hover:bg-white/[0.1] text-amber-300 text-xs font-bold border border-white/10"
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
