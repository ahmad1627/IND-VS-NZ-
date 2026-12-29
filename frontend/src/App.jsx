import React, { useState, useEffect, useRef, useMemo, lazy, Suspense } from 'react';
const EngagementHub = lazy(() => import('./components/EngagementHub'));
import SmartValidator from './components/SmartValidator';
import './components/engagement.css';
import MatchdayHeader from './components/MatchdayHeader';
import Navbar from './components/Navbar';
const AdminToolbar = lazy(() => import('./components/AdminToolbar'));
const AdminDashboard = lazy(() => import('./components/AdminDashboard'));
import LiveScores from './components/LiveScores';
import LiveMyPoints from './components/LiveMyPoints';
import FixtureCarousel from './components/FixtureCarousel';
import MatchReminderBanner from './components/MatchReminderBanner';
import TeamBuilder from './components/TeamBuilder';
const AiFantasyAssistant = lazy(() => import('./components/AiFantasyAssistant'));
import PitchPreview from './components/PitchPreview';
const TeamSubmissionCelebration = lazy(() => import('./components/TeamSubmissionCelebration'));
const CaptainModal = lazy(() => import('./components/CaptainModal'));
const Leaderboard = lazy(() => import('./components/Leaderboard'));
import UserTeamPitchModal from './components/UserTeamPitchModal';
const OdiSeriesStandings = lazy(() => import('./components/OdiSeriesStandings'));
const AuthModal = lazy(() => import('./components/AuthModal'));
const ForgotPasswordModal = lazy(() => import('./components/ForgotPasswordModal'));
const OnboardingModal = lazy(() => import('./components/OnboardingModal'));
const ProfileModal = lazy(() => import('./components/ProfileModal'));
const RulesModal = lazy(() => import('./components/RulesModal'));
const MobileDrawer = lazy(() => import('./components/MobileDrawer'));
import MobileBottomNav from './components/MobileBottomNav';
import { useAuth } from './context/AuthContext';
import { CheckCircle2, BookOpen } from 'lucide-react';
import api from './api';
import { playFantasySound, speakFantasySubmission } from './utils/fantasyAudio';
const SWR_MATCHES_KEY = 'fantasy_swr_matches_v1';
const swrPlayersKey = (mId) => `fantasy_swr_players_v1_${mId}`;
function readSwr(key) {
  try { return JSON.parse(sessionStorage.getItem(key) || 'null'); } catch { return null; }
}

