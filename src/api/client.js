// Central API client — talks to our Express backend
const API_URL = (typeof import.meta !== 'undefined' && import.meta.env?.VITE_API_URL) || (typeof window !== 'undefined' ? (window.location.port === '5173' || window.location.port === '5174' ? `${window.location.protocol}//${window.location.hostname}:4000` : window.location.origin) : 'http://localhost:4000');
export const BASE = `${API_URL.replace(/\/$/, '')}/api`;

export function getMediaUrl(url) {
  if (!url) return '';
  if (url.startsWith('http://') || url.startsWith('https://') || url.startsWith('data:')) {
    return url;
  }
  const origin = API_URL.replace(/\/$/, '');
  const path = url.startsWith('/') ? url : `/${url}`;
  return `${origin}${path}`;
}


function getCookie(name) {
  if (typeof document === 'undefined') return null;
  const match = document.cookie.match(new RegExp('(^|;\\s*)(' + name + ')=([^;]*)'));
  return match ? decodeURIComponent(match[3]) : null;
}

function getToken() {
  if (typeof window === "undefined") return null;
  const candidates = [
    localStorage.getItem("va_token"),
    localStorage.getItem("token"),
    sessionStorage.getItem("va_token"),
    sessionStorage.getItem("token"),
    getCookie("va_token"),
    getCookie("token")
  ];
  return candidates.find(t => typeof t === "string" && t.split(".").length === 3) || candidates.find(Boolean) || null;
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function apiFetch(endpoint, options = {}, retries = 2) {
  const token = getToken();
  const csrfToken = getCookie('_ashram_csrf');
  const sessionToken = typeof sessionStorage !== 'undefined'
    ? (sessionStorage.getItem('_ashram_session_token') || getCookie('_ashram_session_token'))
    : null;
  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(csrfToken ? { 'X-CSRF-Token': csrfToken } : {}),
    ...(sessionToken ? { 'X-Session-Token': sessionToken } : {}),
    ...(options.headers || {})
  };

  let lastError;
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const response = await fetch(`${BASE}${endpoint}`, {
        credentials: 'include',
        ...options,
        headers
      });

      // Handle session expiration
      if (response.status === 401 && !endpoint.includes('/auth/login')) {
        if (typeof window !== 'undefined') {
          localStorage.removeItem('va_token');
          localStorage.removeItem('va_user');
          localStorage.removeItem('va_session_start');
          localStorage.removeItem('va_last_active');
          window.dispatchEvent(new CustomEvent('va_session_expired', { detail: { reason: 'unauthorized' } }));
        }
      }

      // Retry on transient server errors (502, 503, 504) for idempotent GET requests
      const isTransientServerError = [502, 503, 504].includes(response.status);
      const isIdempotent = !options.method || options.method.toUpperCase() === 'GET' || options.method.toUpperCase() === 'HEAD';

      if (isTransientServerError && isIdempotent && attempt < retries) {
        await sleep(300 * Math.pow(2, attempt) + Math.random() * 100);
        continue;
      }

      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        const error = new Error(data.error || 'Request failed');
        error.code = data.code;
        error.status = response.status;
        error.details = data;
        throw error;
      }

      return data;
    } catch (err) {
      lastError = err;
      const isNetworkError = err.name === 'TypeError' || err.message?.includes('fetch') || err.message?.includes('network');
      const isIdempotent = !options.method || options.method.toUpperCase() === 'GET' || options.method.toUpperCase() === 'HEAD';

      // Automatically retry network glitches with exponential backoff
      if (isNetworkError && isIdempotent && attempt < retries) {
        await sleep(350 * Math.pow(2, attempt) + Math.random() * 150);
        continue;
      }

      throw err;
    }
  }

  throw lastError;
}


// ─── Hardware Disk Caching & Fast Delta Scanning Engine ──────────────────────
// Stores page & API states in persistent hardware disk storage (localStorage)
// Provides instant 0ms loads on previously visited pages & selective background delta updates.
const syncChannel = (typeof window !== "undefined" && "BroadcastChannel" in window)
  ? new BroadcastChannel("ashram_hardware_sync")
  : null;

