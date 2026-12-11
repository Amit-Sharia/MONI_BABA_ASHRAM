/**
 * Resilient Circuit Breaker Service
 *
 * Protects server threads when external providers (Razorpay, SMTP, Maps) slow down or fail.
 * - CLOSED: Calls proceed normally.
 * - OPEN: Trips after consecutive failures. Immediately returns fallback without waiting for 30s timeouts.
 * - HALF_OPEN: Tests recovery after cool-off window.
 */

import { logger } from "../utils/logger.js";

class CircuitBreaker {
  constructor(name, options = {}) {
    this.name = name;
    this.failureThreshold = options.failureThreshold || 3;
    this.resetTimeoutMs = options.resetTimeoutMs || 15000; // 15 seconds
    this.state = "CLOSED";
    this.failureCount = 0;
    this.nextAttempt = Date.now();
  }

  async execute(actionFn, fallbackFn) {
    const now = Date.now();

    // Check if in OPEN state
    if (this.state === "OPEN") {
      if (now < this.nextAttempt) {
        logger.warn(`[CircuitBreaker:${this.name}] Circuit is OPEN. Triggering fast fallback.`);
        return typeof fallbackFn === "function" ? fallbackFn(new Error("Circuit is open")) : null;
      }
      this.state = "HALF_OPEN";
      logger.info(`[CircuitBreaker:${this.name}] Cool-off elapsed. Transitioning to HALF_OPEN to test recovery.`);
    }

    try {
      const result = await actionFn();
      this.onSuccess();
      return result;
    } catch (err) {
      this.onFailure(err);
      if (typeof fallbackFn === "function") {
        return fallbackFn(err);
      }
      throw err;
    }
  }

  onSuccess() {
    this.failureCount = 0;
    if (this.state !== "CLOSED") {
      logger.info(`[CircuitBreaker:${this.name}] External service recovered. Circuit CLOSED.`);
      this.state = "CLOSED";
    }
  }

  onFailure(err) {
    this.failureCount++;
    logger.warn({ error: err.message, failures: this.failureCount }, `[CircuitBreaker:${this.name}] Execution failed`);

    if (this.failureCount >= this.failureThreshold || this.state === "HALF_OPEN") {
      this.state = "OPEN";
      this.nextAttempt = Date.now() + this.resetTimeoutMs;
      logger.error(`[CircuitBreaker:${this.name}] Failure threshold reached. Circuit TRIPPED to OPEN for ${this.resetTimeoutMs / 1000}s.`);
    }
  }

  getState() {
    return {
      name: this.name,
      state: this.state,
      failureCount: this.failureCount,
      nextAttempt: this.nextAttempt
    };
  }
}

export const razorpayBreaker = new CircuitBreaker("Razorpay", { failureThreshold: 3, resetTimeoutMs: 15000 });
export const emailBreaker = new CircuitBreaker("EmailService", { failureThreshold: 3, resetTimeoutMs: 30000 });
export const mapsBreaker = new CircuitBreaker("MapsProvider", { failureThreshold: 3, resetTimeoutMs: 20000 });

export default CircuitBreaker;
