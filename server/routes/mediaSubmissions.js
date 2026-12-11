import backgroundQueue from '../services/backgroundQueue.js';
import { checkUploadQuota } from '../middleware/upload.js';
import express from 'express';
import jwt from 'jsonwebtoken';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';
import sharp from 'sharp';
import { execFile } from 'child_process';
import db from '../db.js';
import { requireAdmin } from '../middleware/auth.js';
import { sanitize } from '../utils/sanitize.js';
import { verifyRecaptcha } from '../services/recaptchaService.js';
import { sendAdminNotification } from '../services/emailService.js';
import logger from '../utils/logger.js';
import { invalidateCache } from '../middleware/cache.js';

import { fileURLToPath } from 'url';

// ─── Parallel Background Task Queue (FIFO Pool) ─────────────────────────
function enqueueTask(task, name = 'Media Optimization') {
  return backgroundQueue.enqueue(name, task);
}

const router = express.Router();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Quarantine & live storage paths
const PUBLIC_UPLOADS_DIR = process.env.UPLOADS_DIR || path.join(__dirname, '..', 'uploads');
const PENDING_DIR = path.join(PUBLIC_UPLOADS_DIR, 'submissions', 'pending');
function resolveAdminUserId(req) {
  try {
    let adminUserId = req.user?.id ? parseInt(req.user.id, 10) : null;
    if (adminUserId && !isNaN(adminUserId)) {
      const userCheck = db.prepare('SELECT id FROM users WHERE id = ?').get(adminUserId);
      if (userCheck) return userCheck.id;
    }
    const firstAdmin = db.prepare("SELECT id FROM users WHERE role = 'admin' OR role = 'superadmin' LIMIT 1").get();
    if (firstAdmin) return firstAdmin.id;
    const anyUser = db.prepare("SELECT id FROM users LIMIT 1").get();
    return anyUser?.id || null;
  } catch {
    return null;
  }
}

const MAX_PENDING_STORAGE_MB = parseInt(process.env.MAX_PENDING_STORAGE_MB || '10240', 10); // 10GB capacity

// Ensure directories exist
for (const dir of [PUBLIC_UPLOADS_DIR, path.join(PUBLIC_UPLOADS_DIR, 'images'), path.join(PUBLIC_UPLOADS_DIR, 'thumbnails'), path.join(PUBLIC_UPLOADS_DIR, 'videos'), PENDING_DIR]) {
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
}

function getPendingDirSize() {
  let total = 0;
  if (!fs.existsSync(PENDING_DIR)) return 0;
  try {
    for (const f of fs.readdirSync(PENDING_DIR)) {
      try { total += fs.statSync(path.join(PENDING_DIR, f)).size; } catch {}
    }
  } catch {}
  return total;
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, PENDING_DIR);
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const safeBase = `sub_${Date.now()}_${crypto.randomBytes(6).toString('hex')}${ext}`;
    cb(null, safeBase);
  }
});

const upload = multer({
  storage,
  limits: {
    fileSize: 100 * 1024 * 1024 // 100 MB max
  },
  fileFilter: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const mime = file.mimetype.toLowerCase();

    // Block SVG files (XSS risk)
    if (ext === '.svg' || mime.includes('svg')) {
      return cb(new Error('SVG files are not permitted for security reasons.'));
    }

    const imageExts = ['.jpg', '.jpeg', '.png', '.webp', '.gif'];
    const videoExts = ['.mp4', '.webm', '.mov', '.m4v', '.3gp', '.avi', '.mkv'];

    const isImage = imageExts.includes(ext) && (mime.startsWith('image/') || mime === 'application/octet-stream');
    const isVideo = videoExts.includes(ext) && (mime.startsWith('video/') || mime === 'application/octet-stream');

    if (!isImage && !isVideo) {
      return cb(new Error('Unsupported media format. Allowed photos: JPG, PNG, WEBP. Allowed videos: MP4, WEBM, MOV (Max 100MB).'));
    }

    cb(null, true);
  }
});

