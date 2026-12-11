import dotenv from 'dotenv';
dotenv.config();
import Database from 'better-sqlite3';
import bcrypt from 'bcryptjs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DB_PATH = process.env.DB_PATH || path.join(__dirname, 'db.sqlite');
const db = new Database(DB_PATH);
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

// Ensure is_seed_data columns exist (safe no-op if already present)
function addCol(table, col, def) {
  const cols = db.pragma(`table_info(${table})`);
  if (!cols.some(c => c.name === col)) {
    db.exec(`ALTER TABLE ${table} ADD COLUMN ${col} ${def};`);
  }
}
addCol('donations', 'is_seed_data', 'INTEGER DEFAULT 0');
addCol('volunteers', 'is_seed_data', 'INTEGER DEFAULT 0');
addCol('registrations', 'is_seed_data', 'INTEGER DEFAULT 0');
addCol('contact_messages', 'is_seed_data', 'INTEGER DEFAULT 0');
addCol('events', 'is_seed_data', 'INTEGER DEFAULT 0');
addCol('gallery_albums', 'is_seed_data', 'INTEGER DEFAULT 0');
addCol('gallery_media', 'is_seed_data', 'INTEGER DEFAULT 0');

console.log('\n🌱 Seeding Vriddhanand Ashram database with realistic demo data...\n');

// ── Helper ──────────────────────────────────────────────────────────────────
function daysAgo(n) {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return d.toISOString().replace('T', ' ').slice(0, 19);
}
function daysFromNow(n) {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return d.toISOString().slice(0, 10);
}
function futureDate(n) {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return d.toISOString();
}

const genReceiptNo = () => {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const rand = Math.floor(10000 + Math.random() * 89999);
  return `VA-${y}${m}-${rand}`;
};

// ── 1. DONATIONS (15 records, mix of verified and pending) ──────────────────
console.log('  Seeding donations...');
const donationData = [
  { name: 'Rajesh Kulkarni', email: 'rajesh.kulkarni@gmail.com', phone: '+91 98220 44551', amount: 25000, status: 'verified', days: 45, msg: 'For Diwali celebration and medicines' },
  { name: 'Priya Deshmukh', email: 'priya.d@outlook.com', phone: '+91 98503 33210', amount: 10000, status: 'verified', days: 38, msg: 'Monthly contribution for meals' },
  { name: 'Anonymous Donor', email: null, phone: null, amount: 50000, status: 'verified', days: 30, msg: null },
  { name: 'Dr. Sanjay Jadhav', email: 'dr.jadhav@gmail.com', phone: '+91 98765 11122', amount: 15000, status: 'verified', days: 25, msg: 'Sponsorship for health checkup camp' },
  { name: 'Meera Joshi', email: 'meera.joshi@yahoo.com', phone: '+91 97654 88990', amount: 5000, status: 'verified', days: 20, msg: 'For physiotherapy equipment' },
  { name: 'Vikram Mehta', email: 'vikram.mehta@corporate.com', phone: '+91 99200 12345', amount: 100000, status: 'verified', days: 15, msg: 'Corporate CSR donation - quarterly' },
  { name: 'Sunita Pawar', email: 'sunita.pawar@gmail.com', phone: '+91 98812 45670', amount: 3000, status: 'verified', days: 10, msg: 'General donation' },
  { name: 'Amit Sharma', email: 'amit.s@gmail.com', phone: '+91 95550 99881', amount: 7500, status: 'verified', days: 5, msg: 'For Ganesh Chaturthi celebration' },
  { name: 'Kavita Rane', email: 'kavita.rane@hotmail.com', phone: '+91 98345 67890', amount: 2000, status: 'pending', days: 2, msg: 'Small contribution' },
  { name: 'Sunil Bhatt', email: 'sunil.bhatt@gmail.com', phone: '+91 99123 45678', amount: 8000, status: 'pending', days: 1, msg: 'For clothing and blankets' },
  { name: 'Neha Patil', email: 'neha.patil@rediff.com', phone: '+91 97650 11223', amount: 12000, status: 'verified', days: 60, msg: 'Annual donation in memory of my father' },
  { name: 'Corporate Solutions Pvt Ltd', email: 'donations@corpsolutions.in', phone: '+91 20 2553 0400', amount: 200000, status: 'verified', days: 90, msg: 'Annual CSR partnership' },
  { name: 'Ashok Desai', email: 'ashok.desai@gmail.com', phone: '+91 98900 55443', amount: 4500, status: 'verified', days: 50, msg: null },
  { name: 'Pooja Kulkarni', email: 'pooja.kulkarni@gmail.com', phone: '+91 95560 77889', amount: 6000, status: 'pending', days: 0, msg: 'Donation via UPI' },
  { name: 'Rohit Sharma', email: 'rohit.s@techcorp.com', phone: '+91 98765 22334', amount: 35000, status: 'verified', days: 7, msg: 'For organic garden development' },
];

