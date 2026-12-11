import fs from 'fs';
import path from 'path';

const BASE = 'http://localhost:4000';
let adminToken = null;
let userToken = null;

const report = {
  timestamp: new Date().toISOString(),
  backend: {
    passed: 0,
    failed: 0,
    flaws: [],
    tests: []
  },
  frontend: {
    analyzed: 0,
    flaws: [],
    findings: []
  }
};

function logTest(category, name, passed, error = null, flaw = null) {
  if (passed) {
    report.backend.passed++;
    report.backend.tests.push({ category, name, status: 'PASS' });
    console.log(`  ✅ [${category}] ${name}`);
  } else {
    report.backend.failed++;
    const testInfo = { category, name, status: 'FAIL', error: String(error) };
    if (flaw) testInfo.flaw = flaw;
    report.backend.tests.push(testInfo);
    if (flaw) report.backend.flaws.push({ category, name, flaw, error: String(error) });
    console.error(`  ❌ [${category}] ${name} -> ${error}`);
  }
}

async function api(path, opts = {}) {
  const headers = { 'Content-Type': 'application/json', ...(opts.headers || {}) };
  const res = await fetch(`${BASE}${path}`, {
    method: opts.method || 'GET',
    headers,
    body: opts.body ? JSON.stringify(opts.body) : undefined
  });
  const text = await res.text();
  let json;
  try { json = JSON.parse(text); } catch { json = { _raw: text }; }
  return { status: res.status, ok: res.ok, data: json };
}

