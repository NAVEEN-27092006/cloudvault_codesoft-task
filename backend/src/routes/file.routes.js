import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import {
  createShareLink, deleteFile, downloadFile, downloadShared,
  getDashboard, listFiles, uploadFile, viewFile
} from '../controllers/file.controller.js';
import { requireAuthentication } from '../middleware/auth.middleware.js';
import { upload } from '../config/storage.js';

const router = Router();
const uploadLimiter = rateLimit({ windowMs: 60 * 1000, limit: 20, standardHeaders: 'draft-8', legacyHeaders: false, message: { message: 'Upload rate limit exceeded. Try again shortly.' } });
const shareLimiter = rateLimit({ windowMs: 60 * 1000, limit: 30, standardHeaders: 'draft-8', legacyHeaders: false, message: { message: 'Too many requests.' } });

router.get('/dashboard', requireAuthentication, getDashboard);
router.get('/', requireAuthentication, listFiles);
router.post('/', requireAuthentication, uploadLimiter, upload.single('file'), uploadFile);
router.get('/shared/:token', downloadShared);
router.get('/:id/view', requireAuthentication, viewFile);
router.get('/:id/download', requireAuthentication, downloadFile);
router.delete('/:id', requireAuthentication, deleteFile);
router.post('/:id/share', requireAuthentication, shareLimiter, createShareLink);

export default router;
