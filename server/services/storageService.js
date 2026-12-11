/**
 * StorageService — Cloud-Ready Storage Abstraction
 * -------------------------------------------------
 * Selects a storage backend at startup based on STORAGE_PROVIDER env var:
 *   STORAGE_PROVIDER=local   → writes files to local UPLOADS_DIR  (dev default)
 *   STORAGE_PROVIDER=s3      → uploads to an S3-compatible bucket  (production)
 *   STORAGE_PROVIDER=cloudinary → uploads to Cloudinary            (alternative)
 *
 * The rest of the codebase calls storage.save / storage.delete / storage.url
 * and is fully decoupled from the physical location of the files.
 *
 * Environment variables (all have sensible dev defaults):
 *   STORAGE_PROVIDER=local|s3|cloudinary
 *   UPLOADS_DIR            (local only)  default: server/uploads
 *   S3_BUCKET              (s3 only)
 *   S3_REGION              (s3 only)     default: ap-south-1
 *   S3_ENDPOINT            (s3 only)     optional – for non-AWS S3-compat (Backblaze, R2)
 *   S3_ACCESS_KEY          (s3 only)
 *   S3_SECRET_KEY          (s3 only)
 *   S3_PUBLIC_URL          (s3 only)     CDN/base URL for returned media URLs
 *   S3_ACL                 (s3 only)     default: public-read
 *   CLOUDINARY_CLOUD_NAME  (cloudinary)
 *   CLOUDINARY_API_KEY     (cloudinary)
 *   CLOUDINARY_API_SECRET  (cloudinary)
 */

import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { logger } from '../utils/logger.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// ─── Config ───────────────────────────────────────────────────────────────────
const PROVIDER = (process.env.STORAGE_PROVIDER || 'local').toLowerCase();
const UPLOADS_DIR = process.env.UPLOADS_DIR || path.join(__dirname, '..', 'uploads');

// ─── Local Storage Provider ───────────────────────────────────────────────────
class LocalStorageProvider {
  constructor(baseDir) {
    this.baseDir = baseDir;
    // Ensure subdirectories exist
    for (const sub of ['', 'images', 'videos', 'thumbnails', 'temp']) {
      fs.mkdirSync(path.join(baseDir, sub), { recursive: true });
    }
    logger.info(`[Storage] Local provider initialised: ${baseDir}`);
  }

  /**
   * Move/copy a file from tempPath into the correct subdirectory.
   * @param {string} tempPath  - absolute path to the raw/processed file
   * @param {string} filename  - desired filename (already sanitised)
   * @param {string} subdir    - 'images'|'thumbnails'|'videos'|'' (root)
   * @returns {string} storageKey — the relative key used to build URLs (/uploads/...)
   */
  async save(tempPath, filename, subdir = '') {
    const destDir = path.join(this.baseDir, subdir);
    fs.mkdirSync(destDir, { recursive: true });
    const destPath = path.join(destDir, filename);

    // Move file (rename is atomic on same filesystem; fall back to copy+delete)
    try {
      fs.renameSync(tempPath, destPath);
    } catch {
      fs.copyFileSync(tempPath, destPath);
      fs.unlinkSync(tempPath);
    }

    const key = subdir ? `/uploads/${subdir}/${filename}` : `/uploads/${filename}`;
    logger.debug(`[Storage/local] Saved ${filename} → ${key}`);
    return key;
  }

