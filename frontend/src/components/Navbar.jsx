import React from 'react';
import { Trophy, Shield, LogOut, LogIn, Camera, Award } from 'lucide-react';
import { home, away, teams, format } from '../utils/competition';
import { useAuth } from '../context/AuthContext';

const Navbar = ({ activeTab, setActiveTab, onOpenAuth, onOpenProfile, onOpenRules, hasMyTeam, myTeamName }) => {
  const { user, logout } = useAuth();

  const navBtnClass = (tab) =>
    `px-3.5 py-2 rounded-lg text-sm font-semibold flex items-center gap-1.5 min-h-[40px] border transition-colors ${
      activeTab === tab
        ? 'bg-[#192A30] text-[#C7EF69] border-[#C7EF69]/40'
        : 'text-[#A5B4B0] hover:text-[#F3F4EC] hover:bg-[#192A30] border-transparent'
    }`;

  return (
    <header className="sticky top-0 z-40 bg-[#0A1419]/95 border-b border-[#2A3C40]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 gap-3">
          {/* Brand Identity */}
          <button
            type="button"
            onClick={() => setActiveTab('builder')}
            className="flex items-center gap-2.5 text-left min-w-0 bg-transparent border-0 p-0"
          >
            <div className="w-9 h-9 rounded-lg bg-[#C7EF69] flex items-center justify-center shrink-0">
              <Trophy className="w-5 h-5 text-[#0B1709] stroke-[2.5]" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 min-w-0">
                <span className="font-extrabold text-[13px] sm:text-[15px] tracking-tight text-[#F3F4EC] truncate">
                  {home} vs {away}
                  <span className="text-[#C7EF69]"> 2026</span>
                </span>
                <span className="hidden sm:inline text-[10px] font-bold bg-[#192A30] text-[#A5B4B0] border border-[#2A3C40] px-1.5 py-0.5 rounded tracking-wider uppercase shrink-0">
                  {format}
                </span>
              </div>
              <p className="text-[11px] text-[#788985] font-medium hidden sm:block truncate">
                {teams[home]} • {teams[away]}
              </p>
            </div>
          </button>

          {/* Desktop Navigation */}
          <nav className="hidden md:flex items-center gap-1" aria-label="Primary navigation">
            <button
              type="button"
              onClick={() => setActiveTab('builder')}
              aria-current={activeTab === 'builder' ? 'page' : undefined}
              title={myTeamName ? `Manage ${myTeamName}` : 'Build your 11-player fantasy squad'}
              className={`px-3.5 py-2 rounded-lg text-sm font-bold flex items-center gap-2 min-h-[40px] border transition-colors ${
                activeTab === 'builder'
                  ? 'bg-[#C7EF69] text-[#0B1709] border-[#C7EF69]'
                  : 'text-[#F3F4EC] bg-[#192A30] hover:bg-[#20343A] border-[#2A3C40]'
              }`}
            >
              <Shield className="w-4 h-4 stroke-[2.5]" />
              <span>Build XI</span>
              {user && (
                <span
                  className={`tabular-nums text-[10px] font-extrabold px-1.5 py-0.5 rounded border ${
                    activeTab === 'builder'
                      ? hasMyTeam
                        ? 'bg-[#0B1709] text-[#C7EF69] border-[#0B1709]'
                        : 'bg-[#0B1709]/15 text-[#0B1709] border-[#0B1709]/25'
                      : hasMyTeam
                        ? 'bg-[#C7EF69]/15 text-[#C7EF69] border-[#C7EF69]/35'
                        : 'bg-[#0A1419] text-[#A5B4B0] border-[#2A3C40]'
                  }`}
                >
                  {hasMyTeam ? '11/11' : '0/11'}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('leaderboard')}
              aria-current={activeTab === 'leaderboard' ? 'page' : undefined}
              className={navBtnClass('leaderboard')}
            >
              <Trophy className="w-4 h-4" />
              <span>Leaderboard</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('standings')}
              aria-current={activeTab === 'standings' ? 'page' : undefined}
              className={navBtnClass('standings')}
            >
              <span>Standings</span>
            </button>

            <button
              type="button"
              onClick={onOpenRules}
              className="px-3 py-2 rounded-lg text-xs font-semibold text-[#A5B4B0] hover:text-[#F3F4EC] hover:bg-[#192A30] flex items-center gap-1.5 min-h-[40px]"
              title="Fantasy Scoring Rules"
            >
              <Award className="w-3.5 h-3.5" />
              <span>Rules</span>
            </button>

            {user?.is_admin && (
              <button
                type="button"
                onClick={() => setActiveTab('admin')}
                aria-current={activeTab === 'admin' ? 'page' : undefined}
                className={`px-3 py-2 rounded-lg text-xs font-bold flex items-center gap-1.5 border min-h-[40px] ${
                  activeTab === 'admin'
                    ? 'bg-[#E8AC67]/15 text-[#E8AC67] border-[#E8AC67]/45'
                    : 'bg-[#111F24] text-[#A5B4B0] border-[#2A3C40] hover:text-[#F3F4EC] hover:bg-[#192A30]'
                }`}
                title="Admin Panel: Lock lineups, enter scores, finalize results"
              >
                <Shield className="w-3.5 h-3.5 stroke-[2.5]" />
                <span>Admin</span>
              </button>
            )}
          </nav>

          {/* Right: Mobile Quick Action & Account */}
          <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setActiveTab('builder')}
              aria-label="Build 11"
              className={`px-2.5 py-2 rounded-lg font-bold text-xs flex items-center gap-1.5 md:hidden border min-h-[38px] shrink-0 ${
                activeTab === 'builder'
                  ? 'bg-[#C7EF69] text-[#0B1709] border-[#C7EF69]'
                  : 'bg-[#192A30] text-[#F3F4EC] border-[#2A3C40] hover:bg-[#20343A]'
              }`}
            >
              <Shield className="w-3.5 h-3.5 stroke-[2.5]" />
              <span className="hidden min-[420px]:inline">Build XI</span>
              {user && (
                <span className="tabular-nums text-[9px] font-extrabold px-1 py-0.5 rounded bg-black/20">
                  {hasMyTeam ? '11/11' : '0/11'}
                </span>
              )}
            </button>

            {user ? (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onOpenProfile}
                  className="hidden sm:flex flex-col items-end bg-transparent border-0 p-0 text-right"
                >
                  <span className="text-xs font-bold text-[#F3F4EC] flex items-center gap-1.5">
                    {user.is_admin && (
                      <span className="bg-[#E8AC67]/15 text-[#E8AC67] border border-[#E8AC67]/40 text-[9px] font-extrabold px-1.5 py-0.5 rounded uppercase">
                        ADMIN
                      </span>
                    )}
                    <span className="truncate max-w-[140px]">
                      {user.fantasy_team_name || 'My Fantasy XI'}
                    </span>
                  </span>
                  <span className="text-[11px] text-[#788985] truncate max-w-[140px]">
                    {user.full_name || user.email.split('@')[0]}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={onOpenProfile}
                  aria-label="Open profile"
                  title="View or change profile picture"
                  className="relative group w-10 h-10 rounded-full border border-[#3E5359] overflow-hidden bg-[#192A30] flex items-center justify-center shrink-0"
                >
                  {user.avatar_url ? (
                    <img src={user.avatar_url} alt={user.full_name || 'User'} className="w-full h-full object-cover" />
                  ) : (
                    <span className="text-[#C7EF69] font-extrabold text-sm">
                      {user.full_name ? user.full_name.charAt(0).toUpperCase() : 'U'}
                    </span>
                  )}
                  <span className="absolute inset-0 bg-[#0A1419]/60 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                    <Camera className="w-3.5 h-3.5 text-[#F3F4EC]" />
                  </span>
                </button>

                <button
                  type="button"
                  onClick={logout}
                  aria-label="Sign out"
                  title="Sign Out"
                  className="p-2.5 rounded-lg text-[#A5B4B0] hover:text-[#F07869] hover:bg-[#F07869]/10 min-w-[40px] min-h-[40px] flex items-center justify-center"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={onOpenAuth}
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