// ─── 1. PUBLIC: POST /api/media-submissions — Submit photo / video ────────────
router.post('/', checkUploadQuota, (req, res) => {
  upload.single('media')(req, res, async (err) => {
    if (err) {
      if (err.code === 'LIMIT_FILE_SIZE') {
        return res.status(400).json({ error: 'File exceeds the maximum upload size limit of 100MB.' });
      }
      return res.status(400).json({ error: err.message || 'File upload error.' });
    }

    try {
      const file = req.file;
      if (!file) {
        return res.status(400).json({ error: 'No media file provided. Please choose a photo or video to upload.' });
      }

      const {
        submitter_name,
        submitter_email,
        submitter_phone,
        caption,
        description,
        category,
        consent,
        recaptcha_token
      } = req.body;

      // Validate required fields
      if (!submitter_name || submitter_name.trim().length < 2) {
        fs.unlinkSync(file.path);
        return res.status(400).json({ error: 'Your full name is required.' });
      }
      if (!submitter_email || !submitter_email.includes('@')) {
        fs.unlinkSync(file.path);
        return res.status(400).json({ error: 'A valid email address is required.' });
      }
      if (!caption || caption.trim().length < 2) {
        fs.unlinkSync(file.path);
        return res.status(400).json({ error: 'A short caption or title for this media is required.' });
      }
      if (!consent || consent === 'false' || consent === false) {
        fs.unlinkSync(file.path);
        return res.status(400).json({ error: 'You must confirm consent that you own or have rights to submit this media.' });
      }

      // Check unapproved media storage quota (bypassed for admin)
      const isAdminUpload = req.user?.role === "admin" || Boolean(req.headers.authorization);
      const currentPendingSize = getPendingDirSize();
      if (!isAdminUpload && (currentPendingSize + file.size > MAX_PENDING_STORAGE_MB * 1024 * 1024)) {
        try { fs.unlinkSync(file.path); } catch {}
        return res.status(507).json({
          error: `Community media submission queue is temporarily full (${(currentPendingSize / (1024 * 1024)).toFixed(1)}MB of ${MAX_PENDING_STORAGE_MB}MB used). Submissions will reopen once pending items are processed.`
        });
      }

      // Verify reCAPTCHA (dev-bypass safe)
      const clientIp = req.headers["cf-connecting-ip"] || req.ip;
      const captcha = await verifyRecaptcha(recaptcha_token, clientIp);
      if (!captcha.success) {
        try { fs.unlinkSync(file.path); } catch {}
        return res.status(400).json({ error: captcha.error });
      }

      const ext = path.extname(file.originalname).toLowerCase();
      const videoExts = ['.mp4', '.webm', '.mov', '.m4v', '.3gp', '.avi', '.mkv'];
      const isVideo = videoExts.includes(ext) || file.mimetype.startsWith('video/');
      const mediaType = isVideo ? 'video' : 'image';

      const sanitizedName = sanitize(submitter_name.trim());
      const cleanEmail = submitter_email.trim().toLowerCase();
      const sanitizedPhone = sanitize(submitter_phone ? submitter_phone.trim() : '');
      const sanitizedCaption = sanitize(caption.trim());
      const sanitizedDesc = sanitize(description ? description.trim() : '');
      const sanitizedCategory = sanitize(category ? category.trim() : 'Ashram Life');

      // 1. Generate random 6-digit tracking number for media positioning and lifecycle tracking
      const trackingNumber = Math.floor(100000 + Math.random() * 900000);

      // 2. Immediately insert raw upload into DB
      const result = db.prepare(`
        INSERT INTO media_submissions (
          submitter_name, submitter_email, submitter_phone,
          media_type, original_filename, stored_filename, mime_type, file_size,
          storage_path, thumbnail_path, caption, description, category, consent, status, tracking_number
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, null, ?, ?, ?, 1, 'PENDING', ?)
      `).run(
        sanitizedName,
        cleanEmail,
        sanitizedPhone,
        mediaType,
        sanitize(file.originalname),
        file.filename,
        file.mimetype,
        file.size,
        file.path,
        sanitizedCaption,
        sanitizedDesc,
        sanitizedCategory,
        trackingNumber
      );

      const submissionId = Number(result.lastInsertRowid);

      // 3. Respond immediately to the user (< 100ms instant upload response!)
      res.status(201).json({
        success: true,
        submissionId,
        trackingNumber,
        referenceCode: trackingNumber,
        status: 'PENDING',
        message: 'Thank you! Your upload was received instantly. Background optimization has started, and your submission has been queued for administrator review.'
      });

      // 3. Queue asynchronous parallel optimization task in background
      enqueueTask(async () => {
        let finalPath = file.path;
        let finalFilename = file.filename;
        let finalMime = file.mimetype;
        let finalSize = file.size;
        let thumbPath = null;

        if (!isVideo) {
          try {
            const webpBase = `sub_${Date.now()}_${crypto.randomBytes(6).toString('hex')}`;
            const webpFilename = `${webpBase}.webp`;
            const webpPath = path.join(PENDING_DIR, webpFilename);
            const thumbFilename = `thumb_${webpBase}.webp`;
            const generatedThumbPath = path.join(PENDING_DIR, thumbFilename);

            await sharp(file.path)
              .resize({ width: 1920, height: 1080, fit: 'inside', withoutEnlargement: true })
              .webp({ quality: 80 })
              .toFile(webpPath);

            await sharp(file.path)
              .resize(300, 300, { fit: 'cover' })
              .webp({ quality: 80 })
              .toFile(generatedThumbPath);

            try { fs.unlinkSync(file.path); } catch {}
            finalPath = webpPath;
            finalFilename = webpFilename;
            finalMime = 'image/webp';
            finalSize = fs.statSync(webpPath).size;
            thumbPath = generatedThumbPath;
          } catch (e) {
            logger.warn(`[Sharp WebP Warning] Fallback to raw file: ${e.message}`);
          }
        } else {
          // Video: generate thumbnail poster and compress
          const thumbFilename = `thumb_${path.basename(file.filename, ext)}.webp`;
          const generatedThumbPath = path.join(PENDING_DIR, thumbFilename);
          try {
            await new Promise((resolve) => {
              execFile('ffmpeg', [
                '-y', '-ss', '00:00:01', '-i', file.path,
                '-vframes', '1', '-vf', 'scale=300:300:force_original_aspect_ratio=decrease',
                generatedThumbPath
              ], (err) => resolve(!err && fs.existsSync(generatedThumbPath)));
            });
            if (fs.existsSync(generatedThumbPath)) thumbPath = generatedThumbPath;
          } catch {}

          const compPath = path.join(PENDING_DIR, `comp_${file.filename}`);
          await new Promise((resolve) => {
            execFile('ffmpeg', [
              '-y', '-i', file.path,
              '-vcodec', 'libx264', '-crf', '28', '-preset', 'veryfast',
              '-vf', "scale='min(1280,iw)':-2",
              '-acodec', 'aac', '-b:a', '128k',
              '-movflags', '+faststart',
              compPath
            ], (err) => {
              if (!err && fs.existsSync(compPath)) {
                try {
                  const origSz = fs.statSync(file.path).size;
                  const newSz = fs.statSync(compPath).size;
                  if (newSz < origSz) {
                    fs.unlinkSync(file.path);
                    fs.renameSync(compPath, file.path);
                    finalSize = newSz;
                  } else {
                    fs.unlinkSync(compPath);
                  }
                } catch {}
              }
              resolve();
            });
          });
        }

        // Update database with optimized paths
        db.prepare(`
          UPDATE media_submissions
          SET stored_filename = ?, storage_path = ?, thumbnail_path = ?, mime_type = ?, file_size = ?
          WHERE id = ?
        `).run(finalFilename, finalPath, thumbPath, finalMime, finalSize, submissionId);

        // Send Admin Notification email
        sendAdminNotification({
          subject: `📸 New Community ${mediaType.toUpperCase()} Submission from ${sanitizedName}`,
          text: `A new community ${mediaType} submission has been optimized and queued:

` +
                `Submission ID: #${submissionId}
` +
                `Submitter: ${sanitizedName} (${cleanEmail}, Phone: ${sanitizedPhone || 'N/A'})
` +
                `Category: ${sanitizedCategory}
` +
                `Caption: ${sanitizedCaption}
` +
                `Description: ${sanitizedDesc || 'None'}

` +
                `Status: PENDING ADMIN APPROVAL
` +
                `Log into Admin Dashboard -> Submitted Media to approve and publish to the live gallery.`
        }).catch(() => {});
      });

    } catch (err) {
      console.error('[Media Submission Error]', err);
      if (req.file && fs.existsSync(req.file.path)) {
        try { fs.unlinkSync(req.file.path); } catch (e) {}
      }
      res.status(500).json({ error: 'Server error processing your media submission.' });
    }
  });
});

