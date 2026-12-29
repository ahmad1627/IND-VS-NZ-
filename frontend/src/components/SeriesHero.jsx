import { teams, home, away, pairing, series } from '../utils/competition';
import React, { useState } from 'react';
import { soundEnabled } from '../utils/fantasyAudio';
import { ArrowUpRight, ShieldCheck, Trophy, Volume2, VolumeX } from 'lucide-react';

export default function SeriesHero({ onBuild, onLeaderboard, match }) {
  const [sound, setSound] = useState(soundEnabled);

  const homeCardClass = home === 'SL' ? 'team-sl' : 'team-ind';
  const awayCardClass = away === 'IND' ? 'team-ind' : 'team-sl';

  return (
    <section className="series-hero" aria-labelledby="series-title">
      <div className="hero-copy">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="hero-eyebrow">
            <span /> {series}
          </p>
          <button
            type="button"
            className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#A5B4B0] hover:text-[#F3F4EC] bg-[#192A30] border border-[#2A3C40] px-2.5 py-1 rounded-lg"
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
            {sound ? <Volume2 size={13} className="text-[#C7EF69]" /> : <VolumeX size={13} className="text-[#A5B4B0]" />}
            <span>Sound {sound ? 'on' : 'off'}</span>
          </button>
        </div>

        <h1 id="series-title">
          <span>{teams[home].toUpperCase()}</span>
          <small>versus</small>
          <span>{teams[away].toUpperCase()}<span className="hero-period">.</span></span>
        </h1>

        <p className="hero-intro">
          Three T20Is in Rajkot, Cuttack &amp; Pune — draft a fresh fantasy XI for every matchday.
        </p>

        <div className="hero-actions">
          <button type="button" onClick={onBuild} className="hero-primary">
            Build your XI <ArrowUpRight size={18} />
          </button>
          <button type="button" onClick={onLeaderboard} className="hero-secondary">
            <Trophy size={16} className="text-[#A5B4B0]" /> Leaderboard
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
          <ShieldCheck size={14} className="text-[#C7EF69]" /> T20I Format • Captain (2X) & VC (1.5X) • Real-Time Leaderboard
        </p>
      </div>

      <div className="rivalry-panel" aria-label="Series information">
        <div className={`rivalry-team ${homeCardClass}`}>
          <span className="team-kicker">MEN IN BLUE</span>
          <strong>{home}</strong>
          <span>{teams[home]}</span>
          <small>Royal Blue &amp; Saffron</small>
        </div>

        <div className="rivalry-divider"><span>VS</span></div>

        <div className={`rivalry-team ${awayCardClass}`}>
          <span className="team-kicker">ISLAND LIONS</span>
          <strong>{away}</strong>
          <span>{teams[away]}</span>
          <small>Island Navy &amp; Lion Gold</small>
        </div>

        <div className="rivalry-footer tabular-nums">
          <span>22–27 DEC 2026</span>
          <span>3 T20Is • BROADCAST MATCH CENTER</span>
        </div>
      </div>
    </section>
  );
}
