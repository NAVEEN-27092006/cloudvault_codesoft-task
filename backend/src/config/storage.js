import { randomUUID } from 'crypto';
import multer from 'multer';
import { createClient } from '@supabase/supabase-js';
import path from 'path';
import { env } from './env.js';

export const supabase = createClient(
  env.SUPABASE_URL,
  env.SUPABASE_SECRET_KEY,
  {
    auth: {
      autoRefreshToken: false,
      persistSession: false
    }
  }
);

export const bucketName = env.SUPABASE_BUCKET;

const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/gif',
  'image/webp',
  'image/svg+xml',
  'application/pdf',
  'text/plain',
  'text/csv',
  'text/markdown',
  'video/mp4',
  'video/webm',
  'audio/mpeg',
  'audio/wav',
  'audio/ogg',
  'application/zip',
  'application/x-zip-compressed',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
]);

export function createStoredName(userId, originalName) {
  const ext = path.extname(originalName).toLowerCase();
  return `${userId}/${randomUUID()}${ext}`;
}

export const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: (env.MAX_FILE_SIZE_MB ?? 50) * 1024 * 1024
  },
  fileFilter: (req, file, cb) => {
    if (ALLOWED_MIME_TYPES.has(file.mimetype)) {
      cb(null, true);
    } else {
      cb(
        Object.assign(
          new Error(`File type "${file.mimetype}" is not allowed.`),
          { status: 415 }
        )
      );
    }
  }
});
