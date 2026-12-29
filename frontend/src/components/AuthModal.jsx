import React, { useState } from 'react';
import { X, Mail, Lock, User, AlertCircle, CheckCircle2, Shield } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const EMAIL_REGEX = /^[a-zA-Z0-9_.+-]+@[a-zA-Z0-9-]+\.[a-zA-Z0-9-.]+$/;

const AuthModal = ({ isOpen, onClose, onOpenForgotPassword }) => {
  const { login, signup } = useAuth();
  const [isLoginTab, setIsLoginTab] = useState(true);

  // Form states
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [fantasyTeamName, setFantasyTeamName] = useState('');
  
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);

    // Validation
    if (!EMAIL_REGEX.test(email.trim())) {
      setError('Please enter a valid email address.');
      return;
    }
    if (password.length < (isLoginTab ? 1 : 6)) {
      setError('Passwords must be at least 6 characters.');
      return;
    }

    setLoading(true);
    try {
      if (isLoginTab) {
        await login(email.trim(), password);
      } else {
        await signup(email.trim(), password, fullName.trim(), fantasyTeamName.trim());
      }
      onClose();
    } catch (err) {
      console.error('Auth error:', err);
      setError(err.response?.data?.detail || 'Authentication failed. Please check credentials.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/80">
      <div className="bg-[#111F24] border border-[#2A3C40] rounded-xl w-full max-w-md max-h-[90dvh] flex flex-col overflow-hidden">
        
        {/* Header Tabs */}
        <div className="flex border-b border-[#2A3C40] bg-[#0A1419] relative">
          <button
            onClick={() => { setIsLoginTab(true); setError(null); }}
            className={`flex-1 py-3.5 text-center text-xs font-bold uppercase tracking-wider ${
              isLoginTab
                ? 'text-[#C7EF69] border-b-2 border-[#C7EF69] bg-[#111F24]'
                : 'text-[#A5B4B0] hover:text-[#F3F4EC]'
            }`}
          >
            Sign In
          </button>
          <button
            onClick={() => { setIsLoginTab(false); setError(null); }}
            className={`flex-1 py-3.5 text-center text-xs font-bold uppercase tracking-wider ${
              !isLoginTab
                ? 'text-[#C7EF69] border-b-2 border-[#C7EF69] bg-[#111F24]'
                : 'text-[#A5B4B0] hover:text-[#F3F4EC]'
            }`}
          >
            Register Team
          </button>
          <button
            onClick={onClose}
            className="absolute right-3 top-3 p-1.5 rounded-lg text-[#A5B4B0] hover:text-[#F3F4EC] hover:bg-[#192A30]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Form Body */}
        <div className="p-4 sm:p-6 overflow-y-auto">
          {error && (
            <div className="mb-4 p-3 rounded-xl bg-red-950/80 border border-red-600/80 text-xs text-red-200 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 flex-shrink-0 text-red-400" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-3.5">
            <div>
              <label className="block text-xs font-bold text-[#F3F4EC] mb-1">Email Address</label>
              <div className="relative">
                <Mail className="w-4 h-4 text-[#A5B4B0] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  placeholder="name@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full bg-[#0A1419] border border-[#2A3C40] rounded-lg pl-9 pr-3 py-2 text-xs text-[#F3F4EC] placeholder-[#788985] focus:outline-none focus:border-[#C7EF69]"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-bold text-[#F3F4EC]">Password</label>
                {isLoginTab && <span className="text-[10px] text-[#788985]">Contact admin for reset</span>}
              </div>
              <div className="relative">
                <Lock className="w-4 h-4 text-[#A5B4B0] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  required
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full bg-[#0A1419] border border-[#2A3C40] rounded-lg pl-9 pr-3 py-2 text-xs text-[#F3F4EC] placeholder-[#788985] focus:outline-none focus:border-[#C7EF69]"
                />
              </div>
            </div>

            {!isLoginTab && (
              <>
                <div>
                  <label className="block text-xs font-bold text-[#F3F4EC] mb-1">Full Name (Optional)</label>
                  <div className="relative">
                    <User className="w-4 h-4 text-[#A5B4B0] absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      placeholder="e.g. Ali Khan"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      className="w-full bg-[#0A1419] border border-[#2A3C40] rounded-lg pl-9 pr-3 py-2 text-xs text-[#F3F4EC] placeholder-[#788985] focus:outline-none focus:border-[#C7EF69]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#F3F4EC] mb-1">Unique Fantasy Team Name (Optional)</label>
                  <div className="relative">
                    <Shield className="w-4 h-4 text-[#A5B4B0] absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      placeholder="e.g. Lahore Royals XI"
                      value={fantasyTeamName}
                      onChange={(e) => setFantasyTeamName(e.target.value)}
                      className="w-full bg-[#0A1419] border border-[#2A3C40] rounded-lg pl-9 pr-3 py-2 text-xs text-[#F3F4EC] placeholder-[#788985] focus:outline-none focus:border-[#C7EF69]"
                    />
                  </div>
                </div>
              </>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 rounded-lg bg-[#C7EF69] hover:bg-[#B4E454] text-[#0B1709] font-bold text-xs uppercase tracking-wider mt-2 cursor-pointer"
            >
              {loading ? 'Processing...' : isLoginTab ? 'Sign In to Account' : 'Register & Join Tournament'}
            </button>
          </form>

          <p className="mt-4 text-center text-[11px] text-[#A5B4B0]">
            {isLoginTab
              ? 'Enter your registered email and password to access your team and view rankings.'
              : 'Sign up with your email to build your 11-player squad and join the leaderboard.'}
          </p>

        </div>

      </div>
    </div>
  );
};

export default AuthModal;