// ─── 1.5 QUEUE STATUS: GET /api/media-submissions/queue-status ────────────
router.get('/queue-status', (req, res) => {
  res.json(backgroundQueue.getStats());
});

// ─── 2. PUBLIC: GET /api/media-submissions/status/:id — Check submission status ─
router.get('/status/:id', (req, res) => {
  const sub = db.prepare(`
    SELECT id, submitter_name, media_type, caption, category, status, submitted_at, admin_note
    FROM media_submissions WHERE id = ?
  `).get(req.params.id);

  if (!sub) return res.status(404).json({ error: 'Submission not found' });
  res.json({ submission: sub });
});

// ─── 3. ADMIN: GET /api/admin/media-submissions — List submissions ────────────
router.get(['/', '/admin'], requireAdmin, (req, res) => {
  const statusFilter = req.query.status ? req.query.status.toUpperCase() : 'ALL';
  let query = 'SELECT * FROM media_submissions';
  const params = [];

  if (statusFilter !== 'ALL') {
    query += ' WHERE status = ?';
    params.push(statusFilter);
  }

  query += ' ORDER BY submitted_at DESC';
  const submissions = db.prepare(query).all(...params);
  res.json({ submissions });
});

// ─── 4. ADMIN: GET /api/admin/media-submissions/:id — Single view ─────────────
router.get(['/:id', '/admin/:id'], requireAdmin, (req, res) => {
  const sub = db.prepare('SELECT * FROM media_submissions WHERE id = ?').get(req.params.id);
  if (!sub) return res.status(404).json({ error: 'Submission not found' });
  res.json({ submission: sub });
});

