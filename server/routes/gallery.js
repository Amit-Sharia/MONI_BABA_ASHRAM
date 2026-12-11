import backgroundQueue from '../services/backgroundQueue.js';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';
import jwt from 'jsonwebtoken';
import db from '../db.js';
import { sendAdminNotification } from '../services/emailService.js';
import { requireAuth, requireAdmin } from '../middleware/auth.js';
import { rawUpload, processImage, checkUploadQuota } from '../middleware/upload.js';
import { addVideoJob } from '../queues/videoQueue.js';
import { logger } from '../utils/logger.js';
import { storage } from '../services/storageService.js';
import { invalidateCache } from '../middleware/cache.js';

const router = express.Router();


// ─── GET /api/gallery — public: all albums with media ─────────────────────────
router.get('/', (req, res) => {
  const hasAuth = Boolean(req.headers.authorization);
  const isBypass = Boolean(req.query._t || req.query.bypass);
  if (hasAuth || isBypass) {
    res.set('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0');
    res.set('Pragma', 'no-cache');
  } else {
    res.set('Cache-Control', 'public, max-age=15, stale-while-revalidate=60');
  }
  const query = `
    SELECT 
      a.*,
      COALESCE(
        (
          SELECT json_group_array(
            json_object(
              'id', m.id,
              'url', m.url,
              'media_type', m.media_type,
              'caption', m.caption,
              'is_cover', m.is_cover,
              'status', m.status,
              'media_number', COALESCE(m.media_number, m.id + 100000),
              'display_order', COALESCE(m.display_order, 0),
              'thumbnail_url', m.thumbnail_url,
              'created_at', m.created_at
            )
          ) 
          FROM gallery_media m 
          WHERE m.album_id = a.id
        ),
        '[]'
      ) as media_json
    FROM gallery_albums a
    ORDER BY a.created_at DESC
  `;
  
  const albums = db.prepare(query).all();
  
  const result = albums.map(album => {
    let media = [];
    try {
      media = JSON.parse(album.media_json);
      media.sort((a, b) => {
        if (a.is_cover !== b.is_cover) return b.is_cover - a.is_cover;
        const ordA = a.display_order || 999999;
        const ordB = b.display_order || 999999;
        if (ordA !== ordB) return ordA - ordB;
        return new Date(b.created_at) - new Date(a.created_at);
      });
    } catch (e) {
      logger.warn(`[Gallery] Failed to parse media_json for album ${album.id}: ${e.message}`);
    }
    
    // Remove the raw json string from final output
    const { media_json, ...rest } = album;
    return { ...rest, media };
  });

  let deletedAlbums = [];
  try {
    deletedAlbums = db.prepare("SELECT title, raw_id FROM deleted_albums").all();
  } catch {}
  res.json({ albums: result, deleted_albums: deletedAlbums });
});

// ─── POST /api/gallery/album — admin: create new album ────────────────────────
router.post('/album', requireAdmin, (req, res) => {
  const { title, category, date_label, description } = req.body;
  if (!title) return res.status(400).json({ error: 'Title required' });
  try {
    db.prepare("DELETE FROM deleted_albums WHERE LOWER(title) = LOWER(?)").run(title.trim());
  } catch {}
  const result = db.prepare(`
    INSERT INTO gallery_albums (title, category, date_label, description) VALUES (?, ?, ?, ?)
  `).run(title, category || "events", date_label || "", description || "");
  const album = db.prepare('SELECT * FROM gallery_albums WHERE id = ?').get(result.lastInsertRowid);
  invalidateCache('gallery');
  res.status(201).json({ album });
});

