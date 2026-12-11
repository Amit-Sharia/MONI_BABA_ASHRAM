// Video processing queue — requires Redis (BullMQ).
// Transcodes uploads to HLS (single 720p rung — right scale for an NGO gallery):
//   UPLOADS_DIR/videos/<mediaId>/index.m3u8 + seg_*.ts + poster.jpg
// Same volume as images, so everything persists across deploys.

let videoQueue = null;
let videoWorker = null;
let addVideoJob = async (jobData) => {
  // No-op fallback: mark video as 'ready' since the raw file is playable as-is
  console.log(`[VideoQueue] Video processing unavailable (no Redis). Media ${jobData.mediaId} marked as ready (raw file playable).`);
  try {
    const db = (await import('../db.js')).default;
    const { mediaId, isRequest } = jobData;
    if (isRequest) {
      db.prepare("UPDATE media_requests SET status = 'pending' WHERE id = ?").run(mediaId);
    } else {
      db.prepare("UPDATE gallery_media SET status = 'ready' WHERE id = ?").run(mediaId);
    }
  } catch (e) { /* db not available */ }
  return null;
};

try {
  const { Queue, Worker } = await import('bullmq');
  const IORedis = (await import('ioredis')).default;
  const ffmpeg = (await import('fluent-ffmpeg')).default;
  const path = await import('path');
  const fs = await import('fs');
  const { fileURLToPath } = await import('url');
  const db = (await import('../db.js')).default;

  const __dirname = path.dirname(fileURLToPath(import.meta.url));
  const UPLOADS_DIR = process.env.UPLOADS_DIR || path.join(__dirname, '..', 'uploads');

  // Test Redis connection first
  const testConn = new IORedis({
    host: process.env.REDIS_HOST || '127.0.0.1',
    port: parseInt(process.env.REDIS_PORT || '6379', 10),
    connectTimeout: 2000,
    maxRetriesPerRequest: null,
    retryStrategy: () => null,
  });

  await new Promise((resolve, reject) => {
    testConn.on('ready', () => { testConn.disconnect(); resolve(true); });
    testConn.on('error', () => { testConn.disconnect(); reject(new Error('Redis unavailable')); });
    setTimeout(() => { testConn.disconnect(); reject(new Error('Redis timeout')); }, 3000);
  });

  const connection = new IORedis({
    maxRetriesPerRequest: null,
    host: process.env.REDIS_HOST || '127.0.0.1',
    port: parseInt(process.env.REDIS_PORT || '6379', 10),
  });

  videoQueue = new Queue('video-processing', { connection });

  addVideoJob = async (jobData) => {
    const job = await videoQueue.add('transcode', jobData);
    return job;
  };

  // One quality rung: cap height at 720p (never upscale), H.264 + AAC, 4s TS segments.
  function transcodeToHls(inputPath, outputDir) {
    return new Promise((resolve, reject) => {
      ffmpeg(inputPath)
        .outputOptions([
          '-c:v libx264',
          '-preset veryfast',
          '-crf 24',
          '-maxrate 1200k',
          '-bufsize 2400k',
          '-vf scale=-2:min(720\\,ih)',
          '-pix_fmt yuv420p',
          '-c:a aac',
          '-b:a 128k',
          '-hls_time 4',
          '-hls_playlist_type vod',
          '-hls_segment_filename ' + path.join(outputDir, 'seg_%03d.ts'),
          '-f hls',
        ])
        .output(path.join(outputDir, 'index.m3u8'))
        .on('progress', p => { if (p.percent) logger_progress(inputPath, p.percent); })
        .on('end', resolve)
        .on('error', reject)
        .run();
    });
  }
  function logger_progress(inputPath, pct) {
    if (process.env.LOG_LEVEL === 'debug') console.log(`[VideoQueue] ${path.basename(inputPath)} ${pct.toFixed(0)}%`);
  }

  // Poster frame at 1s (falls back to 0s for clips shorter than 1s)
  function extractPoster(inputPath, posterPath) {
    const attempt = (ts) => new Promise((resolve, reject) => {
      ffmpeg(inputPath)
        .screenshots({ timestamps: [ts], filename: path.basename(posterPath), folder: path.dirname(posterPath), size: '1280x720' })
        .on('end', resolve)
        .on('error', reject);
    });
    return attempt('00:00:01').catch(() => attempt('00:00:00'));
  }

  videoWorker = new Worker('video-processing', async (job) => {
    const { mediaId, isRequest, rawPath, originalName } = job.data;

    const outputDir = path.join(UPLOADS_DIR, 'videos', String(mediaId));
    fs.mkdirSync(outputDir, { recursive: true });
    const posterPath = path.join(outputDir, 'poster.jpg');

    await transcodeToHls(rawPath, outputDir);
    await extractPoster(rawPath, posterPath);

    // Sanity check: manifest must exist and be non-empty before we flip status
    const manifest = path.join(outputDir, 'index.m3u8');
    if (!fs.existsSync(manifest) || fs.statSync(manifest).size === 0) {
      throw new Error('HLS manifest missing after transcode');
    }

    // Raw original no longer needed — HLS output is the deliverable
    if (fs.existsSync(rawPath)) fs.unlinkSync(rawPath);

    const manifestUrl = `/uploads/videos/${mediaId}/index.m3u8`;
    const posterUrl = `/uploads/videos/${mediaId}/poster.jpg`;
    if (isRequest) {
      db.prepare(`UPDATE media_requests SET url = ?, thumbnail_url = ?, status = 'ready' WHERE id = ?`).run(manifestUrl, posterUrl, mediaId);
    } else {
      db.prepare(`UPDATE gallery_media SET url = ?, thumbnail_url = ?, status = 'ready' WHERE id = ?`).run(manifestUrl, posterUrl, mediaId);
    }
    console.log(`[VideoQueue] Media ${mediaId} transcoded to HLS: ${manifestUrl}`);
    return { success: true, url: manifestUrl, poster: posterUrl };
  }, { connection, concurrency: 1 });

  videoWorker.on('failed', (job, err) => {
    console.error(`[VideoQueue] Job ${job?.id} failed:`, err.message);
    const { mediaId, isRequest } = job?.data || {};
    if (mediaId) {
      if (isRequest) {
        db.prepare("UPDATE media_requests SET status = 'failed' WHERE id = ?").run(mediaId);
      } else {
        db.prepare("UPDATE gallery_media SET status = 'failed' WHERE id = ?").run(mediaId);
      }
    }
  });

  console.log('[VideoQueue] Redis connected. Video processing queue active.');

} catch (err) {
  console.log('[VideoQueue] Redis not available — video processing disabled (non-critical feature).');
}

export { videoQueue, videoWorker, addVideoJob };
