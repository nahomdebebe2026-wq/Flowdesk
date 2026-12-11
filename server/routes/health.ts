import express, { Request, Response } from 'express';
import { config } from '../config.js';

export const healthRouter = express.Router();

healthRouter.get('/health', (_req: Request, res: Response) => {
  res.json({
    status: 'healthy',
    service: 'Flowdesk Support Engine API',
    version: '1.0.0',
    uptime: process.uptime(),
    timestamp: new Date().toISOString(),
    environment: config.nodeEnv
  });
});

healthRouter.get('/system/status', (_req: Request, res: Response) => {
  const memoryMb = Math.round(process.memoryUsage().rss / (1024 * 1024));
  res.json({
    status: 'operational',
    uptimeSeconds: Math.round(process.uptime()),
    memoryUsageMb: memoryMb,
    checkedAt: new Date().toISOString()
  });
});