// Helper to resolve or auto-create album by numeric ID or title
function findOrCreateAlbum(idParam, body = {}, query = {}) {
  const coreMap = {
    'core-1': 'Ashram Sanctuaries & Hill View Grounds',
    'core-2': 'Elder Care & Daily Living',
    'core-3': 'Spiritual Serenity & Meditation',
    'core-4': 'Recreation & Community Bonding',
    'core-5': 'Historic Milestone: Ghazal Bahaar',
    '1': 'Ashram Sanctuaries & Hill View Grounds',
    '2': 'Elder Care & Daily Living',
    '3': 'Spiritual Serenity & Meditation',
    '4': 'Recreation & Community Bonding',
    '5': 'Historic Milestone: Ghazal Bahaar'
  };
  const rawIdStr = String(idParam || '').trim();
  if (coreMap[rawIdStr]) {
    const targetTitle = coreMap[rawIdStr];
    let matched = db.prepare('SELECT * FROM gallery_albums WHERE title = ? OR LOWER(title) = LOWER(?)').get(targetTitle, targetTitle);
    if (!matched) {
      const res = db.prepare('INSERT INTO gallery_albums (title, category, date_label, description) VALUES (?, "campuses", "Sanctuary Grounds", "Picturesque surroundings and ashram facilities.")').run(targetTitle);
      matched = db.prepare('SELECT * FROM gallery_albums WHERE id = ?').get(Number(res.lastInsertRowid));
    }
    return matched;
  }
  let albumId = parseInt(idParam, 10);
  let album = (!isNaN(albumId) && albumId > 0) ? db.prepare("SELECT * FROM gallery_albums WHERE id = ?").get(albumId) : null;
  
  if (!album) {
    const rawTitle = (body.album_title || body.title || query.title || query.album_title || '').trim();
    if (rawTitle) {
      album = db.prepare("SELECT * FROM gallery_albums WHERE title = ? OR LOWER(title) = LOWER(?)").get(rawTitle, rawTitle);
      if (!album) {
        const res = db.prepare(`
          INSERT INTO gallery_albums (title, category, date_label, description)
          VALUES (?, ?, ?, ?)
        `).run(rawTitle, body.category || "Ashram Life", body.date || "", body.description || "");
        album = db.prepare("SELECT * FROM gallery_albums WHERE id = ?").get(Number(res.lastInsertRowid));
      }
    }
  }

  // Handle mock ID mapping fallback (e.g. 1 -> Campuses, 2 -> Elder Care, etc.)
  if (!album && !isNaN(albumId)) {
    const mockTitles = {
      1: 'Ashram Sanctuaries & Hill View Grounds',
      2: 'Elder Care & Daily Living',
      3: 'Spiritual Serenity & Meditation',
      4: 'Recreation & Community Bonding',
      5: 'Historic Milestone: Ghazal Bahaar'
    };
    if (mockTitles[albumId]) {
      album = db.prepare("SELECT * FROM gallery_albums WHERE title = ? OR LOWER(title) = LOWER(?)").get(mockTitles[albumId], mockTitles[albumId]);
    }
  }

  // Defensive fallback: attach to first available album
  if (!album) {
    album = db.prepare("SELECT * FROM gallery_albums ORDER BY id ASC LIMIT 1").get();
  }

  // If table was completely empty, create default album
  if (!album) {
    const res = db.prepare(`
      INSERT INTO gallery_albums (title, category, date_label, description)
      VALUES ('Elder Care & Daily Living', 'health', 'Sanctuary Facilities', 'Clean living rooms, assisted accommodations, and caring support.')
    `).run();
    album = db.prepare("SELECT * FROM gallery_albums WHERE id = ?").get(Number(res.lastInsertRowid));
  }

  return album;
}