const pendingVisibilityRefetches = new Set();
if (typeof document !== "undefined") {
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible" && pendingVisibilityRefetches.size > 0) {
      const endpoints = Array.from(pendingVisibilityRefetches);
      pendingVisibilityRefetches.clear();
      endpoints.forEach(ep => {
        window.dispatchEvent(new CustomEvent("cache_updated", { detail: { endpoint: ep, delta: true } }));
        if (ep.includes("gallery")) window.dispatchEvent(new CustomEvent("gallery_updated", { detail: { endpoint: ep } }));
      });
    }
  });
}

// In-memory quick lookup cache
const memoryFastCache = new Map();

export async function cachedApiFetch(endpoint, ttlMs = 180 * 1000) {
  const token = getToken();
  if (token) {
    return apiFetch(endpoint);
  }

  const diskKey = `va_hw_disk_${endpoint}`;

  // 1. Hardware disk cache check (0ms instant load for returning pages)
  if (typeof window !== "undefined") {
    try {
      const cachedStr = localStorage.getItem(diskKey) || sessionStorage.getItem(diskKey);
      if (cachedStr) {
        const item = JSON.parse(cachedStr);
        const age = Date.now() - item.ts;

        // Serve instantly in 0ms from hardware disk!
        // Background delta scan: 3s for gallery changes, 20s for general endpoints
        const deltaThreshold = endpoint.includes("gallery") ? 3 * 1000 : 20 * 1000;
        if (age > deltaThreshold) {
          apiFetch(endpoint).then((fresh) => {
            const freshPayload = JSON.stringify(fresh);
            if (freshPayload !== item.fingerprint) {
              // Only update hardware cache and fire UI events if the data ACTUALLY changed!
              const freshRecord = { data: fresh, ts: Date.now(), fingerprint: freshPayload };
              try { localStorage.setItem(diskKey, JSON.stringify(freshRecord)); } catch {}
              try { sessionStorage.setItem(diskKey, JSON.stringify(freshRecord)); } catch {}
              memoryFastCache.set(endpoint, fresh);

              // Broadcast delta change to update loaded page selectively
              window.dispatchEvent(new CustomEvent("cache_updated", { detail: { endpoint, delta: true } }));
              if (endpoint.includes("gallery")) {
                window.dispatchEvent(new CustomEvent("gallery_updated", { detail: { endpoint, delta: true } }));
              }
            }
          }).catch(() => {});
        }
        return item.data;
      }
    } catch (e) {}
  }

  // 2. Fetch fresh from network if not in hardware cache
  const fresh = await apiFetch(endpoint);
  if (typeof window !== "undefined") {
    try {
      const record = { data: fresh, ts: Date.now(), fingerprint: JSON.stringify(fresh) };
      localStorage.setItem(diskKey, JSON.stringify(record));
      sessionStorage.setItem(diskKey, JSON.stringify(record));
      memoryFastCache.set(endpoint, fresh);
    } catch (e) {}
  }
  return fresh;
}