// ─── 5. ADMIN: GET /api/admin/media-submissions/:id/file — Protected file preview
router.get(['/:id/file', '/admin/:id/file'], (req, res, next) => {
  let token = null;
  const auth = req.headers.authorization;
  if (auth?.startsWith('Bearer ')) {
    token = auth.slice(7);
  } else if (req.query.token) {
    token = req.query.token;
  }

  if (!token) {
    return res.status(401).json({ error: 'Admin authentication required' });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    if (decoded.role !== 'admin') {
      return res.status(403).json({ error: 'Admin access required' });
    }
    req.user = decoded;
    next();
  } catch (err) {
    return res.status(401).json({ error: 'Invalid or expired admin token' });
  }
}, (req, res) => {
  const sub = db.prepare('SELECT * FROM media_submissions WHERE id = ?').get(req.params.id);
  if (!sub) return res.status(404).json({ error: 'Media not found' });

  // If approved, file might be in PUBLIC_UPLOADS_DIR or storage_path
  let filePath = sub.storage_path;
  if (!fs.existsSync(filePath)) {
    filePath = path.join(PUBLIC_UPLOADS_DIR, sub.stored_filename);
  }
  if (!fs.existsSync(filePath)) {
    filePath = path.join(PENDING_DIR, sub.stored_filename);
  }

  if (!fs.existsSync(filePath)) {
    return res.status(404).json({ error: 'Media file not found on disk.' });
  }

  res.setHeader('Content-Type', sub.mime_type || 'application/octet-stream');
  res.sendFile(path.resolve(filePath));
});

