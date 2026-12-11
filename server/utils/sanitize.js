/**
 * Lightweight Input Sanitization Utility (XSS Prevention)
 * Strips dangerous HTML/script characters from user-submitted strings
 * before storing in the database.
 */
export function sanitize(str) {
  if (!str || typeof str !== 'string') return str;
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#x27;')
    .replace(/\//g, '&#x2F;');
}

export default sanitize;
