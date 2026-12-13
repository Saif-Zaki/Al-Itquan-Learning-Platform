import env from './config/env.js';
import { connectDB, disconnectDB } from './config/db.js';
import './models/index.js';
import app, { API_BASE } from './app.js';
import { startReminderJob, stopReminderJob } from './jobs/reminder.job.js';

let server;

async function main() {
  await connectDB();
  server = app.listen(env.port, () => {
    console.info(`[server] listening on :${env.port} (${env.nodeEnv}) — API ${API_BASE}, health /api/health`);
  });
  startReminderJob(); // «Timer» actor (FR-21)
}

async function shutdown(signal) {
  console.info(`[server] ${signal} received, shutting down`);
  stopReminderJob();
  const closing = new Promise((resolve) => (server ? server.close(resolve) : resolve()));
  setTimeout(() => process.exit(1), 10_000).unref();
  await closing;
  await disconnectDB();
  process.exit(0);
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('unhandledRejection', (err) => console.error('[server] unhandled rejection:', err));

main().catch((err) => {
  console.error('[server] failed to start:', err.message);
  process.exit(1);
});
