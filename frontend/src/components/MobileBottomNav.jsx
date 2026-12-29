import React from 'react';
import { Trophy, Shield, BarChart3, Star, LogIn, Users } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const MobileBottomNav = ({ activeTab, setActiveTab, onOpenAuth, onOpenProfile }) => {
  const { user } = useAuth();
  const isAdmin = Boolean(user?.is_admin);

  const itemClass = (active) =>
    `relative flex flex-col items-center justify-center py-1.5 px-1 rounded-lg min-h-[48px] transition-colors ${
      active
        ? 'text-[#C7EF69] font-bold bg-[#192A30]'
        : 'text-[#A5B4B0] hover:text-[#F3F4EC]'
    }`;

  return (
    <nav
      aria-label="Mobile navigation"
      className="mobile-bottom-nav fixed bottom-0 left-0 right-0 z-40 lg:hidden bg-[#0A1419]/95 border-t border-[#2A3C40] px-1.5 pt-1.5 pb-[calc(0.375rem+env(safe-area-inset-bottom))]"
    >
      <div className={`grid ${isAdmin ? 'grid-cols-6' : 'grid-cols-5'} gap-0.5`}>
        <button
          type="button"
          onClick={() => setActiveTab('builder')}
          aria-current={activeTab === 'builder' ? 'page' : undefined}
          className={itemClass(activeTab === 'builder')}
        >
          {activeTab === 'builder' && (
            <span className="absolute top-0 left-1/2 -translate-x-1/2 w-6 h-0.5 rounded-full bg-[#C7EF69]" />
          )}
          <Users className="w-[18px] h-[18px] stroke-[2.25]" />
          <span className="text-[10px] font-bold mt-0.5 tracking-tight">Build</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('leaderboard')}
          aria-current={activeTab === 'leaderboard' ? 'page' : undefined}
          className={itemClass(activeTab === 'leaderboard')}
        >
          {activeTab === 'leaderboard' && (
            <span className="absolute top-0 left-1/2 -translate-x-1/2 w-6 h-0.5 rounded-full bg-[#C7EF69]" />
          )}
          <Trophy className="w-[18px] h-[18px]" />
          <span className="text-[10px] font-bold mt-0.5 tracking-tight">Ranks</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('standings')}
          aria-current={activeTab === 'standings' ? 'page' : undefined}
          className={itemClass(activeTab === 'standings')}
        >
          {activeTab === 'standings' && (
            <span className="absolute top-0 left-1/2 -translate-x-1/2 w-6 h-0.5 rounded-full bg-[#C7EF69]" />
          )}
          <BarChart3 className="w-[18px] h-[18px]" />
          <span className="text-[10px] font-bold mt-0.5 tracking-tight">Table</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('engagement')}
          aria-current={activeTab === 'engagement' ? 'page' : undefined}
          className={itemClass(activeTab === 'engagement')}
        >
          {activeTab === 'engagement' && (
            <span className="absolute top-0 left-1/2 -translate-x-1/2 w-6 h-0.5 rounded-full bg-[#C7EF69]" />
          )}
          <Star className="w-[18px] h-[18px]" />
          <span className="text-[10px] font-bold mt-0.5 tracking-tight">Hub</span>
        </button>

        {isAdmin && (
          <button
            type="button"
            onClick={() => setActiveTab('admin')}
            aria-current={activeTab === 'admin' ? 'page' : undefined}
            className={`relative flex flex-col items-center justify-center py-1.5 px-1 rounded-lg min-h-[48px] transition-colors ${
              activeTab === 'admin'
                ? 'text-[#E8AC67] font-bold bg-[#192A30]'
                : 'text-[#A5B4B0] hover:text-[#F3F4EC]'
            }`}
          >
            {activeTab === 'admin' && (
              <span className="absolute top-0 left-1/2 -translate-x-1/2 w-6 h-0.5 rounded-full bg-[#E8AC67]" />
            )}
            <Shield className="w-[18px] h-[18px]" />
            <span className="text-[10px] font-bold mt-0.5 tracking-tight">Admin</span>
          </button>
        )}

        <button
          type="button"
          onClick={user ? (onOpenProfile || (() => setActiveTab('builder'))) : onOpenAuth}
          className={`relative flex flex-col items-center justify-center py-1.5 px-1 rounded-lg min-h-[48px] transition-colors ${
            user ? 'text-[#A5B4B0] hover:text-[#F3F4EC]' : 'text-[#C7EF69] font-bold'
          }`}
        >
          {user ? (
            <>
              <div className="w-[18px] h-[18px] rounded-full bg-[#2563EB] border border-white/20 text-white flex items-center justify-center text-[9px] font-extrabold">
                {user.full_name ? user.full_name.charAt(0).toUpperCase() : 'U'}
              </div>
              <span className="text-[10px] font-semibold mt-0.5 truncate max-w-[52px]">
                Profile
              </span>
            </>
          ) : (
            <>
              <LogIn className="w-[18px] h-[18px]" />
              <span className="text-[10px] font-bold mt-0.5 tracking-tight">Sign In</span>
            </>
          )}
        </button>
      </div>
    </nav>
  );
};

export default MobileBottomNav;
