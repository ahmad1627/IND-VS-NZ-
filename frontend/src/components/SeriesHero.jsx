import { teams, home, away, pairing, series } from '../utils/competition';
import React, { useState } from 'react';
import { soundEnabled } from '../utils/fantasyAudio';
import { ArrowUpRight, ShieldCheck, Trophy, Volume2, VolumeX } from 'lucide-react';

export default function SeriesHero({ onBuild, onLeaderboard, match }) {
  const [sound, setSound] = useState(soundEnabled);

  const homeCardClass = home === 'BAN' ? 'team-ban' : 'team-sa';
  const awayCardClass = away === 'SA' ? 'team-sa' : 'team-ban';

  return (
    <section className="series-hero" aria-labelledby="series-title">
      <div className="hero-orbit" aria-hidden="true"><span>26</span></div>

      <div className="hero-copy">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="hero-eyebrow">
            <span /> {series}
          </p>
          <button
            type="button"
            className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-300 hover:text-amber-300 bg-white/[0.04] border border-white/10 px-2.5 py-1 rounded-lg transition-colors"
            aria-pressed={sound}
            onClick={() => {
              const next = !sound;
              setSound(next);
              try {
                localStorage.setItem('fantasy_sound', next ? 'on' : 'off');
              } catch {}
              if (!next) window.speechSynthesis?.cancel();
            }}
          >
            {sound ? <Volume2 size={13} className="text-amber-400" /> : <VolumeX size={13} className="text-slate-400" />}
            <span>Sound {sound ? 'on' : 'off'}</span>
          </button>
        </div>

        <h1 id="series-title">
          <span>{teams[home].toUpperCase()}</span>
          <small>versus</small>
          <span>{teams[away].toUpperCase()}<span className="hero-period">.</span></span>
        </h1>

        <p className="hero-intro">
          Three T20Is in Kimberley, Benoni &amp; Centurion — draft a fresh fantasy XI for every matchday.
        </p>

        <div className="hero-actions">
          <button type="button" onClick={onBuild} className="hero-primary">
            Build your XI <ArrowUpRight size={18} />
          </button>
          <button type="button" onClick={onLeaderboard} className="hero-secondary">
            <Trophy size={16} className="text-amber-400" /> Leaderboard
          </button>
        </div>

        {match && (
          <div className="hero-match">
            <strong>
              {match.status === 'COMPLETED'
                ? 'SERIES COMPLETE'
                : match.team_selection_disabled
                  ? 'SELECTION DISABLED'
                  : match.status === 'MATCH_ENDED'
                    ? 'FANTASY POINTS AWAITING FINALIZATION'
                    : match.is_locked
                      ? 'T20I LINEUPS LOCKED'
                      : 'T20I · SQUAD SELECTION OPEN'}
            </strong>
            <p>{match.title || pairing}</p>
            <small className="tabular-nums">
              {new Date(match.match_date).toLocaleString('en-PK', {
                timeZone: 'Asia/Karachi',
                dateStyle: 'medium',
                timeStyle: 'short',
              })}{' '}
              PKT • {match.venue}
            </small>
          </div>
        )}

        <p className="hero-proof">
          <ShieldCheck size={14} className="text-amber-400" /> T20I Format • 3X Power Booster • Real-Time Leaderboard
        </p>
      </div>

      <div className="rivalry-panel" aria-label="Series information">
        <div className={`rivalry-team ${homeCardClass}`}>
          <span className="team-kicker">PROTEAS</span>
          <strong>{home}</strong>
          <span>{teams[home]}</span>
          <small>Green &amp; Gold</small>
        </div>

        <div className="rivalry-divider"><span>VS</span></div>

        <div className={`rivalry-team ${awayCardClass}`}>
          <span className="team-kicker">TIGERS</span>
          <strong>{away}</strong>
          <span>{teams[away]}</span>
          <small>Dark Green &amp; Red</small>
        </div>

        <div className="rivalry-footer tabular-nums">
          <span>10–13 DEC 2026</span>
          <span>3 T20Is • BROADCAST MATCH CENTER</span>
        </div>
      </div>
    </section>
  );
}
