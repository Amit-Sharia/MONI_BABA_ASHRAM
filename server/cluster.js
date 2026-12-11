import cluster from "cluster";
import os from "os";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const numCPUs = process.env.WEB_CONCURRENCY ? parseInt(process.env.WEB_CONCURRENCY, 10) : os.cpus().length;

if (cluster.isPrimary || cluster.isMaster) {
  console.log(`
🚀 [Cluster Master] Primary ${process.pid} is running. Scaling across ${numCPUs} CPU worker cores...`);

  // Fork worker threads
  for (let i = 0; i < numCPUs; i++) {
    cluster.fork();
  }

  cluster.on("online", (worker) => {
    console.log(`⚡ [Worker ${worker.process.pid}] is online and accepting connections.`);
  });

  // Inter-Worker Cache Invalidation Broadcast
  cluster.on("message", (worker, message) => {
    if (message && message.type === "CACHE_INVALIDATE") {
      for (const id in cluster.workers) {
        if (cluster.workers[id] && cluster.workers[id].process.pid !== worker.process.pid) {
          cluster.workers[id].send(message);
        }
      }
    }
  });

  cluster.on("exit", (worker, code, signal) => {
    console.warn(`⚠️ [Worker ${worker.process.pid}] died (code: ${code}, signal: ${signal}). Spawning replacement immediately with 0 downtime...`);
    cluster.fork();
  });

  // Graceful shutdown forwarding
  const forwardSignal = (signal) => {
    console.log(`
[Cluster Master] Received ${signal}. Gracefully stopping all worker threads...`);
    for (const id in cluster.workers) {
      cluster.workers[id]?.process?.kill(signal);
    }
  };

  process.on("SIGTERM", () => forwardSignal("SIGTERM"));
  process.on("SIGINT", () => forwardSignal("SIGINT"));
} else {
  // Worker processes load the Express server
  import("./index.js");
}
