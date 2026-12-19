import { verifyMailConnection } from '../services/mail.service.js';

try {
  const result = await verifyMailConnection();
  console.info(`[mail] ${result}`);
} catch (error) {
  console.error(`[mail] Email provider verification failed: ${error.message}`);
  process.exitCode = 1;
}