function writeSwr(key, val) {
  try { sessionStorage.setItem(key, JSON.stringify(val)); } catch {}
}
function App() {
  const { user, token, sessionError } = useAuth();
  // Navigation & View States
  const [activeTab, setActiveTab] = useState('builder'); // 'builder' | 'leaderboard' | 'standings'
  // Tournament & Match Data (instant SWR hydration from sessionStorage when available)
  const initialMatches = useRef(readSwr(SWR_MATCHES_KEY));
  const initialActive = initialMatches.current ? (initialMatches.current.find(m => m.is_selectable) || initialMatches.current.find(m => m.is_active) || initialMatches.current.at(-1)) : null;
  const initialPlayers = useRef(initialActive ? readSwr(swrPlayersKey(initialActive.id)) : null);
  const [matches, setMatches] = useState(() => initialMatches.current || []);
  const [activeMatch, setActiveMatch] = useState(() => initialActive);
  const [selectedMatch, setSelectedMatch] = useState(() => initialActive);
  // Players & Squads for current match
  const [categorizedPlayers, setCategorizedPlayers] = useState(() => initialPlayers.current?.categorized_players || { WK: [], BAT: [], AR: [], BOWL: [] });
  const [allPlayers, setAllPlayers] = useState(() => initialPlayers.current?.all_players || []);
  // User Lineup Selection
  const [selectedPlayers, setSelectedPlayers] = useState([]);
  const [captainId, setCaptainId] = useState(null);
  const [viceCaptainId, setViceCaptainId] = useState(null);
  const [boosterId, setBoosterId] = useState(null);
  const [validationErrors, setValidationErrors] = useState([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [saveToast, setSaveToast] = useState(null);
  const [submissionCelebration, setSubmissionCelebration] = useState(null);
  const [savedSignature, setSavedSignature] = useState(null);
  const [loadError, setLoadError] = useState('');
  const [matchesError, setMatchesError] = useState('');
  const squadSignature = JSON.stringify([selectedMatch?.id,selectedPlayers.map(p=>p.id),captainId,viceCaptainId,boosterId]);
  const isSquadSaved = savedSignature === squadSignature;
  // Keep the successful-submission celebration visible briefly, then dismiss it.
  useEffect(() => {
    if (!submissionCelebration) return undefined;
    const timeoutId = window.setTimeout(() => setSubmissionCelebration(null), 9500);
    return () => window.clearTimeout(timeoutId);
  }, [submissionCelebration]);
  // Modals
  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [isForgotOpen, setIsForgotOpen] = useState(false);
  const [isCaptainModalOpen, setIsCaptainModalOpen] = useState(false);
  const [isMobilePitchOpen, setIsMobilePitchOpen] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [isRulesOpen, setIsRulesOpen] = useState(false);
  const scope = `${user?.id || 'guest'}:${selectedMatch?.id || ''}`;
  const pendingGuestDraft = useRef(null);
  const currentScope = useRef(scope);
  currentScope.current = scope;
  const [loadedScope, setLoadedScope] = useState(null);
  const [reloadTeam, setReloadTeam] = useState(0);
  const draftKey = (matchId, owner) => `fantasy_${selectedMatch?.competition_id}_draft_m${matchId}_u${owner || 'guest'}`;
  useEffect(() => {
    if (!selectedMatch || loadedScope !== scope) return;
    try {
      localStorage.setItem(draftKey(selectedMatch.id, user?.id), JSON.stringify({
        match_id: selectedMatch.id,
        player_ids: selectedPlayers.map(p => p.id),
        captain_id: captainId, vice_captain_id: viceCaptainId, booster_id: boosterId
      }));
    } catch {}
  }, [scope, loadedScope, selectedPlayers, captainId, viceCaptainId, boosterId]);
  const [myTeamLockOverride, setMyTeamLockOverride] = useState(null);
  const isCurrentMatchLocked = useMemo(() => {
    if (myTeamLockOverride === 'LOCKED') return true;
    if (myTeamLockOverride === 'OPEN') return false;
    if (selectedMatch?.selection_override === 'OPEN') return false;
    if (selectedMatch?.selection_override === 'LOCKED') return true;
    if (selectedMatch?.is_selectable === true) return false;
    return Boolean(
      !selectedMatch?.is_active || selectedMatch?.team_selection_disabled ||
      selectedMatch?.is_locked ||
      selectedMatch?.status === 'COMPLETED'
    );
  }, [myTeamLockOverride, selectedMatch]);
  useEffect(() => {
    if (isCurrentMatchLocked) { setIsCaptainModalOpen(false); }
  }, [isCurrentMatchLocked]);
  // Inspect User Team Pitch Modal (from Leaderboard)
  const [inspectedTeamId, setInspectedTeamId] = useState(null);
  const [inspectedTeamDetails, setInspectedTeamDetails] = useState(null);
  const [isInspecting, setIsInspecting] = useState(false);
  // Load Matches on boot
  const fixtureRequest = useRef(null);
  const pinnedFixture = useRef(null);
  const buildCurrent = () => {
    pinnedFixture.current = null;
    setSelectedMatch(activeMatch);
    setActiveTab('builder');
  };
  useEffect(() => () => fixtureRequest.current?.abort(), []);
  const loadMatches = async () => {
    fixtureRequest.current?.abort();
    const controller = new AbortController();
    fixtureRequest.current = controller;
    try {
      const res = await api.get('/matches', {signal: controller.signal});
      if (controller.signal.aborted) return;
      setMatchesError('');
      setMatches(res.data);
      if (Array.isArray(res.data) && res.data.length > 0) writeSwr(SWR_MATCHES_KEY, res.data);
      const current = res.data.find(m => m.is_selectable) || res.data.find(m => m.is_active) || res.data.at(-1);
      setActiveMatch(current);
      const next = res.data.find(m => m.id === pinnedFixture.current) || current;
      setSelectedMatch(previous => JSON.stringify(previous) === JSON.stringify(next) ? previous : next);
    } catch (err) {
      if (err.code === 'ERR_CANCELED') return;
      const msg = err.response?.data?.detail || (err.code === 'ERR_NETWORK' || !err.response ? 'Could not reach the game server. Check your connection and retry.' : 'Could not load the game. Check your connection and retry.'); setMatchesError(msg);
    }
  };
  useEffect(() => {
    loadMatches();
  }, []);
  useEffect(() => {
    const timer=setInterval(()=>{if(!document.hidden)loadMatches();},30000);
    const visible=()=>{if(!document.hidden)loadMatches();};
    document.addEventListener('visibilitychange',visible);
    return ()=>{clearInterval(timer);document.removeEventListener('visibilitychange',visible);};
  }, []);
  useEffect(() => {
    const refreshPlayerPool = () => setReloadTeam(current => current + 1);
    window.addEventListener('fantasy-squad-updated', refreshPlayerPool);
    return () => window.removeEventListener('fantasy-squad-updated', refreshPlayerPool);
  }, []);
  // Server data confirms a saved team. Browser drafts never count as submitted.
  const prevMatchIdRef = useRef(selectedMatch?.id || null);
  useEffect(() => {
    if (!selectedMatch) return;
    let cancelled = false;
    const controller = new AbortController();
    const matchChanged = prevMatchIdRef.current !== selectedMatch.id;
    prevMatchIdRef.current = selectedMatch.id;
    setLoadedScope(null);
    setLoadError('');
    setSavedSignature(null);
    setSelectedPlayers([]); setCaptainId(null); setViceCaptainId(null); setBoosterId(null);
    if (matchChanged) {
      const cachedPlayers = readSwr(swrPlayersKey(selectedMatch.id));
      if (cachedPlayers?.all_players?.length) {
        setCategorizedPlayers(cachedPlayers.categorized_players);
        setAllPlayers(cachedPlayers.all_players);
      } else {
        setCategorizedPlayers({ WK: [], BAT: [], AR: [], BOWL: [] });
        setAllPlayers([]);
      }
    }
    const load = async () => {
      try {
        const [playersRes, teamRes] = await Promise.all([
          api.get(`/matches/${selectedMatch.id}/players`, { signal: controller.signal }),
          user ? api.get(`/teams/my-team?match_id=${selectedMatch.id}`, { signal: controller.signal }) : Promise.resolve(null)
        ]);
        if (cancelled) return;
        const players = playersRes.data.all_players;
        setCategorizedPlayers(playersRes.data.categorized_players);
        setAllPlayers(players);
        if (players?.length) writeSwr(swrPlayersKey(selectedMatch.id), { categorized_players: playersRes.data.categorized_players, all_players: players });
        setMyTeamLockOverride(teamRes?.data?.lock_override || null);
        const team = teamRes?.data.has_team ? teamRes.data.team : null;
        let draft = null;
        try { draft = JSON.parse(localStorage.getItem(draftKey(selectedMatch.id,user?.id)) || 'null'); } catch {}
        if (user && pendingGuestDraft.current?.match_id === selectedMatch.id) {
          if (!draft) draft = pendingGuestDraft.current;
          pendingGuestDraft.current = null;
        }
        if (team) {
          const squad = team.players.map(p => players.find(ap => ap.id === p.id) || p);
          const loadedBooster = team.booster_id || null;
          setSelectedPlayers(squad); setCaptainId(team.captain_id); setViceCaptainId(team.vice_captain_id); setBoosterId(loadedBooster);
          setSavedSignature(JSON.stringify([selectedMatch.id,squad.map(p => p.id),team.captain_id,team.vice_captain_id,loadedBooster]));
        } else if (draft?.match_id === selectedMatch.id && Array.isArray(draft.player_ids)) {
          setSelectedPlayers(draft.player_ids.map(id => players.find(p => p.id === id)).filter(Boolean));
          setCaptainId(draft.captain_id); setViceCaptainId(draft.vice_captain_id); setBoosterId(draft.booster_id || null);
        }
        setLoadedScope(scope);
      } catch {
        if (!cancelled) setLoadError('Could not load your saved team. Editing is paused to protect it. Please retry.');
      }
    };
    load();
    return () => { cancelled = true; controller.abort(); };
  }, [scope, reloadTeam]);
  useEffect(() => { setMyTeamLockOverride(null); setSaveToast(null); setIsCaptainModalOpen(false); setIsMobilePitchOpen(false); setSubmissionCelebration(null); }, [scope]);
  // Validate Team Selection in real-time
  useEffect(() => {
    if (!selectedMatch) return;
    const errors = [];
    const teamA = selectedMatch.team_a;
    const teamB = selectedMatch.team_b;
    // Total Players
    if (selectedPlayers.length < 11) {
      errors.push(`Select exactly 11 players (${11 - selectedPlayers.length} remaining).`);
    } else if (selectedPlayers.length > 11) {
      errors.push(`Only 11 players allowed (currently ${selectedPlayers.length}).`);
    }
    // Role Counts
    const counts = { WK: 0, BAT: 0, AR: 0, BOWL: 0 };
    const teamCounts = { [teamA]: 0, [teamB]: 0 };
    selectedPlayers.forEach((p) => {
      counts[p.role] = (counts[p.role] || 0) + 1;
      teamCounts[p.team] = (teamCounts[p.team] || 0) + 1;
    });
    if (counts.WK < 1) errors.push('Minimum 1 Wicketkeeper (WK) required.');
    if (counts.WK > 4) errors.push('Maximum 4 Wicketkeepers (WK) allowed.');
    if (counts.BAT < 3) errors.push('Minimum 3 Batters (BAT) required.');
    if (counts.BAT > 6) errors.push('Maximum 6 Batters (BAT) allowed.');
    if (counts.AR < 1) errors.push('Minimum 1 All-Rounder (AR) required.');
    if (counts.AR > 4) errors.push('Maximum 4 All-Rounders (AR) allowed.');
    if (counts.BOWL < 3) errors.push('Minimum 3 Bowlers (BOWL) required.');
    if (counts.BOWL > 6) errors.push('Maximum 6 Bowlers (BOWL) allowed.');
    // Team balance
    if (selectedPlayers.length > 0) {
      if (teamCounts[teamA] > 7) errors.push(`Maximum 7 players allowed from ${teamA}.`);
      if (teamCounts[teamB] > 7) errors.push(`Maximum 7 players allowed from ${teamB}.`);
      if (selectedPlayers.length === 11) {
        if (teamCounts[teamA] < 1) errors.push(`At least 1 player required from ${teamA}.`);
        if (teamCounts[teamB] < 1) errors.push(`At least 1 player required from ${teamB}.`);
      }
    }
    // Captain / Vice-Captain / 3X Booster (independent, mutually exclusive)
    if (selectedPlayers.length === 11) {
      if (!captainId) errors.push('Assign a Captain (2.0x points).');
      if (!viceCaptainId) errors.push('Assign a Vice-Captain (1.5x points).');
      if (captainId && viceCaptainId && captainId === viceCaptainId) errors.push('Captain and Vice-Captain must be different players.');
      if (boosterId && (boosterId === captainId || boosterId === viceCaptainId)) {
        errors.push('3X Booster must be a different player from Captain and Vice-Captain.');
      }
    }
    setValidationErrors(errors);
  }, [selectedPlayers, captainId, viceCaptainId, boosterId, selectedMatch]);
  // Toggle player selection
  const handleTogglePlayer = (player) => {
    if (loadedScope !== scope || isSubmitting || loadError) return;
    if (isCurrentMatchLocked) {
      alert('Lineup selections are strictly locked for this match (deadline / admin lock).');
      return;
    }
    const exists = selectedPlayers.some((p) => p.id === player.id);
    if (!exists && player.availability_status === 'OUT') {
      alert(`${player.name} is marked unavailable and cannot be selected for this match.`);
      return;
    }
    if (exists) {
      // Remove with a short UI sound.
      playFantasySound('remove');
      setSelectedPlayers((prev) => prev.filter((p) => p.id !== player.id));
      if (captainId === player.id) setCaptainId(null);
      if (viceCaptainId === player.id) setViceCaptainId(null);
      if (boosterId === player.id) setBoosterId(null);
      } else {
      // Check limits before adding
      if (selectedPlayers.length >= 11) {
        alert('You have already selected 11 players. Remove a player first to add another.');
        return;
      }
      const teamCount = selectedPlayers.filter((p) => p.team === player.team).length;
      if (teamCount >= 7) {
        alert(`Maximum 7 players allowed from ${player.team}.`);
        return;
      }
      const roleCount = selectedPlayers.filter((p) => p.role === player.role).length;
      const maxLimits = { WK: 4, BAT: 6, AR: 4, BOWL: 6 };
      if (roleCount >= maxLimits[player.role]) {
        alert(`Maximum ${maxLimits[player.role]} ${player.role}s allowed.`);
        return;
      }
      // Add with a short UI sound.
      playFantasySound('add');
      const updated = [...selectedPlayers, player];
      setSelectedPlayers(updated);
      // Auto-assign Captain & Vice-Captain for convenience if empty
      if (!captainId) {
        setCaptainId(player.id);
      } else if (!viceCaptainId && player.id !== captainId) {
        setViceCaptainId(player.id);
      }
    }
  };
  const handleRemovePlayer = (playerId) => {
    if (loadedScope !== scope || isSubmitting || isCurrentMatchLocked || loadError) return;
    if (!selectedPlayers.some((player) => player.id === playerId)) return;
    playFantasySound('remove');
    setSelectedPlayers((prev) => prev.filter((p) => p.id !== playerId));
    if (captainId === playerId) setCaptainId(null);
    if (viceCaptainId === playerId) setViceCaptainId(null);
    if (boosterId === playerId) setBoosterId(null);
  };
  const handleSetCaptain = (playerId) => {
    if (loadedScope !== scope || isSubmitting || isCurrentMatchLocked || loadError) return;
    if (playerId === null) { setCaptainId(null); return; }
    if (viceCaptainId === playerId || boosterId === playerId) return;
    setCaptainId((prev) => (prev === playerId ? null : playerId));
  };
  const handleSetViceCaptain = (playerId) => {
    if (loadedScope !== scope || isSubmitting || isCurrentMatchLocked || loadError) return;
    if (playerId === null) { setViceCaptainId(null); return; }
    if (captainId === playerId || boosterId === playerId) return;
    setViceCaptainId((prev) => (prev === playerId ? null : playerId));
  };
  const handleSetBooster = (playerId) => {
    if (loadedScope !== scope || isSubmitting || isCurrentMatchLocked || loadError) return;
    if (playerId === null) { setBoosterId(null); return; }
    if (captainId === playerId || viceCaptainId === playerId) return;
    setBoosterId((prev) => (prev === playerId ? null : playerId));
  };
  // Recommendations only modify an editable draft, never reserve or submit.
  const applyAiDraft = (ids, leadership) => {
    if (loadedScope !== scope || isSubmitting || isCurrentMatchLocked || loadError) return;
    if (!Array.isArray(ids) || ids.length !== 11 || new Set(ids).size !== 11 || !leadership) return;
    const pool = new Map(allPlayers.filter(p => p.active !== false && p.availability_status !== 'OUT' && p.match_eligibility?.includes(selectedMatch.id)).map(p=>[p.id,p]));
    const chosen=ids.map(id=>pool.get(id));
    if (chosen.some(p=>!p)) return;
    const limits={WK:[1,4],BAT:[3,6],AR:[1,4],BOWL:[3,6]};
    if (Object.entries(limits).some(([r,[min,max]])=>{const n=chosen.filter(p=>p.role===r).length;return n<min||n>max;})) return;
    if ([selectedMatch.team_a,selectedMatch.team_b].some(t=>{const n=chosen.filter(p=>p.team===t).length;return n<1||n>7;})) return;
    const {captain_id,vice_captain_id}=leadership;
    if (new Set([captain_id,vice_captain_id]).size!==2 || ![captain_id,vice_captain_id].every(id=>ids.includes(id))) return;
    setSelectedPlayers(chosen);setCaptainId(captain_id);setViceCaptainId(vice_captain_id);setBoosterId((prev) => prev && ids.includes(prev) && prev !== captain_id && prev !== vice_captain_id ? prev : null);
    setSaveToast({type:'success',text:'AI suggestions applied to your draft only. Review and save your XI.'});
  };
  // Save Team to Backend
  const handleSaveTeam = async () => {
    if (isSubmitting || loadedScope !== scope || loadError) return;
    const savingScope = scope;
    if (isCurrentMatchLocked) {
      alert('Lineup submissions are strictly locked for this match (deadline / admin lock). Team modifications are not permitted.');
      return;
    }
    if (!user) {
      pendingGuestDraft.current = {match_id:selectedMatch.id,player_ids:selectedPlayers.map(p=>p.id),captain_id:captainId,vice_captain_id:viceCaptainId,booster_id:boosterId};
      setIsAuthOpen(true);
      setSaveToast({
        type: 'error',
        text: 'Please sign in or register your account to submit your 11 players to the leaderboard.',
      });
      return;
    }
    if (selectedPlayers.length !== 11) {
      alert('Please select exactly 11 players before saving.');
      return;
    }
    if (!captainId || !viceCaptainId || captainId === viceCaptainId || (boosterId && (boosterId === captainId || boosterId === viceCaptainId))) {
      setIsCaptainModalOpen(true);
      return;
    }
    setIsSubmitting(true);
    setSaveToast(null);
    try {
      const payload = {
        match_id: selectedMatch.id,
        player_ids: selectedPlayers.map((p) => p.id),
        captain_id: captainId,
        vice_captain_id: viceCaptainId,
        booster_id: boosterId || null,
      };
      await api.post('/teams', payload);
      const confirmed = await api.get(`/teams/my-team?match_id=${payload.match_id}`);
      setMyTeamLockOverride(confirmed.data.lock_override || null);
      const team = confirmed.data.team;
      const expected = [...payload.player_ids].sort((a,b)=>a-b);
      const actual = (team?.players || []).map(p=>p.id).sort((a,b)=>a-b);
      if (!confirmed.data.has_team || JSON.stringify(expected) !== JSON.stringify(actual) ||
          team.captain_id !== payload.captain_id || team.vice_captain_id !== payload.vice_captain_id ||
          (team.booster_id || null) !== (payload.booster_id || null)) {
        throw new Error('The saved team could not be verified. Reload before retrying.');
      }
      if (currentScope.current !== savingScope) return;
      const submissionDetails = {
        managerName: String(user.full_name || user.name || 'Fantasy Manager').trim(),
        fantasyTeamName: String(user.fantasy_team_name || 'My Fantasy XI').trim(),
        matchTitle: selectedMatch?.title || `${selectedMatch?.team_a || 'Team A'} vs ${selectedMatch?.team_b || 'Team B'}`,
        players: selectedPlayers.map((player) => ({
          id: player.id,
          name: player.name,
          team: player.team,
          role: player.role,
          designation: player.id === captainId
            ? 'CAPTAIN 2X'
            : player.id === viceCaptainId
              ? 'VICE 1.5X'
              : player.id === boosterId
                ? '3X BOOSTER'
                : '',
        })),
      };
      setSubmissionCelebration(submissionDetails);
      playFantasySound('success');
      speakFantasySubmission(submissionDetails);
      setSavedSignature(squadSignature);
      window.dispatchEvent(new Event('fantasy-team-saved'));
      setSaveToast({
        type: 'success',
        text: 'Your 11-Player Fantasy Squad has been saved successfully to the server and entered into the leaderboard!',
      });
      setIsCaptainModalOpen(false);
      setIsMobilePitchOpen(false);
      loadMatches();
    } catch (err) {
      if (currentScope.current !== savingScope) return;
      setSavedSignature(null);
      console.error('Failed to save team:', err);
      setSaveToast({
        type: 'error',
        text: err.response?.data?.detail || err.message || 'Save could not be confirmed. Reload before retrying.',
      });
    } finally {
      setIsSubmitting(false);
    }
  };
  // Open synchronously; only the selected request may populate the modal.
  const handleInspectTeam = (teamId) => {
    if (teamId === inspectedTeamId) return;
    setInspectedTeamDetails(null);
    setIsInspecting(true);
    setInspectedTeamId(teamId);
  };
  useEffect(() => {
    setInspectedTeamId(null);
    setInspectedTeamDetails(null);
  }, [user?.id, token]);
  useEffect(() => {
    if (!inspectedTeamId) return;
    let active = true, busy = false, pending = false;
    const controller = new AbortController();
    const refresh = async () => {
      if (!active || document.hidden) return;
      if (busy) { pending = true; return; }
      busy = true;
      try {
        const res = await api.get(`/leaderboard/team/${inspectedTeamId}`, { signal: controller.signal });
        if (active && !pending) { setInspectedTeamDetails(res.data); setIsInspecting(false); }
      } catch (err) {
        if (!active || err.code === 'ERR_CANCELED') return;
        setInspectedTeamDetails(null); setInspectedTeamId(null);
        setSaveToast({ type: 'error', text: err.response?.data?.detail || 'Could not load lineup preview. Please retry.' });
      } finally {
        busy = false;
        if (pending && active) { pending = false; refresh(); }
      }
    };
    refresh();
    const timer = setInterval(refresh, 15000);
    const changed = () => { if (active) { setInspectedTeamDetails(null); setIsInspecting(true); refresh(); } };
    const visible = () => { if (!document.hidden) changed(); };
    window.addEventListener('fantasy-data-changed', changed);
    document.addEventListener('visibilitychange', visible);
    return () => {
      active = false; controller.abort(); clearInterval(timer);
      window.removeEventListener('fantasy-data-changed', changed);
      document.removeEventListener('visibilitychange', visible);
    };
  }, [inspectedTeamId, user?.id, token]);
  return (
    <div className="fantasy-app-shell min-h-screen flex flex-col pb-16 lg:pb-6">
      {/* Top Navbar */}
      <Navbar
        activeTab={activeTab}
        setActiveTab={tab => tab === 'builder' ? buildCurrent() : setActiveTab(tab)}
        onOpenAuth={() => setIsAuthOpen(true)}
        onOpenProfile={() => setIsProfileOpen(true)}
        onOpenRules={() => setIsRulesOpen(true)}
        hasMyTeam={isSquadSaved}
        myTeamName={user?.fantasy_team_name}
      />
      {/* Admin Simulation Controller Toolbar (ONLY visible to Ahmad Tahseen / Admin) */}
      {user?.is_admin && (
        <Suspense fallback={<p role="status">Loading admin controls…</p>}><AdminToolbar
          activeMatch={activeMatch}
          onSimulationComplete={loadMatches}
          onResetComplete={loadMatches}
          onLockToggle={loadMatches}
          onOpenAdminDashboard={() => setActiveTab('admin')}
        /></Suspense>
      )}
      {/* Main Container */}
      <main className="fantasy-main-content flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-5">
        {/* Active Match Dynamic Live Countdown Banner */}
        {sessionError && <p role="alert" className="mb-4 p-3 rounded-xl fs-surface-strong fs-border-strong text-xs text-[#F07869] flex items-center gap-2">{sessionError} <button className="underline fs-text-muted" onClick={()=>window.location.reload()}>Reload</button></p>}
        {(loadError || matchesError) && <div role="alert" className="mb-4 p-3 rounded-xl fs-panel-strong text-xs text-[#F07869] flex items-center gap-2">{loadError || matchesError} <button className="underline fs-text-muted" onClick={() => {loadMatches(); setReloadTeam(n => n + 1);}}>Retry</button></div>}

        {/* Full Match-Centre Stack on Build XI; Compact Match Context on Secondary Destinations */}
        {activeTab === 'builder' ? (
          <>
            <MatchdayHeader match={activeMatch} onCutoffReached={loadMatches} onBuild={() => { buildCurrent(); setTimeout(() => document.querySelector('.team-builder-shell')?.scrollIntoView?.({ behavior:'smooth', block:'start' }), 50); }} onLeaderboard={() => setActiveTab('leaderboard')} />
            {matches.length > 0 && matches.every(m => ['MATCH_ENDED','COMPLETED'].includes(m.status)) &&
              <p role="status" className="mb-4 p-3 rounded-xl fs-panel-strong text-xs font-semibold text-[#E8AC67]">Series complete · {matches.every(m => m.status === 'COMPLETED') ? 'Fantasy standings finalized' : 'Fantasy points awaiting finalization'}</p>}
            <LiveScores match={selectedMatch} />
            {user && selectedPlayers.length>0 && !isSquadSaved && <p className="mb-4 p-3 rounded-xl fs-surface-strong fs-border-strong text-xs text-[#E8AC67] flex items-center gap-2" role="status">Unsaved changes — use Save Lineup to submit your team.</p>}
            {/* 20-Minute Post-Toss Live Countdown & Automatic Mobile Reminder */}
            <MatchReminderBanner
              match={activeMatch || selectedMatch}
              user={user}
              hasSavedTeam={Boolean(user && (isSquadSaved || (savedSignature && selectedMatch?.id === activeMatch?.id)))}
              onBuildTeam={buildCurrent}
            />
            {/* Schedule & Fixture Carousel (Top of Page) */}
            <FixtureCarousel
              matches={matches}
              selectedMatch={selectedMatch}
              onSelectMatch={m => { pinnedFixture.current = m.id === activeMatch?.id ? null : m.id; setSelectedMatch(m); }}
            />
            {/* User Lineup Saved Confirmation */}
            {user && isSquadSaved && (
              <div className="mb-4 p-3 rounded-xl fs-panel-strong text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-start sm:items-center gap-2 min-w-0">
                  <CheckCircle2 className="w-4 h-4 text-[#C7EF69] stroke-[3]" />
                  <span>
                    Your 11-player squad for <strong className="text-[#F3F4EC]">{selectedMatch?.title}</strong> is saved. Points update when the administrator enters match statistics.
                  </span>
                </div>
                <button
                  onClick={() => setActiveTab('builder')}
                  className="px-2.5 py-1 rounded-lg bg-[#C7EF69] text-[#0B1709] font-bold text-[11px]"
                >
                  View My Squad
                </button>
              </div>
            )}
            {loadedScope !== scope && !loadError && <div role="status" className="mb-4 p-3 rounded-xl fs-surface-raised border border-[#2A3C40] text-xs font-semibold text-[#A5B4B0]">Loading players and saved team…</div>}
          </>
        ) : (
          (selectedMatch || activeMatch) && (
            <div className="mb-4 px-4 py-2.5 rounded-xl bg-[#111F24] border border-[#2A3C40] flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2 min-w-0">
                <span className="font-extrabold text-[#F3F4EC] truncate">
                  {(selectedMatch || activeMatch).title}
                </span>
                {(selectedMatch || activeMatch).venue && (
                  <span className="hidden sm:inline text-[#788985] truncate">
                    • {(selectedMatch || activeMatch).venue}
                  </span>
                )}
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <span className="px-2.5 py-0.5 rounded-full bg-[#192A30] border border-[#2A3C40] text-[10px] font-bold text-[#A5B4B0] uppercase">
                  {isCurrentMatchLocked ? 'Lineups Locked' : (selectedMatch || activeMatch).status}
                </span>
                <button
                  type="button"
                  onClick={buildCurrent}
                  className="px-3 py-1.5 rounded-lg bg-[#C7EF69] hover:bg-[#B4E454] text-[#0B1709] font-extrabold text-[11px] min-h-0!"
                >
                  Build XI
                </button>
              </div>
            </div>
          )
        )}
        {/* Save Toast notification */}
        {saveToast && (
          <div className={`mb-5 p-3 rounded-xl fs-panel-strong text-xs font-bold flex items-center justify-between gap-2 ${
            saveToast.type === 'success'
              ? 'bg-[rgba(199,239,105,0.12)] border-[#C7EF69]/40 text-[#C7EF69]'
              : 'bg-[rgba(240,120,105,0.14)] border-[#F07869]/40 text-[#F07869]'
          }`}>
            <span className="min-w-0">{saveToast.text}</span>
            <button onClick={() => setSaveToast(null)} aria-label="Dismiss notification" className="min-h-0! p-1.5 text-xs font-bold shrink-0">✕</button>
          </div>
        )}
        {activeTab === 'engagement' && <Suspense fallback={<p role="status">Loading Fantasy Hub…</p>}><EngagementHub key={scope} matchId={selectedMatch?.id} user={user} onSignIn={()=>setIsAuthOpen(true)} /></Suspense>}
        {/* TAB 1: MATCH & TEAM BUILDER (DESKTOP & MOBILE LAYOUT) */}
        {activeTab === 'builder' && (
          <div className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            {/* Left Panel: Team Builder (Roles, Cards, Filters) */}
            <div className="lg:col-span-7 space-y-4">
              {user && selectedMatch?.score_revision > 0 && <LiveMyPoints key={scope} matchId={selectedMatch.id} revision={selectedMatch.score_revision} updatedAt={selectedMatch.stats_updated_at} savedSignature={savedSignature} boosterId={boosterId} userId={user.id} />}
              <TeamBuilder
                categorizedPlayers={categorizedPlayers}
                allPlayers={allPlayers}
                selectedPlayers={selectedPlayers}
                onTogglePlayer={handleTogglePlayer}
                onOpenMobilePitch={() => setIsMobilePitchOpen(true)}
                teamA={selectedMatch?.team_a || 'IND'}
                teamB={selectedMatch?.team_b || 'SL'}
                isLocked={isCurrentMatchLocked}
                captainId={captainId}
                viceCaptainId={viceCaptainId}
                boosterId={boosterId}
                powerBoosterRole={null}
                onOpenRules={() => setIsRulesOpen(true)}
                selectedMatch={selectedMatch}
                activeMatch={activeMatch}
                onSelectMatch={m => { pinnedFixture.current = m.id === activeMatch?.id ? null : m.id; setSelectedMatch(m); }}
                onSaveTeam={handleSaveTeam}
                onOpenCaptainModal={() => { if (!isCurrentMatchLocked) setIsCaptainModalOpen(true); }}
              />
            </div>
            {/* Right 40% Sticky Panel: 2D/3D Green Turf Pitch Preview */}
            <div className="hidden lg:block lg:col-span-5 sticky top-24">
              <PitchPreview
                selectedPlayers={selectedPlayers}
                captainId={captainId}
                viceCaptainId={viceCaptainId}
                boosterId={boosterId}
                powerBoosterRole={null}
                onSetBooster={handleSetBooster}
                onSetCaptain={handleSetCaptain}
                onSetViceCaptain={handleSetViceCaptain}
                onRemovePlayer={handleRemovePlayer}
                onSaveTeam={handleSaveTeam}
                validationErrors={validationErrors}
                isSubmitting={isSubmitting || loadedScope !== scope || Boolean(loadError)}
                teamA={selectedMatch?.team_a || 'IND'}
                teamB={selectedMatch?.team_b || 'SL'}
                isLocked={isCurrentMatchLocked}
                selectedMatch={selectedMatch}
              />
            </div>
          </div>
          {/* Bottom Intelligence & Rules Bar (matching reference screenshot) */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
            <div className="lg:col-span-9 space-y-3">
              <Suspense fallback={null}><AiFantasyAssistant key={scope} players={allPlayers} selected={selectedPlayers} match={selectedMatch} locked={isCurrentMatchLocked} busy={isSubmitting || loadedScope!==scope || Boolean(loadError)} onApply={applyAiDraft}/></Suspense>
              <SmartValidator match={selectedMatch} players={selectedPlayers} captainId={captainId} viceCaptainId={viceCaptainId} boosterId={boosterId} errors={validationErrors} locked={isCurrentMatchLocked} user={user}/>
            </div>
            <div className="lg:col-span-3 flex lg:justify-end">
              <button
                type="button"
                onClick={() => setIsRulesOpen(true)}
                className="fs-btn fs-btn-outline w-full lg:w-auto px-5 py-3.5 text-xs sm:text-sm gap-2 whitespace-nowrap"
              >
                <BookOpen className="w-4 h-4 text-[#C7EF69] shrink-0" />
                <span>View Rules</span>
              </button>
            </div>
          </div>
          </div>
        )}
        {/* TAB 2: LEADERBOARD & WINNERS ARCHIVE */}
        {activeTab === 'leaderboard' && (
          <Suspense fallback={<div role="status" className="p-6 text-center text-sm text-[#A5B4B0]">Loading leaderboard…</div>}>
            <Leaderboard
              matches={matches}
              activeMatchId={selectedMatch?.id || 1}
              onInspectTeam={handleInspectTeam}
              onBuildTeam={buildCurrent}
            />
          </Suspense>
        )}
        {/* TAB 3: INDIA VS SRI LANKA SERIES STANDINGS */}
        {activeTab === 'standings' && (
          <Suspense fallback={<div role="status" className="p-6 text-center text-sm text-[#A5B4B0]">Loading standings…</div>}>
            <OdiSeriesStandings />
          </Suspense>
        )}
        {/* TAB 4: ADMIN DASHBOARD (ACCESSIBLE ONLY BY AHMAD TAHSEEN) */}
        {activeTab === 'admin' && (
          <Suspense fallback={<p role="status">Loading admin panel…</p>}><AdminDashboard
            activeMatch={activeMatch}
            onSimulationComplete={loadMatches}
            onLockToggle={loadMatches}
            onOpenAuth={() => setIsAuthOpen(true)}
          /></Suspense>
        )}
      </main>
      {/* Animated confirmation appears only after the server read-back verifies the XI. */}
      {submissionCelebration && (
        <Suspense fallback={null}>
          <TeamSubmissionCelebration
            details={submissionCelebration}
            onClose={() => setSubmissionCelebration(null)}
            onReplayVoice={() => speakFantasySubmission(submissionCelebration)}
          />
        </Suspense>
      )}
      {/* Mobile Slide-Up Drawer for Turf Pitch */}
      {isMobilePitchOpen && (
        <Suspense fallback={null}>
          <MobileDrawer
            isOpen={isMobilePitchOpen}
            onClose={() => setIsMobilePitchOpen(false)}
            selectedPlayers={selectedPlayers}
            captainId={captainId}
            viceCaptainId={viceCaptainId}
            boosterId={boosterId}
            powerBoosterRole={null}
            onSetBooster={handleSetBooster}
            onSetCaptain={handleSetCaptain}
            onSetViceCaptain={handleSetViceCaptain}
            onRemovePlayer={handleRemovePlayer}
            onSaveTeam={handleSaveTeam}
            validationErrors={validationErrors}
            isSubmitting={isSubmitting || loadedScope !== scope || Boolean(loadError)}
            teamA={selectedMatch?.team_a || 'IND'}
            teamB={selectedMatch?.team_b || 'SL'}
            isLocked={isCurrentMatchLocked}
            selectedMatch={selectedMatch}
          />
        </Suspense>
      )}
      {/* Captain Selection Modal */}
      {isCaptainModalOpen && (
        <Suspense fallback={null}>
          <CaptainModal
            isOpen={isCaptainModalOpen}
            onClose={() => setIsCaptainModalOpen(false)}
            selectedPlayers={selectedPlayers}
            captainId={captainId}
            viceCaptainId={viceCaptainId}
            boosterId={boosterId}
            onSelectCaptain={handleSetCaptain}
            onSelectViceCaptain={handleSetViceCaptain}
            onSelectBooster={handleSetBooster}
            onConfirmSave={handleSaveTeam}
            isSubmitting={isSubmitting || loadedScope !== scope || Boolean(loadError)}
          />
        </Suspense>
      )}
      {/* Inspect User Team Pitch Modal (from Leaderboard) */}
      <UserTeamPitchModal
        isOpen={Boolean(inspectedTeamId)}
        onClose={() => { setInspectedTeamId(null); setInspectedTeamDetails(null); }}
        teamDetails={inspectedTeamDetails}
        loading={isInspecting}
        isAdmin={Boolean(user?.is_admin)}
        onLockTeam={async (teamId, lockOverride) => {
          try {
            const res = await api.post(`/admin/teams/${teamId}/lock`, { lock_override: lockOverride });
            setInspectedTeamDetails(prev => prev ? {
              ...prev,
              lock_override: res.data.lock_override,
              effective_locked: res.data.effective_locked
            } : prev);
            window.dispatchEvent(new Event('fantasy-data-changed'));
            setReloadTeam(c => c + 1);
          } catch (err) {
            alert(err.response?.data?.detail || 'Failed to update team lock.');
          }
        }}
        onRemoveTeam={async (teamId, teamName, managerName) => {
          if (!window.confirm(`Are you sure you want to permanently delete "${teamName || 'this team'}" (Manager: ${managerName || 'User'}) from the tournament leaderboard?`)) return;
          try {
            await api.delete(`/admin/teams/${teamId}`);
            window.dispatchEvent(new Event('fantasy-team-saved'));
            alert(`Team "${teamName}" removed successfully by Administrator.`);
            setInspectedTeamId(null);
            setInspectedTeamDetails(null);
            loadMatches();
          } catch (err) {
            alert(err.response?.data?.detail || 'Failed to remove team. Ensure you are signed in as administrator.');
          }
        }}
      />
      {/* Auth Modal (Sign In / Register) */}
      {isAuthOpen && (
        <Suspense fallback={null}>
          <AuthModal
            isOpen={isAuthOpen}
            onClose={() => setIsAuthOpen(false)}
            onOpenForgotPassword={() => setIsForgotOpen(true)}
          />
        </Suspense>
      )}
      {/* Forgot Password Modal */}
      {isForgotOpen && (
        <Suspense fallback={null}>
          <ForgotPasswordModal
            isOpen={isForgotOpen}
            onClose={() => setIsForgotOpen(false)}
            onBackToLogin={() => setIsAuthOpen(true)}
          />
        </Suspense>
      )}
      {/* Mandatory First-Login Onboarding Modal */}
      {Boolean(user && user.onboarding_required) && (
        <Suspense fallback={null}>
          <OnboardingModal
            isOpen={Boolean(user && user.onboarding_required)}
          />
        </Suspense>
      )}
      {/* Manager Profile & Avatar Modal */}
      {isProfileOpen && (
        <Suspense fallback={null}>
          <ProfileModal
            isOpen={isProfileOpen}
            onClose={() => setIsProfileOpen(false)}
          />
        </Suspense>
      )}
      {/* Custom T20I Fantasy Rules Modal */}
      {isRulesOpen && (
        <Suspense fallback={null}>
          <RulesModal
            isOpen={isRulesOpen}
            onClose={() => setIsRulesOpen(false)}
          />
        </Suspense>
      )}
      {/* Mobile Bottom Navigation Bar */}
      <MobileBottomNav
        activeTab={activeTab}
        setActiveTab={tab => tab === 'builder' ? buildCurrent() : setActiveTab(tab)}
        onOpenAuth={() => setIsAuthOpen(true)}
        onOpenProfile={() => setIsProfileOpen(true)}
      />
    </div>
  );
}
export default App;
