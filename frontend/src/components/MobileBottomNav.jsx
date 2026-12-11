import React from 'react';
import { Trophy, Shield, Calendar, LogIn } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const MobileBottomNav = ({ activeTab, setActiveTab, onOpenAuth }) => {
  const { user } = useAuth();
  const isAdmin = Boolean(user?.is_admin);

  return (
    <nav
      aria-label="Mobile navigation"
      className="mobile-bottom-nav fixed bottom-0 left-0 right-0 z-40 lg:hidden backdrop-blur-xl bg-[#091222]/92 border-t border-white/10 px-2 py-1 shadow-[0_-12px_30px_rgba(0,0,0,0.5)]"
    >
      <div className={`grid ${isAdmin ? 'grid-cols-5' : 'grid-cols-4'} gap-1`}>
        <button
          onClick={() => setActiveTab('builder')}
          className={`relative flex flex-col items-center justify-center py-1.5 rounded-xl transition-all ${
            activeTab === 'builder'
              ? 'text-amber-300 font-black bg-white/[0.06]'
              : 'text-slate-300 hover:text-white'
          }`}
        >
          {activeTab === 'builder' && (
            <span className="absolute top-0 left-1/2 -translate-x-1/2 w-8 h-0.5 rounded-full bg-amber-400" />
          )}
          <Shield className="w-5 h-5 stroke-[2.25]" />
          <span className="text-[10px] font-extrabold mt-0.5 tracking-tight">Build Team</span>
        </button>

        <button
          onClick={() => setActiveTab('leaderboard')}
          className={`relative flex flex-col items-center justify-center py-1.5 rounded-xl transition-all ${
            activeTab === 'leaderboard'
              ? 'text-amber-300 font-bold bg-white/[0.06]'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          {activeTab === 'leaderboard' && (
            <span className="absolute top-0 left-1/2 -translate-x-1/2 w-8 h-0.5 rounded-full bg-amber-400" />
          )}
          <Trophy className="w-5 h-5" />
          <span className="text-[10px] font-bold mt-0.5 tracking-tight">Leaderboard</span>
        </button>

        <button
          onClick={() => setActiveTab('standings')}
          className={`relative flex flex-col items-center justify-center py-1.5 rounded-xl transition-all ${
            activeTab === 'standings'
              ? 'text-amber-300 font-bold bg-white/[0.06]'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          {activeTab === 'standings' && (
            <span className="absolute top-0 left-1/2 -translate-x-1/2 w-8 h-0.5 rounded-full bg-amber-400" />
          )}
          <Calendar className="w-5 h-5" />
          <span className="text-[10px] font-bold mt-0.5 tracking-tight">Standings</span>
        </button>

        {isAdmin && (
          <button
            onClick={() => setActiveTab('admin')}
            className={`relative flex flex-col items-center justify-center py-1.5 rounded-xl transition-all ${
              activeTab === 'admin'
                ? 'text-amber-300 font-black bg-amber-500/15'
                : 'text-amber-200/80 font-bold hover:text-amber-300'
            }`}
          >
            {activeTab === 'admin' && (
              <span className="absolute top-0 left-1/2 -translate-x-1/2 w-8 h-0.5 rounded-full bg-amber-400" />
            )}
            <Shield className="w-5 h-5 text-amber-400" />
            <span className="text-[9px] mt-0.5">Admin</span>
          </button>
        )}

        <button
          onClick={user ? () => setActiveTab('builder') : onOpenAuth}
          className={`relative flex flex-col items-center justify-center py-1.5 rounded-xl transition-all ${
            user ? 'text-slate-300 hover:text-white' : 'text-amber-300 font-bold'
          }`}
        >
          {user ? (
            <>
              <div className="w-5 h-5 rounded-full bg-[#0D172A] border border-amber-400/60 text-amber-300 flex items-center justify-center text-[10px] font-black">
                {user.full_name ? user.full_name.charAt(0).toUpperCase() : 'U'}
              </div>
              <span className="text-[9px] mt-0.5 truncate max-w-[56px]">
                {user.fantasy_team_name ? user.fantasy_team_name.split(' ')[0] : 'Profile'}
              </span>
            </>
          ) : (
            <>
              <LogIn className="w-5 h-5" />
              <span className="text-[9px] mt-0.5">Sign In</span>
            </>
          )}
        </button>
      </div>
    </nav>
  );
};

export default MobileBottomNav;
