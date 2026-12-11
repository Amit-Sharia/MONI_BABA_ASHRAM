/**
 * Adaptive Priority Concurrency & Request Buffer Middleware
 *
 * Implements a Leaky-Bucket Priority Queue:
 * - Priority 1 (VIP Fast-Lane): Donations & Authentication (Never throttled behind crawlers)
 * - Priority 2 (Standard): Form submissions (Contact, Volunteers, Admissions)
 * - Priority 3 (Background): Public GET reads & search queries
 *
 * Prevents server CPU spikes and Out-Of-Memory (OOM) crashes under viral traffic surges.
 * Delivers graceful degradation so every single visitor gets a clean response.
 */

const MAX_CONCURRENT = 120; // Maximum requests executed concurrently per worker
const MAX_QUEUE_SIZE = 600; // Maximum queued requests before backpressure rejection
const QUEUE_TIMEOUT_MS = 15000; // 15-second maximum wait time in queue

let activeRequests = 0;
const waitingQueue = [];

// Determine request priority
function getPriority(req) {
  const path = req.path || req.originalUrl || "";
  
  // VIP Fast-Lane (Donors giving charity money & Auth)
  if (path.includes("/donations") || path.includes("/payment") || path.includes("/auth")) {
    return 1;
  }
  
  // Standard (Form submissions)
  if (req.method === "POST" || req.method === "PUT" || req.method === "DELETE") {
    return 2;
  }
  
  // Background (Public GET reads)
  return 3;
}

function processNext() {
  if (activeRequests >= MAX_CONCURRENT || waitingQueue.length === 0) {
    return;
  }

  // Sort queue by priority (1 is highest), then FIFO by timestamp
  waitingQueue.sort((a, b) => a.priority - b.priority || a.timestamp - b.timestamp);
  
  const item = waitingQueue.shift();
  if (!item) return;

  // If request has already timed out or client disconnected, skip
  if (item.timedOut || item.req.destroyed) {
    processNext();
    return;
  }

  clearTimeout(item.timer);
  activeRequests++;

  const release = () => {
    if (!item.released) {
      item.released = true;
      activeRequests--;
      processNext();
    }
  };

  item.res.once("finish", release);
  item.res.once("close", release);

  item.res.setHeader("X-Queue-Waited-Ms", Date.now() - item.timestamp);
  item.res.setHeader("X-Active-Load", activeRequests);
  item.next();
}

export function priorityQueueMiddleware(req, res, next) {
  // Always bypass health checks, webhooks, static files, admin actions, and authenticated operations
  const url = req.path || req.originalUrl || "";
  if (
    url === "/api/health" || 
    url.includes("/webhook") || 
    url.startsWith("/uploads") ||
    url.includes("/admin") ||
    url.includes("/media-submissions") ||
    Boolean(req.headers.authorization)
  ) {
    return next();
  }

  // If under capacity, execute immediately
  if (activeRequests < MAX_CONCURRENT) {
    activeRequests++;
    
    let released = false;
    const release = () => {
      if (!released) {
        released = true;
        activeRequests--;
        processNext();
      }
    };

    res.once("finish", release);
    res.once("close", release);
    res.setHeader("X-Active-Load", activeRequests);
    return next();
  }

  // Check queue capacity limit
  if (waitingQueue.length >= MAX_QUEUE_SIZE) {
    res.setHeader("Retry-After", "2");
    return res.status(503).json({
      success: false,
      error: "Ashram server is experiencing high traffic. Please retry in a few seconds.",
      code: "SERVER_BUSY_RETRY"
    });
  }

  const priority = getPriority(req);
  const queueItem = {
    req,
    res,
    next,
    priority,
    timestamp: Date.now(),
    timedOut: false,
    released: false,
    timer: null
  };

  // 15-second safety timeout
  queueItem.timer = setTimeout(() => {
    queueItem.timedOut = true;
    const idx = waitingQueue.indexOf(queueItem);
    if (idx !== -1) waitingQueue.splice(idx, 1);
    
    if (!res.headersSent) {
      res.setHeader("Retry-After", "3");
      res.status(503).json({
        success: false,
        error: "Your request took longer than expected due to peak traffic. Please try again.",
        code: "QUEUE_TIMEOUT"
      });
    }
  }, QUEUE_TIMEOUT_MS);

  waitingQueue.push(queueItem);
  res.setHeader("X-Queue-Position", waitingQueue.length);
}

export function getQueueTelemetry() {
  return {
    activeRequests,
    queueLength: waitingQueue.length,
    maxConcurrent: MAX_CONCURRENT,
    maxQueueSize: MAX_QUEUE_SIZE
  };
}
