#!/usr/bin/env node
import 'dotenv/config';
/**
 * Vriddhanand Ashram — Backend Integration Test
 * ─────────────────────────────────────────────
 * Tests: health, auth, donations, gallery, contact, volunteer, storage provider
 *
 * Usage:
 *   node scripts/test-backend.mjs                  # against http://localhost:4000
 *   node scripts/test-backend.mjs https://your.railway.app
 *
 * Prerequisites:
 *   - Backend must be running (npm run server or npm run dev:full)
 *   - JWT_SECRET and ADMIN_DEFAULT_PASSWORD must match the running server's .env
 */

const BASE = (process.argv[2] || 'http://localhost:4000').replace(/\/$/, '');

let passed = 0;
let failed = 0;
let adminToken = null;

async function req(method, path, body, token) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  let json;
  try { json = JSON.parse(text); } catch { json = { _raw: text }; }
  return { status: res.status, ok: res.ok, json };
}

function test(name, ok, detail = '') {
  if (ok) {
    console.log(`  ✅ ${name}`);
    passed++;
  } else {
    console.error(`  ❌ ${name}${detail ? ` — ${detail}` : ''}`);
    failed++;
  }
}

console.log(`\n🏛  Vriddhanand Ashram Backend Test Suite`);
console.log(`🌐  Target: ${BASE}\n`);

// ── 1. Health Check ────────────────────────────────────────────────────────────
console.log('─── 1. Health Check ───');
{
  const r = await req('GET', '/api/health');
  test('GET /api/health returns 200', r.ok, r.json?.error);
  test('Health reports DB connected', r.json?.db === 'connected', JSON.stringify(r.json));
}

// ── 2. Public Stats ────────────────────────────────────────────────────────────
console.log('─── 2. Public Stats ───');
{
  const r = await req('GET', '/api/stats');
  test('GET /api/stats returns 200', r.ok);
  test('Stats has resident count', typeof r.json?.residents === 'number');
}

// ── 3. Auth — Login ────────────────────────────────────────────────────────────
console.log('─── 3. Auth — Login ───');
{
  const adminEmail = process.env.ADMIN_EMAIL || 'admin@ashram.local';
  const adminPass = process.env.ADMIN_DEFAULT_PASSWORD || 'admin123';
  const r = await req('POST', '/api/auth/login', { email: adminEmail, password: adminPass });
  test('POST /api/auth/login (admin) returns 200', r.ok, r.json?.error);
  test('Login response has JWT token', !!r.json?.token);
  if (r.json?.token) adminToken = r.json.token;

  // Invalid credentials
  const bad = await req('POST', '/api/auth/login', { email: adminEmail, password: 'wrongpassword_1234' });
  test('Login with wrong credentials returns 401 or 400', bad.status === 401 || bad.status === 400);
}

// ── 4. Auth — /me ─────────────────────────────────────────────────────────────
console.log('─── 4. Auth — /me ───');
if (adminToken) {
  const r = await req('GET', '/api/auth/me', null, adminToken);
  test('GET /api/auth/me with token returns 200', r.ok, r.json?.error);
  test('/me returns role=admin', r.json?.user?.role === 'admin');
}

// ── 5. Donations ───────────────────────────────────────────────────────────────
console.log('─── 5. Donations ───');
{
  // Create donation order
  const r = await req('POST', '/api/donations/create-order', {
    amount: 500,
    donor_name: 'Test Donor',
    donor_email: 'testdonor@example.com',
    pan_number: 'ABCDE1234F',
  });
  test('POST /api/donations/create-order returns 200/201', r.status === 200 || r.status === 201, r.json?.error);
  test('Donation order has orderId or receipt', !!r.json?.orderId || !!r.json?.receipt);

  // Admin: list all donations
  if (adminToken) {
    const all = await req('GET', '/api/donations/all', null, adminToken);
    test('GET /api/donations/all (admin) returns 200', all.ok, all.json?.error);
    test('All donations response has array', Array.isArray(all.json?.donations));

    // Stats
    const stats = await req('GET', '/api/donations/stats', null, adminToken);
    test('GET /api/donations/stats (admin) returns 200', stats.ok, stats.json?.error);
  }
}

// ── 6. Contact ─────────────────────────────────────────────────────────────────
console.log('─── 6. Contact ───');
{
  const r = await req('POST', '/api/contact', {
    name: 'Test User',
    email: 'testuser@example.com',
    message: 'This is a backend integration test message.',
    recaptcha_token: 'DEV_LOCAL_BYPASS_TOKEN'
  });
  test('POST /api/contact returns 201', r.status === 201, r.json?.error);
  test('Contact response has success:true', r.json?.success === true);
}

// ── 7. Volunteer ───────────────────────────────────────────────────────────────
console.log('─── 7. Volunteer ───');
{
  const r = await req('POST', '/api/volunteer', {
    name: 'Test Volunteer',
    email: `vol_${Date.now()}@example.com`,
    phone: '9876543210',
    recaptcha_token: 'DEV_LOCAL_BYPASS_TOKEN'
  });
  test('POST /api/volunteer returns 201', r.status === 201, r.json?.error);
  test('Volunteer response has success:true', r.json?.success === true);
}

// ── 8. Gallery (admin) ────────────────────────────────────────────────────────
console.log('─── 8. Gallery ───');
{
  const gall = await req('GET', '/api/gallery');
  test('GET /api/gallery returns 200', gall.ok, gall.json?.error);
  test('Gallery response has albums array', Array.isArray(gall.json?.albums));

  if (adminToken) {
    const album = await req('POST', '/api/gallery/album', {
      title: `Test Album ${Date.now()}`,
      category: 'events',
    }, adminToken);
    test('POST /api/gallery/album (admin) returns 201', album.status === 201, album.json?.error);

    // Cleanup: delete test album
    if (album.json?.album?.id) {
      const del = await req('DELETE', `/api/gallery/album/${album.json.album.id}`, null, adminToken);
      test('DELETE /api/gallery/album (admin) returns 200', del.ok, del.json?.error);
    }
  }
}

// ── 9. Events ─────────────────────────────────────────────────────────────────
console.log('─── 9. Events ───');
{
  const r = await req('GET', '/api/events');
  test('GET /api/events returns 200', r.ok, r.json?.error);
  test('Events response has events array', Array.isArray(r.json?.events));
}

// ── 10. Newsletter ─────────────────────────────────────────────────────────────
console.log('─── 10. Newsletter ───');
{
  const r = await req('POST', '/api/newsletter/subscribe', { email: `nl_${Date.now()}@example.com` });
  // Accept 200 (already subscribed), 201 (new), or 429 (rate-limited — limiter is working correctly)
  test('POST /api/newsletter/subscribe returns 200/201/429', r.ok || r.status === 429, r.json?.error);
}

// ── 11. Unauthorized Access ───────────────────────────────────────────────────
console.log('─── 11. Security — Unauthorized ───');
{
  const noToken = await req('GET', '/api/donations/all');
  test('GET /api/donations/all without token returns 401', noToken.status === 401);
  const noAdmin = await req('GET', '/api/gallery/requests');
  test('GET /api/gallery/requests without token returns 401', noAdmin.status === 401);
}

// ── Summary ───────────────────────────────────────────────────────────────────
console.log(`\n${'─'.repeat(50)}`);
console.log(`  📊 Results: ${passed} passed, ${failed} failed, ${passed + failed} total`);
if (failed === 0) {
  console.log(`  🎉 All tests passed!\n`);
  process.exit(0);
} else {
  console.error(`  ⚠️  ${failed} test(s) failed. Review output above.\n`);
  process.exit(1);
}
