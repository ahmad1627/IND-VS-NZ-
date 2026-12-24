import React from 'react';
import { Shield, Check, AlertCircle, Lock, CheckCircle2 } from 'lucide-react';
import { teamColors } from '../utils/teamColors';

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
        className="pitch-player-node lineup-token group my-1"
      >
        {!isLocked && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onRemovePlayer(player.id);
            }}
            className="absolute -top-1 -right-0.5 z-20 w-5 h-5 min-h-0! rounded-full bg-[#F07869] text-[#2E0A07] flex items-center justify-center text-[10px] font-black hover:bg-[#E86555] border border-[#0A1419] sm:opacity-0 sm:group-hover:opacity-100 sm:focus:opacity-100"
            title="Remove player"
            aria-label={`Remove ${player.name} from pitch`}
          >
            ✕
          </button>
        )}

        {/* Jersey Token */}
        <div className="relative">
          {rolePower === 2 && !isC && !isVC && !isBooster && (
            <span className="absolute -top-2.5 left-1/2 -translate-x-1/2 z-10 whitespace-nowrap bg-[#E8AC67] text-[#241305] text-[9px] font-extrabold px-1.5 py-0.5 rounded">
              2X PWR
            </span>
          )}
          {isC && (
            <span className="absolute -top-2.5 left-1/2 -translate-x-1/2 z-10 whitespace-nowrap bg-[#E8AC67] text-[#241305] font-extrabold text-[9px] px-1.5 py-0.5 rounded tabular-nums">
              {2 * rolePower}X C
            </span>
          )}
          {isBooster && (
            <span className="absolute -top-2.5 left-1/2 -translate-x-1/2 z-10 whitespace-nowrap bg-fuchsia-500 text-white font-extrabold text-[9px] px-1.5 py-0.5 rounded tabular-nums">
              {3 * rolePower}X
            </span>
          )}
          {isVC && (
            <span className="absolute -top-2.5 left-1/2 -translate-x-1/2 z-10 whitespace-nowrap bg-[#2563EB] text-white font-extrabold text-[9px] px-1.5 py-0.5 rounded tabular-nums">
              {1.5 * rolePower}X VC
            </span>
          )}

          <div
            className={`relative w-9 h-11 sm:w-14 sm:h-14 rounded-t-2xl rounded-b-[16px] flex flex-col items-center justify-center font-extrabold border-2 overflow-hidden ${
              teamColors(player.team) +
              (isBooster
                ? ' ring-2 ring-fuchsia-400'
                : isC
                  ? ' ring-2 ring-[#E8AC67]'
                  : isVC
                    ? ' ring-2 ring-[#3B82F6]'
                    : '')
            }`}
          >
            <div className="absolute top-0 left-1/2 -translate-x-1/2 w-5 h-1.5 rounded-b-full bg-black/35 border-x border-b border-white/20" />
            <div
              className={`absolute top-0 inset-x-0 h-1 ${
                player.team === teamA ? 'bg-[#E8AC67]' : 'bg-[#C7EF69]'
              }`}
            />
            <span className="text-[10px] sm:text-[13px] font-extrabold tracking-tight mt-0.5 leading-none">
              {getInitials(player.name)}
            </span>
            <span className="text-[7px] sm:text-[8px] font-bold uppercase opacity-90 tracking-wide leading-none mt-0.5">
              {player.team}
            </span>
          </div>
        </div>

        {/* Surname Plate */}
        <div className="token-name mt-1 px-1.5 py-0.5 rounded bg-[#0A1419]/95 border border-[#2A3C40] text-[9px] sm:text-[11px] sm:max-w-[100px] font-bold text-[#F3F4EC] text-center truncate">
          {player.name.split(' ').slice(-1)[0]}
        </div>

        {!isLocked && (
          <div className="lineup-actions z-10">
            <button
              type="button"
              disabled={isVC || isBooster}
              onClick={() => onSetCaptain(player.id)}
              className={`min-h-0! py-1 sm:py-0.5 px-0.5 sm:min-w-[26px] sm:px-1.5 rounded text-[8px] sm:text-[9px] font-extrabold border disabled:opacity-30 disabled:cursor-not-allowed ${
                isC
                  ? 'bg-[#E8AC67] text-[#241305] border-[#E8AC67]'
                  : 'bg-[#0A1419]/95 text-[#E8AC67] border-[#2A3C40] hover:border-[#E8AC67]'
              }`}
              title={isVC ? 'Already Vice-Captain' : isBooster ? 'Already 3X Booster' : isC ? 'Unassign Captain' : 'Make Captain (2.0x points)'}
            >
              C
            </button>

            <button
              type="button"
              disabled={isC || isBooster}
              onClick={() => onSetViceCaptain(player.id)}
              className={`min-h-0! py-1 sm:py-0.5 px-0.5 sm:min-w-[26px] sm:px-1.5 rounded text-[8px] sm:text-[9px] font-extrabold border disabled:opacity-30 disabled:cursor-not-allowed ${
                isVC
                  ? 'bg-[#2563EB] text-white border-[#2563EB]'
                  : 'bg-[#0A1419]/95 text-[#93C5FD] border-[#2A3C40] hover:border-[#3B82F6]'
              }`}
              title={isC ? 'Already Captain' : isBooster ? 'Already 3X Booster' : isVC ? 'Unassign Vice-Captain' : 'Make Vice-Captain (1.5x points)'}
            >
              VC
            </button>

            {onSetBooster && (
              <button
                type="button"
                disabled={isC || isVC}
                onClick={() => onSetBooster(player.id)}
                className={`min-h-0! py-1 sm:py-0.5 px-0.5 sm:min-w-[26px] sm:px-1.5 rounded text-[8px] sm:text-[9px] font-extrabold border disabled:opacity-30 disabled:cursor-not-allowed ${
                  isBooster
                    ? 'bg-fuchsia-500 text-white border-fuchsia-400'
                    : 'bg-[#0A1419]/95 text-fuchsia-300 border-[#2A3C40] hover:border-fuchsia-400'
                }`}
                title={isC ? 'Already Captain' : isVC ? 'Already Vice-Captain' : isBooster ? 'Unassign 3X Booster' : 'Make 3X Booster (3.0x points)'}
              >
                3X
              </button>
            )}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="pitch-preview-shell flex flex-col lg:h-full p-3 sm:p-4">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#2A3C40] mb-3">
        <div>
          <h3 className="text-xs sm:text-sm font-extrabold text-[#F3F4EC] flex items-center gap-2 uppercase tracking-wider">
            <span className="w-2 h-2 rounded-full bg-[#C7EF69]" />
            Pitch Formation
          </h3>
          <p className="text-[11px] text-[#788985] mt-0.5">
            Assign C (2×), VC (1.5×) &amp; optional 3× Booster
          </p>
        </div>

        <div className="flex items-center gap-1.5 text-xs font-bold tabular-nums">
          <span className="px-2.5 py-1 rounded-lg bg-[#0A1419] border border-[#2A3C40] text-[#F3F4EC]">
            {teamA}: <strong className="text-[#E8AC67]">{teamACount}</strong>
          </span>
          <span className="px-2.5 py-1 rounded-lg bg-[#0A1419] border border-[#2A3C40] text-[#F3F4EC]">
            {teamB}: <strong className="text-[#C7EF69]">{teamBCount}</strong>
          </span>
        </div>
      </div>

      {/* Turf Pitch Canvas */}
      <div className="pitch-surface relative flex-1 min-h-[490px] sm:min-h-[520px] rounded-xl overflow-hidden cricket-turf-bg border border-[#2A3C40] p-2 sm:p-4 flex flex-col justify-between gap-1">
        {/* Boundary & 30-Yard Dashed Inner Circle */}
        <div className="absolute inset-2.5 sm:inset-4 border border-[#F1F0E7]/20 rounded-[46%] pointer-events-none" />
        <div className="absolute inset-9 sm:inset-14 border border-dashed border-[#F1F0E7]/25 rounded-[46%] pointer-events-none" />

        {/* Center Wicket Strip */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-14 sm:w-[72px] h-36 sm:h-44 wicket-strip rounded-md opacity-90 border border-[#F1F0E7]/30 pointer-events-none flex flex-col justify-between items-center py-2.5">
          <div className="w-full px-1 space-y-2">
            <div className="h-[1.5px] bg-[#F1F0E7]/75 w-full" />
            <div className="flex justify-center gap-1">
              <span className="w-1 h-1 rounded-full bg-[#241305]" />
              <span className="w-1 h-1 rounded-full bg-[#241305]" />
              <span className="w-1 h-1 rounded-full bg-[#241305]" />
            </div>
            <div className="h-[1.5px] bg-[#F1F0E7]/85 w-full" />
          </div>

          <div className="text-[7px] font-black text-[#241305]/70 uppercase tracking-[0.22em] rotate-90 whitespace-nowrap">
            22 YARDS
          </div>

          <div className="w-full px-1 space-y-2">
            <div className="h-[1.5px] bg-[#F1F0E7]/85 w-full" />
            <div className="flex justify-center gap-1">
              <span className="w-1 h-1 rounded-full bg-[#241305]" />
              <span className="w-1 h-1 rounded-full bg-[#241305]" />
              <span className="w-1 h-1 rounded-full bg-[#241305]" />
            </div>
            <div className="h-[1.5px] bg-[#F1F0E7]/75 w-full" />
          </div>
        </div>

        {/* Wicketkeepers */}
        <div className="relative z-10 flex flex-col items-center">
          <span className="text-[10px] font-extrabold tracking-widest text-[#F3F4EC] uppercase bg-[#0A1419]/90 border border-[#2A3C40] px-2.5 py-0.5 rounded mb-1 tabular-nums">
            WK ({wkPlayers.length})
          </span>
          <div className="lineup-role">
            {wkPlayers.length > 0 ? (
              wkPlayers.map(renderPlayerNode)
            ) : (
              <div className="text-[11px] text-[#A5B4B0] py-1 bg-[#0A1419]/75 px-3 rounded-lg border border-[#2A3C40]">
                Select 1–4 Wicketkeepers
              </div>
            )}
          </div>
        </div>

        {/* Batters */}
        <div className="relative z-10 flex flex-col items-center">
          <span className="text-[10px] font-extrabold tracking-widest text-[#F3F4EC] uppercase bg-[#0A1419]/90 border border-[#2A3C40] px-2.5 py-0.5 rounded mb-1 tabular-nums">
            BAT ({batPlayers.length})
          </span>
          <div className="lineup-role">
            {batPlayers.length > 0 ? (
              batPlayers.map(renderPlayerNode)
            ) : (
              <div className="text-[11px] text-[#A5B4B0] py-1 bg-[#0A1419]/75 px-3 rounded-lg border border-[#2A3C40]">
                Select 3–6 Batters
              </div>
            )}
          </div>
        </div>

        {/* All-Rounders */}
        <div className="relative z-10 flex flex-col items-center">
          <span className="text-[10px] font-extrabold tracking-widest text-[#F3F4EC] uppercase bg-[#0A1419]/90 border border-[#2A3C40] px-2.5 py-0.5 rounded mb-1 tabular-nums">
            AR ({arPlayers.length})
          </span>
          <div className="lineup-role">
            {arPlayers.length > 0 ? (
              arPlayers.map(renderPlayerNode)
            ) : (
              <div className="text-[11px] text-[#A5B4B0] py-1 bg-[#0A1419]/75 px-3 rounded-lg border border-[#2A3C40]">
                Select 1–4 All-Rounders
              </div>
            )}
          </div>
        </div>

        {/* Bowlers */}
        <div className="relative z-10 flex flex-col items-center">
          <span className="text-[10px] font-extrabold tracking-widest text-[#F3F4EC] uppercase bg-[#0A1419]/90 border border-[#2A3C40] px-2.5 py-0.5 rounded mb-1 tabular-nums">
            BOWL ({bowlPlayers.length})
          </span>
          <div className="lineup-role">
            {bowlPlayers.length > 0 ? (
              bowlPlayers.map(renderPlayerNode)
            ) : (
              <div className="text-[11px] text-[#A5B4B0] py-1 bg-[#0A1419]/75 px-3 rounded-lg border border-[#2A3C40]">
                Select 3–6 Bowlers
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Validation Checklist */}
      {validationErrors.length > 0 ? (
        <div className="mt-3 px-3 py-2.5 rounded-xl bg-[#192A30] border border-[#E8AC67]/40 text-xs text-[#F3F4EC] flex flex-col gap-1">
          <div className="font-bold flex items-center gap-1.5 text-[#E8AC67]">
            <AlertCircle className="w-4 h-4 shrink-0" />
            Lineup Requirements
          </div>
          <ul className="list-disc pl-5 space-y-0.5 text-[11px] text-[#A5B4B0]">
            {validationErrors.map((err, i) => (
              <li key={i}>{err}</li>
            ))}
          </ul>
        </div>
      ) : (
        <div className="mt-3 px-3 py-2.5 rounded-xl bg-[#0A1419] border border-[#C7EF69]/40 text-xs text-[#F3F4EC] flex items-center gap-2 tabular-nums">
          <Check className="w-4 h-4 text-[#C7EF69] stroke-[3] shrink-0" />
          <span className="font-semibold">
            {selectedPlayers.length === 11 && captainId && viceCaptainId
              ? 'All selection rules satisfied. Ready to save.'
              : `${11 - selectedPlayers.length} more player(s) required to complete 11.`}
          </span>
        </div>
      )}

      {/* Save CTA / Lock State */}
      {selectedMatch && selectedMatch.status === 'COMPLETED' && isLocked ? (
        <div className="mt-3 p-3 rounded-xl bg-[#0A1419] border border-[#2A3C40] text-center">
          <div className="flex items-center justify-center gap-2 text-[#F3F4EC] font-bold text-xs uppercase tracking-wider mb-1">
            <CheckCircle2 className="w-3.5 h-3.5 text-[#C7EF69]" />
            Match Completed • Results Archived
          </div>
          <p className="text-[11px] text-[#A5B4B0] leading-tight">
            Final fantasy scores are recorded. Switch to another fixture to view or build a squad.
          </p>
        </div>
      ) : selectedMatch && isLocked && !selectedMatch.is_active && !selectedMatch.is_selectable ? (
        <div className="mt-3 p-3 rounded-xl bg-[#0A1419] border border-[#2A3C40] text-center">
          <div className="flex items-center justify-center gap-2 text-[#F3F4EC] font-bold text-xs uppercase tracking-wider mb-1">
            <Lock className="w-3.5 h-3.5 text-[#E8AC67]" />
            Awaiting Previous Result
          </div>
          <p className="text-[11px] text-[#A5B4B0] leading-tight">
            Lineup submission opens after the preceding match starts or is finalized.
          </p>
        </div>
      ) : isLocked ? (
        <div className="mt-3 p-3 rounded-xl bg-[#192A30] border border-[#3E5359] text-center">
          <div className="flex items-center justify-center gap-2 text-[#E8AC67] font-bold text-xs uppercase tracking-wider mb-1">
            <Lock className="w-3.5 h-3.5" />
            Lineup Locked (Deadline / Admin Lock)
          </div>
          <p className="text-[11px] text-[#A5B4B0] leading-tight">
            Squad is locked for this match. Points update after verified score entry.
          </p>
        </div>
      ) : (
        <button
          type="button"
          onClick={onSaveTeam}
          disabled={!isValid || isSubmitting}
          className={`mt-3 w-full py-3 rounded-lg font-extrabold text-sm uppercase tracking-wider flex items-center justify-center gap-2 min-h-[44px] transition-colors ${
            isValid && !isSubmitting
              ? 'fs-btn fs-btn-primary'
              : 'bg-[#192A30] text-[#788985] border border-[#2A3C40] cursor-not-allowed'
          }`}
        >
          {isSubmitting ? (
            'Saving Lineup...'
          ) : (
            <>
              <Shield className="w-4 h-4 fill-current" />
              <span>Save 11-Player Fantasy Lineup</span>
            </>
          )}
        </button>
      )}
    </div>
  );
};

export default PitchPreview;