// ─── POST /api/gallery/album/:id/upload — admin: upload media to album ────────
router.post('/album/:id/upload', requireAdmin, checkUploadQuota, rawUpload.single('file'), processImage, async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: 'No file or unsupported type' });
    const album = findOrCreateAlbum(req.params.id, req.body, req.query);
    if (!album) return res.status(404).json({ error: 'Album not found' });
    const albumId = album.id;

    const ext = path.extname(req.file.originalname).toLowerCase();
    const isVideo = ['.mp4', '.webm', '.mov', '.avi', '.mkv', '.ogv', '.3gp', '.m4v'].includes(ext);
    const mediaType = isVideo ? 'video' : 'image';
    // Use URL path set by processImage middleware (accounts for subdirectory structure)
    const url = req.file.urlPath || `/uploads/${req.file.filename}`;
    const caption = req.body.caption || req.file.originalname;

    if (isVideo) {
      const isCover = 0;
      
      const result = db.prepare(`
        INSERT INTO gallery_media (album_id, url, media_type, caption, is_cover, status, media_number, display_order)
        VALUES (?, ?, ?, ?, ?, 'processing', ?, ?)
      `).run(albumId, url, 'video', caption, isCover, Math.floor(100000 + Math.random() * 900000), (db.prepare("SELECT COALESCE(MAX(display_order), 0) as m FROM gallery_media WHERE album_id = ?").get(albumId).m + 1));

      const mediaId = result.lastInsertRowid;
      
      // Dispatch background video transcoding job (may return null if Redis unavailable)
      let jobId = null;
      try {
        const job = await addVideoJob({
          mediaId,
          isRequest: false,
          rawPath: req.file.path,
          originalName: req.file.originalname,
          caption,
          albumId
        });
        jobId = job?.id || null;
      } catch (jobErr) {
        console.error('Video queue dispatch failed (non-critical):', jobErr.message);
        // Video is already saved to disk and DB — just can't transcode in background
      }

      const media = db.prepare('SELECT * FROM gallery_media WHERE id = ?').get(mediaId);
      invalidateCache('gallery');
      return res.status(202).json({
        success: true,
        message: jobId
          ? 'Video upload received. Transcoding started in the background.'
          : 'Video uploaded successfully. Background transcoding is unavailable — the video will play as-is.',
        jobId,
        media
      });
    }

    // Process image
    const existingCount = db.prepare('SELECT COUNT(*) as c FROM gallery_media WHERE album_id = ?').get(albumId).c;
    const isCover = (existingCount === 0) ? 1 : 0;
    // thumbnailUrlPath is set by processImage middleware
    const thumbnailUrl = req.file.thumbnailUrlPath || null;

    const randMediaNum = Math.floor(100000 + Math.random() * 900000);
    const maxOrder = db.prepare("SELECT COALESCE(MAX(display_order), 0) as m FROM gallery_media WHERE album_id = ?").get(albumId).m;
    const dispOrder = req.body.display_order ? parseInt(req.body.display_order, 10) : (maxOrder + 1);

    const result = db.prepare(`
      INSERT INTO gallery_media (album_id, url, media_type, caption, is_cover, status, thumbnail_url, media_number, display_order)
      VALUES (?, ?, ?, ?, ?, 'ready', ?, ?, ?)
    `).run(albumId, url, 'image', caption, isCover, thumbnailUrl, randMediaNum, dispOrder);

    if (isCover) {
      db.prepare('UPDATE gallery_albums SET cover_url = ? WHERE id = ?').run(url, albumId);
    }

    const media = db.prepare('SELECT * FROM gallery_media WHERE id = ?').get(result.lastInsertRowid);
    invalidateCache('gallery');
    res.status(201).json({ success: true, media, albumId: album.id });
  } catch (error) {
    // Best-effort cleanup of any raw temp file left behind
    if (req.file?.path) {
      try { if (fs.existsSync(req.file.path)) fs.unlinkSync(req.file.path); } catch { /* ignore */ }
    }
    logger.error(`[Gallery] Upload error: ${error.message}`);
    res.status(500).json({ error: 'Server error processing file upload.' });
  }
});

