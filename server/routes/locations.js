import express from 'express';
import jwt from 'jsonwebtoken';
import db from '../db.js';
import { requireAdmin } from '../middleware/auth.js';
import { invalidateCache } from '../middleware/cache.js';

const router = express.Router();


// GET /api/locations/suggest — Address auto-suggest & geocoding
router.get('/suggest', async (req, res) => {
  const query = (req.query.q || '').trim();
  if (!query || query.length < 2) {
    return res.json({ suggestions: [] });
  }

  const qLower = query.toLowerCase();

  // Known verified Ashram landmarks & Pune / Maval / Lonavala regions
  const knownPlaces = [
    {
      name: 'ANANDHAM - HILL VIEW STAY',
      address: 'VJ77+WFF, opp. Sai Mandir, Kalat Gaon, Maval, Kashal, Kalhat, Maharashtra 412106, India',
      plusCode: 'VJ77+WFF, Kalhat, Maharashtra',
      lat: 18.864812,
      lng: 73.613672,
      beds: '40 Beds (Hill Cottages)'
    },
    {
      name: 'Moni Sahib Vridh Anand Ashram (Nigdi Campus)',
      address: 'JQW7+8H8, Shri Sai Society, Gurudwara Colony, Nigdi, Pimpri-Chinchwad, Maharashtra 411033, India',
      plusCode: 'JQW7+8H8, Nigdi, Pimpri-Chinchwad, Maharashtra',
      lat: 18.645788,
      lng: 73.763953,
      beds: '80+ Elderly Residents'
    },
    {
      name: 'Sant Baba Moni Sahib Vriddh Anand Ashram Trust (Akurdi)',
      address: 'Akurdi, Pimpri-Chinchwad, Pune, Maharashtra 411033, India',
      plusCode: 'JQW7+8H8, Akurdi, Pune',
      lat: 18.6483,
      lng: 73.7744,
      beds: 'Primary Trust Office'
    },
    {
      name: 'Third Old Age Home Construction Site (Lonavala)',
      address: 'Lonavala Hill Valley, Pune District, Maharashtra 410401, India',
      plusCode: 'PM3W+9R, Lonavala, Maharashtra',
      lat: 18.7547,
      lng: 73.4068,
      beds: '50 Beds (Under Construction)'
    },
    {
      name: 'Kalhat Gaon Sai Mandir Road',
      address: 'opp. Sai Mandir, Kalhat, Maval, Maharashtra 412106, India',
      plusCode: 'VJ77+WFF, Kalhat',
      lat: 18.8651,
      lng: 73.6140,
      beds: 'Nature Sanctuary'
    },
    {
      name: 'Pimpri-Chinchwad Municipal Area',
      address: 'Pimpri-Chinchwad, Pune, Maharashtra 411018, India',
      plusCode: 'JP97+4J, Pimpri-Chinchwad',
      lat: 18.6298,
      lng: 73.7997,
      beds: 'Urban Centre'
    }
  ];

  // 1. Direct DMS coordinate detection (e.g. from Google Maps tabs: 18°34'32.9"N 73°44'38.8"E)
  const dmsRegex = /(\d{1,2})[°\s]+(\d{1,2})['\s]+([\d.]+)["]?\s*([NSns])?[,\s]+(\d{1,3})[°\s]+(\d{1,2})['\s]+([\d.]+)["]?\s*([EWew])?/;
  const dmsMatch = query.match(dmsRegex);
  if (dmsMatch) {
    let lat = parseInt(dmsMatch[1], 10) + parseInt(dmsMatch[2], 10) / 60 + parseFloat(dmsMatch[3]) / 3600;
    if (dmsMatch[4] && dmsMatch[4].toUpperCase() === "S") lat = -lat;
    let lng = parseInt(dmsMatch[5], 10) + parseInt(dmsMatch[6], 10) / 60 + parseFloat(dmsMatch[7]) / 3600;
    if (dmsMatch[8] && dmsMatch[8].toUpperCase() === "W") lng = -lng;
    if (lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180) {
      lat = Number(lat.toFixed(6));
      lng = Number(lng.toFixed(6));
      return res.json({
        suggestions: [{
          name: `Google Maps Exact Pin (${lat}, ${lng})`,
          address: `Verified GPS: ${lat}, ${lng}, Pune Region, Maharashtra`,
          plusCode: `${lat.toFixed(4)}, ${lng.toFixed(4)}`,
          lat,
          lng,
          beds: "Exact Coordinates from Google Maps"
        }]
      });
    }
  }

  // 1b. Direct decimal coordinate detection (e.g. '18.6483, 73.7744')
  const coordMatch = query.match(/(-?\d{1,2}\.\d+)[,\s]+(-?\d{1,3}\.\d+)/);
  if (coordMatch) {
    const lat = parseFloat(coordMatch[1]);
    const lng = parseFloat(coordMatch[2]);
    if (lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180) {
      return res.json({
        suggestions: [{
          name: `Pinned Coordinates (${lat.toFixed(5)}, ${lng.toFixed(5)})`,
          address: `GPS Coordinates: ${lat}, ${lng}`,
          plusCode: `${lat.toFixed(4)}, ${lng.toFixed(4)}`,
          lat,
          lng,
          beds: 'Verified Location'
        }]
      });
    }
  }

  // 2. Direct Google Maps URL parsing (e.g. '@18.6483,73.7744' or 'q=18.6483,73.7744')
  const gmapMatch = query.match(/@(-?\d{1,2}\.\d+),(-?\d{1,3}\.\d+)|[?&]q=(-?\d{1,2}\.\d+),(-?\d{1,3}\.\d+)/);
  if (gmapMatch) {
    const lat = parseFloat(gmapMatch[1] || gmapMatch[3]);
    const lng = parseFloat(gmapMatch[2] || gmapMatch[4]);
    if (lat && lng) {
      return res.json({
        suggestions: [{
          name: `Google Maps Pin (${lat.toFixed(5)}, ${lng.toFixed(5)})`,
          address: `Google Maps Location: ${lat}, ${lng}`,
          plusCode: `${lat.toFixed(4)}, ${lng.toFixed(4)}`,
          lat,
          lng,
          beds: 'Verified Location'
        }]
      });
    }
  }

  let matches = knownPlaces.filter(p => 
    p.name.toLowerCase().includes(qLower) ||
    p.address.toLowerCase().includes(qLower) ||
    p.plusCode.toLowerCase().includes(qLower)
  );

  // Strip common residential/building suffixes if present (e.g. "Sumangal terrace" -> "Sumangal")
  const stripped = query.replace(/\\b(terrace|terraces|apartment|apartments|apt|apts|society|soc|residency|heights|building|bldg|complex|towers|tower|plaza|colony|villas|villa|enclave|greens|arcade|bungalow)\\b/gi, "").trim();

  const searchCandidates = [query];
  
  // Multi-part query handling (e.g. "Sumangal terrace , sus chowk" -> parts: "Sumangal terrace", "sus chowk")
  const parts = query.split(/[,+]/).map(p => p.trim()).filter(Boolean);
  if (parts.length > 1) {
    // Try locality / landmark part first (e.g. "sus chowk", "sus chowk Pune")
    searchCandidates.push(parts[1]);
    searchCandidates.push(parts[1] + " Pune");
    searchCandidates.push(parts[0]);
    if (stripped && stripped.length >= 3) {
      searchCandidates.push(stripped);
    }
  } else if (stripped && stripped.toLowerCase() !== qLower && stripped.length >= 3) {
    searchCandidates.push(stripped);
    searchCandidates.push(stripped + " Maharashtra");
  }

  // 3. Query Photon Geocoder (Fast, free, Pune/Maharashtra prioritized, 100% NO API KEY)
  for (const candidate of searchCandidates) {
    if (matches.length >= 4) break;
    try {
      const photonUrl = "https://photon.komoot.io/api/?q=" + encodeURIComponent(candidate) + "&lat=18.5204&lon=73.8567&limit=5";
      const pResp = await fetch(photonUrl, { signal: AbortSignal.timeout(3500) });
      if (pResp.ok) {
        const pData = await pResp.json();
        if (pData.features && pData.features.length > 0) {
          pData.features.forEach(f => {
            const props = f.properties || {};
            const [lon, lat] = f.geometry.coordinates;
            const fullAddr = [props.name, props.street, props.city || props.district, props.state, props.country].filter(Boolean).join(", ");
            matches.push({
              name: props.name || fullAddr.split(",")[0],
              address: fullAddr || props.name,
              plusCode: Number(lat).toFixed(4) + ", " + Number(lon).toFixed(4),
              lat: parseFloat(lat),
              lng: parseFloat(lon),
              beds: "Ashram Facility"
            });
          });
        }
      }
    } catch (e) {
      // Continue to next candidate
    }
  }

  // 4. Query OpenStreetMap Nominatim with 4s timeout as backup
  if (matches.length < 2) {
    for (const candidate of searchCandidates.slice(0, 2)) {
      if (matches.length >= 3) break;
      try {
        const url = "https://nominatim.openstreetmap.org/search?format=json&countrycodes=in&addressdetails=1&limit=5&q=" + encodeURIComponent(candidate);
        const resp = await fetch(url, {
          headers: { "User-Agent": "VriddhanandAshram/2.0 (contact: sbms2106@gmail.com)" },
          signal: AbortSignal.timeout(4000)
        });
        if (resp.ok) {
          const data = await resp.json();
          if (Array.isArray(data)) {
            data.forEach(item => {
              matches.push({
                name: item.display_name.split(",")[0],
                address: item.display_name,
                plusCode: Number(item.lat).toFixed(4) + ", " + Number(item.lon).toFixed(4),
                lat: parseFloat(item.lat),
                lng: parseFloat(item.lon),
                beds: "Ashram Facility"
              });
            });
          }
        }
      } catch (e) {
        // Continue
      }
    }
  }

  // 5. Intelligent fallback if neither Photon nor Nominatim have the exact small society name
  if (matches.length === 0) {
    matches.push({
      name: query,
      address: query + ", Pune Region, Maharashtra, India",
      plusCode: "18.5758, 73.7441",
      lat: 18.5758,
      lng: 73.7441,
      beds: "Custom Pin (Drag on map)"
    });
  }

  // Deduplicate by name and approximate coordinates
  const unique = [];
  const seen = new Set();
  matches.forEach(m => {
    const key = (m.name + "_" + Math.round(m.lat * 1000) + "_" + Math.round(m.lng * 1000)).toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      unique.push(m);
    }
  });

  // If multi-part query provided (e.g. "Sumangal terrace , sus chowk"), synthesize combined entry
  if (parts.length > 1 && unique.length > 0) {
    const topMatch = unique[0];
    const buildingName = parts[0];
    const combinedEntry = {
      name: `${buildingName} (${topMatch.name})`,
      address: `${buildingName}, ${topMatch.address}`,
      plusCode: topMatch.plusCode,
      lat: topMatch.lat,
      lng: topMatch.lng,
      beds: "Verified Landmark Pin"
    };
    unique.unshift(combinedEntry);
  }

  res.json({ suggestions: unique.slice(0, 6) });
});