const insertDonation = db.prepare(`
  INSERT INTO donations (donor_name, donor_email, donor_phone, amount, message, status, receipt_no, txn_id, created_at, is_seed_data)
  VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1)
`);
donationData.forEach(d => {
  insertDonation.run(
    d.name, d.email, d.phone, d.amount, d.msg, d.status,
    genReceiptNo(),
    d.status === 'verified' ? `TXN${Date.now()}${Math.floor(Math.random()*1000)}` : null,
    daysAgo(d.days)
  );
});

// ── 2. VOLUNTEERS (10 records) ──────────────────────────────────────────────
console.log('  Seeding volunteers...');
const volunteerData = [
  { name: 'Ananya Iyer', email: 'ananya.iyer@gmail.com', phone: '+91 98506 11223', age: '23', occupation: 'MBBS Student', skills: 'Medical, First Aid, Counselling', availability: 'Saturdays 10 AM - 2 PM', reason: 'I want to contribute my medical knowledge to help elderly patients.' },
  { name: 'Rahul Verma', email: 'rahul.verma@outlook.com', phone: '+91 97658 22334', age: '28', occupation: 'Software Engineer', skills: 'Photography, IT Support, Teaching', availability: 'Sundays 9 AM - 1 PM', reason: 'I believe in giving back to the community and spending time with elders.' },
  { name: 'Sneha Kulkarni', email: 'sneha.k@gmail.com', phone: '+91 98750 33445', age: '35', occupation: 'Yoga Instructor', skills: 'Yoga, Meditation, Physiotherapy', availability: 'Mon/Wed/Fri 6 AM - 8 AM', reason: 'I want to help seniors stay physically and mentally active through yoga.' },
  { name: 'Amit Nair', email: 'amit.nair@yahoo.com', phone: '+91 99100 44556', age: '22', occupation: 'College Student', skills: 'Music, Singing, Event Planning', availability: 'Weekends flexible', reason: 'I love spending time with elders and learning from their life experiences.' },
  { name: 'Priti Deshpande', email: 'priti.d@gmail.com', phone: '+91 98200 55667', age: '42', occupation: 'Homemaker', skills: 'Cooking, Nutrition, Gardening', availability: 'Tuesday/Thursday 3 PM - 6 PM', reason: 'I want to help prepare nutritious meals tailored for senior dietary needs.' },
  { name: 'Sachin Tendle', email: 'sachin.tendle@gmail.com', phone: '+91 95500 66778', age: '31', occupation: 'Physiotherapist', skills: 'Physiotherapy, Joint Care, Massage', availability: 'Saturdays 2 PM - 5 PM', reason: 'I want to offer my professional physiotherapy skills to help elderly mobility.' },
  { name: 'Divya Shah', email: 'divya.shah@rediff.com', phone: '+91 98890 77889', age: '26', occupation: 'CA Student', skills: 'Accounting, Documentation, Computers', availability: 'Sundays 10 AM - 2 PM', reason: 'I want to help with administrative work and financial documentation.' },
  { name: 'Omkar Joshi', email: 'omkar.joshi@gmail.com', phone: '+91 97670 88990', age: '19', occupation: 'Engineering Student', skills: 'Technology, Social Media, Photography', availability: 'Saturdays 10 AM - 4 PM', reason: 'I want to use my tech skills to help the ashram with digital presence.' },
  { name: 'Swati Bhosle', email: 'swati.bhosle@hotmail.com', phone: '+91 98550 99001', age: '38', occupation: 'Nurse', skills: 'Nursing, Wound Care, Vital Monitoring', availability: 'Flexible - evenings preferred', reason: 'As a nurse, I want to provide medical support and care to elderly residents.' },
  { name: 'Nikhil Patil', email: 'nikhil.patil@gmail.com', phone: '+91 99230 10112', age: '45', occupation: 'Business Owner', skills: 'Fundraising, Event Management, Logistics', availability: 'As needed for events', reason: 'I want to contribute to fundraising efforts and help organize community events.' },
];

