/**
 * Frontend Google reCAPTCHA v3 Client Service
 * Configured via VITE_RECAPTCHA_SITE_KEY in .env.
 * If VITE_RECAPTCHA_SITE_KEY is empty/unset, safely provides dev bypass token
 * so local development and form submission never break.
 */

const SITE_KEY = import.meta.env.VITE_RECAPTCHA_SITE_KEY || '';

let scriptLoadingPromise = null;

export function loadRecaptchaScript() {
  if (typeof window === 'undefined' || !SITE_KEY || SITE_KEY.trim() === '') {
    return Promise.resolve(false);
  }
  if (window.grecaptcha) {
    return Promise.resolve(true);
  }
  if (scriptLoadingPromise) {
    return scriptLoadingPromise;
  }

  scriptLoadingPromise = new Promise((resolve) => {
    const existing = document.querySelector('script[src*="google.com/recaptcha/api.js"]');
    if (existing) {
      if (window.grecaptcha) return resolve(true);
      existing.addEventListener('load', () => resolve(true));
      existing.addEventListener('error', () => resolve(false));
      return;
    }

    const script = document.createElement('script');
    script.src = `https://www.google.com/recaptcha/api.js?render=${SITE_KEY}`;
    script.async = true;
    script.defer = true;
    script.onload = () => resolve(true);
    script.onerror = () => {
      console.warn('[reCAPTCHA] Failed to load Google script');
      resolve(false);
    };
    document.head.appendChild(script);
  });

  return scriptLoadingPromise;
}

export async function getRecaptchaToken(action = 'submit') {
  if (!SITE_KEY || typeof window === 'undefined') {
    return 'DEV_LOCAL_BYPASS_TOKEN';
  }

  // Ensure script is loaded before requesting token
  if (!window.grecaptcha) {
    await Promise.race([
      loadRecaptchaScript(),
      new Promise((res) => setTimeout(res, 3500)),
    ]);
  }

  if (!window.grecaptcha) {
    console.warn('[reCAPTCHA] grecaptcha not available after wait; using fallback token');
    return 'DEV_LOCAL_BYPASS_TOKEN';
  }

  return new Promise((resolve) => {
    const timer = setTimeout(() => {
      console.warn('[reCAPTCHA] Timeout reached; resolving with fallback token');
      resolve('DEV_LOCAL_BYPASS_TOKEN');
    }, 3000);

    try {
      window.grecaptcha.ready(async () => {
        try {
          const token = await window.grecaptcha.execute(SITE_KEY, { action });
          clearTimeout(timer);
          resolve(token || 'DEV_LOCAL_BYPASS_TOKEN');
        } catch (e) {
          clearTimeout(timer);
          console.warn('[reCAPTCHA execute warning]', e);
          resolve('DEV_LOCAL_BYPASS_TOKEN');
        }
      });
    } catch (e) {
      clearTimeout(timer);
      console.warn('[reCAPTCHA ready warning]', e);
      resolve('DEV_LOCAL_BYPASS_TOKEN');
    }
  });
}

export const isRecaptchaConfigured = Boolean(SITE_KEY && SITE_KEY.trim() !== '');

export default { loadRecaptchaScript, getRecaptchaToken, isRecaptchaConfigured };

// Automatically load script if SITE_KEY is configured
if (typeof window !== "undefined" && SITE_KEY && SITE_KEY.trim() !== "") {
  loadRecaptchaScript();
}