// ─── POST /api/gallery/album/:id/url — admin: upload media by url ────────────
router.post('/album/:id/url', requireAdmin, (req, res) => {
  const album = findOrCreateAlbum(req.params.id, req.body, req.query);
  if (!album) return res.status(404).json({ error: 'Album not found' });
  const albumId = album.id;

  const { url, caption, media_type } = req.body;
  if (!url || !media_type) return res.status(400).json({ error: 'URL and media_type required' });

  const existingCount = db.prepare('SELECT COUNT(*) as c FROM gallery_media WHERE album_id = ?').get(albumId).c;
  const isCover = (media_type === 'image' && existingCount === 0) ? 1 : 0;

  // YouTube links: ready immediately, poster thumbnail from YouTube — zero transcoding load
  const ytMatch = url.match(/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([A-Za-z0-9_-]{6,})/);
  const isYouTube = media_type === 'video' && !!ytMatch;
  const thumbnailUrl = isYouTube ? `https://i.ytimg.com/vi/${ytMatch[1]}/hqdefault.jpg` : null;
  const status = 'ready'; // URL-sourced videos play directly (YouTube embeds / direct mp4) — no transcode needed

  const randMediaNum = Math.floor(100000 + Math.random() * 900000);
  const maxOrder = db.prepare("SELECT COALESCE(MAX(display_order), 0) as m FROM gallery_media WHERE album_id = ?").get(albumId).m;
  const dispOrder = req.body.display_order ? parseInt(req.body.display_order, 10) : (maxOrder + 1);

  const result = db.prepare(`
    INSERT INTO gallery_media (album_id, url, media_type, caption, is_cover, status, thumbnail_url, media_number, display_order)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(albumId, url, media_type, caption || '', isCover, status, thumbnailUrl, randMediaNum, dispOrder);

  if (isCover) {
    db.prepare('UPDATE gallery_albums SET cover_url = ? WHERE id = ?').run(url, albumId);
  }

  const media = db.prepare('SELECT * FROM gallery_media WHERE id = ?').get(result.lastInsertRowid);
  invalidateCache('gallery');
  res.status(201).json({ success: true, media, albumId: album.id });
});

// ─── PATCH /api/gallery/media/:id/set-cover — admin: set as album cover ───────
// ─── ALL /api/gallery/media/:id/position — admin: set custom display position (PATCH/POST/PUT) ──
router.all(['/media/:id/position', '/media/:id/order', '/:id/position', '/:id/order', '/position/:id'], requireAdmin, (req, res) => {
  try {
    const rawId = String(req.params.id || '').replace(/[^0-9]/g, '');
    const numId = parseInt(rawId, 10);
    if (isNaN(numId)) {
      return res.status(400).json({ success: false, error: 'Invalid media ID.' });
    }

    const media = db.prepare('SELECT * FROM gallery_media WHERE id = ? OR media_number = ?').get(numId, numId);
    if (!media) {
      return res.status(404).json({ success: false, error: 'Media item not found in gallery.' });
    }

    const rawPos = req.body?.display_order !== undefined ? req.body.display_order : (req.body?.position !== undefined ? req.body.position : req.query?.position);
    const newOrder = parseInt(String(rawPos).replace(/[^0-9]/g, ''), 10);
    if (isNaN(newOrder) || newOrder < 1) {
      return res.status(400).json({ success: false, error: 'Position must be a positive integer (e.g. 1, 2, 3).' });
    }

    db.prepare('UPDATE gallery_media SET display_order = ? WHERE id = ?').run(newOrder, media.id);
    invalidateCache('gallery');
    const updated = db.prepare('SELECT * FROM gallery_media WHERE id = ?').get(media.id);
    return res.json({
      success: true,
      message: `Position updated to #${newOrder}`,
      media: updated
    });
  } catch (err) {
    return res.status(400).json({ success: false, error: err.message });
  }
});

router.patch('/media/:id/set-cover', requireAdmin, (req, res) => {
  const media = db.prepare('SELECT * FROM gallery_media WHERE id = ?').get(req.params.id);
  if (!media) return res.status(404).json({ error: 'Media not found' });

  // Unset all covers in album
  db.prepare('UPDATE gallery_media SET is_cover = 0 WHERE album_id = ?').run(media.album_id);
  // Set this as cover
  db.prepare('UPDATE gallery_media SET is_cover = 1 WHERE id = ?').run(media.id);
  db.prepare('UPDATE gallery_albums SET cover_url = ? WHERE id = ?').run(media.url, media.album_id);
  invalidateCache('gallery');
  res.json({ success: true });
});

