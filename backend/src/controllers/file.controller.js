import { randomUUID } from 'crypto';
import { z } from 'zod';
import { query } from '../config/database.js';
import {
  supabase,
  bucketName,
  createStoredName
} from '../config/storage.js';

const idSchema = z.coerce.bigint().positive();

function setFileHeaders(res, file, disposition = 'attachment') {
  const safeName = encodeURIComponent(file.original_name)
    .replace(/['()]/g, escape);

  res.setHeader(
    'Content-Disposition',
    `${disposition}; filename*=UTF-8''${safeName}`
  );
  res.setHeader('Content-Type', file.mime_type);
  res.setHeader('X-Content-Type-Options', 'nosniff');
}

async function getCloudFile(storedName) {
  const { data, error } = await supabase.storage
    .from(bucketName)
    .download(storedName);

  if (error) throw error;
  if (!data) throw new Error('File data not found in cloud storage.');

  return Buffer.from(await data.arrayBuffer());
}

export async function listFiles(req, res, next) {
  try {
    const result = await query(
      `SELECT id, original_name, mime_type, size_bytes, created_at
       FROM files
       WHERE user_id = $1 AND is_deleted = FALSE
       ORDER BY created_at DESC`,
      [req.auth.sub]
    );

    return res.json({ files: result.rows });
  } catch (err) {
    return next(err);
  }
}

export async function uploadFile(req, res, next) {
  if (!req.file) {
    return res.status(400).json({ message: 'No file provided.' });
  }

  let storedName;

  try {
    storedName = createStoredName(req.auth.sub, req.file.originalname);

    const { error: uploadError } = await supabase.storage
      .from(bucketName)
      .upload(storedName, req.file.buffer, {
        contentType: req.file.mimetype,
        upsert: false
      });

    if (uploadError) throw uploadError;

    try {
      const result = await query(
        `INSERT INTO files
          (user_id, original_name, stored_name, mime_type, size_bytes)
         VALUES ($1, $2, $3, $4, $5)
         RETURNING id, original_name, mime_type, size_bytes, created_at`,
        [
          req.auth.sub,
          req.file.originalname,
          storedName,
          req.file.mimetype,
          req.file.size
        ]
      );

      return res.status(201).json({ file: result.rows[0] });
    } catch (dbError) {
      await supabase.storage.from(bucketName).remove([storedName]);
      throw dbError;
    }
  } catch (err) {
    return next(err);
  }
}

export async function downloadFile(req, res, next) {
  const parsed = idSchema.safeParse(req.params.id);

  if (!parsed.success) {
    return res.status(400).json({ message: 'Invalid file ID.' });
  }

  try {
    const result = await query(
      `SELECT id, user_id, original_name, stored_name, mime_type
       FROM files
       WHERE id = $1 AND is_deleted = FALSE`,
      [parsed.data]
    );

    const file = result.rows[0];

    if (!file) {
      return res.status(404).json({ message: 'File not found.' });
    }

    if (String(file.user_id) !== String(req.auth.sub)) {
      return res.status(403).json({ message: 'Access denied.' });
    }

    const buffer = await getCloudFile(file.stored_name);

    setFileHeaders(res, file, 'attachment');
    return res.send(buffer);
  } catch (err) {
    return next(err);
  }
}

export async function viewFile(req, res, next) {
  const parsed = idSchema.safeParse(req.params.id);

  if (!parsed.success) {
    return res.status(400).json({ message: 'Invalid file ID.' });
  }

  try {
    const result = await query(
      `SELECT id, user_id, original_name, stored_name, mime_type
       FROM files
       WHERE id = $1 AND is_deleted = FALSE`,
      [parsed.data]
    );

    const file = result.rows[0];

    if (!file) {
      return res.status(404).json({ message: 'File not found.' });
    }

    if (String(file.user_id) !== String(req.auth.sub)) {
      return res.status(403).json({ message: 'Access denied.' });
    }

    const buffer = await getCloudFile(file.stored_name);

    setFileHeaders(res, file, 'inline');
    return res.send(buffer);
  } catch (err) {
    return next(err);
  }
}

export async function deleteFile(req, res, next) {
  const parsed = idSchema.safeParse(req.params.id);

  if (!parsed.success) {
    return res.status(400).json({ message: 'Invalid file ID.' });
  }

  try {
    const result = await query(
      `SELECT id, stored_name
       FROM files
       WHERE id = $1 AND user_id = $2 AND is_deleted = FALSE`,
      [parsed.data, req.auth.sub]
    );

    const file = result.rows[0];

    if (!file) {
      return res.status(404).json({
        message: 'File not found or already deleted.'
      });
    }

    const { error: storageError } = await supabase.storage
      .from(bucketName)
      .remove([file.stored_name]);

    if (storageError) throw storageError;

    await query(
      `UPDATE files
       SET is_deleted = TRUE, deleted_at = NOW()
       WHERE id = $1 AND user_id = $2 AND is_deleted = FALSE`,
      [parsed.data, req.auth.sub]
    );

    return res.json({ message: 'File deleted.' });
  } catch (err) {
    return next(err);
  }
}

export async function getDashboard(req, res, next) {
  try {
    const stats = await query(
      `SELECT
         COUNT(*) FILTER (WHERE NOT is_deleted) AS total_files,
         COALESCE(SUM(size_bytes) FILTER (WHERE NOT is_deleted), 0) AS used_bytes,
         COUNT(*) FILTER (
           WHERE NOT is_deleted
           AND created_at > NOW() - INTERVAL '7 days'
         ) AS uploaded_this_week
       FROM files
       WHERE user_id = $1`,
      [req.auth.sub]
    );

    const recent = await query(
      `SELECT id, original_name, mime_type, size_bytes, created_at
       FROM files
       WHERE user_id = $1 AND is_deleted = FALSE
       ORDER BY created_at DESC LIMIT 5`,
      [req.auth.sub]
    );

    const quota = 5 * 1024 * 1024 * 1024;
    const { total_files, used_bytes, uploaded_this_week } = stats.rows[0];

    return res.json({
      totalFiles: Number(total_files),
      usedBytes: Number(used_bytes),
      quotaBytes: quota,
      uploadedThisWeek: Number(uploaded_this_week),
      recentFiles: recent.rows
    });
  } catch (err) {
    return next(err);
  }
}

export async function createShareLink(req, res, next) {
  const parsed = idSchema.safeParse(req.params.id);

  if (!parsed.success) {
    return res.status(400).json({ message: 'Invalid file ID.' });
  }

  try {
    const fileResult = await query(
      `SELECT id
       FROM files
       WHERE id = $1 AND user_id = $2 AND is_deleted = FALSE`,
      [parsed.data, req.auth.sub]
    );

    if (fileResult.rowCount === 0) {
      return res.status(404).json({ message: 'File not found.' });
    }

    const token = randomUUID();
    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);

    await query(
      `INSERT INTO share_links
        (file_id, user_id, token, expires_at)
       VALUES ($1, $2, $3, $4)`,
      [parsed.data, req.auth.sub, token, expiresAt]
    );

    return res.json({ token, expiresAt });
  } catch (err) {
    return next(err);
  }
}

export async function downloadShared(req, res, next) {
  const { token } = req.params;

  if (!token || token.length !== 36) {
    return res.status(400).json({ message: 'Invalid share token.' });
  }

  try {
    const result = await query(
      `SELECT
         f.original_name,
         f.stored_name,
         f.mime_type,
         s.expires_at
       FROM share_links s
       JOIN files f ON f.id = s.file_id
       WHERE s.token = $1 AND f.is_deleted = FALSE`,
      [token]
    );

    const file = result.rows[0];

    if (!file) {
      return res.status(404).json({ message: 'Share link not found.' });
    }

    if (new Date(file.expires_at) < new Date()) {
      return res.status(410).json({
        message: 'This share link has expired.'
      });
    }

    const buffer = await getCloudFile(file.stored_name);

    setFileHeaders(res, file, 'attachment');
    return res.send(buffer);
  } catch (err) {
    return next(err);
  }
}
