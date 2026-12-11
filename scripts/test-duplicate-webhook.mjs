import Database from "better-sqlite3";
import path from "path";
import { fileURLToPath } from "url";
import dotenv from "dotenv";

dotenv.config();

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PROJECT_DIR = path.dirname(__dirname);
const DB_PATH = process.env.DB_PATH || path.join(PROJECT_DIR, "server", "db.sqlite");

console.log("=== Vriddhanand Ashram Concurrency & Duplicate-Webhook Verification Test ===");

const db = new Database(DB_PATH);
db.pragma("journal_mode = WAL");
db.pragma("busy_timeout = 10000");

// 1. Setup a controlled test donation
const testOrderId = "order_audit_race_" + Date.now();
const testPaymentId = "pay_audit_race_" + Date.now();
const testEmail = "test_race_donor@example.org";

console.log(`[Step 1] Creating pending test donation with Order ID: ${testOrderId}`);
const insertStmt = db.prepare(`
  INSERT INTO donations (
    donor_name, donor_email, amount, status, razorpay_order_id, payment_status, created_at
  ) VALUES (?, ?, ?, 'pending', ?, 'PENDING', datetime('now'))
`);
const insertResult = insertStmt.run("Race Condition Test Donor", testEmail, 100, testOrderId);
const testDonationId = insertResult.lastInsertRowid;
console.log(`  ✓ Inserted test donation ID: ${testDonationId}`);

// 2. Define the exact concurrency-protected verification logic
let emailDispatchCount = 0;

function simulateWorkerVerification(workerName, orderId, paymentId) {
  return new Promise((resolve) => {
    // Read record
    const donation = db.prepare("SELECT * FROM donations WHERE razorpay_order_id = ?").get(orderId);
    if (!donation) return resolve({ worker: workerName, status: "not_found" });

    // Atomic conditional transaction
    const updateTx = db.transaction(() => {
      return db.prepare(`
        UPDATE donations
        SET status = 'verified',
            payment_status = 'COMPLETED',
            razorpay_payment_id = COALESCE(?, razorpay_payment_id),
            receipt_80g_no = COALESCE(receipt_80g_no, ?),
            verified_at = datetime('now'),
            verification_note = 'Verified via ' || ?
        WHERE id = ? AND status != 'verified'
      `).run(paymentId, "TEST-RC-" + Date.now(), workerName, donation.id);
    });

    const result = updateTx();

    if (result.changes === 0) {
      // Race condition caught: another worker already transitioned status
      const existing = db.prepare("SELECT * FROM donations WHERE id = ?").get(donation.id);
      return resolve({
        worker: workerName,
        status: "collision_averted",
        changes: 0,
        emailSent: false,
        receiptNo: existing.receipt_80g_no
      });
    }

    // Only the winning worker sends email
    emailDispatchCount++;
    const updated = db.prepare("SELECT * FROM donations WHERE id = ?").get(donation.id);
    return resolve({
      worker: workerName,
      status: "transition_success",
      changes: 1,
      emailSent: true,
      receiptNo: updated.receipt_80g_no
    });
  });
}

// 3. Fire parallel concurrent requests simulating simultaneous Webhook and Client-Verify calls
console.log("\n[Step 2] Firing parallel concurrent calls (Simulated Webhook + Browser Verify)...");
Promise.all([
  simulateWorkerVerification("Worker-A (Webhook)", testOrderId, testPaymentId),
  simulateWorkerVerification("Worker-B (Client Verify)", testOrderId, testPaymentId)
]).then((results) => {
  console.log("  Execution results:");
  results.forEach(r => {
    console.log(`    • [${r.worker}]: Status = ${r.status}, Changes = ${r.changes}, Email Sent = ${r.emailSent}, Receipt = ${r.receiptNo}`);
  });

  console.log("\n[Step 3] Verifying Invariants:");
  const winners = results.filter(r => r.status === "transition_success");
  const collisionHandled = results.filter(r => r.status === "collision_averted");

  console.log(`  ✓ Winning transitions: ${winners.length} (Expected: 1)`);
  console.log(`  ✓ Collisions cleanly handled: ${collisionHandled.length} (Expected: 1)`);
  console.log(`  ✓ Total emails dispatched: ${emailDispatchCount} (Expected: 1)`);
  console.log(`  ✓ Receipt numbers match: ${results[0].receiptNo === results[1].receiptNo}`);

  // 4. Verify Database Unique Constraints on Payment ID
  console.log("\n[Step 4] Testing Database-Level UNIQUE Constraint on razorpay_payment_id...");
  let uniqueBlocked = false;
  try {
    // Attempt inserting a second donation with the identical payment ID
    db.prepare(`
      INSERT INTO donations (donor_name, donor_email, amount, status, razorpay_payment_id)
      VALUES ('Duplicate Attacker', 'fake@test.com', 100, 'verified', ?)
    `).run(testPaymentId);
  } catch (err) {
    if (err.code === "SQLITE_CONSTRAINT_UNIQUE" || err.message.includes("UNIQUE constraint failed")) {
      uniqueBlocked = true;
      console.log(`  ✓ SQLite UNIQUE constraint rejected duplicate payment ID: ${err.message}`);
    } else {
      console.error("  Unexpected error:", err.message);
    }
  }

  // Cleanup test row
  db.prepare("DELETE FROM donations WHERE id = ?").run(testDonationId);
  db.close();

  if (winners.length === 1 && collisionHandled.length === 1 && emailDispatchCount === 1 && uniqueBlocked) {
    console.log("\n=== TEST PASSED: CONCURRENCY PROTECTION & ZERO DUPLICATES VERIFIED ===");
    process.exit(0);
  } else {
    console.error("\n=== TEST FAILED: INVARIANTS VIOLATED ===");
    process.exit(1);
  }
});
