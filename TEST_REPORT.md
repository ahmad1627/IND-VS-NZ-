# Release verification

| Command or check | Result |
|---|---|
| npm test | Passed, including all 14 test scripts below |
| test:backend | Passed · fixture IDs, squad composition, dates and multipliers |
| test:persistence | Passed · account, hash, administrator flag and archived statistics survive migration and reload |
| test:production | Passed · static production-path checks |
| test:frontend | Passed · 50 tests across 10 files using jsdom, including active-fixture following, historical selection and remount |
| test:http | Passed · signup, login, submissions, lock, score revisions and NRR |
| test:live | Passed · mocked upstream, deduplication, invalid response, shared cache and outage |
| test:power | Passed · 3X reservation, cutoff, cancellation and scoring |
| test:transactions | Passed · Redis-branch fault injection, lease contention and rollback |
| test:engagement | Passed · leagues, analytics, privacy and concurrent operations |
| test:dev-startup | Passed · actual Vite development module transformation |
| test:players | Passed · admin roster edits, eligibility locks and historical snapshots |
| test:ai | Passed · real local Node-to-Python execution, legal XI, eligibility and degraded mode |
| test:admin-reopen | Passed · authentication, lock override, scoring and finalization protection |
| test:series | Passed · scheduled cutoff, 1→2→3 rotation, outage and external ID binding, manual end, concurrent saves, no lineup carryover, delayed finalization, Super Over, DLS, NRR and champion gating |
| npm run build | Passed · frontend production bundle and root dist output |
| Clean localhost launch | Passed · setup:local, npm run dev, Vite entry point, proxied fixtures and the 30-player pool |

These results come from the supplied source and locked dependencies. The localhost smoke check used an isolated installation on Linux. The frontend regression tests used a simulated browser DOM. No personal accounts or production storage were accessed. No hosted Vercel deployment, real Redis service, Windows desktop session or live CricketData response was exercised. Match completion tests used controlled provider flags and synthetic scorecards.
