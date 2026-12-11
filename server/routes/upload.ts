import express, { Request, Response } from 'express';
import multer from 'multer';
import crypto from 'crypto';
import { config } from '../config.js';
import { logger } from '../logger.js';
import { authenticateUser } from '../middleware/auth.js';

export const uploadRouter = express.Router();

interface StoredFile {
  id: string;
  originalName: string;
  mimeType: string;
  size: number;
  buffer: Buffer;
  uploadedAt: string;
  uploaderId: string;
}

const MAX_STORED_FILES = 200;
const fileStorage = new Map<string, StoredFile>();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: config.maxUploadSizeBytes
  },
  fileFilter: (_req, file, cb) => {
    if (config.allowedMimeTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error(`Invalid file type: ${file.mimetype}. Allowed: PNG, JPG, WebP, GIF, PDF, TXT, JSON.`));
    }
  }
});

uploadRouter.post('/', authenticateUser, (req: Request, res: Response): void => {
  upload.single('file')(req, res, (err) => {
    if (err) {
      logger.error('File upload validation failed', 'UPLOAD', { error: err.message });
      res.status(400).json({
        success: false,
        error: err.message
      });
      return;
    }

    if (!req.file) {
      res.status(400).json({
        success: false,
        error: 'No file provided in request.'
      });
      return;
    }

    // Evict oldest entry when capacity is reached to prevent unbounded memory growth
    if (fileStorage.size >= MAX_STORED_FILES) {
      const oldestKey = fileStorage.keys().next().value;
      if (oldestKey) {
        fileStorage.delete(oldestKey);
      }
    }

    const fileId = `att_${Date.now()}_${crypto.randomBytes(6).toString('hex')}`;
    const stored: StoredFile = {
      id: fileId,
      originalName: req.file.originalname,
      mimeType: req.file.mimetype,
      size: req.file.size,
      buffer: req.file.buffer,
      uploadedAt: new Date().toISOString(),
      uploaderId: req.user?.uid || 'anonymous'
    };

    fileStorage.set(fileId, stored);

    const downloadUrl = `/api/upload/file/${fileId}`;
    logger.info(`File uploaded: ${stored.originalName} (${stored.size} bytes)`, 'UPLOAD', {
      fileId,
      mimeType: stored.mimeType
    });

    res.status(201).json({
      success: true,
      data: {
        fileId,
        fileName: stored.originalName,
        mimeType: stored.mimeType,
        size: stored.size,
        url: downloadUrl
      }
    });
  });
});

uploadRouter.post('/presigned-url', authenticateUser, (req: Request, res: Response) => {
  const { fileName, mimeType, size } = req.body;

  if (!fileName || typeof fileName !== 'string' || !mimeType || typeof mimeType !== 'string') {
    return res.status(400).json({
      success: false,
      error: 'Valid fileName and mimeType are required.'
    });
  }

  if (!config.allowedMimeTypes.includes(mimeType)) {
    return res.status(400).json({
      success: false,
      error: `Unsupported mimeType: ${mimeType}`
    });
  }

  if (typeof size === 'number' && size > config.maxUploadSizeBytes) {
    return res.status(400).json({
      success: false,
      error: `File size exceeds maximum allowed of ${config.maxUploadSizeBytes / (1024 * 1024)}MB.`
    });
  }

  const key = `tickets/attachments/${crypto.randomUUID()}-${encodeURIComponent(fileName)}`;
  const expiresAt = new Date(Date.now() + 15 * 60 * 1000).toISOString();
  const signature = crypto
    .createHmac('sha256', config.r2PresignSecret)
    .update(`${key}:${expiresAt}`)
    .digest('hex');

  return res.json({
    success: true,
    data: {
      uploadUrl: `/api/upload?key=${key}&sig=${signature}`,
      publicUrl: `/api/upload/file/${key}`,
      expiresAt,
      headers: {
        'Content-Type': mimeType
      }
    }
  });
});

uploadRouter.get('/file/:fileId', (req: Request, res: Response) => {
  const { fileId } = req.params;
  if (typeof fileId !== 'string' || !fileId) {
    return res.status(400).json({ success: false, error: 'Invalid file ID.' });
  }

  const file = fileStorage.get(fileId);
  if (!file) {
    return res.status(404).json({
      success: false,
      error: 'Attachment not found or expired.'
    });
  }

  res.setHeader('Content-Type', file.mimeType);
  res.setHeader('Content-Length', file.size);
  res.setHeader('Content-Disposition', `inline; filename="${encodeURIComponent(file.originalName)}"`);
  return res.send(file.buffer);
});
