import fs from 'node:fs';
import path from 'node:path';
import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import morgan from 'morgan';
import { env } from './config/env.js';
import { errorHandler, notFound } from './middleware/errorHandler.js';
import apiRoutes from './routes/index.js';

/**
 * Builds the Express app without starting it, so tests can drive it with Supertest
 * and server.js can start it for real.
 */
export function createApp() {
  const app = express();

  app.use(helmet());
  app.use(cors({ origin: env.clientOrigins }));
  app.use(express.json({ limit: '100kb' }));
  if (!env.isTest) app.use(morgan('dev'));

  app.use('/api', apiRoutes);

  // Optional single-server deploy: serve the built React app and let React Router handle
  // any non-API path (so a refresh on /shelf/123 still loads the app).
  if (env.clientDist && fs.existsSync(path.join(env.clientDist, 'index.html'))) {
    app.use(express.static(env.clientDist));
    app.get(/^(?!\/api).*/, (_req, res) => res.sendFile(path.resolve(env.clientDist, 'index.html')));
  }

  app.use(notFound);
  app.use(errorHandler);
  return app;
}