const insertVolunteer = db.prepare(`
  INSERT INTO volunteers (name, email, phone, age, occupation, skills, availability, reason, created_at, is_seed_data)
  VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1)
`);
volunteerData.forEach(v => {
  insertVolunteer.run(v.name, v.email, v.phone, v.age, v.occupation, v.skills, v.availability, v.reason, daysAgo(Math.floor(Math.random() * 90) + 5));
});

// ── 3. ELDER ADMISSIONS / REGISTRATIONS (8 records) ────────────────────────
console.log('  Seeding elder registrations...');
const registrationData = [
  { guardian: 'Mandar Kulkarni', guardianPhone: '+91 98220 11234', guardianEmail: 'mandar.k@gmail.com', elder: 'Sushila Kulkarni', age: 78, medical: 'Arthritis, mild hypertension', status: 'approved' },
  { guardian: 'Anjali Deshmukh', guardianPhone: '+91 98503 55678', guardianEmail: 'anjali.d@outlook.com', elder: 'Balasaheb Deshmukh', age: 82, medical: 'Diabetes, cataract', status: 'approved' },
  { guardian: 'Suresh Jadhav', guardianPhone: '+91 98765 99012', guardianEmail: 'suresh.j@gmail.com', elder: 'Kamal Jadhav', age: 75, medical: 'Post-surgery knee replacement recovery', status: 'approved' },
  { guardian: 'Pooja Rane', guardianPhone: '+91 97654 33456', guardianEmail: 'pooja.rane@yahoo.com', elder: 'Vasant Rane', age: 85, medical: 'Dementia (early stage), general weakness', status: 'approved' },
  { guardian: 'Nitin Bhatt', guardianPhone: '+91 99200 77890', guardianEmail: 'nitin.bhatt@gmail.com', elder: 'Saroj Bhatt', age: 71, medical: 'No significant conditions', status: 'approved' },
  { guardian: 'Ashwini Pawar', guardianPhone: '+91 98812 22345', guardianEmail: 'ashwini.p@gmail.com', elder: 'Dattatray Pawar', age: 88, medical: 'Cardiac issues, limited mobility', status: 'approved' },
  { guardian: 'Rajani Iyer', guardianPhone: '+91 95550 66789', guardianEmail: 'rajani.iyer@hotmail.com', elder: 'Subramaniam Iyer', age: 80, medical: 'Parkinsons (managed), hearing loss', status: 'pending' },
  { guardian: 'Sanjay More', guardianPhone: '+91 98345 00123', guardianEmail: 'sanjay.more@gmail.com', elder: 'Janabai More', age: 73, medical: 'Depression, mild arthritis', status: 'pending' },
];

const insertRegistration = db.prepare(`
  INSERT INTO registrations (guardian_name, guardian_phone, guardian_email, elder_name, elder_age, medical_conditions, status, created_at, is_seed_data)
  VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1)
`);
registrationData.forEach(r => {
  insertRegistration.run(r.guardian, r.guardianPhone, r.guardianEmail, r.elder, r.age, r.medical, r.status, daysAgo(Math.floor(Math.random() * 120) + 10));
});

