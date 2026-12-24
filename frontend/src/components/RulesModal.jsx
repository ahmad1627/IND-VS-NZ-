import React, { useState } from 'react';
import { X, Award, Shield, Zap, Target, BookOpen, Clock, Trophy } from 'lucide-react';

const RulesModal = ({ isOpen, onClose }) => {
  const [activeTab, setActiveTab] = useState('batting');

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/80 backdrop-blur-sm animate-fade-in">
      <div className="relative w-full max-w-2xl bg-[#101827] border border-[#E8AC67]/80 rounded-2xl p-4 sm:p-6 shadow-2xl max-h-[90dvh] flex flex-col">
        
        {/* Header */}
        <div className="flex items-start sm:items-center justify-between gap-3 pb-3 border-b border-slate-900/80">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-linear-to-br from-amber-400 to-amber-600 flex items-center justify-center text-slate-950 font-black shadow-md shrink-0">
              <Award className="w-6 h-6 stroke-[2.5]" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm sm:text-lg font-black text-white uppercase tracking-wider flex items-center gap-2">
                Custom T20I Fantasy Rules & Scoring System
              </h2>
              <p className="text-xs text-[#E8AC67]">
                India vs Sri Lanka T20I Series 2026 • Existing custom scoring retained (including 20-ball / 5-over thresholds)
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label="Close rules"
            className="min-h-0! w-9 h-9 shrink-0 rounded-lg bg-[#0A1419] hover:bg-[#111F24] border border-[#2A3C40] text-[#A5B4B0] hover:text-white flex items-center justify-center transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Tab Buttons */}
        <div className="flex items-center gap-1.5 pt-3 pb-2 overflow-x-auto">
          {[
            { id: 'batting', label: 'Batting (+/-)', icon: Zap },
            { id: 'bowling', label: 'Bowling (+/-)', icon: Target },
            { id: 'fielding', label: 'Fielding & XI', icon: Shield },
            { id: 'lockRules', label: 'Deadline & Series', icon: Clock },
          ].map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 whitespace-nowrap border ${
                  isActive
                    ? 'bg-amber-400 text-slate-950 border-amber-300 shadow font-black'
                    : 'bg-[#101827] text-[#A5B4B0] border-[#2A3C40]/80 hover:bg-[#111F24]/50'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto pr-1 space-y-4 py-2 text-xs">
          
          {/* TAB 1: BATTING */}
          {activeTab === 'batting' && (
            <div className="space-y-3">
              <div className="bg-[#101827] border border-[#2A3C40]/60 rounded-xl p-3">
                <h4 className="font-extrabold text-[#E8AC67] uppercase tracking-wide text-xs mb-2">
                  Standard Batting Points
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[#F3F4EC]">
                  <div className="flex justify-between p-1.5 bg-[#0A1419]/60 rounded border border-slate-900">
                    <span>Every Run Scored</span>
                    <strong className="text-[#E8AC67]">+1 pt</strong>
                  </div>
                  <div className="flex justify-between p-1.5 bg-[#0A1419]/60 rounded border border-slate-900">
                    <span>Boundary Bonus (Four)</span>
                    <strong className="text-[#E8AC67]">+1 pt</strong>
                  </div>
                  <div className="flex justify-between p-1.5 bg-[#0A1419]/60 rounded border border-slate-900">
                    <span>Six Bonus</span>
                    <strong className="text-[#E8AC67]">+2 pts</strong>
                  </div>
                  <div className="flex justify-between p-1.5 bg-[#0A1419]/60 rounded border border-slate-900">
                    <span>Half-Century (50–99 Runs)</span>
                    <strong className="text-[#E8AC67]">+4 pts</strong>
                  </div>
                  <div className="flex justify-between p-1.5 bg-[#0A1419]/60 rounded border border-slate-900">
                    <span>Century Bonus (100+ Runs)</span>
                    <strong className="text-[#E8AC67]">+8 pts</strong>
                  </div>
                  <div className="flex justify-between p-1.5 bg-red-950/40 rounded border border-red-900/60 text-red-200">
                    <span>Dismissal for a Duck (0 Runs)</span>
                    <strong className="text-red-400">-2 pts</strong>
                  </div>
                </div>
                <p className="text-[10px] text-[#788985] mt-2">
                  * Duck penalty applies only to Batters, Wicketkeepers, and All-Rounders.
                </p>
              </div>

              <div className="bg-[#101827] border border-[#2A3C40]/60 rounded-xl p-3">
                <h4 className="font-extrabold text-[#E8AC67] uppercase tracking-wide text-xs mb-2">
                  T20I Strike Rate Bonus & Penalty (Min 10 Balls Faced)
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[#F3F4EC]">
                  <div className="flex justify-between p-1.5 bg-[#0A1419]/60 rounded border border-slate-900">
                    <span>SR &gt; 170.00</span>
                    <strong className="text-[#788985]">+6 pts</strong>
                  </div>
                  <div className="flex justify-between p-1.5 bg-[#0A1419]/60 rounded border border-slate-900">
                    <span>SR 150.01 – 170.00</span>
                    <strong className="text-[#788985]">+4 pts</strong>
                  </div>
                  <div className="flex justify-between p-1.5 bg-[#0A1419]/60 rounded border border-slate-900">
                    <span>SR 130.00 – 150.00</span>
                    <strong className="text-[#788985]">+2 pts</strong>
                  </div>
                  <div className="flex justify-between p-1.5 bg-amber-950/40 rounded border border-amber-900/60 text-amber-200">
                    <span>SR 60.00 – 70.00</span>
                    <strong className="text-[#E8AC67]">-2 pts</strong>
                  </div>
                  <div className="flex justify-between p-1.5 bg-red-950/40 rounded border border-red-900/60 text-red-200">
                    <span>SR 50.00 – 59.99</span>
                    <strong className="text-red-400">-4 pts</strong>
                  </div>
                  <div className="flex justify-between p-1.5 bg-red-950/40 rounded border border-red-900/60 text-red-200">
                    <span>SR &lt; 50.00</span>
                    <strong className="text-red-400">-6 pts</strong>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: BOWLING */}
          {activeTab === 'bowling' && (
            <div className="space-y-3">
              <div className="bg-[#101827] border border-[#2A3C40]/60 rounded-xl p-3">
                <h4 className="font-extrabold text-[#E8AC67] uppercase tracking-wide text-xs mb-2">
                  Standard Bowling Points
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[#F3F4EC]">
                  <div className="flex justify-between p-1.5 bg-[#0A1419]/60 rounded border border-slate-900">
                    <span>Every Wicket (excl. Run Out)</span>
                    <strong className="text-[#E8AC67]">+25 pts</strong>
                  </div>
                  <div className="flex justify-between p-1.5 bg-[#0A1419]/60 rounded border border-slate-900">
                    <span>LBW / Bowled Bonus</span>
                    <strong className="text-[#E8AC67]">+8 pts</strong>
                  </div>
                  <div className="flex justify-between p-1.5 bg-[#0A1419]/60 rounded border border-slate-900">
                    <span>Maiden Over</span>
                    <strong className="text-[#E8AC67]">+4 pts</strong>
                  </div>
                  <div className="flex justify-between p-1.5 bg-[#0A1419]/60 rounded border border-slate-900">
                    <span>4-Wicket Haul Bonus</span>
                    <strong className="text-[#E8AC67]">+4 pts</strong>
                  </div>
                  <div className="flex justify-between p-1.5 bg-[#0A1419]/60 rounded border border-slate-900">
                    <span>5-Wicket Haul Bonus</span>
                    <strong className="text-[#E8AC67]">+8 pts</strong>
                  </div>
                </div>
              </div>

              <div className="bg-[#101827] border border-[#2A3C40]/60 rounded-xl p-3">
                <h4 className="font-extrabold text-[#E8AC67] uppercase tracking-wide text-xs mb-2">
                  T20I Economy Rate Bonus & Penalty (Min 2 Overs Bowled)
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[#F3F4EC]">
                  <div className="flex justify-between p-1.5 bg-[#0A1419]/60 rounded border border-slate-900">
                    <span>Econ &lt; 5.00 RPO</span>
                    <strong className="text-[#788985]">+6 pts</strong>
                  </div>
                  <div className="flex justify-between p-1.5 bg-[#0A1419]/60 rounded border border-slate-900">
                    <span>Econ 5.00 – 5.99 RPO</span>
                    <strong className="text-[#788985]">+4 pts</strong>
                  </div>
                  <div className="flex justify-between p-1.5 bg-[#0A1419]/60 rounded border border-slate-900">
                    <span>Econ 6.00 – 7.00 RPO</span>
                    <strong className="text-[#788985]">+2 pts</strong>
                  </div>
                  <div className="flex justify-between p-1.5 bg-amber-950/40 rounded border border-amber-900/60 text-amber-200">
                    <span>Econ 10.00 – 11.00 RPO</span>
                    <strong className="text-[#E8AC67]">-2 pts</strong>
                  </div>
                  <div className="flex justify-between p-1.5 bg-red-950/40 rounded border border-red-900/60 text-red-200">
                    <span>Econ 11.01 – 12.00 RPO</span>
                    <strong className="text-red-400">-4 pts</strong>
                  </div>
                  <div className="flex justify-between p-1.5 bg-red-950/40 rounded border border-red-900/60 text-red-200">
                    <span>Econ &gt; 12.00 RPO</span>
                    <strong className="text-red-400">-6 pts</strong>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: FIELDING & MULTIPLIERS */}
          {activeTab === 'fielding' && (
            <div className="space-y-3">
              <div className="bg-[#101827] border border-[#2A3C40]/60 rounded-xl p-3">
                <h4 className="font-extrabold text-[#E8AC67] uppercase tracking-wide text-xs mb-2">
                  Fielding Points
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[#F3F4EC]">
                  <div className="flex justify-between p-1.5 bg-[#0A1419]/60 rounded border border-slate-900">
                    <span>Catch</span>
                    <strong className="text-[#E8AC67]">+8 pts</strong>
                  </div>
                  <div className="flex justify-between p-1.5 bg-[#0A1419]/60 rounded border border-slate-900">
                    <span>3+ Catches Bonus</span>
                    <strong className="text-[#E8AC67]">+4 pts</strong>
                  </div>
                  <div className="flex justify-between p-1.5 bg-[#0A1419]/60 rounded border border-slate-900">
                    <span>Stumping / Direct Run Out</span>
                    <strong className="text-[#E8AC67]">+12 pts</strong>
                  </div>
                  <div className="flex justify-between p-1.5 bg-[#0A1419]/60 rounded border border-slate-900">
                    <span>Indirect Run Out</span>
                    <strong className="text-[#E8AC67]">+6 pts</strong>
                  </div>
                </div>
              </div>

              <div className="bg-[#101827] border border-[#2A3C40]/60 rounded-xl p-3">
                <h4 className="font-extrabold text-[#E8AC67] uppercase tracking-wide text-xs mb-2">
                  Playing XI & Role Multipliers
                </h4>
                <div className="space-y-2 text-[#F3F4EC]">
                  <div className="flex justify-between p-2 bg-[#0A1419]/60 rounded border border-slate-900">
                    <div>
                      <strong className="text-white">Playing XI Appearance</strong>
                      <p className="text-[10px] text-[#788985]">Awarded to all starting XI players announced at toss</p>
                    </div>
                    <strong className="text-[#E8AC67]">+4 pts</strong>
                  </div>
                  <div className="flex justify-between p-2 bg-amber-950/40 rounded border border-[#E8AC67]/50">
                    <div>
                      <strong className="text-[#E8AC67]">Captain (C) Multiplier</strong>
                      <p className="text-[10px] text-amber-200/70">Doubles all base batting, bowling, and fielding points</p>
                    </div>
                    <strong className="text-[#E8AC67] text-sm">2.0x POINTS</strong>
                  </div>
                  <div className="flex justify-between p-2 bg-indigo-950/40 rounded border border-indigo-500/50">
                    <div>
                      <strong className="text-indigo-300">Vice-Captain (VC) Multiplier</strong>
                      <p className="text-[10px] text-indigo-200/70">1.5x on all base batting, bowling, and fielding points</p>
                    </div>
                    <strong className="text-indigo-400 text-sm">1.5x POINTS</strong>
                  </div>
                  <div className="flex justify-between p-2 bg-fuchsia-950/40 rounded border border-fuchsia-500/50">
                    <div>
                      <strong className="text-fuchsia-300">3X Booster Multiplier</strong>
                      <p className="text-[10px] text-fuchsia-200/70">Triples all base batting, bowling, and fielding points</p>
                    </div>
                    <strong className="text-fuchsia-400 text-sm">3.0x POINTS</strong>
                  </div>
                  <p className="text-[10px] text-[#788985]">Choose distinct players from your XI for Captain (2×), Vice-Captain (1.5×), and 3X Booster (3×). No player can hold more than one role.</p>
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: 1ST BALL LOCK & SERIES CHAMPION */}
          {activeTab === 'lockRules' && (
            <div className="space-y-3">
              <div className="bg-[#101827] border border-[#2A3C40]/60 rounded-xl p-3 space-y-2 text-[#F3F4EC]">
                <div className="flex items-center gap-2 text-[#E8AC67] font-extrabold uppercase">
                  <Clock className="w-4 h-4 text-[#E8AC67]" />
                  Lineup Deadline Rule
                </div>
                <p className="text-[#A5B4B0] leading-relaxed">
                  Fantasy squads strictly lock at the <strong className="text-[#E8AC67]">scheduled start time or an earlier admin lock</strong> .
                </p>
                <ul className="list-disc pl-5 space-y-1 text-[#A5B4B0]">
                  <li>Only teams submitted or modified <strong className="text-white">before the deadline</strong> count for match points.</li>
                  <li>After the deadline, lineups cannot be modified or submitted for that match.</li>
                  <li>The administrator enters real scorecard statistics; saved statistics recalculate points.</li>
                  <li>Once all three scorecards are finalized, the <strong className="text-white">Fantasy Champion is crowned</strong>.</li>
                </ul>
              </div>

              <div className="bg-[#101827] border border-[#E8AC67]/40 rounded-xl p-3 space-y-2 text-[#F3F4EC]">
                <div className="flex items-center gap-2 text-[#E8AC67] font-extrabold uppercase">
                  <Trophy className="w-4 h-4 text-[#E8AC67]" />
                  Final leaderboard: total fantasy points
                </div>
                <p className="text-[#A5B4B0] leading-relaxed">
                  In addition to Daily Match winners, all points gained across the <strong className="text-white">three fixtures</strong> accumulate on the <strong className="text-[#E8AC67]">Overall Series Leaderboard</strong>.
                </p>
                <p className="text-[#A5B4B0]">
                  For the series, the manager with the highest cumulative fantasy points leads the series leaderboard.
                </p>
              </div>
            </div>
          )}

        </div>

        {/* Footer */}
        <div className="pt-3 border-t border-slate-900/80 flex flex-wrap items-center justify-between gap-2">
          <span className="text-[11px] text-[#788985]">
            Source: This tournament’s published custom scoring rules
          </span>
          <button
            onClick={onClose}
            className="px-4 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs uppercase tracking-wider transition-colors shadow"
          >
            Got It
          </button>
        </div>

      </div>
    </div>
  );
};

export default RulesModal;
