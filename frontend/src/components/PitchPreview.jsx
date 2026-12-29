import React from 'react';
import { Save, CheckCircle2, AlertCircle, Lock, ChevronRight, LayoutGrid } from 'lucide-react';
import { JerseyIcon, getInitials } from './shared/CricketTokens';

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

  const isValid =
    selectedPlayers.length === 11 &&
    validationErrors.length === 0 &&
    captainId &&
    viceCaptainId &&
    captainId !== viceCaptainId;

  const isComplete = selectedPlayers.length === 11;

  const renderPlayerNode = (player) => {
    const isC = player.id === captainId;
    const isVC = player.id === viceCaptainId;
    const isBooster = player.id === boosterId;
    const rolePower = powerBoosterRole === player.role ? 2 : 1;

    return (
      <div
        key={player.id}
        className="pitch-player-node lineup-token group my-0.5"
      >
        {!isLocked && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onRemovePlayer(player.id);
            }}
            className="absolute -top-1 right-0 z-20 w-5 h-5 min-h-0! rounded-full bg-[#F07869] text-[#2E0A07] flex items-center justify-center text-[10px] font-black hover:bg-[#E86555] border border-[#0A1419] sm:opacity-0 sm:group-hover:opacity-100 sm:focus:opacity-100"
            title="Remove player"
            aria-label={`Remove ${player.name} from pitch`}
          >
            ✕
          </button>
        )}

        {/* Jersey Token + Floating Multiplier / Role Chip */}
        <div className="relative flex flex-col items-center">
          {isBooster && (
            <span className="absolute -top-2.5 right-[-8px] z-10 whitespace-nowrap bg-[#8B5CF6] text-white font-extrabold text-[9px] px-1.5 py-0.5 rounded-full tabular-nums border border-white/20">
              {3 * rolePower}×
            </span>
          )}

          {player.role === 'WK' && !isC && !isVC && !isBooster && (
            <span className="mb-0.5 whitespace-nowrap bg-[#2563EB] text-white font-extrabold text-[8px] px-1.5 py-0.5 rounded-full uppercase tracking-wider">
              WK
            </span>
          )}

          <JerseyIcon
            team={player.team}
            initials={getInitials(player.name)}
            size="pitch"
            className={
              isBooster
                ? 'drop-shadow-[0_0_6px_rgba(139,92,246,0.65)]'
                : isC
                  ? 'drop-shadow-[0_0_6px_rgba(232,172,103,0.65)]'
                  : isVC
                    ? 'drop-shadow-[0_0_6px_rgba(59,130,246,0.65)]'
                    : ''
            }
          />
        </div>

        {/* Nameplate */}
        <div
          title={player.name}
          className="token-name -mt-0.5 px-1.5 py-0.5 rounded-md bg-[#0A1419]/92 border border-[#2A3C40] text-[10px] sm:text-[11px] font-bold text-[#F3F4EC] text-center truncate"
        >
          {player.name.length > 13 ? player.name.split(' ').slice(-1)[0] : player.name}
        </div>

        {/* Leadership Badges */}
        {isC && (
          <span className="mt-0.5 whitespace-nowrap bg-[#E8AC67] text-[#241305] font-extrabold text-[9px] px-2 py-0.5 rounded-full tabular-nums">
            C {2 * rolePower}×
          </span>
        )}
        {isVC && (
          <span className="mt-0.5 whitespace-nowrap bg-[#2563EB] text-white font-extrabold text-[9px] px-2 py-0.5 rounded-full tabular-nums">
            VC {1.5 * rolePower}×
          </span>
        )}
        {isBooster && (
          <span className="mt-0.5 whitespace-nowrap bg-[#8B5CF6] text-white font-extrabold text-[9px] px-2 py-0.5 rounded-full">
            Booster
          </span>
        )}

        {/* Quick Assign C / VC / 3X */}
        {!isLocked && (
          <div className="lineup-actions z-10 sm:opacity-75 sm:group-hover:opacity-100 sm:focus-within:opacity-100 transition-opacity">
            <button
              type="button"
              disabled={isVC || isBooster}
              onClick={() => onSetCaptain(player.id)}
              className={`min-h-0! py-0.5 px-1 sm:min-w-[22px] rounded text-[8px] font-extrabold border disabled:opacity-30 disabled:cursor-not-allowed ${
                isC
                  ? 'bg-[#E8AC67] text-[#241305] border-[#E8AC67]'
                  : 'bg-[#0A1419]/90 text-[#E8AC67] border-[#2A3C40] hover:border-[#E8AC67]'
              }`}
              title={isVC ? 'Already Vice-Captain' : isBooster ? 'Already 3X Booster' : isC ? 'Unassign Captain' : 'Make Captain (2.0x points)'}
            >
              C
            </button>

            <button
              type="button"
              disabled={isC || isBooster}
              onClick={() => onSetViceCaptain(player.id)}
              className={`min-h-0! py-0.5 px-1 sm:min-w-[22px] rounded text-[8px] font-extrabold border disabled:opacity-30 disabled:cursor-not-allowed ${
                isVC
                  ? 'bg-[#2563EB] text-white border-[#2563EB]'
                  : 'bg-[#0A1419]/90 text-[#93C5FD] border-[#2A3C40] hover:border-[#3B82F6]'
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
                className={`min-h-0! py-0.5 px-1 sm:min-w-[22px] rounded text-[8px] font-extrabold border disabled:opacity-30 disabled:cursor-not-allowed ${
                  isBooster
                    ? 'bg-[#8B5CF6] text-white border-[#8B5CF6]'
                    : 'bg-[#0A1419]/90 text-[#C4B5FD] border-[#2A3C40] hover:border-[#8B5CF6]'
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
    <div className="pitch-preview-shell flex flex-col lg:h-full p-4 sm:p-5">
      {/* Header matching reference screenshot */}
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3.5">
        <div className="flex items-center gap-2">
          <LayoutGrid className="w-5 h-5 text-[#C7EF69] shrink-0" />
          <h3 className="text-lg sm:text-xl font-extrabold text-[#F3F4EC] tracking-tight">
            Your Playing XI
          </h3>
        </div>

        <span
          className={`inline-flex items-center gap-1.5 text-xs font-extrabold tabular-nums ${
            isComplete ? 'text-[#C7EF69]' : 'text-[#A5B4B0]'
          }`}
        >
          {isComplete && <CheckCircle2 className="w-4 h-4 shrink-0" />}
          <span>{isComplete ? 'XI Complete • 11 of 11' : `${selectedPlayers.length} of 11 selected`}</span>
        </span>
      </div>

      {/* Broadcast Cricket Oval Field */}
      <div className="pitch-surface relative flex-1 min-h-[470px] sm:min-h-[500px] rounded-2xl overflow-hidden cricket-turf-bg border border-[#2A3C40] px-2 sm:px-4 py-4 flex flex-col justify-between gap-2">
        {/* Outer Boundary Oval */}
        <div className="absolute inset-2.5 sm:inset-3.5 border-[1.5px] border-white/25 rounded-[48%] pointer-events-none" />
        {/* Inner 30-Yard Dashed Circle */}
        <div className="absolute inset-10 sm:inset-14 border border-dashed border-white/30 rounded-[48%] pointer-events-none" />

        {/* Center 22-Yard Wicket Strip */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-12 sm:w-16 h-32 sm:h-40 wicket-strip rounded-[4px] opacity-90 border border-white/25 pointer-events-none flex flex-col justify-between items-center py-2">
          <div className="w-full px-1 space-y-1.5">
            <div className="h-[1px] bg-white/75 w-full" />
            <div className="flex justify-center gap-1">
              <span className="w-1 h-1 rounded-full bg-[#3E240E]" />
              <span className="w-1 h-1 rounded-full bg-[#3E240E]" />
              <span className="w-1 h-1 rounded-full bg-[#3E240E]" />
            </div>
            <div className="h-[1px] bg-white/85 w-full" />
          </div>
          <div className="w-full px-1 space-y-1.5">
            <div className="h-[1px] bg-white/85 w-full" />
            <div className="flex justify-center gap-1">
              <span className="w-1 h-1 rounded-full bg-[#3E240E]" />
              <span className="w-1 h-1 rounded-full bg-[#3E240E]" />
              <span className="w-1 h-1 rounded-full bg-[#3E240E]" />
            </div>
            <div className="h-[1px] bg-white/75 w-full" />
          </div>
        </div>

        {/* WK Row */}
        <div className="relative z-10 flex flex-col items-center">
          <div className="lineup-role">
            {wkPlayers.length > 0 ? (
              wkPlayers.map(renderPlayerNode)
            ) : (
              <div className="text-[11px] text-[#E5E7EB] font-semibold py-1.5 px-3 bg-[#0A1419]/75 rounded-full border border-white/15">
                WK · Pick 1–4
              </div>
            )}
          </div>
        </div>

        {/* BAT Row */}
        <div className="relative z-10 flex flex-col items-center">
          <div className="lineup-role">
            {batPlayers.length > 0 ? (
              batPlayers.map(renderPlayerNode)
            ) : (
              <div className="text-[11px] text-[#E5E7EB] font-semibold py-1.5 px-3 bg-[#0A1419]/75 rounded-full border border-white/15">
                BAT · Pick 3–6
              </div>
            )}
          </div>
        </div>

        {/* AR Row */}
        <div className="relative z-10 flex flex-col items-center">
          <div className="lineup-role">
            {arPlayers.length > 0 ? (
              arPlayers.map(renderPlayerNode)
            ) : (
              <div className="text-[11px] text-[#E5E7EB] font-semibold py-1.5 px-3 bg-[#0A1419]/75 rounded-full border border-white/15">
                AR · Pick 1–4
              </div>
            )}
          </div>
        </div>

        {/* BOWL Row */}
        <div className="relative z-10 flex flex-col items-center">
          <div className="lineup-role">
            {bowlPlayers.length > 0 ? (
              bowlPlayers.map(renderPlayerNode)
            ) : (
              <div className="text-[11px] text-[#E5E7EB] font-semibold py-1.5 px-3 bg-[#0A1419]/75 rounded-full border border-white/15">
                BOWL · Pick 3–6
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Footer Bar: Validation Summary + Save CTA */}
      <div className="mt-3.5 pt-3 border-t border-[#2A3C40] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        {validationErrors.length > 0 ? (
          <div className="flex items-start gap-2 text-xs text-[#E8AC67] min-w-0 flex-1">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span className="leading-snug truncate">{validationErrors[0]}</span>
          </div>
        ) : (
          <div className="flex items-center gap-2 text-xs text-[#F3F4EC] font-semibold min-w-0 flex-1">
            <CheckCircle2 className="w-4 h-4 text-[#C7EF69] shrink-0" />
            <span className="truncate">
              {selectedPlayers.length === 11 && captainId && viceCaptainId
                ? 'All rules are satisfied'
                : `${11 - selectedPlayers.length} more player(s) required`}
            </span>
          </div>
        )}

        <div className="shrink-0 w-full sm:w-auto">
          {selectedMatch && selectedMatch.status === 'COMPLETED' && isLocked ? (
            <div className="px-3.5 py-2 rounded-lg bg-[#0A1419] border border-[#2A3C40] text-xs font-bold text-[#E8AC67] inline-flex items-center gap-1.5 w-full sm:w-auto justify-center">
              <CheckCircle2 className="w-3.5 h-3.5" />
              Results Archived
            </div>
          ) : selectedMatch && isLocked && !selectedMatch.is_active && !selectedMatch.is_selectable ? (
            <div className="px-3.5 py-2 rounded-lg bg-[#0A1419] border border-[#2A3C40] text-xs font-bold text-[#E8AC67] inline-flex items-center gap-1.5 w-full sm:w-auto justify-center">
              <Lock className="w-3.5 h-3.5" />
              Awaiting Fixture
            </div>
          ) : isLocked ? (
            <div className="px-3.5 py-2 rounded-lg bg-[#192A30] border border-[#3E5359] text-xs font-bold text-[#E8AC67] inline-flex items-center gap-1.5 w-full sm:w-auto justify-center">
              <Lock className="w-3.5 h-3.5" />
              Lineup Locked
            </div>
          ) : (
            <button
              type="button"
              onClick={onSaveTeam}
              disabled={!isValid || isSubmitting}
              className={`w-full sm:w-auto px-5 py-3 rounded-xl font-extrabold text-xs sm:text-[13px] flex items-center justify-center gap-2 min-h-[44px] transition-colors whitespace-nowrap ${
                isValid && !isSubmitting
                  ? 'fs-btn fs-btn-primary'
                  : 'bg-[#192A30] text-[#788985] border border-[#2A3C40] cursor-not-allowed'
              }`}
            >
              {isSubmitting ? (
                'Saving Lineup...'
              ) : (
                <>
                  <Save className="w-4 h-4 shrink-0" />
                  <span>Save 11-Player Fantasy Lineup</span>
                  <ChevronRight className="w-4 h-4 shrink-0" />
                </>
              )}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default PitchPreview;