  /**
   * Delete a file by its storage key.
   * @param {string} storageKey  e.g. '/uploads/images/foo.webp'
   */
  async delete(storageKey) {
    if (!storageKey) return;
    // Strip the leading /uploads/ prefix to get the relative path
    const relative = storageKey.replace(/^\/uploads\//, '');
    const absPath = path.resolve(this.baseDir, relative);
    const resolvedBase = path.resolve(this.baseDir) + path.sep;
    if (!absPath.startsWith(resolvedBase)) {
      logger.error(`[Storage/local] Blocked traversal attempt: ${storageKey}`);
      return;
    }
    try {
      if (fs.existsSync(absPath)) {
        fs.unlinkSync(absPath);
        logger.debug(`[Storage/local] Deleted ${absPath}`);
      }
    } catch (err) {
      logger.warn(`[Storage/local] Failed to delete ${absPath}: ${err.message}`);
    }
  }

  /**
   * Delete an entire directory (e.g. HLS video directory).
   * @param {string} storageKey  e.g. '/uploads/videos/42/index.m3u8'
   */
  async deleteDir(storageKey) {
    if (!storageKey) return;
    const relative = storageKey.replace(/^\/uploads\//, '');
    const absPath = path.resolve(this.baseDir, path.dirname(relative));
    const resolvedBase = path.resolve(this.baseDir) + path.sep;
    if (!absPath.startsWith(resolvedBase) || absPath === path.resolve(this.baseDir)) {
      logger.error(`[Storage/local] Blocked directory traversal attempt: ${storageKey}`);
      return;
    }
    try {
      fs.rmSync(absPath, { recursive: true, force: true });
      logger.debug(`[Storage/local] Deleted directory ${absPath}`);
    } catch (err) {
      logger.warn(`[Storage/local] Failed to delete dir ${absPath}: ${err.message}`);
    }
  }

  /**
   * Convert a storage key to a public URL.
   * For local dev the key IS the URL path (served by express.static /uploads).
   */
  url(storageKey) {
    if (!storageKey) return '';
    // Already a full URL (YouTube, etc.) → return as-is
    if (storageKey.startsWith('http://') || storageKey.startsWith('https://')) {
      return storageKey;
    }
    return storageKey; // relative: '/uploads/...' - frontend prefixes API_URL
  }

  /**
   * Return the absolute filesystem path for a storage key (useful for ffmpeg).
   */
  absPath(storageKey) {
    const relative = storageKey.replace(/^\/uploads\//, '');
    return path.join(this.baseDir, relative);
  }

  get type() { return 'local'; }
}

// ─── S3-Compatible Storage Provider ──────────────────────────────────────────
class S3StorageProvider {
  constructor() {
    this._bucket = process.env.S3_BUCKET;
    this._region = process.env.S3_REGION || 'ap-south-1';
    this._endpoint = process.env.S3_ENDPOINT || null;
    this._publicUrl = (process.env.S3_PUBLIC_URL || '').replace(/\/$/, '');
    this._acl = process.env.S3_ACL || null;
    this._client = null; // lazy-initialised
  }

  async _getClient() {
    if (this._client) return this._client;

    if (!this._bucket) throw new Error('[Storage/S3] S3_BUCKET environment variable is required');

    const { S3Client } = await import('@aws-sdk/client-s3');

    const clientConfig = {
      region: this._region,
    };

    // Use static keys if provided, otherwise fallback to AWS IAM Role / ECS Task Role / Instance Profile
    if (process.env.S3_ACCESS_KEY && process.env.S3_SECRET_KEY) {
      clientConfig.credentials = {
        accessKeyId: process.env.S3_ACCESS_KEY,
        secretAccessKey: process.env.S3_SECRET_KEY,
      };
    }

    if (this._endpoint) {
      clientConfig.endpoint = this._endpoint;
      clientConfig.forcePathStyle = true;
    }

    this._client = new S3Client(clientConfig);
    logger.info(`[Storage] AWS S3 provider initialised: bucket=${this._bucket} region=${this._region} (Auth: ${clientConfig.credentials ? "IAM User Keys" : "AWS IAM Role / Task Role"})`);
    return this._client;
  }

  async save(tempPath, filename, subdir = '') {
    const { PutObjectCommand } = await import('@aws-sdk/client-s3');
    const client = await this._getClient();

    const key = subdir ? `${subdir}/${filename}` : filename;
    const fileBuffer = fs.readFileSync(tempPath);
    const ext = path.extname(filename).toLowerCase();
    const mimeTypes = {
      '.webp': 'image/webp', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg',
      '.png': 'image/png', '.gif': 'image/gif', '.mp4': 'video/mp4',
      '.webm': 'video/webm', '.m3u8': 'application/vnd.apple.mpegurl',
      '.ts': 'video/mp2t',
    };
    const contentType = mimeTypes[ext] || 'application/octet-stream';

    const putParams = {
      Bucket: this._bucket,
      Key: key,
      Body: fileBuffer,
      ContentType: contentType,
    };
    if (this._acl) {
      putParams.ACL = this._acl;
    }
    await client.send(new PutObjectCommand(putParams));

    // Clean up temp file after successful upload
    try { fs.unlinkSync(tempPath); } catch { /* best-effort */ }

    const storageKey = `/uploads/${key}`;
    logger.debug(`[Storage/S3] Uploaded ${filename} → s3://${this._bucket}/${key}`);
    return storageKey;
  }

  async delete(storageKey) {
    if (!storageKey) return;
    const { DeleteObjectCommand } = await import('@aws-sdk/client-s3');
    const client = await this._getClient();
    const key = storageKey.replace(/^\/uploads\//, '');
    try {
      await client.send(new DeleteObjectCommand({ Bucket: this._bucket, Key: key }));
      logger.debug(`[Storage/S3] Deleted s3://${this._bucket}/${key}`);
    } catch (err) {
      logger.warn(`[Storage/S3] Failed to delete ${key}: ${err.message}`);
    }
  }

  async deleteDir(storageKey) {
    if (!storageKey) return;
    const { ListObjectsV2Command, DeleteObjectsCommand } = await import('@aws-sdk/client-s3');
    const client = await this._getClient();
    const prefix = path.dirname(storageKey.replace(/^\/uploads\//, '')) + '/';
    try {
      const listed = await client.send(new ListObjectsV2Command({ Bucket: this._bucket, Prefix: prefix }));
      if (!listed.Contents?.length) return;
      await client.send(new DeleteObjectsCommand({
        Bucket: this._bucket,
        Delete: { Objects: listed.Contents.map(o => ({ Key: o.Key })) }
      }));
      logger.debug(`[Storage/S3] Deleted directory prefix ${prefix}`);
    } catch (err) {
      logger.warn(`[Storage/S3] Failed to delete dir prefix ${prefix}: ${err.message}`);
    }
  }

  url(storageKey) {
    if (!storageKey) return '';
    if (storageKey.startsWith('http://') || storageKey.startsWith('https://')) return storageKey;
    const key = storageKey.replace(/^\/uploads\//, '');
    if (this._publicUrl) return `${this._publicUrl}/${key}`;
    return `https://${this._bucket}.s3.${this._region}.amazonaws.com/${key}`;
  }

  absPath() {
    throw new Error('[Storage/S3] absPath() is not supported for S3 provider. Download the file first.');
  }

  get type() { return 's3'; }
}

// ─── Cloudinary Provider ──────────────────────────────────────────────────────
class CloudinaryStorageProvider {
  constructor() {
    this._configured = false;
  }

  async _getCloudinary() {
    if (!this._configured) {
      const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
      const apiKey = process.env.CLOUDINARY_API_KEY;
      const apiSecret = process.env.CLOUDINARY_API_SECRET;
      if (!cloudName || !apiKey || !apiSecret) {
        throw new Error('[Storage/Cloudinary] CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET are all required.');
      }
      const cloudinary = (await import('cloudinary')).v2;
      cloudinary.config({ cloud_name: cloudName, api_key: apiKey, api_secret: apiSecret });
      this._cloudinary = cloudinary;
      this._configured = true;
      logger.info(`[Storage] Cloudinary provider initialised: cloud=${cloudName}`);
    }
    return this._cloudinary;
  }

  async save(tempPath, filename, subdir = '') {
    const cloudinary = await this._getCloudinary();
    const publicId = subdir ? `ashram/${subdir}/${path.parse(filename).name}` : `ashram/${path.parse(filename).name}`;
    const result = await cloudinary.uploader.upload(tempPath, {
      public_id: publicId,
      resource_type: 'auto',
      overwrite: false,
    });
    try { fs.unlinkSync(tempPath); } catch { /* best-effort */ }
    const storageKey = `/uploads/${publicId}`;
    logger.debug(`[Storage/Cloudinary] Uploaded ${filename} → ${result.secure_url}`);
    return storageKey;
  }

  async delete(storageKey) {
    if (!storageKey) return;
    const cloudinary = await this._getCloudinary();
    const publicId = storageKey.replace(/^\/uploads\//, '').replace(/\.[^/.]+$/, '');
    try {
      await cloudinary.uploader.destroy(publicId, { resource_type: 'image' });
      logger.debug(`[Storage/Cloudinary] Deleted ${publicId}`);
    } catch (err) {
      logger.warn(`[Storage/Cloudinary] Failed to delete ${publicId}: ${err.message}`);
    }
  }

  async deleteDir(storageKey) {
    if (!storageKey) return;
    const cloudinary = await this._getCloudinary();
    const folder = path.dirname(storageKey.replace(/^\/uploads\//, ''));
    try {
      await cloudinary.api.delete_resources_by_prefix(`ashram/${folder}`);
      logger.debug(`[Storage/Cloudinary] Deleted folder ashram/${folder}`);
    } catch (err) {
      logger.warn(`[Storage/Cloudinary] Failed to delete folder ${folder}: ${err.message}`);
    }
  }

  url(storageKey) {
    if (!storageKey) return '';
    if (storageKey.startsWith('http')) return storageKey;
    // Without real Cloudinary URL we can't reconstruct — return key as-is
    return storageKey;
  }

  absPath() {
    throw new Error('[Storage/Cloudinary] absPath() not supported. Download file first.');
  }

  get type() { return 'cloudinary'; }
}

// ─── Factory ──────────────────────────────────────────────────────────────────
function createStorageProvider() {
  switch (PROVIDER) {
    case 's3':
      return new S3StorageProvider();
    case 'cloudinary':
      return new CloudinaryStorageProvider();
    case 'local':
    default:
      if (PROVIDER !== 'local') {
        logger.warn(`[Storage] Unknown STORAGE_PROVIDER="${PROVIDER}". Falling back to local.`);
      }
      return new LocalStorageProvider(UPLOADS_DIR);
  }
}

const storage = createStorageProvider();

export default storage;
export { storage };