// ─── DELETE /api/gallery/media/:id — admin: delete media ──────────────────────
router.delete(['/media/:id', '/:id/media', '/media/delete/:id'], requireAdmin, async (req, res) => {
  try {
    const rawId = String(req.params.id || '').trim();
    const targetUrl = req.query.url || req.body?.url || (rawId.includes('/') ? rawId : null);
    const numId = parseInt(rawId.replace(/[^0-9]/g, ''), 10);

    // 1. Find by numeric ID or media_number or URL or filename
    let media = null;
    if (!isNaN(numId) && numId > 0) {
      media = db.prepare('SELECT * FROM gallery_media WHERE id = ? OR media_number = ?').get(numId, numId);
    }
    if (!media && targetUrl) {
      const baseName = path.basename(targetUrl);
      media = db.prepare('SELECT * FROM gallery_media WHERE url = ? OR url LIKE ? OR thumbnail_url = ? OR thumbnail_url LIKE ?').get(targetUrl, '%' + baseName + '%', targetUrl, '%' + baseName + '%');
    }
    if (!media && rawId) {
      media = db.prepare('SELECT * FROM gallery_media WHERE url LIKE ? OR caption = ?').get('%' + rawId + '%', rawId);
    }

    if (media) {
      // Delete all file variants via storage abstraction (local or cloud)
      try {
        if (media.url?.includes('/videos/')) {
          await storage.deleteDir(media.url);
        } else {
          const filesToDelete = [media.url, media.thumbnail_url].filter(Boolean);
          for (const fileUrl of filesToDelete) {
            await storage.delete(fileUrl);
          }
        }
      } catch (err) {
        logger.error('[Gallery] Failed to delete storage object: ' + err.message);
      }

      db.prepare('DELETE FROM gallery_media WHERE id = ?').run(media.id);

      // Also clean from media_submissions if matching
      try {
        const fileBase = path.basename(media.url || '');
        if (fileBase) {
          db.prepare('DELETE FROM media_submissions WHERE stored_filename = ? OR stored_filename LIKE ?').run(fileBase, '%' + fileBase + '%');
        }
      } catch (auditErr) {}

      // If deleted media was an album cover, select next available media as cover
      if (media.is_cover && media.album_id) {
        const nextMedia = db.prepare('SELECT url FROM gallery_media WHERE album_id = ? ORDER BY id ASC LIMIT 1').get(media.album_id);
        db.prepare('UPDATE gallery_albums SET cover_url = ? WHERE id = ?').run(nextMedia?.url || null, media.album_id);
      }

      const adminUserId = req.user?.id ? parseInt(req.user.id, 10) : null;
      try {
        db.prepare("INSERT INTO audit_logs (user_id, action, entity_type, entity_id, details, ip_address) VALUES (?, ?, ?, ?, ?, ?)").run(adminUserId, 'delete', 'gallery_media', media.id, 'Deleted media item #' + media.id, req.ip || '127.0.0.1');
      } catch (auditErr) {
        logger.warn('[Audit Log Notice]: ' + auditErr.message);
      }

      invalidateCache('gallery');
      return res.json({ success: true, message: 'Media item permanently deleted from database and disk.', id: media.id });
    }

    // Fallback: Check media_submissions
    if (!isNaN(numId) && numId > 0) {
      const sub = db.prepare('SELECT * FROM media_submissions WHERE id = ? OR tracking_number = ?').get(numId, numId);
      if (sub) {
        try { if (sub.storage_path && fs.existsSync(sub.storage_path)) fs.unlinkSync(sub.storage_path); } catch {}
        try { if (sub.thumbnail_path && fs.existsSync(sub.thumbnail_path)) fs.unlinkSync(sub.thumbnail_path); } catch {}
        db.prepare('DELETE FROM media_submissions WHERE id = ?').run(sub.id);
        invalidateCache('gallery');
        return res.json({ success: true, message: 'Submission deleted permanently.', id: sub.id });
      }
    }

    if (targetUrl) {
      try {
        await storage.delete(targetUrl);
      } catch {}
    }
    invalidateCache('gallery');
    return res.json({ success: true, message: 'Media removed', id: rawId });
  } catch (err) {
    logger.error('[Gallery Delete Error]: ' + (err.stack || err.message));
    return res.status(500).json({ error: 'Failed to delete media: ' + err.message });
  }
});

