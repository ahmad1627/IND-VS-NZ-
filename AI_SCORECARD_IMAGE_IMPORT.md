# Admin-only AI scorecard image import

The existing game, teams, scoring table, Python fantasy recommendations, authentication, database and match lifecycle are unchanged. This optional feature calls the OpenAI Responses vision API from the Node backend using GPT-5.5 image input and original-detail image processing for dense scorecard text. No new npm or Python dependencies. The scorecard image is sent to OpenAI for analysis using the Responses API, with `store: false`; this setting is not a guarantee of zero provider retention. The model can still misread small text, so review every extracted value. The application does not save image files in its game database. API usage is billed separately from ChatGPT subscriptions. Manual scoring works without a key.

## Local installation (VS Code PowerShell)

Extract the complete ZIP and open `india-sl-fantasy`. Existing players/accounts/teams are preserved only if you retain your own existing `.env.local` and `api/data/localhost.json` when upgrading. Never upload those files to GitHub or share them. Stop any old servers before starting this version.

```powershell
npm ci
npm --prefix frontend ci
npm run setup:local
notepad .env.local
```

Create an API key at https://platform.openai.com/api-keys and configure API billing/model access. In Notepad append or update these lines, replacing the placeholder with your private key. Do not remove the existing login/secret values. The ChatGPT subscription and API billing are separate.

```dotenv
OPENAI_API_KEY=your_actual_api_key
SCORECARD_AI_MODEL=gpt-5.5
```

Save the file, then start both servers:

```powershell
npm run dev
```

Open http://127.0.0.1:5173. No separate Python process is needed for vision. Existing Python features remain available as before. If you previously configured `SCORECARD_AI_MODEL=gpt-4.1`, replace it with `SCORECARD_AI_MODEL=gpt-5.5` so dense scorecard images use the current vision-capable model and original image detail. For a deployed installation, set the same environment variables in the hosting platform (never use a `VITE_` variable), and redeploy. Hosting must allow a request of up to 3 MB and sufficient execution time for the vision response (backend deadline 90 seconds). If hosting limits terminate analysis, use a smaller crop or manual entry. No deployment has been tested in this environment.

## Admin workflow

1. Log in as administrator, open **Enter Scores & Update Points** or **Full Admin Center**. Choose the correct match and lock lineups. Active locked or previously ended fixtures are accepted. Future inactive fixtures are not.
2. Under **AI Scorecard Image Import**, upload a readable PNG, JPEG or WebP, maximum 2 MB. For dense scorecards use separate cropped images for batting, bowling and fielding; import them one at a time. Include the match header if possible, full player names and clear column headings. Use cumulative scorecards, not score deltas.
3. Click **Analyze scorecard with AI**. The backend verifies current admin privileges and the match score revision, snapshots the match and roster, releases the persistence queue/lease, and then calls the model so a long image-analysis request does not block other game API requests. The admin panel first checks whether an OpenAI API key is configured (it never displays the key). The check confirms only that a key is present, not that the key is valid or has billing/model access. The preview shows the original image, fixture check, proposed changes and AI-reported evidence. Nothing is saved or scored at this stage.
4. Compare every proposed statistic with the actual image. Check only verified rows, confirm the correct match and the values, then click **Apply verified statistics**. Values copy into the existing editable table. Omitted/unknown fields are left unchanged; explicit visible zeroes can replace a previous value. If the table is initially blank, its existing default zeroes are NOT independently verified. Verify them manually. Repeat with the next screenshot if necessary.
5. Review the full table and official Playing XI for both teams. Use **Save Live Scores (Without Finalizing)** or the existing finalize/correction action. Only the original scoring endpoint writes stats and recalculates points and rankings. The original revision and fixture checks remain in force. Match totals, DLS and official match results still require manual entry.

## Accuracy and security safeguards

- Exact normalized roster names only; ambiguous, abbreviated, wrong-team or duplicate names are skipped, not guessed. Use a screenshot with full names, or enter skipped players manually.
- AI proposes runs, balls faced, 4s, 6s, overs, maidens, runs conceded, wickets, bowled/LBW, catches, combined stumpings/direct runouts, indirect runouts, dismissal and Playing XI when supported by the image. It cannot determine missing data or reliably classify all runouts from ordinary scorecards.
- Unknown values remain absent. The model is instructed not to invent zeroes or infer totals from incomplete dismissals. A clearly mismatched fixture returns no rows. An unclear fixture requires explicit administrator review.
- The server rejects invalid types, impossible cricket figures and unknown players. The frontend also checks the merged table before applying. The original scoring endpoint independently checks values, maximum XI size, deadlines and score revision. No automatic saving or finalization.
- A vision model can misread even a high-resolution image. AI-reported evidence is not independent verification. The admin review is mandatory; 100% automatic transcription accuracy cannot be guaranteed. If the screenshot does not contain enough information, use manual verified entry or upload the relevant section. The image importer does not certify the source or authenticity of the uploaded screenshot.

## Verification

```powershell
npm run test:scorecard-image
```

These dependency-free tests check image format and bounds, roster matching, duplicate/missing evidence handling, wrong fixture handling, cricket validation, mock vision API contract and failure handling, and frontend merge behavior. They also statically check admin route and both UI integrations. Live API image recognition, full browser build and full authenticated HTTP integration require an installed environment and API key; they were not verified here.