export function invalidateCache(endpoint) {
  if (typeof window === "undefined") return;

  try {
    memoryFastCache.clear();
    const clean = endpoint ? endpoint.replace(/^\//, "") : "";
    // Clean hardware storage
    [localStorage, sessionStorage].forEach(storage => {
      try {
        const keys = Object.keys(storage).filter(k => k.startsWith("va_hw_") || k.startsWith("va_hw_disk_"));
        keys.forEach(k => {
          if (!endpoint || k.includes(clean)) storage.removeItem(k);
        });
      } catch {}
    });

    // Notify current window
    window.dispatchEvent(new CustomEvent("cache_updated", { detail: { endpoint, delta: true } }));
    if (!endpoint || endpoint.includes("gallery")) {
      window.dispatchEvent(new CustomEvent("gallery_updated", { detail: { endpoint, delta: true } }));
      localStorage.setItem("va_gallery_sync_ts", Date.now().toString());
    }

    // Broadcast across all other open tabs/windows via hardware sync channel
    syncChannel?.postMessage({ type: "delta_sync", endpoint, timestamp: Date.now() });
  } catch (e) {}
}

// Global listener for cross-tab hardware delta updates
if (typeof window !== "undefined" && syncChannel) {
  syncChannel.onmessage = (event) => {
    if (event.data?.type === "delta_sync") {
      const ep = event.data.endpoint || "";
      if (document.hidden) {
        pendingVisibilityRefetches.add(ep);
      } else {
        window.dispatchEvent(new CustomEvent("cache_updated", { detail: { endpoint: ep, delta: true } }));
        if (!ep || ep.includes("gallery")) {
          window.dispatchEvent(new CustomEvent("gallery_updated", { detail: { endpoint: ep, delta: true } }));
        }
      }
    }
  };
}

// ─── Authentication ──────────────────────────────────────────────────────────
export const authApi = {
  login: (email, password) =>
    apiFetch('/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) }),
  register: (name, email, password, phone, pan_number, address) =>
    apiFetch('/auth/register', { method: 'POST', body: JSON.stringify({ name, email, password, phone, pan_number, address }) }),
  googleLogin: (data, maybeEmail, maybeName) => {
    let payload;
    if (typeof data === 'string') {
      payload = data.includes('@') ? { email: data, name: maybeEmail } : { credential: data };
    } else if (typeof data === 'object' && data !== null) {
      payload = data;
    } else {
      payload = { email: maybeEmail, name: maybeName };
    }
    return apiFetch('/auth/google', { method: 'POST', body: JSON.stringify(payload) });
  },
  google: (data, maybeEmail, maybeName) => authApi.googleLogin(data, maybeEmail, maybeName),
  me: () => apiFetch('/auth/me'),
  getMe: () => apiFetch('/auth/me'),
  getAuditLogs: () => apiFetch('/auth/audit-logs'),
  updateProfile: (data) =>
    apiFetch('/auth/profile', { method: 'PUT', body: JSON.stringify(data) }),
  forgotPassword: (email) =>
    apiFetch('/auth/forgot-password', { method: 'POST', body: JSON.stringify({ email }) }),
  resetPassword: (token, password) =>
    apiFetch('/auth/reset-password', { method: 'POST', body: JSON.stringify({ token, password }) }),
  downloadDbBackup: () => {
    const token = getToken();
    return fetch(`${BASE}/auth/db-backup`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    }).then(async r => {
      if (!r.ok) {
        const d = await r.json().catch(() => ({}));
        throw new Error(d.error || 'Failed to download database backup');
      }
      return r.blob();
    });
  },
  getUsers: () => apiFetch('/auth/users'),
  getAdminUsers: () => apiFetch('/auth/users'),
  getMyApplications: () => apiFetch('/auth/my-applications'),
  exportMyData: () => apiFetch('/auth/export-my-data'),
};

// ─── Donations ───────────────────────────────────────────────────────────────
// ─── Razorpay Standard Checkout API ──────────────────────────────────────
export const razorpayApi = {
  createOrder: (data) => apiFetch('/create-order', { method: 'POST', body: JSON.stringify(data) }),
  verifyPayment: (data) => apiFetch('/verify-payment', { method: 'POST', body: JSON.stringify(data) }),
  getConfig: () => apiFetch('/donations/razorpay/config'),
};

export const donationsApi = {
  getRazorpayConfig: () => apiFetch('/donations/razorpay/config'),
  createRazorpayOrder: (data) => apiFetch('/donations/razorpay/create-order', { method: 'POST', body: JSON.stringify(data) }),
  verifyRazorpayPayment: (data) => apiFetch('/donations/razorpay/verify-payment', { method: 'POST', body: JSON.stringify(data) }),
  getTaxProfile: () => apiFetch('/donations/tax-profile'),
  getStatus: (id) => apiFetch(`/donations/${encodeURIComponent(id)}/status`),
  getMyDonations: () => apiFetch('/donations/my'),
  resendReceipt: (id) => apiFetch(`/donations/${id}/resend-receipt`, { method: 'POST' }),
  getAllDonations: () => apiFetch('/donations/all'),
  getStats: () => cachedApiFetch('/donations/stats'),
  getRecentWall: () => cachedApiFetch('/donations/recent-wall'),
  getPendingVerification: () => apiFetch('/admin/donations/pending-verification'),
  getReconciliation: () => apiFetch('/donations/reconciliation'),
  verifyDonation: (id, data) => apiFetch(`/admin/donations/${id}/verify`, { method: 'POST', body: JSON.stringify(data) }),
  rejectDonation: (id, data) => apiFetch(`/admin/donations/${id}/reject`, { method: 'POST', body: JSON.stringify(data) }),
  verifyReceipt: (query) => apiFetch(`/donations/verify/${encodeURIComponent(query)}`),
  updateDetails: (id, data) => apiFetch(`/admin/donations/${id}/details`, { method: 'PATCH', body: JSON.stringify(data) }),
};

// ─── Gallery ─────────────────────────────────────────────────────────────────
export const galleryApi = {
  getAll: (bypassCache = false) => {
    const token = getToken();
    const shouldBypass = bypassCache || Boolean(token);
    const antiCache = shouldBypass ? `?_t=${Date.now()}` : '';
    return shouldBypass ? apiFetch(`/gallery${antiCache}`) : cachedApiFetch('/gallery');
  },
  createAlbum: async (data) => {
    const res = await apiFetch('/gallery/album', { method: 'POST', body: JSON.stringify(data) });
    invalidateCache('/gallery');
    return res;
  },
  uploadMedia: (albumId, file, caption, onProgress) => {
    const token = getToken();
    const fd = new FormData();
    fd.append('file', file);
    fd.append('caption', caption || file.name);

    return new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      xhr.withCredentials = true;
      xhr.open('POST', `${BASE}/gallery/album/${albumId}/upload`);
      if (token) xhr.setRequestHeader('Authorization', `Bearer ${token}`);
      const csrf = getCookie('_ashram_csrf');
      if (csrf) xhr.setRequestHeader('X-CSRF-Token', csrf);
      const sessionTk = typeof sessionStorage !== 'undefined' ? sessionStorage.getItem('_ashram_session_token') : null;
      if (sessionTk) xhr.setRequestHeader('X-Session-Token', sessionTk);

      xhr.upload.onprogress = (e) => {
        if (e.lengthComputable) {
          const pct = Math.round((e.loaded / e.total) * 100);
          onProgress?.({ loaded: e.loaded, total: e.total, percent: pct });
          if (typeof window !== 'undefined') {
            window.dispatchEvent(new CustomEvent('media_upload_progress', {
              detail: { percent: pct, loaded: e.loaded, total: e.total, filename: file.name }
            }));
          }
        }
      };

      xhr.onload = () => {
        if (xhr.status >= 200 && xhr.status < 300) {
          if (typeof window !== 'undefined') {
            window.dispatchEvent(new CustomEvent('media_upload_complete', { detail: { filename: file.name } }));
          }
          invalidateCache('/gallery');
          try {
            resolve(JSON.parse(xhr.responseText));
          } catch {
            resolve({});
          }
        } else {
          let msg = 'Upload failed';
          try {
            const p = JSON.parse(xhr.responseText);
            if (p.error) msg = p.error;
          } catch {}
          const err = new Error(msg);
          if (typeof window !== 'undefined') {
            window.dispatchEvent(new CustomEvent('media_upload_error', { detail: { error: err.message } }));
          }
          reject(err);
        }
      };

      xhr.onerror = () => {
        const err = new Error('Network error during upload');
        if (typeof window !== 'undefined') {
          window.dispatchEvent(new CustomEvent('media_upload_error', { detail: { error: err.message } }));
        }
        reject(err);
      };

      xhr.send(fd);
    });
  },
  addByUrl: async (albumId, url, caption, media_type, album_title) => {
    const res = await apiFetch(`/gallery/album/${encodeURIComponent(albumId)}/url`, {
      method: 'POST',
      body: JSON.stringify({
        url,
        caption,
        media_type: media_type || (url.includes('youtube') || url.includes('youtu.be') || url.includes('.mp4') ? 'video' : 'image'),
        album_title
      })
    });
    invalidateCache('/gallery');
    return res;
  },
  addMediaByUrl: (albumId, url, caption, media_type, album_title) =>
    galleryApi.addByUrl(albumId, url, caption, media_type, album_title),
  updatePosition: async (mediaId, display_order) => {
    const res = await apiFetch(`/gallery/media/${mediaId}/position`, {
      method: 'PATCH',
      body: JSON.stringify({ display_order: parseInt(display_order, 10) })
    });
    invalidateCache('/gallery');
    return res;
  },
  setCover: async (mediaId) => {
    const res = await apiFetch(`/gallery/media/${mediaId}/set-cover`, { method: 'PATCH' });
    invalidateCache('/gallery');
    return res;
  },
  deleteMedia: async (mediaId, options = {}) => {
    const urlQuery = options?.url ? `?url=${encodeURIComponent(options.url)}` : '';
    const res = await apiFetch(`/gallery/media/${mediaId}${urlQuery}`, {
      method: 'DELETE',
      body: options?.url ? JSON.stringify({ url: options.url }) : undefined
    });
    invalidateCache('/gallery');
    return res;
  },
  deleteAlbum: async (albumId) => {
    const res = await apiFetch(`/gallery/album/${albumId}`, { method: 'DELETE' });
    invalidateCache('/gallery');
    return res;
  },
  submitUploadRequest: (file, album_title, caption) => {
    const token = getToken();
    const fd = new FormData();
    fd.append('file', file);
    if (album_title) fd.append('album_title', album_title);
    if (caption) fd.append('caption', caption);
    return fetch(`${BASE}/gallery/upload-request`, {
      method: 'POST',
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      body: fd
    }).then(async r => {
      const d = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(d.error || 'Upload request failed');
      invalidateCache('/gallery');
      return d;
    });
  },
  getRequests: () => apiFetch('/gallery/requests'),
  approveRequest: async (id) => {
    const res = await apiFetch(`/gallery/requests/${id}/approve`, { method: 'POST' });
    invalidateCache('/gallery');
    return res;
  },
  rejectRequest: async (id, reason) => {
    const res = await apiFetch(`/gallery/requests/${id}/reject`, { method: 'POST', body: JSON.stringify({ reason }) });
    invalidateCache('/gallery');
    return res;
  },
};