// ─── DELETE /api/gallery/album/:id — admin: delete entire album ───────────────
router.delete('/album/:id', requireAdmin, async (req, res) => {
  try {
    const rawId = String(req.params.id || '').trim();
    const numId = parseInt(rawId.replace(/[^0-9]/g, ''), 10);
    const coreMap = {
      'core-1': 'Ashram Sanctuaries & Hill View Grounds',
      'core-2': 'Elder Care & Daily Living',
      'core-3': 'Spiritual Serenity & Meditation',
      'core-4': 'Recreation & Community Bonding',
      'core-5': 'Historic Milestone: Ghazal Bahaar'
    };
    const mappedTitle = coreMap[rawId];

    let album = null;
    if (!isNaN(numId) && numId > 0) {
      album = db.prepare('SELECT * FROM gallery_albums WHERE id = ?').get(numId);
    }
    if (!album && mappedTitle) {
      album = db.prepare('SELECT * FROM gallery_albums WHERE title = ? OR LOWER(title) = LOWER(?)').get(mappedTitle, mappedTitle);
    }
    if (!album && rawId) {
      album = db.prepare('SELECT * FROM gallery_albums WHERE title = ? OR LOWER(title) = LOWER(?)').get(rawId, rawId);
    }

    if (album) {
      const mediaList = db.prepare('SELECT * FROM gallery_media WHERE album_id = ?').all(album.id);
      for (const m of mediaList) {
        try {
          if (m.url?.includes('/videos/')) {
            await storage.deleteDir(m.url);
          } else {
            const filesToDelete = [m.url, m.thumbnail_url].filter(Boolean);
            for (const fileUrl of filesToDelete) {
              await storage.delete(fileUrl);
            }
          }
        } catch (err) {
          logger.error('[Gallery] Failed to delete storage object: ' + err.message);
        }
      }

      db.prepare('DELETE FROM gallery_media WHERE album_id = ?').run(album.id);
      db.prepare('DELETE FROM gallery_albums WHERE id = ?').run(album.id);

      db.prepare("INSERT INTO audit_logs (user_id, action, entity_type, entity_id, details, ip_address) VALUES (?, ?, ?, ?, ?, ?)").run(req.user.id, 'delete', 'gallery_album', album.id, 'Deleted album ' + album.title + ' and all its media', req.ip);
    }

    try {
      db.prepare(`
        CREATE TABLE IF NOT EXISTS deleted_albums (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          title TEXT UNIQUE,
          raw_id TEXT,
          deleted_at TEXT DEFAULT (datetime("now"))
        )
      `).run();
      const titleToBlock = album?.title || mappedTitle || rawId;
      if (titleToBlock) {
        db.prepare("INSERT OR IGNORE INTO deleted_albums (title, raw_id) VALUES (?, ?)").run(titleToBlock, rawId);
      }
    } catch (e) {
      logger.warn("[Gallery] Failed to record deleted album: " + e.message);
    }

    invalidateCache("gallery");
    res.json({ success: true, message: "Album deleted successfully" });
  } catch (err) {
    logger.error('[Album Delete Error]: ' + err.message);
    res.status(500).json({ error: 'Failed to delete album: ' + err.message });
  }
});