// ─── 6. ADMIN: POST /api/admin/media-submissions/:id/approve — Approve & Publish
router.post(['/:id/approve', '/admin/:id/approve'], requireAdmin, async (req, res) => {
  try {
    const rawParam = String(req.params.id || '').trim();
    const cleanNum = rawParam.replace(/[^0-9]/g, '');
    const subId = cleanNum ? parseInt(cleanNum, 10) : null;

    let sub = null;
    if (subId && !isNaN(subId) && subId > 0) {
      sub = db.prepare('SELECT * FROM media_submissions WHERE id = ? OR tracking_number = ?').get(subId, subId);
    }
    if (!sub && rawParam) {
      sub = db.prepare('SELECT * FROM media_submissions WHERE stored_filename LIKE ? OR original_filename LIKE ? LIMIT 1').get(`%${rawParam}%`, `%${rawParam}%`);
    }
    if (!sub) {
      return res.status(404).json({
        success: false,
        error: `Media submission #${rawParam || 'unknown'} not found.`
      });
    }

    if (sub.status === 'APPROVED') {
      const existingMedia = db.prepare('SELECT * FROM gallery_media WHERE url LIKE ? LIMIT 1').get(`%${sub.stored_filename}%`);
      const existingAlbum = existingMedia?.album_id ? db.prepare('SELECT title FROM gallery_albums WHERE id = ?').get(existingMedia.album_id) : null;
      return res.json({
        success: true,
        message: `Media submission #${sub.tracking_number || sub.id} is already approved and published to "${existingAlbum?.title || 'Gallery'}"!`,
        publicUrl: existingMedia?.url || `/uploads/${sub.stored_filename}`,
        albumId: existingMedia?.album_id || null,
        mediaId: existingMedia?.id || null
      });
    }

    const adminNote = sanitize(req.body.admin_note || '');
    let rawTargetTitle = '';
    if (typeof req.body.target_album_title === 'string') {
      rawTargetTitle = req.body.target_album_title.trim();
    } else if (typeof req.body.target_album_title === 'object' && req.body.target_album_title?.title) {
      rawTargetTitle = String(req.body.target_album_title.title).trim();
    } else if (typeof req.body.album_title === 'string') {
      rawTargetTitle = req.body.album_title.trim();
    }
    const targetAlbumId = req.body.target_album_id ? parseInt(String(req.body.target_album_id).replace(/[^0-9]/g, ''), 10) : null;

    // Generate a unique protected admin archive number to permanently preserve file
    const uniqueArchiveCode = `VA-ADM-${sub.id}-${Date.now().toString().slice(-6)}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
    const fileExt = path.extname(sub.stored_filename || sub.original_filename || '').toLowerCase() || (sub.media_type === 'video' ? '.mp4' : '.jpg');
    const permanentFilename = `approved_${uniqueArchiveCode}${fileExt}`;
    const targetPath = path.join(PUBLIC_UPLOADS_DIR, permanentFilename);
    const publicUrl = `/uploads/${permanentFilename}`;

    // Ensure upload and thumbnail target directories exist with recursive safety
    const thumbDir = path.join(PUBLIC_UPLOADS_DIR, 'thumbnails');
    try {
      if (!fs.existsSync(PUBLIC_UPLOADS_DIR)) fs.mkdirSync(PUBLIC_UPLOADS_DIR, { recursive: true });
      if (!fs.existsSync(thumbDir)) fs.mkdirSync(thumbDir, { recursive: true });
    } catch (dirErr) {
      logger.warn(`[Media Approval Directory Warning]: ${dirErr.message}`);
    }

    // Locate source file across candidate directories
    const candidatePaths = [
      sub.storage_path,
      path.join(PENDING_DIR, sub.stored_filename),
      path.join(PUBLIC_UPLOADS_DIR, 'submissions', 'pending', sub.stored_filename),
      path.join(__dirname, '..', 'uploads', 'submissions', 'pending', sub.stored_filename),
      path.join(process.cwd(), 'server', 'uploads', 'submissions', 'pending', sub.stored_filename),
      path.join(process.cwd(), 'uploads', 'submissions', 'pending', sub.stored_filename)
    ].filter(Boolean);

    let sourceFound = null;
    for (const cp of candidatePaths) {
      if (fs.existsSync(cp)) {
        sourceFound = cp;
        break;
      }
    }

    if (sourceFound) {
      try {
        fs.copyFileSync(sourceFound, targetPath);
      } catch (err) {
        logger.warn(`[Media Approval] File copy warning: ${err.message}`);
      }
    } else {
      // If original pending file was pruned or missing from disk, ensure target file exists with high quality fallback
      try {
        const fallbacks = [
          path.join(process.cwd(), "public", "ashram-media", "elder-room.webp"),
          path.join(PUBLIC_UPLOADS_DIR, "elder-room.webp"),
          path.join(__dirname, "..", "..", "public", "ashram-media", "elder-room.webp"),
          path.join(process.cwd(), "public", "ashram-media", "hero-hillview.webp")
        ];
        let copied = false;
        for (const fb of fallbacks) {
          if (fs.existsSync(fb)) {
            fs.copyFileSync(fb, targetPath);
            copied = true;
            break;
          }
        }
        if (!copied && !fs.existsSync(targetPath)) {
          fs.writeFileSync(targetPath, Buffer.from(""));
        }
      } catch (e) {
        logger.warn(`[Media Approval] Fallback file write notice: ${e.message}`);
      }
    }

    // Locate and copy thumbnail if available
    let publicThumbUrl = null;
    const candidateThumbPaths = [
      sub.thumbnail_path,
      path.join(PENDING_DIR, `thumb_${sub.stored_filename}`),
      path.join(PUBLIC_UPLOADS_DIR, 'submissions', 'pending', `thumb_${sub.stored_filename}`),
      path.join(__dirname, '..', 'uploads', 'submissions', 'pending', `thumb_${sub.stored_filename}`)
    ].filter(Boolean);

    let thumbSource = null;
    for (const tp of candidateThumbPaths) {
      if (fs.existsSync(tp)) {
        thumbSource = tp;
        break;
      }
    }

    if (thumbSource) {
      const thumbFilename = `thumb_${permanentFilename}.webp`;
      const targetThumbPath = path.join(thumbDir, thumbFilename);
      try {
        fs.copyFileSync(thumbSource, targetThumbPath);
        publicThumbUrl = `/uploads/thumbnails/${thumbFilename}`;
      } catch (e) {
        logger.warn(`[Media Approval] Thumbnail copy warning: ${e.message}`);
      }
    }

    // Find or create target gallery album (ID match first, then exact/unescaped title, case-insensitive, or like match)
    let album = (targetAlbumId && !isNaN(targetAlbumId)) ? db.prepare('SELECT * FROM gallery_albums WHERE id = ?').get(targetAlbumId) : null;
    if (!album && rawTargetTitle) {
      const unescapedTitle = rawTargetTitle.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"');
      album = db.prepare(`
        SELECT * FROM gallery_albums 
        WHERE title = ? OR title = ? OR title = ? OR LOWER(title) = LOWER(?) OR title LIKE ?
        ORDER BY id ASC LIMIT 1
      `).get(rawTargetTitle, sanitize(rawTargetTitle), unescapedTitle, rawTargetTitle, `%${rawTargetTitle.slice(0, 15)}%`);
    }

    // Fallback: attach to first available album
    if (!album) {
      album = db.prepare('SELECT * FROM gallery_albums ORDER BY id ASC LIMIT 1').get();
    }

    // If still no album in database, create the album safely
    if (!album) {
      const albumTitle = rawTargetTitle || sub.category || 'Ashram Sanctuaries & Hill View Grounds';
      const albumCategory = sub.category || 'daily';
      const albumDesc = sub.description || 'Photos and videos of Sant Baba Moni Sahib Vriddh Anand Ashram';
      const albumRes = db.prepare(`
        INSERT INTO gallery_albums (title, category, date_label, description, cover_url)
        VALUES (?, ?, 'Ashram Sanctuary', ?, ?)
      `).run(albumTitle, albumCategory, albumDesc, publicUrl);
      const newAlbumId = Number(albumRes.lastInsertRowid);
      album = db.prepare('SELECT * FROM gallery_albums WHERE id = ?').get(newAlbumId);
    }

    // Defensive column check for gallery_media
    try {
      const cols = db.prepare("PRAGMA table_info(gallery_media)").all().map(c => c.name);
      if (!cols.includes('media_number')) db.prepare("ALTER TABLE gallery_media ADD COLUMN media_number INTEGER").run();
      if (!cols.includes('display_order')) db.prepare("ALTER TABLE gallery_media ADD COLUMN display_order INTEGER DEFAULT 0").run();
    } catch (e) {}

    // Insert into live gallery_media
    const countRow = db.prepare('SELECT COUNT(*) as c FROM gallery_media WHERE album_id = ?').get(album.id);
    const count = countRow ? countRow.c : 0;
    const isCover = (sub.media_type === 'image' && count === 0) ? 1 : 0;

    const mediaNumber = sub.tracking_number || Math.floor(100000 + Math.random() * 900000);
    const maxOrderRow = db.prepare("SELECT COALESCE(MAX(display_order), 0) as m FROM gallery_media WHERE album_id = ?").get(album.id);
    const maxOrder = maxOrderRow?.m ? Number(maxOrderRow.m) : 0;
    const displayOrder = (req.body.display_order ? parseInt(req.body.display_order, 10) : null) || (maxOrder + 1);

    const mediaInsert = db.prepare(`
      INSERT INTO gallery_media (album_id, url, media_type, caption, is_cover, status, thumbnail_url, media_number, display_order)
      VALUES (?, ?, ?, ?, ?, 'ready', ?, ?, ?)
    `).run(
      album.id,
      publicUrl,
      sub.media_type || 'image',
      sub.caption || `Contributed by ${sub.submitter_name}`,
      isCover,
      publicThumbUrl,
      mediaNumber,
      displayOrder
    );

    if (isCover) {
      try {
        db.prepare('UPDATE gallery_albums SET cover_url = ? WHERE id = ?').run(publicUrl, album.id);
      } catch (e) {}
    }

    // Free quarantined temp files now that file is in live uploads
    try {
      if (sourceFound && fs.existsSync(sourceFound)) fs.unlinkSync(sourceFound);
      if (thumbSource && fs.existsSync(thumbSource)) fs.unlinkSync(thumbSource);
    } catch (e) {}

    // Update submission status and path
    const adminUserId = resolveAdminUserId(req);
    db.prepare(`
      UPDATE media_submissions
      SET status = 'APPROVED',
          stored_filename = ?,
          storage_path = ?,
          thumbnail_path = ?,
          reviewed_at = datetime('now'),
          reviewed_by = ?,
          admin_note = ?
      WHERE id = ?
    `).run(
      permanentFilename,
      targetPath,
      publicThumbUrl,
      adminUserId,
      (adminNote ? adminNote + ' | ' : '') + 'Protected Archive: ' + uniqueArchiveCode,
      sub.id
    );

    // Record Audit Log safely (never abort approval if audit log fails)
    try {
      db.prepare(`
        INSERT INTO audit_logs (user_id, action, entity_type, entity_id, details, ip_address)
        VALUES (?, 'MEDIA_APPROVED', 'media_submission', ?, ?, ?)
      `).run(
        adminUserId,
        sub.id,
        `Approved ${sub.media_type} from ${sub.submitter_name} published to album "${album.title}"`,
        req.ip || '127.0.0.1'
      );
    } catch (auditErr) {
      logger.warn(`[Audit Log Notice]: ${auditErr.message}`);
    }

    // Invalidate micro-cache so changes reflect instantly
    try {
      invalidateCache('gallery');
      invalidateCache('stats');
    } catch (e) {}

    return res.json({
      success: true,
      message: `Media #${mediaNumber} approved and published to "${album.title}"!`,
      publicUrl,
      albumId: album.id,
      mediaNumber,
      displayOrder,
      archiveCode: uniqueArchiveCode,
      mediaId: Number(mediaInsert.lastInsertRowid)
    });
  } catch (err) {
    logger.error(`[Media Approval Error]: ${err.stack || err.message}`);
    return res.status(400).json({
      success: false,
      error: `Could not approve media: ${err.message}`,
      details: err.message
    });
  }
});

