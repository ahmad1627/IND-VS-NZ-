import { teamColors } from '../utils/teamColors';
import React from 'react';
import { Shield, Check, AlertCircle, Lock, CheckCircle2 } from 'lucide-react';

const getInitials = (name = '') => {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'PL';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
};

const PitchPreview = ({
  selectedPlayers,
  captainId,
  viceCaptainId,
  boosterId,
  powerBoosterRole,
  onSetBooster,
  onSetCaptain,
  onSetViceCaptain,
  onRemovePlayer,
  onSaveTeam,
  validationErrors,
  isSubmitting,
  teamA,
  teamB,
  isLocked,
  selectedMatch,
}) => {
  const wkPlayers = selectedPlayers.filter((p) => p.role === 'WK');
  const batPlayers = selectedPlayers.filter((p) => p.role === 'BAT');
  const arPlayers = selectedPlayers.filter((p) => p.role === 'AR');
  const bowlPlayers = selectedPlayers.filter((p) => p.role === 'BOWL');

  const teamACount = selectedPlayers.filter((p) => p.team === teamA).length;
  const teamBCount = selectedPlayers.filter((p) => p.team === teamB).length;

  const isValid =
    selectedPlayers.length === 11 &&
    validationErrors.length === 0 &&
    captainId &&
    viceCaptainId &&
    captainId !== viceCaptainId;

  const renderPlayerNode = (player) => {
    const isC = player.id === captainId;
    const isVC = player.id === viceCaptainId;
    const isBooster = player.id === boosterId;
    const rolePower = powerBoosterRole === player.role ? 2 : 1;

    return (
      <div
        key={player.id}
        className="pitch-player-node relative group flex flex-col items-center mx-1 sm:mx-2 my-1 transition-transform hover:scale-105"
      >
        {/* Remove Button on hover */}
        {!isLocked && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onRemovePlayer(player.id);
            }}
            className="absolute -top-2 -right-2 z-20 w-6 h-6 min-h-0! rounded-full bg-rose-600/95 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 focus:opacity-100 transition-opacity text-[10px] font-black shadow-md hover:bg-rose-500 border border-white/20"
            title="Remove player"
            aria-label={`Remove ${player.name} from pitch`}
          >
            ✕
          </button>
        )}

        {/* Stylized Jersey / Crest Avatar */}
        <div className="relative">
          {/* Multiplier Floating Badges */}
          {rolePower === 2 && !isC && !isVC && !isBooster && (
            <span className="absolute -top-2.5 left-1/2 -translate-x-1/2 z-10 whitespace-nowrap bg-amber-400 text-[#09111E] text-[9px] font-black px-1.5 py-0.5 rounded-full shadow border border-amber-200">
              2X PWR
            </span>
          )}
          {isC && (
            <span className="absolute -top-2.5 left-1/2 -translate-x-1/2 z-10 whitespace-nowrap bg-linear-to-r from-[#FBBF24] to-[#F59E0B] text-[#09111E] font-black text-[9px] px-2 py-0.5 rounded-full border border-amber-100 shadow-md tabular-nums">
              {2 * rolePower}X C
            </span>
          )}
          {isBooster && (
            <span className="absolute -top-2.5 left-1/2 -translate-x-1/2 z-10 whitespace-nowrap bg-fuchsia-500 text-white font-black text-[9px] px-2 py-0.5 rounded-full border border-fuchsia-200 shadow-md tabular-nums">
              {3 * rolePower}X
            </span>
          )}
          {isVC && (
            <span className="absolute -top-2.5 left-1/2 -translate-x-1/2 z-10 whitespace-nowrap bg-indigo-500 text-white font-black text-[9px] px-2 py-0.5 rounded-full border border-indigo-200 shadow-md tabular-nums">
              {1.5 * rolePower}X VC
            </span>
          )}

          {/* Jersey Crest Shape */}
          <div
            className={`relative w-12 h-13 sm:w-14 sm:h-14 rounded-t-2xl rounded-b-[18px] flex flex-col items-center justify-center font-black shadow-xl transition-all border-2 overflow-hidden ${
              teamColors(player.team) +
              (isBooster
                ? ' ring-2 ring-fuchsia-400 shadow-fuchsia-500/30'
                : isC
                  ? ' ring-2 ring-amber-300 shadow-amber-400/30'
                  : isVC
                    ? ' ring-2 ring-indigo-400 shadow-indigo-500/30'
                    : '')
            }`}
          >
            {/* Jersey Collar Notch */}
            <div className="absolute top-0 left-1/2 -translate-x-1/2 w-5 h-1.5 rounded-b-full bg-black/40 border-x border-b border-white/25" />
            {/* Shoulder Accent Stripe */}
            <div
              className={`absolute top-0 inset-x-0 h-1 ${
                player.team === 'SA' ? 'bg-[#FFB81C]' : 'bg-[#F42A41]'
              }`}
            />
            <span className="text-xs sm:text-[13px] font-black tracking-tight mt-0.5">
              {getInitials(player.name)}
            </span>
            <span className="text-[8px] font-extrabold uppercase opacity-90 tracking-wider">
              {player.team} · {player.role}
            </span>
          </div>
        </div>

        {/* High-Contrast Surname Pill */}
        <div className="mt-1 px-2 py-0.5 rounded-md bg-[#060D1A]/90 backdrop-blur-sm border border-white/15 text-[10px] sm:text-[11px] font-extrabold text-white text-center max-w-[88px] sm:max-w-[100px] truncate shadow-md">
          {player.name.split(' ').slice(-1)[0]}
        </div>

        {/* One-Tap C & VC Pills */}
        {!isLocked && (
          <div className="mt-1 flex items-center gap-1 z-10">
            <button
              type="button"
              onClick={() => onSetCaptain(player.id)}
              className={`min-w-[30px] px-2 rounded-lg text-[9px] font-black transition-all border ${
                isC
                  ? 'bg-linear-to-r from-[#FBBF24] to-[#F59E0B] text-[#09111E] border-amber-200 shadow-md'
                  : 'bg-[#060D1A]/90 text-amber-300 border-amber-400/40 hover:bg-amber-400/20'
              }`}
              title="Make Captain (2.0x points)"
            >
              C
            </button>

            <button
              type="button"
              onClick={() => onSetViceCaptain(player.id)}
              className={`min-w-[30px] px-2 rounded-lg text-[9px] font-black transition-all border ${
                isVC
                  ? 'bg-indigo-500 text-white border-indigo-300 shadow-md'
                  : 'bg-[#060D1A]/90 text-indigo-300 border-indigo-400/40 hover:bg-indigo-400/20'
              }`}
              title="Make Vice-Captain (1.5x points)"
            >
              VC
            </button>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="pitch-preview-shell flex flex-col h-full rounded-2xl p-4">
      {/* Turf Header */}
      <div className="flex items-center justify-between pb-3 border-b border-white/10 mb-3">
        <div>
          <h3 className="text-sm font-black text-white flex items-center gap-2 uppercase tracking-wide">
            <span className="w-2 h-2 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(16,185,129,0.8)]" />
            2D Turf Pitch Formation
          </h3>
          <p className="text-[11px] text-slate-400 mt-0.5">
            Select C (2X) &amp; VC (1.5X) • 3X Power Booster available in controls
          </p>
        </div>

        {/* Team breakdown */}
        <div className="flex items-center gap-1.5 text-xs font-bold tabular-nums">
          <span className="px-2.5 py-1 rounded-lg bg-[#08783E]/25 border border-[#FFB81C]/40 text-emerald-100">
            {teamA}: <strong className="text-[#FFB81C]">{teamACount}</strong>
          </span>
          <span className="px-2.5 py-1 rounded-lg bg-[#006A4E]/25 border border-[#F42A41]/40 text-rose-100">
            {teamB}: <strong className="text-[#F42A41]">{teamBCount}</strong>
          </span>
        </div>
      </div>

      {/* Interactive Cricket Pitch Canvas */}
      <div className="pitch-surface relative flex-1 min-h-[470px] sm:min-h-[520px] rounded-2xl overflow-hidden cricket-turf-bg border-2 border-emerald-400/25 p-3 sm:p-4 flex flex-col justify-between">
        {/* Boundary & 30-Yard Dashed Inner Circle */}
        <div className="absolute inset-2.5 sm:inset-4 border-2 border-white/20 rounded-[46%] pointer-events-none" />
        <div className="absolute inset-9 sm:inset-14 border border-dashed border-white/30 rounded-[46%] pointer-events-none" />

        {/* Center Wicket Strip with Crease & Stump Markings */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-16 sm:w-20 h-36 sm:h-44 wicket-strip rounded-md opacity-90 border border-amber-200/35 pointer-events-none flex flex-col justify-between items-center py-2.5">
          {/* Top Bowling & Popping Crease */}
          <div className="w-full px-1 space-y-2">
            <div className="h-[1.5px] bg-white/75 w-full" />
            <div className="flex justify-center gap-1">
              <span className="w-1 h-1 rounded-full bg-amber-950" />
              <span className="w-1 h-1 rounded-full bg-amber-950" />
              <span className="w-1 h-1 rounded-full bg-amber-950" />
            </div>
            <div className="h-[1.5px] bg-white/90 w-full" />
          </div>

          <div className="text-[8px] font-black text-amber-950/80 uppercase tracking-[0.22em] rotate-90">
            22 YARDS
          </div>

          {/* Bottom Popping & Bowling Crease */}
          <div className="w-full px-1 space-y-2">
            <div className="h-[1.5px] bg-white/90 w-full" />
            <div className="flex justify-center gap-1">
              <span className="w-1 h-1 rounded-full bg-amber-950" />
              <span className="w-1 h-1 rounded-full bg-amber-950" />
              <span className="w-1 h-1 rounded-full bg-amber-950" />
            </div>
            <div className="h-[1.5px] bg-white/75 w-full" />
          </div>
        </div>

        {/* ROW 1: WICKETKEEPERS */}
        <div className="relative z-10 flex flex-col items-center">
          <span className="text-[10px] font-black tracking-widest text-slate-200 uppercase bg-[#060D1A]/75 border border-white/10 px-2.5 py-0.5 rounded-full mb-1 tabular-nums">
            Wicketkeeper ({wkPlayers.length})
          </span>
          <div className="flex items-center justify-center flex-wrap">
            {wkPlayers.length > 0 ? (
              wkPlayers.map(renderPlayerNode)
            ) : (
              <div className="text-[11px] text-amber-200/80 italic py-1 bg-[#060D1A]/45 px-3 rounded-lg border border-white/5">
                Select 1 to 4 Wicketkeepers
              </div>
            )}
          </div>
        </div>

        {/* ROW 2: BATTERS */}
        <div className="relative z-10 flex flex-col items-center">
          <span className="text-[10px] font-black tracking-widest text-slate-200 uppercase bg-[#060D1A]/75 border border-white/10 px-2.5 py-0.5 rounded-full mb-1 tabular-nums">
            Batters ({batPlayers.length})
          </span>
          <div className="flex items-center justify-center flex-wrap">
            {batPlayers.length > 0 ? (
              batPlayers.map(renderPlayerNode)
            ) : (
              <div className="text-[11px] text-amber-200/80 italic py-1 bg-[#060D1A]/45 px-3 rounded-lg border border-white/5">
                Select 3 to 6 Batters
              </div>
            )}
          </div>
        </div>

        {/* ROW 3: ALL-ROUNDERS */}
        <div className="relative z-10 flex flex-col items-center">
          <span className="text-[10px] font-black tracking-widest text-slate-200 uppercase bg-[#060D1A]/75 border border-white/10 px-2.5 py-0.5 rounded-full mb-1 tabular-nums">
            All-Rounders ({arPlayers.length})
          </span>
          <div className="flex items-center justify-center flex-wrap">
            {arPlayers.length > 0 ? (
              arPlayers.map(renderPlayerNode)
            ) : (
              <div className="text-[11px] text-amber-200/80 italic py-1 bg-[#060D1A]/45 px-3 rounded-lg border border-white/5">
                Select 1 to 4 All-Rounders
              </div>
            )}
          </div>
        </div>

        {/* ROW 4: BOWLERS */}
        <div className="relative z-10 flex flex-col items-center">
          <span className="text-[10px] font-black tracking-widest text-slate-200 uppercase bg-[#060D1A]/75 border border-white/10 px-2.5 py-0.5 rounded-full mb-1 tabular-nums">
            Bowlers ({bowlPlayers.length})
          </span>
          <div className="flex items-center justify-center flex-wrap">
            {bowlPlayers.length > 0 ? (
              bowlPlayers.map(renderPlayerNode)
            ) : (
              <div className="text-[11px] text-amber-200/80 italic py-1 bg-[#060D1A]/45 px-3 rounded-lg border border-white/5">
                Select 3 to 6 Bowlers
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Compact High-Contrast Validation Bar */}
      {validationErrors.length > 0 ? (
        <div className="mt-3 px-3 py-2.5 rounded-xl bg-amber-950/65 border border-amber-500/45 text-xs text-amber-100 flex flex-col gap-1">
          <div className="font-bold flex items-center gap-1.5 text-amber-300">
            <AlertCircle className="w-4 h-4 shrink-0" />
            Lineup Requirements Checklist:
          </div>
          <ul className="list-disc pl-5 space-y-0.5 text-[11px] text-amber-100/90">
            {validationErrors.map((err, i) => (
              <li key={i}>{err}</li>
            ))}
          </ul>
        </div>
      ) : (
        <div className="mt-3 px-3 py-2.5 rounded-xl bg-[#060D1A]/85 border border-emerald-500/35 text-xs text-slate-100 flex items-center gap-2 tabular-nums">
          <Check className="w-4 h-4 text-emerald-400 stroke-[3] shrink-0" />
          <span className="font-semibold">
            {selectedPlayers.length === 11 && captainId && viceCaptainId
              ? 'All selection rules and multipliers satisfied! Ready to save.'
              : `${11 - selectedPlayers.length} more player(s) required to complete 11.`}
          </span>
        </div>
      )}

      {/* Save Lineup CTA or Granular Locked Notification */}
      {selectedMatch && selectedMatch.status === 'COMPLETED' && isLocked ? (
        <div className="mt-3 p-3 rounded-xl bg-[#060D1A]/90 border border-white/10 text-center">
          <div className="flex items-center justify-center gap-2 text-amber-300 font-extrabold text-xs uppercase tracking-wider mb-1">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
            Match Completed • Results Archived
          </div>
          <p className="text-[11px] text-slate-300 leading-tight">
            Final fantasy scores are recorded. Switch to the next fixture to build a fresh 11-player squad!
          </p>
        </div>
      ) : selectedMatch && isLocked && !selectedMatch.is_active && !selectedMatch.is_selectable ? (
        <div className="mt-3 p-3 rounded-xl bg-[#060D1A]/90 border border-white/10 text-center">
          <div className="flex items-center justify-center gap-2 text-slate-200 font-extrabold text-xs uppercase tracking-wider mb-1">
            <Lock className="w-3.5 h-3.5 text-amber-400" />
            Awaiting Previous Result
          </div>
          <p className="text-[11px] text-slate-400 leading-tight">
            Lineup submission opens after the preceding match starts or is finalized.
          </p>
        </div>
      ) : isLocked ? (
        <div className="mt-3 p-3 rounded-xl bg-amber-950/70 border border-amber-500/60 text-center">
          <div className="flex items-center justify-center gap-2 text-amber-300 font-extrabold text-xs uppercase tracking-wider mb-1">
            <Lock className="w-3.5 h-3.5" />
            Lineup Locked (Deadline / Admin Lock)
          </div>
          <p className="text-[11px] text-slate-300 leading-tight">
            Squad is locked in for this match. Points update after the administrator saves the match scorecard.
          </p>
        </div>
      ) : (
        <button
          onClick={onSaveTeam}
          disabled={!isValid || isSubmitting}
          className={`mt-3 w-full py-3 rounded-xl font-black text-sm uppercase tracking-wider transition-all flex items-center justify-center gap-2 ${
            isValid && !isSubmitting
              ? 'btn-broadcast-cta'
              : 'bg-[#060D1A]/70 text-slate-500 border border-white/10 cursor-not-allowed'
          }`}
        >
          {isSubmitting ? (
            'Saving Lineup...'
          ) : (
            <>
              <Shield className="w-4 h-4 fill-current" />
              Save 11-Player Fantasy Lineup
            </>
          )}
        </button>
      )}
    </div>
  );
};

export default PitchPreview;
