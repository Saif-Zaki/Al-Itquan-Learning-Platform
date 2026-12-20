import mongoose from 'mongoose';

const isStandaloneTransactionError = (err) =>
  err?.code === 20 ||
  err?.codeName === 'IllegalOperation' ||
  /Transaction numbers are only allowed on a replica set/i.test(err?.message ?? '');

/** Runs `work(session)` inside a MongoDB transaction (Atlas replica set), falling back on standalone local MongoDB. */
export async function withTransaction(work) {
  const session = await mongoose.startSession();
  try {
    let result;
    try {
      await session.withTransaction(async () => {
        result = await work(session);
      });
    } catch (err) {
      if (!isStandaloneTransactionError(err)) throw err;
      result = await work(undefined);
    }
    return result;
  } finally {
    await session.endSession();
  }
}
