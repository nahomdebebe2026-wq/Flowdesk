/**
 * Flowdesk Full-Stack Express Server & Vite Dev Middleware
 */
import express, { Request, Response, NextFunction } from 'express';
import cors from 'cors';
import path from 'path';
import { fileURLToPath } from 'url';
import { config } from './server/config.js';
import { logger } from './server/logger.js';
import { healthRouter } from './server/routes/health.js';
import { uploadRouter } from './server/routes/upload.js';
import { ticketsRouter } from './server/routes/tickets.js';
import { analyticsRouter } from './server/routes/analytics.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();

  // Basic middleware
  app.use(cors());
  app.use(express.json({ limit: '15mb' }));
  app.use(express.urlencoded({ extended: true, limit: '15mb' }));

  // Request logging middleware
  app.use((req, _res, next) => {
    if (req.path.startsWith('/api')) {
      logger.debug(`${req.method} ${req.path}`, 'HTTP');
    }
    next();
  });

  // Mount API Routers
  app.use('/api', healthRouter);
  app.use('/api/upload', uploadRouter);
  app.use('/api/tickets', ticketsRouter);
  app.use('/api/analytics', analyticsRouter);

  app.use((err: Error & { status?: number }, _req: Request, res: Response, _next: NextFunction) => {
    logger.error('Unhandled server exception', 'ERROR_HANDLER', {
      message: err.message,
      stack: err.stack
    });

    res.status(err.status || 500).json({
      success: false,
      error: err.message || 'Internal Server Error'
    });
  });

  // Frontend integration: Vite middleware in dev, static files in production
  if (config.isDev) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa'
    });
    app.use(vite.middlewares);
    logger.info('Vite dev middleware mounted in Express', 'DEV_SERVER');
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(distPath, 'index.html'));
    });
    logger.info(`Serving static production build from ${distPath}`, 'PROD_SERVER');
  }

  const PORT = config.port;
  app.listen(PORT, '0.0.0.0', () => {
    logger.info(`Flowdesk full-stack server running at http://0.0.0.0:${PORT}`, 'BOOTSTRAP');
  });
}

startServer().catch((err) => {
  console.error('Fatal failure starting Flowdesk server:', err);
  process.exit(1);
});