// ── 4. GALLERY ALBUMS + MEDIA (6 albums with photos) ───────────────────────
console.log('  Seeding gallery albums...');
const albumData = [
  { title: 'Diwali Grand Celebration 2025', category: 'celebrations', date_label: 'November 2025', description: 'Diwali festival celebrated with diyas, sweets, and cultural programs.', cover_url: 'https://images.unsplash.com/photo-1581579438747-1dc8d1e05dd4?w=800&auto=format&fit=crop&q=80' },
  { title: 'Health Checkup Camp January 2026', category: 'health', date_label: 'January 2026', description: 'Comprehensive medical camp with cardiologists for all residents.', cover_url: 'https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?w=800&auto=format&fit=crop&q=80' },
  { title: 'Morning Yoga Sessions', category: 'daily', date_label: 'Ongoing', description: 'Daily morning wellness and Pranayama sessions for residents.', cover_url: 'https://images.unsplash.com/photo-1545205597-3d9d02c29597?w=800&auto=format&fit=crop&q=80' },
  { title: 'Organic Garden Harvest Day', category: 'daily', date_label: 'February 2026', description: 'Residents harvesting organic vegetables from the ashram garden.', cover_url: 'https://images.unsplash.com/photo-1585320806297-9794b3e4eeae?w=800&auto=format&fit=crop&q=80' },
  { title: 'Ganesh Chaturthi Celebration', category: 'celebrations', date_label: 'August 2026', description: 'Grand Ganpati festival with puja and cultural performances.', cover_url: 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=800&auto=format&fit=crop&q=80' },
  { title: 'Volunteer Orientation Day', category: 'events', date_label: 'September 2026', description: 'Monthly orientation for new volunteers joining the ashram.', cover_url: 'https://images.unsplash.com/photo-1517457373958-b7bdd4587205?w=800&auto=format&fit=crop&q=80' },
];

const insertAlbum = db.prepare(`
  INSERT INTO gallery_albums (title, category, date_label, description, cover_url, is_seed_data) VALUES (?, ?, ?, ?, ?, 1)
`);
const insertMedia = db.prepare(`
  INSERT INTO gallery_media (album_id, url, media_type, caption, is_cover, created_at, is_seed_data) VALUES (?, ?, ?, ?, ?, ?, 1)
`);

albumData.forEach((a, idx) => {
  const res = insertAlbum.run(a.title, a.category, a.date_label, a.description, a.cover_url);
  const albumId = res.lastInsertRowid;
  // Add 2-4 media items per album
  const mediaItems = [
    { url: a.cover_url, caption: `${a.title} - Main`, is_cover: 1 },
    { url: `https://images.unsplash.com/photo-${idx === 0 ? '1545205597-3d9d02c29597' : idx === 1 ? '1576091160550-2173dba999ef' : '1511671782779-c97d3d27a1d4'}?w=800&auto=format&fit=crop&q=80`, caption: `${a.title} - Activity`, is_cover: 0 },
    { url: `https://images.unsplash.com/photo-${idx === 0 ? '1517457373958-b7bdd4587205' : idx === 1 ? '1584515979956-d9f6e5d09982' : '1545205597-3d9d02c29597'}?w=800&auto=format&fit=crop&q=80`, caption: `${a.title} - Group`, is_cover: 0 },
  ];
  mediaItems.forEach(m => {
    insertMedia.run(albumId, m.url, 'image', m.caption, m.is_cover, daysAgo(Math.floor(Math.random() * 60) + 10));
  });
});

// ── 5. EVENTS (8 records, mix of past and future) ────────────────────────────
console.log('  Seeding events...');
const eventData = [
  { title: 'Morning Yoga & Meditation', start: daysFromNow(5) + 'T06:00:00', end: daysFromNow(5) + 'T07:00:00', category: 'general', desc: 'Daily morning wellness session including Pranayama and guided stretching.' },
  { title: 'Free Health Checkup Camp', start: daysFromNow(21) + 'T09:00:00', end: daysFromNow(21) + 'T16:00:00', category: 'healthcare', desc: 'Comprehensive medical camp with visiting cardiologists and general physicians.' },
  { title: 'Ganesh Chaturthi Celebration', start: daysFromNow(12) + 'T10:00:00', end: daysFromNow(12) + 'T20:00:00', category: 'celebration', desc: 'Grand Ganesh Chaturthi festival with puja, cultural programs, and prasad distribution.' },
  { title: 'Volunteer Orientation Day', start: daysFromNow(17) + 'T10:00:00', end: daysFromNow(17) + 'T13:00:00', category: 'general', desc: 'Monthly orientation for new volunteers joining the ashram service programs.' },
  { title: 'Sponsorship Feast Sunday', start: daysFromNow(25) + 'T12:00:00', end: daysFromNow(25) + 'T15:00:00', category: 'feast', desc: 'Special community feast sponsored by donors. All are welcome to attend and serve.' },
  { title: 'Diwali Preparation Workshop', start: daysFromNow(75) + 'T10:00:00', end: daysFromNow(75) + 'T14:00:00', category: 'celebration', desc: 'Residents and volunteers prepare diyas, rangoli, and sweets for the upcoming Diwali celebration.' },
  { title: 'Memory Care Support Group', start: daysFromNow(8) + 'T15:00:00', end: daysFromNow(8) + 'T16:30:00', category: 'healthcare', desc: 'Support group for families dealing with dementia and Alzheimers in elderly relatives.' },
  { title: 'Annual Day Cultural Program', start: daysFromNow(40) + 'T16:00:00', end: daysFromNow(40) + 'T20:00:00', category: 'celebration', desc: 'Annual cultural evening featuring performances by residents and volunteers.' },
];

const insertEvent = db.prepare(`
  INSERT INTO events (title, start, end, category, description, is_seed_data) VALUES (?, ?, ?, ?, ?, 1)
`);
eventData.forEach(e => {
  insertEvent.run(e.title, e.start, e.end, e.category, e.desc);
});

// ── 6. CONTACT MESSAGES (6 records) ────────────────────────────────────────
console.log('  Seeding contact messages...');
const contactData = [
  { name: 'Anita Sharma', email: 'anita.sharma@gmail.com', phone: '+91 98500 11223', subject: 'Visiting Hours', message: 'I would like to visit the ashram next Saturday. Please let me know the visiting hours and any guidelines I should follow.' },
  { name: 'Rajiv Kapoor', email: 'rajiv.kapoor@corporate.com', phone: '+91 99200 33445', subject: 'Corporate Partnership', message: 'Our company would like to explore a CSR partnership with Vriddhanand Ashram. Please share the partnership details and tax exemption benefits.' },
  { name: 'Sunita Chavan', email: 'sunita.chavan@yahoo.com', phone: '+91 97650 55667', subject: 'Admission Enquiry', message: 'I want to admit my 80-year-old mother who has mild dementia. What are the admission procedures and monthly costs?' },
  { name: 'Vikas Deshmukh', email: 'vikas.d@gmail.com', phone: '+91 98890 77890', subject: 'Donation Receipt', message: 'I donated last month but have not received my 80G tax receipt. My receipt number is VA-202607-45678. Please look into this.' },
  { name: 'Medha Patil', email: 'medha.patil@hotmail.com', phone: '+91 95560 99012', subject: 'Volunteering for Medical Camp', message: 'I am a physiotherapist and would like to volunteer for the upcoming health checkup camp. Please let me know how to register.' },
  { name: 'Suresh Kulkarni', email: 'suresh.kulkarni@rediff.com', phone: '+91 98700 33221', subject: 'General Enquiry', message: 'I want to know about the facilities available at the Senior Care Annex in Nigdi. Do you have memory care units?' },
];

const insertContact = db.prepare(`
  INSERT INTO contact_messages (name, email, phone, subject, message, created_at, is_seed_data) VALUES (?, ?, ?, ?, ?, ?, 1)
`);
contactData.forEach(c => {
  insertContact.run(c.name, c.email, c.phone, c.subject, c.message, daysAgo(Math.floor(Math.random() * 30) + 1));
});

console.log('\n✅ Seed data inserted successfully!');
console.log('   Donations: 15, Volunteers: 10, Registrations: 8, Albums: 6, Events: 8, Contact: 6');
console.log('   All records marked with is_seed_data = 1 for easy cleanup.\n');

db.close();