async function runBackendDiagnostics() {
  console.log('\n======================================================');
  console.log('🔍 PHASE 1: BACKEND COMPREHENSIVE FLAW DIAGNOSTIC RUN');
  console.log('======================================================\n');

  // 1. Health & Server Info
  try {
    const res = await api('/api/health');
    logTest('Health', 'Server health check returns 200 & db status', res.ok && res.data.db === 'connected', res.data?.error || `status: ${res.status}`);
  } catch (err) {
    logTest('Health', 'Server health check returns 200 & db status', false, err.message);
  }

  // 2. Auth Flow
  let testUserEmail = `diag_user_${Date.now()}@ashram.local`;
  let testUserPassword = 'TestPassword123!';
  try {
    // Register normal user
    const regRes = await api('/api/auth/register', {
      method: 'POST',
      body: { name: 'Diagnostic Tester', email: testUserEmail, password: testUserPassword, phone: '9876543210' }
    });
    logTest('Auth', 'Register new user (/api/auth/register)', regRes.ok && regRes.data.token, regRes.data?.error || `status: ${regRes.status}`);
    if (regRes.ok) userToken = regRes.data.token;

    // Login admin
    const loginRes = await api('/api/auth/login', {
      method: 'POST',
      body: { email: 'sbms2106@gmail.com', password: 'admin123' }
    });
    logTest('Auth', 'Admin login with seed credentials (/api/auth/login)', loginRes.ok && loginRes.data.token, loginRes.data?.error || `status: ${loginRes.status}`);
    if (loginRes.ok) adminToken = loginRes.data.token;

    // /api/auth/me check
    const meRes = await api('/api/auth/me', { headers: { Authorization: `Bearer ${adminToken}` } });
    logTest('Auth', 'Fetch current admin profile (/api/auth/me)', meRes.ok && meRes.data.user?.role === 'admin', meRes.data?.error);

    // /api/auth/my-applications check (verified with clean columns)
    const myAppsRes = await api('/api/auth/my-applications', { headers: { Authorization: `Bearer ${userToken}` } });
    logTest('Auth', 'Fetch user personal applications (/api/auth/my-applications)', myAppsRes.ok && Array.isArray(myAppsRes.data.volunteers) && Array.isArray(myAppsRes.data.registrations), myAppsRes.data?.error);

    // Audit logs check
    const auditRes = await api('/api/auth/audit-logs', { headers: { Authorization: `Bearer ${adminToken}` } });
    logTest('Auth', 'Admin access to audit logs (/api/auth/audit-logs)', auditRes.ok && Array.isArray(auditRes.data.logs), auditRes.data?.error);

    // Users list check
    const usersRes = await api('/api/auth/users', { headers: { Authorization: `Bearer ${adminToken}` } });
    logTest('Auth', 'Admin access to user list (/api/auth/users)', usersRes.ok && Array.isArray(usersRes.data.users), usersRes.data?.error);

  } catch (err) {
    logTest('Auth', 'Auth suite execution', false, err.message);
  }

  // 3. Donations Endpoints & Potential Logic Flaws
  let createdDonationId = null;
  let receiptNo = null;
  try {
    // Create donation order
    const donRes = await api('/api/donations/create', {
      method: 'POST',
      body: {
        amount: 1500 + Math.floor(Math.random() * 8000),
        donorName: 'Dr. Diagnostic',
        donorEmail: `diag.donor_${Date.now()}@example.com`,
        donorPhone: '9811223344',
        category: 'Elder Healthcare & Nutrition',
        message: 'Diagnostic test contribution'
      }
    });
    const donCreated = donRes.ok && donRes.data?.donation?.id;
    if (donCreated) {
      createdDonationId = donRes.data.donation.id;
      receiptNo = donRes.data.donation.receipt_no;
    }
    logTest('Donations', 'Create dynamic QR donation order (/api/donations/create)', donCreated, donRes.data?.error);

    // Test status polling
    if (createdDonationId) {
      const statusRes = await api(`/api/donations/${createdDonationId}/status`);
      logTest('Donations', 'Poll donation status by ID (/api/donations/:id/status)', statusRes.ok && statusRes.data.status === 'pending', statusRes.data?.error);
    }

    // Attach UTR reference to newly created order by donorEmail
    if (createdDonationId) {
      const refRes = await api('/api/donations/reference', {
        method: 'POST',
        body: {
          donationId: createdDonationId,
          donorEmail: 'diag.donor@example.com',
          paymentReference: 'UPI-UTR-999000111222',
          note: 'Tested payment via GPAY'
        }
      });
      const refOk = refRes.ok && refRes.data.donation?.payment_status === 'REFERENCE_ADDED';
      logTest('Donations', 'Attach UTR reference to order (/api/donations/reference)', refOk, refRes.data?.error || `status ${refRes.status}`);
    }

    // Public verification query test
    if (receiptNo) {
      const verRes = await api(`/api/donations/verify/${encodeURIComponent(receiptNo)}`);
      logTest('Donations', 'Verify donation receipt publicly by receipt_no (/api/donations/verify/:query)', verRes.ok && verRes.data.found === true, verRes.data?.error || verRes.data?.message);
    }

    // Admin pending verification list
    const pendingRes = await api('/api/admin/donations/pending-verification', {
      headers: { Authorization: `Bearer ${adminToken}` }
    });
    logTest('Donations', 'Admin fetch pending verifications (/api/admin/donations/pending-verification)', pendingRes.ok && Array.isArray(pendingRes.data.donations), pendingRes.data?.error);

    // Admin verification
    if (createdDonationId) {
      const verifyRes = await api(`/api/admin/donations/${createdDonationId}/verify`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${adminToken}` },
        body: {
          payment_reference: 'UPI-UTR-999000111222-VERIFIED',
          payment_token: 'SBMS-TR-DIAG-01',
          verification_note: 'Verified in bank passbook'
        }
      });
      logTest('Donations', 'Admin verify and confirm donation (/api/admin/donations/:id/verify)', verifyRes.ok && verifyRes.data.donation?.payment_status === 'VERIFIED', verifyRes.data?.error);
    }

    // Admin stats
    const statsRes = await api('/api/donations/stats', {
      headers: { Authorization: `Bearer ${adminToken}` }
    });
    logTest('Donations', 'Admin donation stats calculation (/api/donations/stats)', statsRes.ok && statsRes.data.stats?.totalAll !== undefined, statsRes.data?.error);

  } catch (err) {
    logTest('Donations', 'Donations suite execution', false, err.message);
  }

  // 4. Elder Admissions / Registrations Flow
  let testAdmissionId = null;
  try {
    const admPayload = {
      guardian_name: 'Mahesh Joshi',
      guardian_phone: '9822334455',
      guardian_email: 'mahesh.joshi@example.com',
      elder_name: 'Shri Ramachandra Joshi',
      elder_age: 78,
      medical_conditions: 'Mild Hypertension, Arthritis [Diet: Standard] [Emergency: Son (9822334455)]'
    };
    const admRes = await api('/api/registrations', {
      method: 'POST',
      body: admPayload
    });
    logTest('Admissions', 'Submit elder admission registration (/api/registrations)', admRes.ok && admRes.data.id, admRes.data?.error);
    if (admRes.ok) testAdmissionId = admRes.data.id;

    // Admin view registrations
    const admListRes = await api('/api/registrations', {
      headers: { Authorization: `Bearer ${adminToken}` }
    });
    logTest('Admissions', 'Admin fetch all elder admissions (/api/registrations)', admListRes.ok && Array.isArray(admListRes.data.registrations), admListRes.data?.error);

  } catch (err) {
    logTest('Admissions', 'Admissions suite execution', false, err.message);
  }

  // 5. Volunteer Applications Flow
  try {
    const volPayload = {
      name: 'Pooja Kulkarni',
      email: `pooja_${Date.now()}@example.com`,
      phone: '9855667788',
      skills: 'Medical Assistance, Storytelling, Bhajan Singing',
      availability: 'Weekends',
      reason: 'Passionate about elder care and seva'
    };
    const volRes = await api('/api/volunteer', {
      method: 'POST',
      body: volPayload
    });
    logTest('Volunteers', 'Submit volunteer application (/api/volunteer)', volRes.ok && volRes.data.application?.id, volRes.data?.error);

    // Admin view volunteers
    const volListRes = await api('/api/volunteer', {
      headers: { Authorization: `Bearer ${adminToken}` }
    });
    logTest('Volunteers', 'Admin fetch all volunteers (/api/volunteer)', volListRes.ok && Array.isArray(volListRes.data.volunteers), volListRes.data?.error);

  } catch (err) {
    logTest('Volunteers', 'Volunteers suite execution', false, err.message);
  }

  // 6. Contact & Inquiry Flow
  let testContactId = null;
  try {
    const contactPayload = {
      name: 'Aditi Sharma',
      email: 'aditi.sharma@example.com',
      phone: '9844556677',
      subject: 'Inquiry regarding medical camp visit',
      message: 'Hello, our college youth group would like to spend Saturday morning with the elders.'
    };
    const contactRes = await api('/api/contact', {
      method: 'POST',
      body: contactPayload
    });
    logTest('Contact', 'Submit contact message (/api/contact)', contactRes.ok && contactRes.data.id, contactRes.data?.error);
    if (contactRes.ok) testContactId = contactRes.data.id;

    // Admin view contact messages
    const contactListRes = await api('/api/contact', {
      headers: { Authorization: `Bearer ${adminToken}` }
    });
    logTest('Contact', 'Admin fetch all contact messages (/api/contact)', contactListRes.ok && Array.isArray(contactListRes.data.messages), contactListRes.data?.error);

  } catch (err) {
    logTest('Contact', 'Contact suite execution', false, err.message);
  }

  // 7. Events Flow
  let testEventId = null;
  try {
    // Public fetch events
    const eventsRes = await api('/api/events');
    logTest('Events', 'Public fetch events list (/api/events)', eventsRes.ok && Array.isArray(eventsRes.data.events), eventsRes.data?.error);

    // Admin create event
    const now = Date.now();
    const createEvtRes = await api('/api/events', {
      method: 'POST',
      headers: { Authorization: `Bearer ${adminToken}` },
      body: {
        title: 'Diagnostic Annual Health Checkup Camp',
        start: new Date(now + 86400000 * 7).toISOString(),
        end: new Date(now + 86400000 * 7 + 7200000).toISOString(),
        category: 'medical',
        description: 'Comprehensive geriatric medical and dental checkup for all residents.'
      }
    });
    logTest('Events', 'Admin create event (/api/events)', createEvtRes.ok && createEvtRes.data.event?.id, createEvtRes.data?.error);
    if (createEvtRes.ok) testEventId = createEvtRes.data.event.id;

    // Public RSVP
    if (testEventId) {
      const rsvpRes = await api(`/api/events/${testEventId}/rsvp`, {
        method: 'POST',
        body: {
          name: 'Vikram Joshi',
          email: 'vikram.j@example.com',
          phone: '9811223344'
        }
      });
      logTest('Events', 'Public RSVP to event (/api/events/:id/rsvp)', rsvpRes.ok, rsvpRes.data?.error);

      // Clean up event
      const delEvtRes = await api(`/api/events/${testEventId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${adminToken}` }
      });
      logTest('Events', 'Admin delete event (/api/events/:id)', delEvtRes.ok, delEvtRes.data?.error);
    }
  } catch (err) {
    logTest('Events', 'Events suite execution', false, err.message);
  }

  // 8. Locations Flow
  let testLocId = null;
  try {
    // Public fetch locations
    const locRes = await api('/api/locations');
    logTest('Locations', 'Public fetch campus locations (/api/locations)', locRes.ok && Array.isArray(locRes.data.locations), locRes.data?.error);

    // Suggestions query
    const sugRes = await api('/api/locations/suggest?q=Pune');
    logTest('Locations', 'Location autocomplete suggestion query (/api/locations/suggest)', sugRes.ok && Array.isArray(sugRes.data.suggestions), sugRes.data?.error);

    // Admin create location
    const createLocRes = await api('/api/locations', {
      method: 'POST',
      headers: { Authorization: `Bearer ${adminToken}` },
      body: {
        name: 'Diagnostic Test Care Home Annex',
        address: 'Sector 25, Pradhikaran, Nigdi, Pune 411044',
        phone: '020-27654321',
        email: 'annex@ashram.local',
        beds: '25 Beds',
        facilities: ['24/7 Nursing', 'Library', 'Physiotherapy room'],
        lat: 18.6512,
        lng: 73.7712,
        plus_code: 'JQW7+99 Nigdi'
      }
    });
    logTest('Locations', 'Admin create location (/api/locations)', createLocRes.ok && createLocRes.data.location?.id, createLocRes.data?.error);
    if (createLocRes.ok) testLocId = createLocRes.data.location.id;

    // Admin update location
    if (testLocId) {
      const updLocRes = await api(`/api/locations/${testLocId}`, {
        method: 'PUT',
        headers: { Authorization: `Bearer ${adminToken}` },
        body: {
          name: 'Diagnostic Test Care Home Annex (Updated)',
          address: 'Sector 25, Pradhikaran, Nigdi, Pune 411044',
          beds: '30 Beds'
        }
      });
      logTest('Locations', 'Admin update location (/api/locations/:id)', updLocRes.ok, updLocRes.data?.error);

      // Admin delete location
      const delLocRes = await api(`/api/locations/${testLocId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${adminToken}` }
      });
      logTest('Locations', 'Admin delete location (/api/locations/:id)', delLocRes.ok, delLocRes.data?.error);
    }
  } catch (err) {
    logTest('Locations', 'Locations suite execution', false, err.message);
  }

  // 9. Gallery Flow
  let testAlbumId = null;
  let testMediaId = null;
  try {
    const galRes = await api('/api/gallery');
    logTest('Gallery', 'Public fetch gallery and albums (/api/gallery)', galRes.ok && Array.isArray(galRes.data.albums), galRes.data?.error);

    // Admin create album
    const createAlbRes = await api('/api/gallery/album', {
      method: 'POST',
      headers: { Authorization: `Bearer ${adminToken}` },
      body: {
        title: 'Diagnostic Test Album',
        description: 'Temporary album for system verification',
        category: 'activities'
      }
    });
    const albCreated = createAlbRes.ok && createAlbRes.data.album?.id;
    logTest('Gallery', 'Admin create album (/api/gallery/album)', albCreated, createAlbRes.data?.error);
    if (albCreated) testAlbumId = createAlbRes.data.album.id;

    // Admin add media by URL
    if (testAlbumId) {
      const addMediaRes = await api(`/api/gallery/album/${testAlbumId}/url`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${adminToken}` },
        body: {
          url: 'https://images.unsplash.com/photo-1544717305-2782549b5136',
          caption: 'Diagnostic Test Photo',
          media_type: 'image'
        }
      });
      logTest('Gallery', 'Admin add media by URL (/api/gallery/album/:id/url)', addMediaRes.ok && addMediaRes.data.media?.id, addMediaRes.data?.error);
      if (addMediaRes.ok) testMediaId = addMediaRes.data.media?.id;

      // Delete media
      if (testMediaId) {
        const delMediaRes = await api(`/api/gallery/media/${testMediaId}`, {
          method: 'DELETE',
          headers: { Authorization: `Bearer ${adminToken}` }
        });
        logTest('Gallery', 'Admin delete media (/api/gallery/media/:id)', delMediaRes.ok, delMediaRes.data?.error);
      }

      // Delete album
      const delAlbRes = await api(`/api/gallery/album/${testAlbumId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${adminToken}` }
      });
      logTest('Gallery', 'Admin delete album (/api/gallery/album/:id)', delAlbRes.ok, delAlbRes.data?.error);
    }
  } catch (err) {
    logTest('Gallery', 'Gallery suite execution', false, err.message);
  }

  // 10. Community Reviews Flow
  let testReviewId = null;
  try {
    // Public fetch approved reviews
    const revRes = await api('/api/reviews');
    logTest('Reviews', 'Public fetch approved reviews (/api/reviews)', revRes.ok && Array.isArray(revRes.data.reviews), revRes.data?.error);

    // Public submit review
    const subRevRes = await api('/api/reviews', {
      method: 'POST',
      body: {
        name: 'Suresh Patil',
        relationship: 'Family Member',
        rating: 5,
        comment: `Wonderful peaceful environment and compassionate care for elderly parents. (${Date.now()})`
      }
    });
    logTest('Reviews', 'Public submit community review (/api/reviews)', subRevRes.ok && subRevRes.data.success, subRevRes.data?.error);
    

    // Admin view all reviews
    const allRevRes = await api('/api/reviews/all', {
      headers: { Authorization: `Bearer ${adminToken}` }
    });
    logTest('Reviews', 'Admin fetch all reviews including pending (/api/reviews/all)', allRevRes.ok && Array.isArray(allRevRes.data.reviews), allRevRes.data?.error);

    // Admin approve review
    if (allRevRes.ok && allRevRes.data.reviews?.length > 0) {
      testReviewId = allRevRes.data.reviews[0].id;
      const appRevRes = await api(`/api/reviews/${testReviewId}/approve`, {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${adminToken}` }
      });
      logTest('Reviews', 'Admin approve review (/api/reviews/:id/approve)', appRevRes.ok && appRevRes.data.review?.status === 'approved', appRevRes.data?.error);

      // Admin delete review cleanup
      const delRevRes = await api(`/api/reviews/${testReviewId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${adminToken}` }
      });
      logTest('Reviews', 'Admin delete review (/api/reviews/:id)', delRevRes.ok, delRevRes.data?.error);
    }
  } catch (err) {
    logTest('Reviews', 'Reviews suite execution', false, err.message);
  }

  // 11. Newsletter Subscription Flow
  let testSubId = null;
  try {
    const testNewsEmail = `newsletter_${Date.now()}@ashram.local`;
    const subNewsRes = await api('/api/newsletter/subscribe', {
      method: 'POST',
      body: { email: testNewsEmail }
    });
    logTest('Newsletter', 'Subscribe to newsletter (/api/newsletter/subscribe)', subNewsRes.ok && subNewsRes.data.success, subNewsRes.data?.error);

    // Duplicate subscription check
    const dupNewsRes = await api('/api/newsletter/subscribe', {
      method: 'POST',
      body: { email: testNewsEmail }
    });
    logTest('Newsletter', 'Duplicate subscription handling (returns 200 or 409 friendly message)', dupNewsRes.ok || dupNewsRes.status === 409, dupNewsRes.data?.error);

    // Admin list subscribers
    const listSubRes = await api('/api/newsletter/subscribers', {
      headers: { Authorization: `Bearer ${adminToken}` }
    });
    logTest('Newsletter', 'Admin fetch subscribers list (/api/newsletter/subscribers)', listSubRes.ok && Array.isArray(listSubRes.data.subscribers), listSubRes.data?.error);
    if (listSubRes.ok) {
      const match = listSubRes.data.subscribers.find(s => s.email === testNewsEmail);
      if (match) testSubId = match.id;
    }

    // Admin delete subscriber cleanup
    if (testSubId) {
      const delSubRes = await api(`/api/newsletter/subscribers/${testSubId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${adminToken}` }
      });
      logTest('Newsletter', 'Admin delete subscriber (/api/newsletter/subscribers/:id)', delSubRes.ok, delSubRes.data?.error);
    }
  } catch (err) {
    logTest('Newsletter', 'Newsletter suite execution', false, err.message);
  }
}

async function runFrontendCodeFlowAnalysis() {
  console.log('\n======================================================');
  console.log('🔍 PHASE 2: FRONTEND FLOW & CODE INTEGRITY ANALYSIS');
  console.log('======================================================\n');

  const srcDir = path.resolve('src');
  const pagesDir = path.join(srcDir, 'pages');
  const commonDir = path.join(srcDir, 'components', 'common');

  // 1. Audit App.jsx routes vs defined page components
  const appJsx = fs.readFileSync(path.join(srcDir, 'App.jsx'), 'utf-8');
  const routeRegex = /path="([^"]+)"/g;
  const routes = [];
  let m;
  while ((m = routeRegex.exec(appJsx)) !== null) {
    routes.push(m[1]);
  }
  console.log(`  ℹ️  Found ${routes.length} distinct application routes defined in App.jsx.`);

  // 2. Check all forms submit flows and state bindings
  const pages = fs.readdirSync(pagesDir).filter(f => f.endsWith('.jsx'));
  for (const pageFile of pages) {
    const content = fs.readFileSync(path.join(pagesDir, pageFile), 'utf-8');
    report.frontend.analyzed++;

    // Check for hardcoded broken localhost in production files
    const badLocalhostMatches = content.match(/fetch\(["'`]http:\/\/localhost/g);
    if (badLocalhostMatches) {
      report.frontend.flaws.push({
        file: `src/pages/${pageFile}`,
        issue: 'Direct hardcoded http://localhost fetch found instead of using api client / BASE config'
      });
      console.warn(`  ⚠️  [${pageFile}] Direct hardcoded http://localhost fetch detected`);
    }
  }

  // 3. Inspect DonatePage specific flow
  const donateContent = fs.readFileSync(path.join(pagesDir, 'DonatePage.jsx'), 'utf-8');
  const hasSubmitRef = donateContent.includes('donationsApi.submitReference');
  const passesDonationId = donateContent.includes('donationId:');
  if (hasSubmitRef && !passesDonationId) {
    report.frontend.flaws.push({
      file: 'src/pages/DonatePage.jsx',
      issue: 'In handleIntimateSubmit, donationsApi.submitReference does NOT pass donationId from activeOrder.'
    });
    console.error('  ❌ [DonatePage.jsx] Discovered Flow Flaw: submitReference does not pass activeOrder.id to link the UTR to the generated QR donation!');
  } else {
    console.log('  ✅ [DonatePage.jsx] submitReference properly passes donationId to link UTR with active order');
  }

  // 4. Check Navigation link consistency
  const navbarContent = fs.readFileSync(path.join(commonDir, 'Navbar.jsx'), 'utf-8');
  const navLinksRegex = /to="([^"]+)"/g;
  const navLinks = [];
  while ((m = navLinksRegex.exec(navbarContent)) !== null) {
    navLinks.push(m[1]);
  }
  const unmatchedNavLinks = navLinks.filter(l => l !== '#' && !routes.includes(l) && !routes.includes(l.replace(/^\//, '')));
  if (unmatchedNavLinks.length > 0) {
    report.frontend.flaws.push({
      file: 'src/components/common/Navbar.jsx',
      issue: `Navbar contains link(s) without matching route in App.jsx: ${unmatchedNavLinks.join(', ')}`
    });
    console.error(`  ❌ [Navbar.jsx] Broken / Unmatched navigation route(s): ${unmatchedNavLinks.join(', ')}`);
  } else {
    console.log(`  ✅ [Navbar.jsx] All ${navLinks.length} navigation links match registered App.jsx routes!`);
  }

  // 5. Check Footer link consistency
  const footerContent = fs.readFileSync(path.join(commonDir, 'Footer.jsx'), 'utf-8');
  const footerLinks = [];
  while ((m = navLinksRegex.exec(footerContent)) !== null) {
    footerLinks.push(m[1]);
  }
  const unmatchedFooterLinks = footerLinks.filter(l => l !== '#' && !routes.includes(l) && !routes.includes(l.replace(/^\//, '')));
  if (unmatchedFooterLinks.length > 0) {
    report.frontend.flaws.push({
      file: 'src/components/common/Footer.jsx',
      issue: `Footer contains link(s) without matching route in App.jsx: ${unmatchedFooterLinks.join(', ')}`
    });
    console.error(`  ❌ [Footer.jsx] Broken / Unmatched footer route(s): ${unmatchedFooterLinks.join(', ')}`);
  } else {
    console.log(`  ✅ [Footer.jsx] All ${footerLinks.length} footer links match registered App.jsx routes!`);
  }
}

async function main() {
  await runBackendDiagnostics();
  await runFrontendCodeFlowAnalysis();

  console.log('\n======================================================');
  console.log('📊 FINAL DIAGNOSTIC SUMMARY');
  console.log('======================================================');
  console.log(`Backend tests run: ${report.backend.passed + report.backend.failed}`);
  console.log(`Passed: ${report.backend.passed}`);
  console.log(`Failed: ${report.backend.failed}`);
  console.log(`Backend flaws identified: ${report.backend.flaws.length}`);
  console.log(`Frontend flaws identified: ${report.frontend.flaws.length}`);

  fs.writeFileSync('scripts/diagnostic-report.json', JSON.stringify(report, null, 2));
  console.log('Diagnostic report saved to scripts/diagnostic-report.json');
}

main();