// ─── POST /api/gallery/upload-request — logged-in user: upload raw photo/video request ──
router.post('/upload-request', requireAuth, checkUploadQuota, rawUpload.single('file'), processImage, async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'Raw photo or video file is required. Image links are not allowed.' });
    }

    const ext = path.extname(req.file.originalname).toLowerCase();
    const isVideo = ['.mp4', '.webm', '.mov', '.avi', '.mkv', '.ogv', '.3gp', '.m4v'].includes(ext);
    const mediaType = isVideo ? 'video' : 'image';
    const { album_title, caption } = req.body;
    const senderName = req.user.name || 'Logged-in User';
    const senderEmail = req.user.email || '';
    const albumTitle = album_title || 'Ashram Event';
    const finalUrl = `/uploads/${req.file.filename}`;

    if (isVideo) {
      const result = db.prepare(`
        INSERT INTO media_requests (user_id, sender_name, sender_email, url, media_type, album_title, caption, status)
        VALUES (?, ?, ?, ?, 'video', ?, ?, 'processing')
      `).run(req.user.id, senderName, senderEmail, finalUrl, albumTitle, caption || '');

      const mediaId = result.lastInsertRowid;

      // Dispatch background video transcoding job (may return null if Redis unavailable)
      let jobId = null;
      try {
        const job = await addVideoJob({
          mediaId,
          isRequest: true,
          rawPath: req.file.path,
          originalName: req.file.originalname,
          caption,
          albumTitle
        });
        jobId = job?.id || null;
      } catch (jobErr) {
        console.error('Video queue dispatch failed (non-critical):', jobErr.message);
      }

      const requestRecord = db.prepare('SELECT * FROM media_requests WHERE id = ?').get(mediaId);

      return res.status(202).json({
        success: true,
        message: jobId
          ? 'Raw video upload received. Processing queue job dispatched.'
          : 'Video uploaded. Background processing unavailable — video saved as-is for admin review.',
        jobId,
        request: requestRecord
      });
    }

    // Processed image: insert as pending
    const result = db.prepare(`
      INSERT INTO media_requests (user_id, sender_name, sender_email, url, media_type, album_title, caption, status)
      VALUES (?, ?, ?, ?, 'image', ?, ?, 'pending')
    `).run(req.user.id, senderName, senderEmail, finalUrl, albumTitle, caption || '');

    const requestRecord = db.prepare('SELECT * FROM media_requests WHERE id = ?').get(result.lastInsertRowid);

    // Send admin email notification asynchronously
    sendAdminNotification({
      subject: `New ${mediaType.toUpperCase()} Upload Request from ${senderName}`,
      text: `User ${senderName} (${senderEmail}) uploaded a new ${mediaType} request for album "${albumTitle}".\nCaption: ${caption || 'N/A'}\nURL: ${finalUrl}`,
    }).catch(err => logger.warn(`[Gallery] Admin notification email failed: ${err.message}`));

    res.status(201).json({
      success: true,
      message: 'Raw media uploaded, auto-scaled for high visual quality, and sent to Admin for review.',
      request: requestRecord
    });
  } catch (error) {
    console.error('Upload request error:', error);
    res.status(500).json({ error: 'Server error processing raw media upload.' });
  }
});

// ─── GET /api/gallery/requests — admin: get all media requests ─────────────────
router.get('/requests', requireAdmin, (req, res) => {
  const requests = db.prepare('SELECT * FROM media_requests ORDER BY created_at DESC').all();
  res.json({ requests });
});

