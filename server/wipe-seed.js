if (process.env.NODE_ENV === "production") {
  console.error("❌ Refusing to run wipe-seed in production environment!");
  process.exit(1);
}
import dotenv from 'dotenv';
dotenv.config();
import Database from 'better-sqlite3';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DB_PATH = process.env.DB_PATH || path.join(__dirname, 'db.sqlite');
const db = new Database(DB_PATH);
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

console.log('\n🧹 Wiping all seed/demo data from Vriddhanand Ashram database...\n');

const tables = [
  { table: 'donations', label: 'Donations' },
  { table: 'volunteers', label: 'Volunteers' },
  { table: 'contact_messages', label: 'Contact Messages' },
  { table: 'events', label: 'Events' },
];

// Wipe records with is_seed_data = 1
tables.forEach(({ table, label }) => {
  try {
    const hasFlag = db.pragma(`table_info(${table})`).some(col => col.name === 'is_seed_data');
    if (hasFlag) {
      const result = db.prepare(`DELETE FROM ${table} WHERE is_seed_data = 1`).run();
      console.log(`  ✓ ${label}: ${result.changes} seed records deleted`);
    } else {
      // Fallback: wipe all non-system data (keep admin user)
      if (table !== 'users') {
        const result = db.prepare(`DELETE FROM ${table}`).run();
        console.log(`  ✓ ${label}: ${result.changes} all records deleted (no is_seed_data column)`);
      }
    }
  } catch (err) {
    console.log(`  ✗ ${label}: ${err.message}`);
  }
});

// Gallery: delete seed albums (media cascades via ON DELETE CASCADE)
try {
  const hasFlag = db.pragma('table_info(gallery_albums)').some(col => col.name === 'is_seed_data');
  if (hasFlag) {
    const result = db.prepare('DELETE FROM gallery_albums WHERE is_seed_data = 1').run();
    console.log(`  ✓ Gallery Albums: ${result.changes} seed albums deleted`);
  }
} catch (err) {
  console.log(`  ✗ Gallery: ${err.message}`);
}

// Registrations: delete seed data
try {
  const hasFlag = db.pragma('table_info(registrations)').some(col => col.name === 'is_seed_data');
  if (hasFlag) {
    const result = db.prepare('DELETE FROM registrations WHERE is_seed_data = 1').run();
    console.log(`  ✓ Registrations: ${result.changes} seed records deleted`);
  }
} catch (err) {
  console.log(`  ✗ Registrations: ${err.message}`);
}

console.log('\n✅ Seed data wipe complete. Admin user and system data preserved.\n');
db.close();
