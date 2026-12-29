# India vs Sri Lanka Fantasy 2026

The existing React, Express and optional Python fantasy application now runs the three senior men's T20Is. India and Sri Lanka each have 15 eligible squad members. All playing XI confirmations start unset.

| Fixture | Venue | India | Pakistan |
|---|---|---|---|
| 1st T20I · 22 Dec 2026 | Niranjan Shah Stadium, Rajkot | 7:00 pm | 6:30 pm |
| 2nd T20I · 24 Dec 2026 | Barabati Stadium, Cuttack | 7:00 pm | 6:30 pm |
| 3rd T20I · 27 Dec 2026 | Maharashtra Cricket Association Stadium, Pune | 7:00 pm | 6:30 pm |

## Run locally on Windows

Install Node.js 22 and Python 3. Extract the ZIP fully, open the **india-sl-fantasy** folder in VS Code or IntelliJ, and open a terminal there. It contains the root package.json and the api, backend and frontend folders.

For an **existing installation**, bring over your previous private .env.local and api/data/localhost.json before starting. Keep a private copy of both. These files carry the local credentials and saved accounts.

```powershell
npm ci
npm --prefix frontend ci
npm run setup:local
npm run dev
```

Open http://127.0.0.1:5173 and keep the terminal running. The backend uses port 5000. On a fresh install, setup prints the new local admin login. On an existing install it keeps the configured login. Python is launched on demand. If Windows uses a different Python executable, set PYTHON_COMMAND to the executable path in .env.local.

## Match operation

The first fixture opens on installation. Its scheduled start, first delivery, or manual lock closes submissions. The current fixture stays selected while cricket is in progress. The next fixture opens after a validated provider end flag or an authenticated administrator confirms the end or finalizes the scorecard. With the site open, the builder polls every 15 seconds. A manager inspecting another fixture can use **Build your XI** to return to the current one.

In the admin toolbar choose a fixture, then **Confirm match ended** to advance while scoring is pending. Use the verified scorecard form to enter or correct fantasy points, including for an earlier ended match. Score revisions recalculate totals. Use No Result for an abandoned game without a result. Use Super Over win for a tied regulation score and the official winner. For shortened innings enter allocated overs. For a DLS win enter the official NRR-adjusted totals for both innings. Officials determine those values. The app does not calculate a DLS target.

One manager can use the optional 3X once across the series, on a saved player distinct from C and VC. Custom scoring weights are preserved. The five-over economy adjustment cannot trigger within a normal T20I bowler's four-over limit. The champion is determined after all three fantasy scorecards are finalized.

## Live scores and recommendations

CRICKET_API_KEY is optional and belongs only in the backend environment. The existing free-provider adapter checks currentMatches, caches results for 15 minutes, and shares requests. It matches the exact senior teams, T20 format and configured fixture date, then remembers the external ID. Ambiguous or stale data does not advance the fixture. Rain, a delayed start, or elapsed time alone cannot complete a match. With no active visitors, provider reconciliation resumes on the next fixtures request. The provider's coverage, free quota and timing can delay updates. Use the admin fallback when needed.

Player-level fantasy scoring uses the verified scorecard. Optional admin-only AI scorecard image import is available; see [AI_SCORECARD_IMAGE_IMPORT.md](AI_SCORECARD_IMAGE_IMPORT.md). The Python assistant ranks the selected fixture's eligible pool by role and confirmation status. Recent form is unavailable in this build. No paid model or AI key is required for the existing Python recommendations. The separate optional image importer requires a configured OpenAI API key.

## Deploy to Vercel

1. Import the **india-sl-fantasy** directory as the project root. Keep the root vercel.json. Its install command installs root and frontend packages, its build command is npm run build, and its output directory is dist.
2. Set JWT_SECRET (at least 32 characters), ADMIN_EMAIL, ADMIN_PASSWORD (at least 10 characters), UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN. On an upgrade retain the same JWT secret, Redis database and GAME_NAMESPACE. Optional settings include CRICKET_API_KEY, AI_ENABLED and VITE_AI_ENABLED.
3. Use an isolated datastore for a preview. Check /api/health and /api/matches. Test sign-in and team creation before directing production traffic to the release. Node serves the game APIs. The /api/ai-recommend rewrite uses the Python function.
4. On first access to the previous competition, migration retains manager identities, password hashes, profiles and compatible league memberships. It archives old fixture records and starts new lineups, scores and booster inventory. In-place migration saves a pre-migration backup under a separate Redis key or alongside the local state file. Preserve the original storage configuration so the new installation can find that data.

## Release files

Read CHANGED_FILES.md for the file inventory, SOURCES.md for the squad and fixture evidence, and TEST_REPORT.md for verification. Other inherited upgrade notes and historical logs refer to prior releases.
