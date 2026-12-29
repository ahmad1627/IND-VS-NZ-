import React from 'react';
import { Trophy, Shield, LogOut, LogIn, Camera, Award, Star, BarChart3, Users, ChevronDown } from 'lucide-react';
import { home, away, teams, format } from '../utils/competition';
import { useAuth } from '../context/AuthContext';

const Navbar = ({ activeTab, setActiveTab, onOpenAuth, onOpenProfile, onOpenRules, hasMyTeam, myTeamName }) => {
  const { user, logout } = useAuth();

  const navTabClass = (tab) =>
    `relative px-3 py-2 text-[13px] font-bold flex items-center gap-1.5 min-h-[44px] transition-colors whitespace-nowrap ${
      activeTab === tab
        ? 'text-[#C7EF69]'
        : 'text-[#A5B4B0] hover:text-[#F3F4EC]'
    }`;

  return (
    <header className="sticky top-0 z-40 bg-[#0A1419]/95 border-b border-[#2A3C40]">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 gap-3">
          {/* Brand Identity */}
          <button
            type="button"
            onClick={() => setActiveTab('builder')}
            className="flex items-center gap-2.5 text-left min-w-0 bg-transparent border-0 p-0 shrink-0"
          >
            <div className="w-9 h-9 rounded-lg bg-[#C7EF69] flex items-center justify-center shrink-0">
              <svg viewBox="0 0 24 24" className="w-5 h-5 text-[#0B1709]" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M18 4L8 14" />
                <path d="M15 3l6 6-3 3-6-6 3-3z" />
                <path d="M5 17l2 2" />
                <circle cx="19" cy="19" r="2.2" fill="currentColor" stroke="none" />
              </svg>
            </div>
            <div className="min-w-0 leading-tight">
              <div className="font-extrabold text-[13px] sm:text-[15px] tracking-tight text-[#F3F4EC] truncate">
                {teams[home] || home} vs {teams[away] || away}
              </div>
              <div className="text-[11px] font-bold text-[#C7EF69] tracking-tight">
                Fantasy 2026 <span className="text-[#788985] font-semibold hidden sm:inline">• {format}</span>
              </div>
            </div>
          </button>

          {/* Desktop Primary Navigation (centered, lime underline active state) */}
          <nav className="hidden lg:flex items-center gap-1 xl:gap-2" aria-label="Primary navigation">
            <button
              type="button"
              onClick={() => setActiveTab('builder')}
              aria-current={activeTab === 'builder' ? 'page' : undefined}
              title={myTeamName ? `Manage ${myTeamName}` : 'Build your 11-player fantasy squad'}
              className={navTabClass('builder')}
            >
              <Users className="w-4 h-4 stroke-[2.2]" />
              <span>Build XI</span>
              {user && (
                <span
                  className={`tabular-nums text-[10px] font-extrabold px-1.5 py-0.5 rounded ${
                    hasMyTeam
                      ? 'bg-[#C7EF69]/18 text-[#C7EF69]'
                      : 'bg-[#192A30] text-[#A5B4B0]'
                  }`}
                >
                  {hasMyTeam ? '11/11' : '0/11'}
                </span>
              )}
              {activeTab === 'builder' && (
                <span className="absolute bottom-0 inset-x-2 h-[2.5px] rounded-t bg-[#C7EF69]" />
              )}
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('leaderboard')}
              aria-current={activeTab === 'leaderboard' ? 'page' : undefined}
              className={navTabClass('leaderboard')}
            >
              <Trophy className="w-4 h-4 stroke-[2.2]" />
              <span>Leaderboard</span>
              {activeTab === 'leaderboard' && (
                <span className="absolute bottom-0 inset-x-2 h-[2.5px] rounded-t bg-[#C7EF69]" />
              )}
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('standings')}
              aria-current={activeTab === 'standings' ? 'page' : undefined}
              className={navTabClass('standings')}
            >
              <BarChart3 className="w-4 h-4 stroke-[2.2]" />
              <span>Standings</span>
              {activeTab === 'standings' && (
                <span className="absolute bottom-0 inset-x-2 h-[2.5px] rounded-t bg-[#C7EF69]" />
              )}
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('engagement')}
              aria-current={activeTab === 'engagement' ? 'page' : undefined}
              className={navTabClass('engagement')}
            >
              <Star className="w-4 h-4 stroke-[2.2]" />
              <span>Fantasy Hub</span>
              {activeTab === 'engagement' && (
                <span className="absolute bottom-0 inset-x-2 h-[2.5px] rounded-t bg-[#C7EF69]" />
              )}
            </button>

            <button
              type="button"
              onClick={onOpenRules}
              className="px-3 py-2 text-[13px] font-bold text-[#A5B4B0] hover:text-[#F3F4EC] flex items-center gap-1.5 min-h-[44px] transition-colors whitespace-nowrap"
              title="Fantasy Scoring Rules"
            >
              <Award className="w-4 h-4 stroke-[2.2]" />
              <span>Rules</span>
            </button>

            {user?.is_admin && (
              <button
                type="button"
                onClick={() => setActiveTab('admin')}
                aria-current={activeTab === 'admin' ? 'page' : undefined}
                className={`relative px-3 py-2 text-[13px] font-bold flex items-center gap-1.5 min-h-[44px] transition-colors whitespace-nowrap ${
                  activeTab === 'admin'
                    ? 'text-[#E8AC67]'
                    : 'text-[#A5B4B0] hover:text-[#E8AC67]'
                }`}
                title="Admin Panel: Lock lineups, enter scores, finalize results"
              >
                <Shield className="w-4 h-4 stroke-[2.3]" />
                <span>Admin</span>
                {activeTab === 'admin' && (
                  <span className="absolute bottom-0 inset-x-2 h-[2.5px] rounded-t bg-[#E8AC67]" />
                )}
              </button>
            )}
          </nav>

          {/* Right: Compact Mobile Action & Account Pill */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setActiveTab('builder')}
              aria-label="Build 11"
              className={`px-2.5 py-2 rounded-lg font-bold text-xs flex items-center gap-1.5 lg:hidden border min-h-[38px] shrink-0 ${
                activeTab === 'builder'
                  ? 'bg-[#C7EF69] text-[#0B1709] border-[#C7EF69]'
                  : 'bg-[#192A30] text-[#F3F4EC] border-[#2A3C40] hover:bg-[#20343A]'
              }`}
            >
              <Users className="w-3.5 h-3.5 stroke-[2.5]" />
              <span className="hidden min-[420px]:inline">Build XI</span>
              {user && (
                <span className="tabular-nums text-[9px] font-extrabold px-1 py-0.5 rounded bg-black/20">
                  {hasMyTeam ? '11/11' : '0/11'}
                </span>
              )}
            </button>

            {user ? (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={onOpenProfile}
                  aria-label="Open profile"
                  title="View or change profile picture"
                  className="group flex items-center gap-2 pl-1.5 pr-2.5 py-1 rounded-full bg-[#192A30] hover:bg-[#20343A] border border-[#2A3C40] hover:border-[#3E5359] min-h-[40px] transition-colors"
                >
                  <span className="relative w-7 h-7 rounded-full border border-[#3E5359] overflow-hidden bg-[#2563EB] flex items-center justify-center shrink-0">
                    {user.avatar_url ? (
                      <img src={user.avatar_url} alt={user.full_name || 'User'} className="w-full h-full object-cover" />
                    ) : (
                      <span className="text-white font-extrabold text-xs">
                        {user.full_name ? user.full_name.charAt(0).toUpperCase() : 'U'}
                      </span>
                    )}
                    <span className="absolute inset-0 bg-[#0A1419]/60 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                      <Camera className="w-3 h-3 text-[#F3F4EC]" />
                    </span>
                  </span>
                  <span className="hidden sm:flex items-center gap-1.5 min-w-0">
                    <span className="text-xs font-bold text-[#F3F4EC] truncate max-w-[120px]">
                      {user.full_name || user.email.split('@')[0]}
                    </span>
                    {user.is_admin && (
                      <span className="bg-[#E8AC67]/15 text-[#E8AC67] border border-[#E8AC67]/40 text-[8px] font-extrabold px-1 py-0.5 rounded uppercase">
                        ADM
                      </span>
                    )}
                    <ChevronDown className="w-3.5 h-3.5 text-[#A5B4B0] shrink-0" />
                  </span>
                </button>

                <button
                  type="button"
                  onClick={logout}
                  aria-label="Sign out"
                  title="Sign Out"
                  className="p-2 rounded-lg text-[#A5B4B0] hover:text-[#F07869] hover:bg-[#F07869]/10 min-w-[38px] min-h-[38px] flex items-center justify-center"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={onOpenAuth}
                aria-label="Sign in or register"
                className="fs-btn fs-btn-primary px-3 sm:px-4 py-2 gap-1.5 text-xs uppercase tracking-wider min-h-[40px] shrink-0"
              >
                <LogIn className="w-4 h-4 stroke-[2.5]" />
                <span className="hidden min-[380px]:inline">Sign In</span>
                <span className="hidden sm:inline"> / Register</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};

export default Navbar;