// GET /api/locations/reverse-geocode — Reverse geocode lat/lng to real address
router.get("/reverse-geocode", async (req, res) => {
  const lat = parseFloat(req.query.lat);
  const lng = parseFloat(req.query.lng);
  if (isNaN(lat) || isNaN(lng)) {
    return res.status(400).json({ error: "Valid lat and lng required" });
  }

  // 1. Try Nominatim reverse
  try {
    const url = `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}`;
    const resp = await fetch(url, {
      headers: { "User-Agent": "VriddhanandAshram/2.0 (contact: sbms2106@gmail.com)" },
      signal: AbortSignal.timeout(4000)
    });
    if (resp.ok) {
      const data = await resp.json();
      if (data && data.display_name) {
        const addr = data.address || {};
        const shortName = [addr.amenity, addr.building, addr.road || addr.suburb || addr.neighbourhood, addr.city || addr.town].filter(Boolean).slice(0, 2).join(", ");
        return res.json({
          name: shortName || data.display_name.split(",")[0],
          address: data.display_name,
          plusCode: `${lat.toFixed(4)}, ${lng.toFixed(4)}`,
          lat,
          lng
        });
      }
    }
  } catch (e) {
    // Continue to Photon
  }

  // 2. Try Photon reverse
  try {
    const pUrl = `https://photon.komoot.io/reverse?lat=${lat}&lon=${lng}`;
    const pResp = await fetch(pUrl, { signal: AbortSignal.timeout(3000) });
    if (pResp.ok) {
      const pData = await pResp.json();
      if (pData.features && pData.features.length > 0) {
        const props = pData.features[0].properties || {};
        const full = [props.name, props.street, props.district || props.city, props.state, props.country].filter(Boolean).join(", ");
        return res.json({
          name: props.name || full.split(",")[0],
          address: full,
          plusCode: `${lat.toFixed(4)}, ${lng.toFixed(4)}`,
          lat,
          lng
        });
      }
    }
  } catch (e) {}

  res.json({
    name: `Pinned Location (${lat.toFixed(4)}, ${lng.toFixed(4)})`,
    address: `Coordinates: ${lat.toFixed(5)}, ${lng.toFixed(5)}, Maharashtra, India`,
    plusCode: `${lat.toFixed(4)}, ${lng.toFixed(4)}`,
    lat,
    lng
  });
});

