import mongoose from 'mongoose';
import env from './env.js';

mongoose.set('strictQuery', true);

let listenersAttached = false;

const attachListeners = () => {
  if (listenersAttached) return;
  listenersAttached = true;
  const { connection } = mongoose;
  connection.on('error', (err) => console.error('[db] connection error:', err.message));
  connection.on('disconnected', () => console.warn('[db] disconnected'));
  connection.on('reconnected', () => console.info('[db] reconnected'));
};

export async function connectDB() {
  attachListeners();
  if (mongoose.connection.readyState === 1) return mongoose.connection;

  await mongoose.connect(env.mongoUri, {
    serverSelectionTimeoutMS: 10_000,
    socketTimeoutMS: 45_000,
    maxPoolSize: 20,
    autoIndex: env.mongoAutoIndex,
  });

  const { host, name } = mongoose.connection;
  console.info(`[db] connected to MongoDB Atlas (${name} @ ${host})`);
  return mongoose.connection;
}

export async function disconnectDB() {
  if (mongoose.connection.readyState === 0) return;
  await mongoose.disconnect();
  console.info('[db] connection closed');
}

export default connectDB;
