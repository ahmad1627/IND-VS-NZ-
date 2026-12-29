import React, { useEffect, useState } from 'react';
import { BarChart3, Calendar, MapPin, CheckCircle2, Clock } from 'lucide-react';
import api from '../api';
import { CountryFlag } from './shared/CricketTokens';

const OdiSeriesStandings = () => {
  const [rows, setRows] = useState([]);
  const [matches, setMatches] = useState([]);
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.all([api.get('/standings'), api.get('/matches')])
      .then(([s, m]) => {
        setRows(s.data);
        setMatches(m.data);
      })
      .catch(() => setError('Could not load tournament data.'));
  }, []);

  const name = { IND: 'India', SL: 'Sri Lanka', AUS: 'Australia', ENG: 'England' };

  return (
    <section className="series-standings-shell p-4 sm:p-6 space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#2A3C40]">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-[#192A30] border border-[#2A3C40] flex items-center justify-center shrink-0">
            <BarChart3 className="w-5 h-5 text-[#C7EF69]" />
          </div>
          <div className="min-w-0">
            <h2 className="text-lg sm:text-xl font-extrabold text-[#F3F4EC] tracking-tight">
              India vs Sri Lanka • T20I Series
            </h2>
            <p className="text-xs text-[#A5B4B0] mt-0.5">
              Tournament final standings are calculated from official match results.
            </p>
          </div>
        </div>
      </div>

      {error && (
        <p role="alert" className="p-3 rounded-xl bg-[#F07869]/12 border border-[#F07869]/40 text-xs font-semibold text-[#F5968A]">
          {error}
        </p>
      )}

      {/* Team Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {rows.map((r) => (
          <div
            key={r.team}
            className="bg-[#0A1419] rounded-xl p-4 sm:p-5 border border-[#2A3C40] space-y-4"
          >
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <CountryFlag code={r.team} className="w-8 h-5" />
                <div className="min-w-0">
                  <div className="text-base sm:text-lg font-extrabold text-[#F3F4EC] truncate">
                    {name[r.team] || r.team}
                  </div>
                  <div className="text-[11px] font-bold text-[#788985] uppercase tracking-wider">
                    {r.team}
                  </div>
                </div>
              </div>
              <div className="text-right tabular-nums">
                <div className="text-2xl font-black text-[#C7EF69] leading-none">
                  {r.points}
                </div>
                <div className="text-[10px] font-bold text-[#788985] uppercase tracking-wider mt-1">
                  Points
                </div>
              </div>
            </div>

            <div className="grid grid-cols-5 gap-2 pt-3 border-t border-[#2A3C40] text-center tabular-nums">
              <div className="bg-[#111F24] rounded-lg py-2 px-1 border border-[#2A3C40]">
                <div className="text-[10px] font-bold text-[#788985] uppercase">P</div>
                <div className="text-sm font-extrabold text-[#F3F4EC] mt-0.5">{r.played}</div>
              </div>
              <div className="bg-[#111F24] rounded-lg py-2 px-1 border border-[#2A3C40]">
                <div className="text-[10px] font-bold text-[#788985] uppercase">W</div>
                <div className="text-sm font-extrabold text-[#C7EF69] mt-0.5">{r.won}</div>
              </div>
              <div className="bg-[#111F24] rounded-lg py-2 px-1 border border-[#2A3C40]">
                <div className="text-[10px] font-bold text-[#788985] uppercase">L</div>
                <div className="text-sm font-extrabold text-[#F07869] mt-0.5">{r.lost}</div>
              </div>
              <div className="bg-[#111F24] rounded-lg py-2 px-1 border border-[#2A3C40]">
                <div className="text-[10px] font-bold text-[#788985] uppercase">T</div>
                <div className="text-sm font-extrabold text-[#A5B4B0] mt-0.5">{r.tied ?? '—'}</div>
              </div>
              <div className="bg-[#111F24] rounded-lg py-2 px-1 border border-[#2A3C40]">
                <div className="text-[10px] font-bold text-[#788985] uppercase">NR</div>
                <div className="text-sm font-extrabold text-[#A5B4B0] mt-0.5">{r.no_result ?? '—'}</div>
              </div>
            </div>

            <div className="flex items-center justify-between text-xs text-[#A5B4B0] tabular-nums">
              <span className="font-semibold">Net Run Rate</span>
              <span className="font-extrabold text-[#E8AC67]">{r.nrr ?? 0}</span>
            </div>
          </div>
        ))}
      </div>

      {/* Series Fixtures Timeline */}
      <div>
        <div className="flex items-center gap-2 mb-3">
          <Calendar className="w-4 h-4 text-[#C7EF69]" />
          <h3 className="text-sm font-extrabold text-[#F3F4EC] uppercase tracking-wider">
            Series Fixtures
          </h3>
        </div>
        <div className="space-y-2.5">
          {matches.map((m) => {
            const isCompleted = m.status === 'COMPLETED';
            return (
              <div
                key={m.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 p-3.5 rounded-xl bg-[#0A1419] border border-[#2A3C40]"
              >
                <div className="min-w-0">
                  <strong className="text-sm font-extrabold text-[#F3F4EC] block truncate">
                    {m.title}
                  </strong>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#A5B4B0] mt-1 tabular-nums">
                    <span className="inline-flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5 text-[#788985]" />
                      {new Date(m.match_date).toLocaleString('en-US', {
                        dateStyle: 'medium',
                        timeStyle: 'short',
                        timeZone: m.local_timezone || 'Asia/Kolkata',
                      })}{' '}
                      venue local
                    </span>
                    {m.venue && (
                      <span className="inline-flex items-center gap-1 min-w-0">
                        <MapPin className="w-3.5 h-3.5 text-[#788985] shrink-0" />
                        <span className="truncate">{m.venue}</span>
                      </span>
                    )}
                  </div>
                </div>
                <span
                  className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-extrabold uppercase tracking-wider shrink-0 w-fit border ${
                    isCompleted
                      ? 'bg-[#E8AC67]/15 text-[#E8AC67] border-[#E8AC67]/45'
                      : 'bg-[#192A30] text-[#A5B4B0] border-[#2A3C40]'
                  }`}
                >
                  {isCompleted && <CheckCircle2 className="w-3 h-3" />}
                  {m.status}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};

export default OdiSeriesStandings;
