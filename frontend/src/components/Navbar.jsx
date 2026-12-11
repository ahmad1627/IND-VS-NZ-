import { home, away, teams, format } from '../utils/competition';
import React from 'react';
import { Trophy, Shield, LogOut, LogIn, Sparkles, Camera, Award } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const Navbar = ({ activeTab, setActiveTab, onOpenAuth, onOpenProfile, onOpenRules, hasMyTeam, myTeamName }) => {
  const { user, logout } = useAuth();

  return (
    <header className="sticky top-0 z-40 bg-[#08101E]/85 backdrop-blur-xl border-b border-white/10 shadow-[0_12px_32px_rgba(0,0,0,0.45)]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 gap-3">
          {/* Brand Logo */}
          <div
            className="flex items-center gap-3 cursor-pointer shrink-0"
            onClick={() => setActiveTab('builder')}
          >
            <div className="w-10 h-10 rounded-xl bg-linear-to-br from-[#FBBF24] to-[#F59E0B] flex items-center justify-center shadow-lg shadow-amber-500/20 ring-1 ring-white/25">
              <Trophy className="w-5 h-5 text-[#09111E] stroke-[2.5]" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-extrabold text-base sm:text-lg tracking-tight text-white flex items-center gap-1.5">
                  {home} vs {away} <span className="text-amber-400">2026</span>
                </span>
                <span className="text-[10px] font-black bg-amber-400/15 text-amber-300 border border-amber-400/30 px-1.5 py-0.5 rounded tracking-wider uppercase">
                  {format}
                </span>
              </div>
              <p className="text-[11px] text-slate-400 font-medium hidden sm:block">
                {teams[home]} • {teams[away]}
              </p>
            </div>
          </div>

          {/* Desktop Navigation Links */}
          <nav className="hidden md:flex items-center gap-1.5" aria-label="Primary navigation">
            <button
              onClick={() => setActiveTab('builder')}
              title={myTeamName ? `Manage ${myTeamName}` : 'Build your 11-player fantasy squad'}
              className={`px-3.5 py-1.5 rounded-xl text-sm font-black transition-all flex items-center gap-2 ${
                activeTab === 'builder'
                  ? 'bg-linear-to-r from-[#FBBF24] to-[#F59E0B] text-[#09111E] shadow-lg shadow-amber-500/20 ring-1 ring-amber-300/60'
                  : 'text-amber-200 hover:text-white bg-white/[0.04] hover:bg-white/[0.08] border border-white/10'
              }`}
            >
              <Shield className="w-4 h-4 stroke-[2.5]" />
              <span>Build Daily XI</span>
              {user && (
                <span
                  className={`tabular-nums text-[10px] font-black px-1.5 py-0.5 rounded-full border ${
                    activeTab === 'builder'
                      ? hasMyTeam
                        ? 'bg-[#09111E] text-amber-300 border-[#09111E]'
                        : 'bg-[#09111E]/15 text-[#09111E] border-[#09111E]/25'
                      : hasMyTeam
                        ? 'bg-emerald-500/20 text-emerald-300 border-emerald-400/40'
                        : 'bg-slate-900/80 text-slate-300 border-white/15'
                  }`}
                >
                  {hasMyTeam ? '11/11' : '0/11'}
                </span>
              )}
            </button>

            <button
              onClick={() => setActiveTab('leaderboard')}
              className={`px-3.5 py-1.5 rounded-xl text-sm font-semibold transition-all flex items-center gap-1.5 ${
                activeTab === 'leaderboard'
                  ? 'bg-white/10 text-amber-300 border border-white/15 shadow-xs'
                  : 'text-slate-300 hover:text-white hover:bg-white/[0.06] border border-transparent'
              }`}
            >
              <Trophy className="w-4 h-4 text-amber-400" />
              Leaderboard
            </button>

            <button
              onClick={() => setActiveTab('standings')}
              className={`px-3.5 py-1.5 rounded-xl text-sm font-semibold transition-all ${
                activeTab === 'standings'
                  ? 'bg-white/10 text-amber-300 border border-white/15 shadow-xs'
                  : 'text-slate-300 hover:text-white hover:bg-white/[0.06] border border-transparent'
              }`}
            >
              Series Standings
            </button>

            <button
              onClick={onOpenRules}
              className="px-3 py-1.5 rounded-xl text-xs font-semibold text-slate-300 hover:text-amber-300 hover:bg-white/[0.06] transition-all flex items-center gap-1.5"
              title="Custom T20I Fantasy Scoring System"
            >
              <Award className="w-3.5 h-3.5 text-amber-400" />
              Scoring Rules
            </button>

            {/* DEDICATED ADMIN PANEL TAB */}
            {user?.is_admin && (
              <button
                onClick={() => setActiveTab('admin')}
                className={`px-3 py-1.5 rounded-xl text-xs font-black transition-all flex items-center gap-1.5 border ${
                  activeTab === 'admin'
                    ? 'bg-amber-400/25 text-amber-200 border-amber-400/70 shadow-sm backdrop-blur-md'
                    : 'bg-amber-500/10 text-amber-300 border-amber-400/30 hover:bg-amber-500/20 backdrop-blur-md'
                }`}
                title="Tournament Super Admin: Lock lineups, enter scores, finalize results"
              >
                <Shield className="w-3.5 h-3.5 stroke-[2.5] text-amber-400" />
                <span>Admin Panel</span>
                <span className="bg-amber-400/20 text-amber-200 border border-amber-400/40 font-black text-[9px] px-1.5 py-0.5 rounded-full tracking-wider">
                  ADMIN
                </span>
              </button>
            )}
          </nav>

          {/* User Profile / Auth State */}
          <div className="flex items-center gap-2 sm:gap-3">
            {/* Quick Mobile "Build 11" CTA Button */}
            <button
              onClick={() => setActiveTab('builder')}
              className={`px-3 py-1.5 rounded-xl font-black text-xs uppercase tracking-wider shadow-lg flex items-center gap-1.5 md:hidden border transition-all ${
                activeTab === 'builder'
                  ? 'bg-linear-to-r from-[#FBBF24] to-[#F59E0B] text-[#09111E] border-amber-300'
                  : 'bg-white/[0.06] text-amber-300 border-white/15 hover:bg-white/10'
              }`}
            >
              <Shield className="w-3.5 h-3.5 stroke-[2.5]" />
              <span>Build 11</span>
              {user && (
                <span className="tabular-nums text-[9px] font-black px-1 py-0.5 rounded bg-black/25">
                  {hasMyTeam ? '11/11' : '0/11'}
                </span>
              )}
            </button>

            {user ? (
              <div className="flex items-center gap-2.5">
                <div className="hidden sm:flex flex-col items-end cursor-pointer" onClick={onOpenProfile}>
                  <span className="text-xs font-bold text-amber-300 flex items-center gap-1">
                    {user.is_admin ? (
                      <span className="bg-amber-400/20 text-amber-200 border border-amber-400/40 text-[9px] font-black px-1.5 py-0.5 rounded uppercase">
                        ADMIN
                      </span>
                    ) : (
                      <Sparkles className="w-3 h-3 text-amber-400" />
                    )}
                    {user.fantasy_team_name || 'My Fantasy XI'}
                  </span>
                  <span className="text-[11px] text-slate-400">
                    {user.full_name || user.email.split('@')[0]}
                  </span>
                </div>

                {/* Profile Picture / Avatar Trigger */}
                <div
                  onClick={onOpenProfile}
                  className="relative group cursor-pointer w-10 h-10 rounded-full border-2 border-amber-400/80 overflow-hidden shadow-md bg-[#0D172A] flex items-center justify-center transition-transform hover:scale-105"
                  title="Click to view/change profile picture"
                >
                  {user.avatar_url ? (
                    <img src={user.avatar_url} alt={user.full_name || 'User'} className="w-full h-full object-cover" />
                  ) : (
                    <span className="text-amber-300 font-black text-sm">
                      {user.full_name ? user.full_name.charAt(0).toUpperCase() : 'U'}
                    </span>
                  )}
                  <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                    <Camera className="w-3.5 h-3.5 text-white" />
                  </div>
                </div>

                <button
                  onClick={logout}
                  title="Sign Out"
                  className="p-2 rounded-xl text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 transition-colors"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <button
                onClick={onOpenAuth}
                className="flex items-center gap-2 btn-broadcast-cta px-4 py-2 rounded-xl font-black text-xs uppercase tracking-wider transition-all"
              >
                <LogIn className="w-4 h-4 stroke-[2.5]" />
                Sign In / Register
              </button>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};

export default Navbar;
