import React from 'react';
import { Plus, Minus, CheckCircle2 } from 'lucide-react';
import { JerseyIcon, getInitials } from './CricketTokens';
import { teamPillClass } from '../../utils/teamColors';

/**
 * Reusable, accessible player selection row.
 * Desktop: 56x48 jersey, 72px min row height, 44x44 touch target.
 * Mobile:  48x44 jersey, 66px min row height, 44x44 touch target.
 */
const PlayerRow = ({
  player,
  isSelected,
  isCaptain,
  isViceCaptain,
  isBooster,
  rolePower = 1,
  isLocked,
  blockReason,
  onToggle,
}) => {
  const isUnavailable = player.availability_status === 'OUT';
  const isPlayingXI = Boolean(player.playing_xi_confirmed || player.is_playing_xi);
  const isBlockedToAdd = !isSelected && Boolean(blockReason);

  return (
    <div
      className="player-pick-card rounded-xl px-3 sm:px-3.5 py-2.5 min-h-[66px] sm:min-h-[72px] flex items-center sm:grid sm:grid-cols-[minmax(0,1fr)_68px_56px_124px_56px] justify-between gap-2.5"
      data-team={player.team}
      data-selected={isSelected ? 'true' : 'false'}
    >
      {/* 1. Player Identity & Name */}
      <div className="flex items-center gap-3 sm:gap-3.5 min-w-0 flex-1">
        <JerseyIcon team={player.team} initials={getInitials(player.name)} role={player.role} size="row" />

        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5 flex-wrap">
            <span
              title={player.name}
              className="font-bold text-[14px] sm:text-[15px] text-[#F3F4EC] truncate leading-snug"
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
            {isCaptain && (
              <span className="text-[9px] font-extrabold bg-[#E8AC67] text-[#241305] px-1.5 py-0.5 rounded tabular-nums">
                {2 * rolePower}× C
              </span>
            )}
            {isViceCaptain && (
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
            {isPlayingXI && <span className="text-[#C7EF69] font-bold">• Playing XI</span>}
            {isUnavailable && <span className="text-[#F07869] font-bold">• Unavailable</span>}
            {!isPlayingXI && !isUnavailable && player.availability_status === 'MONITORING' && (
              <span className="text-[#E8AC67] font-bold">• Monitoring</span>
            )}
          </div>

          {/* Explainable constraint hint when player cannot be added */}
          {isBlockedToAdd && (
            <div className="text-[10px] font-semibold text-[#E8AC67] mt-0.5 truncate">
              {blockReason}
            </div>
          )}
        </div>
      </div>

      {/* 2. Desktop Team Pill */}
      <div className="hidden sm:flex justify-center">
        <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-extrabold tracking-wide ${teamPillClass(player.team)}`}>
          {player.team}
        </span>
      </div>

      {/* 3. Desktop Role */}
      <div className="hidden sm:flex justify-center text-xs font-extrabold text-[#F3F4EC]">
        {player.role}
      </div>

      {/* 4. Desktop Status Pill */}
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

      {/* 5. Action Button (>= 44x44px touch target) */}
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
            onClick={() => onToggle(player)}
            disabled={isUnavailable && !isSelected}
            className={`w-11 h-11 min-w-[44px] min-h-[44px] rounded-full flex items-center justify-center shrink-0 disabled:opacity-40 disabled:cursor-not-allowed border transition-colors ${
              isSelected
                ? 'bg-[#192A30] hover:bg-[#F07869]/20 text-[#F3F4EC] hover:text-[#F07869] border-[#C7EF69]/65 hover:border-[#F07869]/65'
                : isBlockedToAdd
                  ? 'bg-[#0A1419] text-[#788985] border-[#2A3C40] hover:border-[#E8AC67]/50'
                  : 'bg-[#0A1419] hover:bg-[#C7EF69] hover:text-[#0B1709] text-[#C7EF69] border-[#3E5359] hover:border-[#C7EF69]'
            }`}
            title={blockReason || (isSelected ? 'Remove from XI' : 'Add to XI')}
          >
            {isSelected ? <Minus className="w-4 h-4 stroke-[2.6]" /> : <Plus className="w-4 h-4 stroke-[2.6]" />}
          </button>
        )}
      </div>
    </div>
  );
};

export default PlayerRow;