// ─── Locations ────────────────────────────────────────────────────────────────
export const locationsApi = {
  getAll: () => cachedApiFetch('/locations'),
  create: (data) =>
    apiFetch('/locations', { method: 'POST', body: JSON.stringify(data) }),
  update: (id, data) =>
    apiFetch(`/locations/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  delete: (id) =>
    apiFetch(`/locations/${id}`, { method: 'DELETE' }),
  suggest: (q) =>
    apiFetch(`/locations/suggest?q=${encodeURIComponent(q)}`),
  reverseGeocode: (lat, lng) =>
    apiFetch(`/locations/reverse-geocode?lat=${lat}&lng=${lng}`),
};

// ─── Volunteer ────────────────────────────────────────────────────────────────
export const volunteerApi = {
  submit: (data) => apiFetch('/volunteer', { method: 'POST', body: JSON.stringify(data) }),
  getAll: () => apiFetch('/volunteer'),
  create: (data) => apiFetch('/volunteer', { method: 'POST', body: JSON.stringify(data) }),
  update: (id, data) => apiFetch(`/volunteer/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  delete: (id) => apiFetch(`/volunteer/${id}`, { method: 'DELETE' })
};

// ─── Registrations ────────────────────────────────────────────────────────────
export const registrationsApi = {
  submit: (data) => apiFetch('/registrations', { method: 'POST', body: JSON.stringify(data) }),
  getAll: () => apiFetch('/registrations'),
  create: (data) => apiFetch('/registrations', { method: 'POST', body: JSON.stringify(data) }),
  update: (id, data) => apiFetch(`/registrations/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  delete: (id) => apiFetch(`/registrations/${id}`, { method: 'DELETE' })
};

// ─── Contact ──────────────────────────────────────────────────────────────────
export const contactApi = {
  submit: (data) => apiFetch('/contact', { method: 'POST', body: JSON.stringify(data) }),
  getAll: () => apiFetch('/contact'),
  reply: (id, data) => apiFetch(`/contact/${id}/reply`, { method: 'POST', body: JSON.stringify(data) })
};

// ─── Newsletter ───────────────────────────────────────────────────────────────
export const newsletterApi = {
  subscribe: (email) => apiFetch('/newsletter/subscribe', { method: 'POST', body: JSON.stringify({ email }) }),
  getSubscribers: () => apiFetch('/newsletter/subscribers'),
  deleteSubscriber: (id) => apiFetch(`/newsletter/subscribers/${id}`, { method: 'DELETE' }),
};

// ─── Events ───────────────────────────────────────────────────────────────────
export const eventsApi = {
  getAll: () => cachedApiFetch('/events'),
  create: (data) => apiFetch('/events', { method: 'POST', body: JSON.stringify(data) }),
  update: (id, data) => apiFetch(`/events/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  delete: (id) => apiFetch(`/events/${id}`, { method: 'DELETE' }),
  rsvp: (id, name, email, phone) => apiFetch(`/events/${id}/rsvp`, { method: 'POST', body: JSON.stringify({ name, email, phone }) }),
  subscribeNotifications: (clientId) => apiFetch('/events/subscribe-notifications', { method: 'POST', body: JSON.stringify({ client_id: clientId }) }),
  getNotificationStatus: () => apiFetch('/events/notifications/status'),
};

// ─── Media Submissions ────────────────────────────────────────────────────────
export const mediaSubmissionsApi = {
  submit: (formData, onProgress) => {
    const filename = formData.get('media')?.name || 'Media file';
    return new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      xhr.withCredentials = true;
      xhr.open('POST', `${BASE}/media-submissions`);
      const token = getToken();
      if (token) xhr.setRequestHeader('Authorization', `Bearer ${token}`);
      const csrf = getCookie('_ashram_csrf');
      if (csrf) xhr.setRequestHeader('X-CSRF-Token', csrf);
      const sessionTk = typeof sessionStorage !== 'undefined' ? sessionStorage.getItem('_ashram_session_token') : null;
      if (sessionTk) xhr.setRequestHeader('X-Session-Token', sessionTk);

      xhr.upload.onprogress = (e) => {
        if (e.lengthComputable) {
          const pct = Math.round((e.loaded / e.total) * 100);
          onProgress?.({ loaded: e.loaded, total: e.total, percent: pct });
          if (typeof window !== 'undefined') {
            window.dispatchEvent(new CustomEvent('media_upload_progress', {
              detail: { percent: pct, loaded: e.loaded, total: e.total, filename }
            }));
          }
        }
      };

      xhr.onload = () => {
        if (xhr.status >= 200 && xhr.status < 300) {
          if (typeof window !== 'undefined') {
            window.dispatchEvent(new CustomEvent('media_upload_complete', { detail: { filename } }));
          }
          try {
            resolve(JSON.parse(xhr.responseText));
          } catch {
            resolve({});
          }
        } else if (xhr.status === 413) {
          const err = new Error('File exceeds the maximum upload limit (100MB). Please choose a smaller or compressed video/photo.');
          if (typeof window !== 'undefined') window.dispatchEvent(new CustomEvent('media_upload_error', { detail: { error: err.message } }));
          reject(err);
        } else if (xhr.status === 507) {
          const err = new Error('Media submission queue is temporarily full to protect storage. Submissions will reopen after review.');
          if (typeof window !== 'undefined') window.dispatchEvent(new CustomEvent('media_upload_error', { detail: { error: err.message } }));
          reject(err);
        } else {
          let msg = 'Media submission failed. Please ensure file is valid JPG, PNG, WEBP, MP4 or WEBM.';
          try {
            const p = JSON.parse(xhr.responseText);
            if (p.error) msg = p.error;
          } catch {}
          const err = new Error(msg);
          if (typeof window !== 'undefined') window.dispatchEvent(new CustomEvent('media_upload_error', { detail: { error: err.message } }));
          reject(err);
        }
      };

      xhr.onerror = () => {
        const err = new Error('Network error during media upload. Please check your connection.');
        if (typeof window !== 'undefined') window.dispatchEvent(new CustomEvent('media_upload_error', { detail: { error: err.message } }));
        reject(err);
      };

      xhr.send(formData);
    });
  },
  getStatus: (id) => apiFetch(`/media-submissions/status/${id}`),
  getAdminSubmissions: (status) => {
    const q = status && status !== 'ALL' ? `?status=${status}&_t=${Date.now()}` : `?_t=${Date.now()}`;
    return apiFetch(`/admin/media-submissions${q}`);
  },
  getSubmission: (id) => apiFetch(`/admin/media-submissions/${id}?_t=${Date.now()}`),
  approve: async (id, data) => {
    const res = await apiFetch(`/admin/media-submissions/${id}/approve`, { method: 'POST', body: JSON.stringify(data) });
    invalidateCache('/gallery');
    invalidateCache('/admin/media-submissions');
    return res;
  },
  reject: async (id, data) => {
    const res = await apiFetch(`/admin/media-submissions/${id}/reject`, { method: 'POST', body: JSON.stringify(data) });
    invalidateCache('/gallery');
    invalidateCache('/admin/media-submissions');
    return res;
  },
  delete: async (id) => {
    const res = await apiFetch(`/admin/media-submissions/${id}`, { method: 'DELETE' });
    invalidateCache('/gallery');
    invalidateCache('/admin/media-submissions');
    return res;
  },
};

