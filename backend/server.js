if (process.argv.includes('--local') && !process.env.VERCEL && process.env.NODE_ENV !== 'production') process.env.FANTASY_LOCAL_MODE = 'true';
const app = require('../api/_lib/app');

const PORT = process.env.PORT || 5000;
const HOST = require('../api/_lib/config').local ? '127.0.0.1' : '0.0.0.0';

app.listen(PORT, HOST, () => {
  console.log(`\n======================================================`);
  console.log(` 🏏 ${require('../api/_lib/competition.json').title} API`);
  console.log(` Runtime: Node.js (Express)`);
  console.log(` Server running on http://127.0.0.1:${PORT}`);
  console.log(` Health check:     http://127.0.0.1:${PORT}/api/health`);
  console.log(` API Endpoint:     http://127.0.0.1:${PORT}/api/matches`);
  console.log(` Cron Alert Check: http://127.0.0.1:${PORT}/api/notifications/cron`);
  console.log(`======================================================\n`);

  // Automatically check for 20-minute post-toss reminders every 30s on long-running servers
  const checkUrl = `http://127.0.0.1:${PORT}/api/notifications/cron`;
  const headers = process.env.CRON_SECRET ? { Authorization: `Bearer ${process.env.CRON_SECRET}` } : {};
  const timer = setInterval(() => {
    if (typeof fetch === 'function') {
      fetch(checkUrl, { headers }).catch(() => {});
    }
  }, 30000);
  if (typeof timer.unref === 'function') timer.unref();
});
