import crypto from 'crypto';
import dotenv from 'dotenv';

dotenv.config();

const runtimePresignSecret = crypto.randomBytes(32).toString('hex');

export const config = {
  port: parseInt(process.env.PORT || '3000', 10),
  nodeEnv: process.env.NODE_ENV || 'development',
  isDev: (process.env.NODE_ENV || 'development') !== 'production',
  appUrl: process.env.APP_URL || 'http://localhost:3000',
  r2PresignSecret: process.env.R2_PRESIGN_SECRET || runtimePresignSecret,
  maxUploadSizeBytes: 10 * 1024 * 1024,
  allowedMimeTypes: [
    'image/jpeg',
    'image/png',
    'image/webp',
    'image/gif',
    'application/pdf',
    'text/plain',
    'application/json'
  ]
};