// GET /api/locations — public
router.get('/', (req, res) => {
  res.set('Cache-Control', 'public, max-age=60, stale-while-revalidate=300');
  const query = `
    SELECT 
      l.*,
      COALESCE(
        (
          SELECT json_group_array(f.facility) 
          FROM location_facilities f 
          WHERE f.location_id = l.id
        ),
        '[]'
      ) as facilities_json
    FROM locations l
    ORDER BY l.id ASC
  `;
  const locs = db.prepare(query).all();
  res.json({ 
    locations: locs.map(l => {
      const { facilities_json, ...rest } = l;
      let facilities = [];
      try {
        if (facilities_json) facilities = JSON.parse(facilities_json);
      } catch {}
      return { ...rest, facilities: Array.isArray(facilities) ? facilities : [] };
    }) 
  });
});

// POST /api/locations — admin
router.post('/', requireAdmin, (req, res) => {
  const { name, address, phone, email, beds, facilities, lat, lng, plus_code } = req.body;
  if (!name || !address) return res.status(400).json({ error: 'Name and address required' });
  
  const parsedLat = lat != null && !isNaN(Number(lat)) ? Number(lat) : null;
  const parsedLng = lng != null && !isNaN(Number(lng)) ? Number(lng) : null;
  const parsedPlusCode = (plus_code || '').trim();

  const insertLoc = db.prepare(`
    INSERT INTO locations (name, address, phone, email, beds, lat, lng, plus_code) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);
  
  const locResult = insertLoc.run(name, address, phone || '', email || '', beds || '', parsedLat, parsedLng, parsedPlusCode);
  const locId = locResult.lastInsertRowid;
  
  const facs = facilities && facilities.length > 0 ? facilities : ['24/7 Care'];
  const insertFac = db.prepare(`INSERT INTO location_facilities (location_id, facility) VALUES (?, ?)`);
  
  facs.forEach(f => insertFac.run(locId, f));

  // Audit Log
  db.prepare(`
    INSERT INTO audit_logs (user_id, action, entity_type, entity_id, details, ip_address) 
    VALUES (?, ?, ?, ?, ?, ?)
  `).run(req.user.id, 'create', 'location', locId, `Created location: ${name}`, req.ip);

  const loc = db.prepare('SELECT * FROM locations WHERE id = ?').get(locId);
  invalidateCache('locations');
  res.status(201).json({ location: { ...loc, facilities: facs } });
});

// DELETE /api/locations/:id — admin
router.delete('/:id', requireAdmin, (req, res) => {
  db.prepare('DELETE FROM locations WHERE id = ?').run(req.params.id);
  
  // Audit Log
  db.prepare(`
    INSERT INTO audit_logs (user_id, action, entity_type, entity_id, details, ip_address) 
    VALUES (?, ?, ?, ?, ?, ?)
  `).run(req.user.id, 'delete', 'location', req.params.id, 'Deleted location', req.ip);

  invalidateCache('locations');
  res.json({ success: true });
});


// PUT /api/locations/:id — admin update location
router.put('/:id', requireAdmin, (req, res) => {
  const id = parseInt(req.params.id, 10);
  const { name, address, phone, email, beds, facilities, lat, lng, plus_code } = req.body;

  if (!name || !address) {
    return res.status(400).json({ error: 'Name and address required' });
  }

  const existing = db.prepare('SELECT * FROM locations WHERE id = ?').get(id);
  if (!existing) return res.status(404).json({ error: 'Location not found' });

  const parsedLat = lat != null && !isNaN(Number(lat)) ? Number(lat) : (existing.lat ?? null);
  const parsedLng = lng != null && !isNaN(Number(lng)) ? Number(lng) : (existing.lng ?? null);
  const parsedPlusCode = plus_code !== undefined ? plus_code.trim() : (existing.plus_code ?? '');

  db.prepare(`
    UPDATE locations 
    SET name = ?, address = ?, phone = ?, email = ?, beds = ?, lat = ?, lng = ?, plus_code = ?
    WHERE id = ?
  `).run(name.trim(), address.trim(), (phone || '').trim(), (email || '').trim(), (beds || '').trim(), parsedLat, parsedLng, parsedPlusCode, id);

  if (Array.isArray(facilities)) {
    db.prepare('DELETE FROM location_facilities WHERE location_id = ?').run(id);
    const insertFac = db.prepare('INSERT INTO location_facilities (location_id, facility) VALUES (?, ?)');
    facilities.forEach(f => {
      if (f && f.trim()) insertFac.run(id, f.trim());
    });
  }

  // Audit Log
  db.prepare(`
    INSERT INTO audit_logs (user_id, action, entity_type, entity_id, details, ip_address) 
    VALUES (?, 'update', 'location', ?, ?, ?)
  `).run(req.user.id, id, 'Updated location: ' + name, req.ip);

  const loc = db.prepare('SELECT * FROM locations WHERE id = ?').get(id);
  const facRows = db.prepare('SELECT facility FROM location_facilities WHERE location_id = ?').all(id);
  invalidateCache('locations');
  res.json({ success: true, location: { ...loc, facilities: facRows.map(r => r.facility) } });
});

export default router;