// ─── Community Reflections / Reviews ──────────────────────────────────────────
export const reviewsApi = {
  getApproved: (bypassCache = false) => (bypassCache || Boolean(getToken())) ? apiFetch('/reviews') : cachedApiFetch('/reviews'),
  submit: async (data) => {
    const res = await apiFetch('/reviews', { method: 'POST', body: JSON.stringify(data) });
    invalidateCache('/reviews');
    return res;
  },
  getAll: (status) => apiFetch(`/reviews/all${status ? '?status=' + status : ''}`),
  approve: async (id) => {
    const res = await apiFetch(`/reviews/${id}/approve`, { method: 'PATCH' });
    invalidateCache('/reviews');
    return res;
  },
  reject: async (id) => {
    const res = await apiFetch(`/reviews/${id}/reject`, { method: 'PATCH' });
    invalidateCache('/reviews');
    return res;
  },
  delete: async (id) => {
    const res = await apiFetch(`/reviews/${id}`, { method: 'DELETE' });
    invalidateCache('/reviews');
    return res;
  },
};


// ─── Annadaan / Meal Sponsorship ──────────────────────────────────────────
export const mealApi = {
  getCalendar: (month) => apiFetch(`/meals/calendar${month ? '?month=' + month : ''}`),
  createBooking: (data) => apiFetch('/meals/create-booking', { method: 'POST', body: JSON.stringify(data) }),
  verifyPayment: (data) => apiFetch('/meals/verify-payment', { method: 'POST', body: JSON.stringify(data) }),
  getAllAdmin: () => apiFetch('/meals/admin/all'),
  createManualAdmin: (data) => apiFetch('/meals/admin/manual', { method: 'POST', body: JSON.stringify(data) }),
  deleteAdmin: (id) => apiFetch(`/meals/admin/${id}`, { method: 'DELETE' }),
};

// ─── Elder Health & Daily Vitals ──────────────────────────────────────────
export const elderHealthApi = {
  getLogs: (params = {}) => {
    const q = new URLSearchParams(params).toString();
    return apiFetch(`/admin/elder-health${q ? '?' + q : ''}`);
  },
  addLog: (data) => apiFetch('/admin/elder-health', { method: 'POST', body: JSON.stringify(data) }),
  getResidents: () => apiFetch('/admin/elder-health/residents'),
  deleteLog: (id) => apiFetch(`/admin/elder-health/${id}`, { method: 'DELETE' }),
};

export default apiFetch;
