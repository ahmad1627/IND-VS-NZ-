import React from 'react';
import { X } from 'lucide-react';
import PitchPreview from './PitchPreview';

const MobileDrawer = ({
  isOpen,
  onClose,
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
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 lg:hidden flex flex-col justify-end bg-[#0A1419]/85"
      role="dialog"
      aria-modal="true"
      aria-label="Pitch lineup preview"
    >
      <div className="bg-[#111F24] border-t border-[#2A3C40] rounded-t-2xl h-[100dvh] max-h-[100dvh] flex flex-col overflow-hidden pb-[env(safe-area-inset-bottom)]">
        {/* Drawer Header */}
        <div className="px-3.5 py-2.5 border-b border-[#2A3C40] flex items-center justify-between gap-2 bg-[#0A1419] shrink-0">
          <span className="text-xs font-extrabold uppercase tracking-wider text-[#F3F4EC] tabular-nums">
            Pitch Lineup ({selectedPlayers.length}/11)
          </span>
          <div className="w-10 h-1 bg-[#3E5359] rounded-full" />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close pitch preview"
            className="p-2 rounded-lg text-[#A5B4B0] hover:text-[#F3F4EC] hover:bg-[#192A30] min-w-[40px] min-h-[40px] flex items-center justify-center"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Pitch Content */}
        <div className="flex-1 min-h-0 overflow-y-auto p-2.5 sm:p-3">
          <PitchPreview
            selectedPlayers={selectedPlayers}
            captainId={captainId}
            viceCaptainId={viceCaptainId}
            boosterId={boosterId}
            powerBoosterRole={powerBoosterRole}
            onSetBooster={onSetBooster}
            onSetCaptain={onSetCaptain}
            onSetViceCaptain={onSetViceCaptain}
            onRemovePlayer={onRemovePlayer}
            onSaveTeam={onSaveTeam}
            validationErrors={validationErrors}
            isSubmitting={isSubmitting}
            teamA={teamA}
            teamB={teamB}
            isLocked={isLocked}
            selectedMatch={selectedMatch}
          />
        </div>
      </div>
    </div>
  );
};

export default MobileDrawer;
