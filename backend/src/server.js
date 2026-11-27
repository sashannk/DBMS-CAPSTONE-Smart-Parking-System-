import 'dotenv/config';
import app, { closeDatabase } from './app.js';

const port = Number(process.env.PORT || 5000);
const server = app.listen(port, () => {
  console.log(`Smart Parking API listening on http://localhost:${port}`);
});

async function shutdown(signal) {
  console.log(`${signal} received; shutting down.`);
  server.close(async () => {
    try {
      await closeDatabase();
      process.exit(0);
    } catch (error) {
      console.error('Error closing MySQL pool:', error.message);
      process.exit(1);
    }
  });
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