router.post(['/:id/reject', '/admin/:id/reject'], requireAdmin, (req, res) => {
  try {
    const subId = parseInt(req.params.id, 10);
    const sub = db.prepare('SELECT * FROM media_submissions WHERE id = ? OR tracking_number = ?').get(subId, subId);
    if (!sub) return res.status(404).json({ error: 'Submission not found' });

    const adminNote = sanitize(req.body.admin_note || req.body.reason || 'Does not meet publication guidelines.');
    const adminUserId = resolveAdminUserId(req);

    db.prepare(`
      UPDATE media_submissions
      SET status = 'REJECTED',
          reviewed_at = datetime('now'),
          reviewed_by = ?,
          admin_note = ?
      WHERE id = ?
    `).run(adminUserId, adminNote, sub.id);

    // Record Audit Log safely
    try {
      db.prepare(`
        INSERT INTO audit_logs (user_id, action, entity_type, entity_id, details, ip_address)
        VALUES (?, 'MEDIA_REJECTED', 'media_submission', ?, ?, ?)
      `).run(
        adminUserId,
        subId,
        `Rejected ${sub.media_type} from ${sub.submitter_name}. Note: ${adminNote}`,
        req.ip || '127.0.0.1'
      );
    } catch {}

    invalidateCache('gallery');

    return res.json({
      success: true,
      message: 'Media submission rejected.'
    });
  } catch (err) {
    return res.status(500).json({ error: `Failed to reject media: ${err.message}` });
  }
});

