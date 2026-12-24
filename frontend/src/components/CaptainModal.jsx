import React from 'react';
import { X, Check, Award } from 'lucide-react';
import { teams } from '../utils/competition';
import { teamColors } from '../utils/teamColors';

const CaptainModal = ({
  isOpen,
  onClose,
  selectedPlayers,
  captainId,
  viceCaptainId,
  boosterId,
  onSelectCaptain,
  onSelectViceCaptain,
  onSelectBooster,
  onConfirmSave,
  isSubmitting,
}) => {
  if (!isOpen) return null;

  const rolesDistinct =
    captainId !== viceCaptainId &&
    (!boosterId || (boosterId !== captainId && boosterId !== viceCaptainId));
  const valid = Boolean(captainId && viceCaptainId && rolesDistinct);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4 bg-[#0A1419]/85"
      role="dialog"
      aria-modal="true"
      aria-labelledby="captain-modal-title"
    >
      <div className="bg-[#111F24] border border-[#2A3C40] rounded-t-2xl sm:rounded-2xl w-full max-w-2xl max-h-[92dvh] flex flex-col overflow-hidden pb-[env(safe-area-inset-bottom)]">
        {/* Header */}
        <header className="p-4 border-b border-[#2A3C40] flex items-start justify-between gap-3 bg-[#0A1419]">
          <div>
            <h2 id="captain-modal-title" className="text-base sm:text-lg font-extrabold text-[#F3F4EC] flex items-center gap-2">
              <Award className="w-5 h-5 text-[#E8AC67] shrink-0" />
              <span>Leadership &amp; 3× Booster</span>
            </h2>
            <p className="text-xs text-[#A5B4B0] mt-1 leading-relaxed">
              Assign <strong className="text-[#E8AC67]">Captain (2×)</strong>,{' '}
              <strong className="text-[#93C5FD]">Vice-Captain (1.5×)</strong> &amp; optional{' '}
              <strong className="text-fuchsia-300">3× Booster</strong> independently. Each role must be a different player.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="text-[#A5B4B0] hover:text-[#F3F4EC] p-2 rounded-lg hover:bg-[#192A30] min-w-[40px] min-h-[40px] flex items-center justify-center shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </header>

        {/* Player List */}
        <div className="p-3 sm:p-4 overflow-y-auto flex-1 min-h-0 space-y-2">
          {selectedPlayers.map((player) => {
            const isC = player.id === captainId;
            const isVC = player.id === viceCaptainId;
            const isBooster = player.id === boosterId;

            return (
              <div
                key={player.id}
                className={`p-3 rounded-xl border flex flex-wrap items-center justify-between gap-3 transition-colors ${
                  isBooster
                    ? 'border-fuchsia-400/70 bg-fuchsia-500/10'
                    : isC
                      ? 'border-[#E8AC67] bg-[#E8AC67]/10'
                      : isVC
                        ? 'border-[#3B82F6] bg-[#2563EB]/10'
                        : 'border-[#2A3C40] bg-[#0A1419] hover:border-[#3E5359]'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className={`w-9 h-9 rounded-lg flex items-center justify-center text-[11px] font-extrabold border shrink-0 ${teamColors(player.team)}`}>
                    {player.role}
                  </div>
                  <div className="min-w-0">
                    <strong className="text-sm text-[#F3F4EC] flex items-center gap-1.5 flex-wrap">
                      <span className="truncate">{player.name}</span>
                      {player.is_captain && (
                        <span className="text-[10px] text-[#E8AC67] font-semibold">(Team Captain)</span>
                      )}
                    </strong>
                    <div className="text-[11px] text-[#788985]">
                      {teams[player.team] || player.team} • {player.role}
                    </div>
                  </div>
                </div>

                {/* C / VC / 3X Controls */}
                <div className="grid grid-cols-3 sm:flex sm:flex-wrap items-center gap-1.5 w-full sm:w-auto">
                  <button
                    type="button"
                    disabled={isVC || isBooster}
                    onClick={() => onSelectCaptain(player.id)}
                    aria-label={`Select ${player.name} as Captain`}
                    title={isVC ? 'Already Vice-Captain' : isBooster ? 'Already 3X Booster' : isC ? 'Unassign Captain' : 'Assign as Captain (2× points)'}
                    className={`px-3 py-2 rounded-lg text-xs font-extrabold border disabled:opacity-30 disabled:cursor-not-allowed min-h-[38px] tabular-nums ${
                      isC
                        ? 'bg-[#E8AC67] text-[#241305] border-[#E8AC67]'
                        : 'bg-[#192A30] text-[#A5B4B0] border-[#2A3C40] hover:border-[#E8AC67] hover:text-[#E8AC67]'
                    }`}
                  >
                    {isC ? '✓ C (2X)' : 'C (2X)'}
                  </button>

                  <button
                    type="button"
                    disabled={isC || isBooster}
                    onClick={() => onSelectViceCaptain(player.id)}
                    aria-label={`Select ${player.name} as Vice-Captain`}
                    title={isC ? 'Already Captain' : isBooster ? 'Already 3X Booster' : isVC ? 'Unassign Vice-Captain' : 'Assign as Vice-Captain (1.5× points)'}
                    className={`px-3 py-2 rounded-lg text-xs font-extrabold border disabled:opacity-30 disabled:cursor-not-allowed min-h-[38px] tabular-nums ${
                      isVC
                        ? 'bg-[#2563EB] text-white border-[#2563EB]'
                        : 'bg-[#192A30] text-[#A5B4B0] border-[#2A3C40] hover:border-[#3B82F6] hover:text-[#93C5FD]'
                    }`}
                  >
                    {isVC ? '✓ VC (1.5X)' : 'VC (1.5X)'}
                  </button>

                  <button
                    type="button"
                    disabled={isC || isVC}
                    onClick={() => onSelectBooster && onSelectBooster(player.id)}
                    aria-label={`Select ${player.name} as 3X Booster`}
                    title={isC ? 'Already Captain' : isVC ? 'Already Vice-Captain' : isBooster ? 'Unassign 3X Booster' : 'Assign as 3X Booster (Triple points)'}
                    className={`px-3 py-2 rounded-lg text-xs font-extrabold border disabled:opacity-30 disabled:cursor-not-allowed min-h-[38px] tabular-nums ${
                      isBooster
                        ? 'bg-fuchsia-500 text-white border-fuchsia-400'
                        : 'bg-[#192A30] text-[#A5B4B0] border-[#2A3C40] hover:border-fuchsia-400 hover:text-fuchsia-300'
                    }`}
                  >
                    {isBooster ? '✓ 3X (3X)' : '3X'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* Footer */}
        <footer className="p-4 border-t border-[#2A3C40] flex flex-wrap items-center justify-between gap-3 bg-[#0A1419]">
          <p className={`text-xs font-bold ${valid ? 'text-[#C7EF69]' : 'text-[#E8AC67]'}`}>
            {valid ? (
              <span className="inline-flex items-center gap-1.5">
                <Check className="w-4 h-4 shrink-0" />
                {boosterId
                  ? 'C (2×), VC (1.5×) & 3× Booster ready.'
                  : 'C (2×) & VC (1.5×) ready. 3× Booster optional.'}
              </span>
            ) : (
              'Select distinct players for Captain (2×), Vice-Captain (1.5×), and optional 3× Booster.'
            )}
          </p>
          <div className="grid grid-cols-2 sm:flex items-center gap-2 w-full sm:w-auto">
            <button
              type="button"
              onClick={onClose}
              className="fs-btn fs-btn-outline px-4 py-2.5 text-xs"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={onConfirmSave}
              disabled={!valid || isSubmitting}
              className="fs-btn fs-btn-primary px-5 py-2.5 text-xs uppercase tracking-wider"
            >
              {isSubmitting ? 'Saving…' : 'Save Lineup'}
            </button>
          </div>
        </footer>
      </div>
    </div>
  );
};

export default CaptainModal;
