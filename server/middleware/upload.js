// Storage Quota Guard (default: 5120MB = 5GB)
const MAX_STORAGE_MB = parseInt(process.env.MAX_STORAGE_MB || '51200', 10); // 50GB default
const MAX_STORAGE_BYTES = MAX_STORAGE_MB * 1024 * 1024;

let cachedSize = 0;
let lastCalculated = 0;

function calculateDirSize(dirPath) {
  let total = 0;
  if (!fs.existsSync(dirPath)) return 0;
  try {
    const entries = fs.readdirSync(dirPath, { withFileTypes: true });
    for (const entry of entries) {
      const fullPath = path.join(dirPath, entry.name);
      if (entry.isDirectory()) {
        total += calculateDirSize(fullPath);
      } else if (entry.isFile()) {
        try {
          total += fs.statSync(fullPath).size;
        } catch {}
      }
    }
  } catch {}
  return total;
}

export const checkUploadQuota = (req, res, next) => {
  // Admins and authenticated staff bypass quota checks completely (unlimited uploads)
  if (req.user?.role === "admin" || Boolean(req.headers.authorization)) {
    return next();
  }

  const now = Date.now();
  if (now - lastCalculated > 60000) {
    cachedSize = calculateDirSize(UPLOADS_DIR);
    lastCalculated = now;
  }

  if (cachedSize >= MAX_STORAGE_BYTES) {
    const usedMb = (cachedSize / (1024 * 1024)).toFixed(1);
    return res.status(507).json({
      error: `Storage capacity reached (${usedMb}MB of ${MAX_STORAGE_MB}MB used). Uploads are temporarily restricted. Please contact the administrator.`
    });
  }
  next();
};

import multer from 'multer';
import sharp from 'sharp';
try {
  sharp.cache(false);
  sharp.concurrency(1);
} catch {}
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const UPLOADS_DIR = process.env.UPLOADS_DIR || path.join(__dirname, '..', 'uploads');

// Ensure required subdirectories exist
for (const sub of ['', 'images', 'thumbnails', 'videos', 'temp']) {
  fs.mkdirSync(path.join(UPLOADS_DIR, sub), { recursive: true });
}

// Multer storage for raw uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, UPLOADS_DIR);
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const base = path.basename(file.originalname, ext).replace(/[^a-z0-9]/gi, '_').toLowerCase();
    cb(null, `raw_${Date.now()}_${base}${ext}`);
  }
});

const fileFilter = (req, file, cb) => {
  // Block SVG (XSS risk)
  if (file.mimetype === 'image/svg+xml' || file.originalname.toLowerCase().endsWith('.svg')) {
    return cb(new Error('SVG files are not allowed.'), false);
  }
  const allowedExts = /\.(jpg|jpeg|png|gif|webp|mp4|webm|mov|avi|mkv|heic|heif|bmp|tiff|tif|raw|m4v|3gp|ogv)$/i;
  const isExtAllowed = allowedExts.test(file.originalname);
  // Accept any image/* or video/* MIME type as long as extension is also valid.
  // Also accept application/octet-stream if extension is valid (some OS/browsers send this for video files).
  const isMimeAllowed =
    file.mimetype.startsWith('image/') ||
    file.mimetype.startsWith('video/') ||
    (file.mimetype === 'application/octet-stream' && isExtAllowed);

  if (isExtAllowed && isMimeAllowed) {
    cb(null, true);
  } else {
    cb(new Error('Invalid file type. Only valid image and video files are accepted.'), false);
  }
};

export const rawUpload = multer({
  storage,
  fileFilter,
  limits: { fileSize: 100 * 1024 * 1024 } // Support larger videos up to 100MB
});

// Middleware to process image upload
export const processImage = async (req, res, next) => {
  if (!req.file) return next();

  const fileExt = path.extname(req.file.originalname).toLowerCase();
  const isVideo = ['.mp4', '.webm', '.mov', '.avi', '.mkv', '.ogv', '.3gp', '.m4v'].includes(fileExt);
  // Formats that sharp cannot process — keep raw file as-is
  const isRawPassthrough = ['.heic', '.heif', '.bmp', '.tiff', '.tif', '.raw'].includes(fileExt);

  if (isVideo || isRawPassthrough) {
    // Keep raw file path for video queue or unsupported image formats
    return next();
  }

  try {
    const rawPath = req.file.path;
    const baseName = path.basename(req.file.filename, fileExt).replace(/^raw_/, '');
    
    const outputFilename = `${Date.now()}_${baseName}.webp`;
    const outputPath = path.join(UPLOADS_DIR, 'images', outputFilename);

    const thumbFilename = `thumb_${Date.now()}_${baseName}.webp`;
    const thumbPath = path.join(UPLOADS_DIR, 'thumbnails', thumbFilename);

    // 1. Process main image: resize, convert to webp, strip metadata
    await sharp(rawPath)
      .resize({ width: 1920, height: 1080, fit: 'inside', withoutEnlargement: true })
      .webp({ quality: 80 })
      .toFile(outputPath);

    // 2. Generate 300x300 thumbnail
    await sharp(rawPath)
      .resize(300, 300, { fit: 'cover' })
      .webp({ quality: 80 })
      .toFile(thumbPath);

    // 3. Delete raw upload
    if (fs.existsSync(rawPath)) {
      fs.unlinkSync(rawPath);
    }

    // 4. Update req.file properties to point to the processed image
    req.file.path = outputPath;
    req.file.filename = outputFilename;
    req.file.mimetype = 'image/webp';
    req.file.thumbnailFilename = thumbFilename;
    // Store the relative URL paths (used by gallery route)
    req.file.urlPath = `/uploads/images/${outputFilename}`;
    req.file.thumbnailUrlPath = `/uploads/thumbnails/${thumbFilename}`;

    next();
  } catch (err) {
    console.warn('Image processing notice (fallback to raw file):', err.message);
    // Fallback: keep raw file so upload never fails on memory spike or exotic format
    req.file.urlPath = `/uploads/${req.file.filename}`;
    req.file.thumbnailUrlPath = `/uploads/${req.file.filename}`;
    next();
  }
};
