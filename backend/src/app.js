import compression from 'compression';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import express from 'express';
import mongoSanitize from 'express-mongo-sanitize';
import rateLimit from 'express-rate-limit';
import helmet from 'helmet';
import mongoose from 'mongoose';
import morgan from 'morgan';
import env from './config/env.js';
import { errorHandler, notFound } from './middleware/errorHandler.js';
import routes from './routes/index.js';
import { sendError } from './utils/response.js';

/** REST API base path: /api/v1  (health check: GET /api/health) */
export const API_BASE = '/api/v1';

const app = express();
app.set('trust proxy', env.isProd ? 1 : false);

// NFR-04: HTTPS only in production (behind a TLS-terminating proxy)
if (env.isProd) {
  app.use((req, res, next) => (req.secure ? next() : res.redirect(308, `https://${req.headers.host}${req.originalUrl}`)));
}

const allowedOrigins = String(env.clientUrl ?? '').split(',').map((o) => o.trim().replace(/\/$/, '')).filter(Boolean);

app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
app.use(cors({ origin: (origin, cb) => cb(null, !origin || allowedOrigins.includes(origin)), credentials: true }));
app.use(compression());
if (env.nodeEnv !== 'test') app.use(morgan(env.isProd ? 'combined' : 'dev'));
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));
app.use(cookieParser());
app.use(mongoSanitize());

app.get('/api/health', (_req, res) => {
  const dbUp = mongoose.connection.readyState === 1;
  res.status(dbUp ? 200 : 503).json({
    success: dbUp,
    message: dbUp ? 'OK' : 'Database unavailable',
    data: { status: dbUp ? 'ok' : 'degraded', uptime: Math.round(process.uptime()), timestamp: new Date().toISOString() },
  });
});

app.use(
  API_BASE,
  rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: env.isProd ? 600 : 5000,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    handler: (_req, res) => sendError(res, 'Too many requests, please slow down', 429),
  }),
  routes,
);

app.use(notFound);
app.use(errorHandler);

export default app;