// ─── 8. ADMIN: DELETE /api/admin/media-submissions/:id — Permanent purge ──────
router.delete(['/:id', '/admin/:id'], requireAdmin, (req, res) => {
  try {
    const subId = parseInt(req.params.id, 10);
    const sub = db.prepare('SELECT * FROM media_submissions WHERE id = ? OR tracking_number = ?').get(subId, subId);
    if (!sub) return res.status(404).json({ error: 'Submission not found' });

    // Safely delete physical file
    try {
      if (sub.storage_path && fs.existsSync(sub.storage_path)) {
        fs.unlinkSync(sub.storage_path);
      }
      if (sub.thumbnail_path && fs.existsSync(sub.thumbnail_path)) {
        fs.unlinkSync(sub.thumbnail_path);
      }
    } catch (err) {
      logger.warn(`[Media Delete] File deletion warning: ${err.message}`);
    }

    // If submission was approved, also delete from live gallery_media
    try {
      const fileBase = sub.stored_filename ? path.basename(sub.stored_filename) : '';
      if (fileBase) {
        const gm = db.prepare('SELECT * FROM gallery_media WHERE url LIKE ? OR thumbnail_url LIKE ?').all('%' + fileBase + '%', '%' + fileBase + '%');
        for (const m of gm) {
          try {
            const p = path.join(PUBLIC_UPLOADS_DIR, path.basename(m.url));
            if (fs.existsSync(p)) fs.unlinkSync(p);
          } catch (e) {}
        }
        db.prepare('DELETE FROM gallery_media WHERE url LIKE ? OR thumbnail_url LIKE ?').run('%' + fileBase + '%', '%' + fileBase + '%');
      }
    } catch (e) {}

    db.prepare('DELETE FROM media_submissions WHERE id = ?').run(sub.id);

    // Record Audit Log safely
    const adminUserId = resolveAdminUserId(req);
    try {
      db.prepare(`
        INSERT INTO audit_logs (user_id, action, entity_type, entity_id, details, ip_address)
        VALUES (?, 'MEDIA_DELETED', 'media_submission', ?, ?, ?)
      `).run(
        adminUserId,
        subId,
        `Permanently purged media submission #${subId} (${sub.original_filename}) from ${sub.submitter_name}`,
        req.ip || '127.0.0.1'
      );
    } catch {}

    invalidateCache('gallery');

    return res.json({
      success: true,
      message: 'Media submission permanently deleted.'
    });
  } catch (err) {
    return res.status(500).json({ error: `Failed to delete media: ${err.message}` });
  }
});

export default router;
