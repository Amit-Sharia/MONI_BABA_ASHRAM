/**
 * Google reCAPTCHA Verification Service
 * Supports Google reCAPTCHA v2 / v3.
 * Safely bypassed in development or when RECAPTCHA_SECRET_KEY is unset.
 */

export async function verifyRecaptcha(token, remoteIp = null) {
  const secret = process.env.RECAPTCHA_SECRET_KEY;

  // If secret key is empty, unset, or placeholder, safely bypass in local development
  if (!secret || secret.trim() === '' || secret.startsWith('your-') || secret === 'placeholder') {
    return { success: true, bypassed: true, message: 'reCAPTCHA disabled (dev mode - no secret key)' };
  }

  // If token is missing and secret IS configured, reject
  if (!token) {
    return { success: false, error: 'reCAPTCHA verification failed: missing security token.' };
  }

  // Dev bypass token allows testing in dev environment
  if (token === 'DEV_LOCAL_BYPASS_TOKEN' && process.env.NODE_ENV !== 'production') {
    return { success: true, bypassed: true };
  }

  try {
    const params = new URLSearchParams();
    params.append('secret', secret);
    params.append('response', token);

    // Support Cloudflare CF-Connecting-IP & clean IPv6-mapped IPv4 addresses
    let clientIp = remoteIp;
    if (clientIp && typeof clientIp === 'string') {
      if (clientIp.startsWith('::ffff:')) {
        clientIp = clientIp.substring(7);
      }
      params.append('remoteip', clientIp);
    }

    const res = await fetch('https://www.google.com/recaptcha/api/siteverify', {
      method: 'POST',
      body: params,
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' }
    });

    const data = await res.json();
    if (data.success) {
      return { success: true, score: data.score, hostname: data.hostname };
    } else {
      const errs = data['error-codes'] ? data['error-codes'].join(', ') : 'Verification unsuccessful';
      return { success: false, error: `reCAPTCHA validation failed: ${errs}` };
    }
  } catch (err) {
    console.error('[reCAPTCHA Service Error]', err.message);
    return { success: false, error: 'reCAPTCHA service is temporarily unreachable.' };
  }
}

export default { verifyRecaptcha };
