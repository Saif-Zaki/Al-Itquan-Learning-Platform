import { connectDB, disconnectDB } from '../config/db.js';
import { collectionModels } from '../models/index.js';

try {
  await connectDB();
  for (const Model of collectionModels) {
    const dropped = await Model.syncIndexes();
    console.info(`[indexes] ${Model.modelName.padEnd(18)} synced${dropped.length ? ` (dropped: ${dropped.join(', ')})` : ''}`);
  }
  console.info('[indexes] done');
} catch (err) {
  console.error('[indexes] failed:', err.message);
  process.exitCode = 1;
} finally {
  await disconnectDB();
}