// ─── POST /api/gallery/requests/:id/approve — admin: approve request ────────────
router.post('/requests/:id/approve', requireAdmin, (req, res) => {
  try {
    const reqId = parseInt(req.params.id, 10);
    const mediaReq = db.prepare('SELECT * FROM media_requests WHERE id = ?').get(reqId);
    if (!mediaReq) return res.status(404).json({ error: 'Request not found' });

    // Find or create album
    let album = db.prepare('SELECT * FROM gallery_albums WHERE title = ?').get(mediaReq.album_title);
    if (!album) {
      const albumRes = db.prepare(`
        INSERT INTO gallery_albums (title, category, date_label, description, cover_url)
        VALUES (?, 'events', 'Community Shared', ?, ?)
      `).run(mediaReq.album_title || 'Ashram Event', mediaReq.caption || '', mediaReq.url);
      album = db.prepare('SELECT * FROM gallery_albums WHERE id = ?').get(Number(albumRes.lastInsertRowid));
    }

    if (!album) {
      album = db.prepare('SELECT * FROM gallery_albums ORDER BY id ASC LIMIT 1').get();
    }

    // Add media to gallery_media
    const countRow = db.prepare('SELECT COUNT(*) as c FROM gallery_media WHERE album_id = ?').get(album.id);
    const existingCount = countRow ? countRow.c : 0;
    const isCover = (mediaReq.media_type === 'image' && existingCount === 0) ? 1 : 0;

    // Defensive column check for gallery_media
    try {
      const cols = db.prepare("PRAGMA table_info(gallery_media)").all().map(c => c.name);
      if (!cols.includes('media_number')) db.prepare("ALTER TABLE gallery_media ADD COLUMN media_number INTEGER").run();
      if (!cols.includes('display_order')) db.prepare("ALTER TABLE gallery_media ADD COLUMN display_order INTEGER DEFAULT 0").run();
    } catch (e) {}

    const maxOrderRow = db.prepare("SELECT COALESCE(MAX(display_order), 0) as m FROM gallery_media WHERE album_id = ?").get(album.id);
    const maxOrder = maxOrderRow?.m ? Number(maxOrderRow.m) : 0;
    const mediaNumber = Math.floor(100000 + Math.random() * 900000);

    db.prepare(`
      INSERT INTO gallery_media (album_id, url, media_type, caption, is_cover, status, thumbnail_url, media_number, display_order)
      VALUES (?, ?, ?, ?, ?, 'ready', ?, ?, ?)
    `).run(album.id, mediaReq.url, mediaReq.media_type, mediaReq.caption || `Uploaded by ${mediaReq.sender_name}`, isCover, mediaReq.thumbnail_url || null, mediaNumber, maxOrder + 1);

    if (isCover) {
      db.prepare('UPDATE gallery_albums SET cover_url = ? WHERE id = ?').run(mediaReq.url, album.id);
    }

    db.prepare("UPDATE media_requests SET status = 'approved' WHERE id = ?").run(reqId);
    
    // Audit log
    try {
      db.prepare(`
        INSERT INTO audit_logs (user_id, action, entity_type, entity_id, details, ip_address) 
        VALUES (?, ?, ?, ?, ?, ?)
      `).run(req.user?.id || 1, 'approve', 'media_request', reqId, 'Approved user media request into live gallery', req.ip || '127.0.0.1');
    } catch {}

    invalidateCache('gallery');
    invalidateCache('stats');
    res.json({ success: true, message: 'Request approved and published to website gallery!' });
  } catch (err) {
    res.status(500).json({ error: err.message || 'Server error approving media request' });
  }
});

// ─── POST /api/gallery/requests/:id/reject — admin: reject request and delete disk file ──
router.post('/requests/:id/reject', requireAdmin, async (req, res) => {
  const reqId = parseInt(req.params.id);
  const mediaReq = db.prepare('SELECT * FROM media_requests WHERE id = ?').get(reqId);
  if (!mediaReq) return res.status(404).json({ error: 'Request not found' });

  // Delete physical file via storage abstraction (works for local + cloud)
  try {
    if (mediaReq.url?.includes('/videos/')) {
      await storage.deleteDir(mediaReq.url);
    } else {
      await storage.delete(mediaReq.url);
    }
  } catch (err) {
    logger.warn(`[Gallery] File cleanup error during rejection: ${err.message}`);
  }

  db.prepare("UPDATE media_requests SET status = 'rejected' WHERE id = ?").run(reqId);

  // Audit log
  db.prepare(`
    INSERT INTO audit_logs (user_id, action, entity_type, entity_id, details, ip_address) 
    VALUES (?, ?, ?, ?, ?, ?)
  `).run(req.user.id, 'reject', 'media_request', reqId, `Rejected media upload request from ${mediaReq.sender_name}`, req.ip);

  logger.info({ reqId, userId: req.user.id, sender: mediaReq.sender_name }, 'Media upload request rejected');

  invalidateCache("gallery");
  res.json({ success: true, message: "Media request rejected and file purged from disk." });
});

export default router;
