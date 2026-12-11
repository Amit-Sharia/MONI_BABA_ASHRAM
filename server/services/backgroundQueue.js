import logger from '../utils/logger.js';

/**
 * Universal FIFO Background Task Queue
 * Ensures CPU-heavy, I/O-heavy, or network tasks (email dispatch, media optimization,
 * archival copying, cache warming) run asynchronously without blocking user HTTP requests.
 */
class BackgroundQueue {
  constructor(concurrency = 2) {
    this.concurrency = concurrency;
    this.activeWorkers = 0;
    this.queue = [];
    this.completedTotal = 0;
    this.failedTotal = 0;
  }

  /**
   * Enqueue a new async task in first-in, first-out (FIFO) order
   * @param {string} name - Human-readable label for logging & tracking
   * @param {Function} fn - Async worker function to execute
   * @param {Object} options - Optional metadata (timeout, retries)
   * @returns {string} Task ID
   */
  enqueue(name, fn, options = {}) {
    const taskId = `task_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    const taskItem = {
      id: taskId,
      name: name || 'Anonymous Task',
      fn,
      enqueuedAt: Date.now(),
      retries: options.retries || 0,
      maxRetries: options.maxRetries || 2
    };

    this.queue.push(taskItem);
    logger.info(`[BackgroundQueue] Enqueued task "${taskItem.name}" (#${taskId}). Queue depth: ${this.queue.length}`);
    this.processNext();
    return taskId;
  }

  processNext() {
    if (this.activeWorkers >= this.concurrency || this.queue.length === 0) {
      return;
    }

    this.activeWorkers++;
    const currentTask = this.queue.shift();

    Promise.resolve()
      .then(async () => {
        logger.info(`[BackgroundQueue] Running task "${currentTask.name}" (#${currentTask.id})...`);
        const start = Date.now();
        await currentTask.fn();
        const duration = Date.now() - start;
        this.completedTotal++;
        logger.info(`[BackgroundQueue] Completed task "${currentTask.name}" (#${currentTask.id}) in ${duration}ms.`);
      })
      .catch(async (err) => {
        logger.warn(`[BackgroundQueue] Task "${currentTask.name}" (#${currentTask.id}) error: ${err.message}`);
        if (currentTask.retries < currentTask.maxRetries) {
          currentTask.retries++;
          logger.info(`[BackgroundQueue] Retrying task "${currentTask.name}" (attempt ${currentTask.retries}/${currentTask.maxRetries})...`);
          this.queue.push(currentTask);
        } else {
          this.failedTotal++;
          logger.error(`[BackgroundQueue] Task "${currentTask.name}" failed permanently after ${currentTask.maxRetries} attempts.`);
        }
      })
      .finally(() => {
        this.activeWorkers--;
        setImmediate(() => this.processNext());
      });
  }

  getStats() {
    return {
      status: 'active',
      queuedTasks: this.queue.length,
      activeWorkers: this.activeWorkers,
      concurrency: this.concurrency,
      completedTotal: this.completedTotal,
      failedTotal: this.failedTotal
    };
  }
}

export const backgroundQueue = new BackgroundQueue(2);
export default backgroundQueue;
