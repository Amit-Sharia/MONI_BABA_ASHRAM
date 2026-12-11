import crypto from 'crypto';

let cachedKeyBuffer = null;

function getKey() {
  if (cachedKeyBuffer) return cachedKeyBuffer;
  const rawKey = process.env.ENCRYPTION_KEY;
  if (!rawKey) {
    if (process.env.NODE_ENV === 'production') {
      throw new Error('FATAL: ENCRYPTION_KEY environment variable is missing.');
    }
    // Fallback key for dev if somehow missing
    cachedKeyBuffer = crypto.createHash('sha256').update('ashram-dev-encryption-key-2026').digest();
    return cachedKeyBuffer;
  }

  // If 64 hex characters (32 bytes)
  if (/^[0-9a-fA-F]{64}$/.test(rawKey.trim())) {
    cachedKeyBuffer = Buffer.from(rawKey.trim(), 'hex');
  } else {
    // Hash to 32 bytes
    cachedKeyBuffer = crypto.createHash('sha256').update(rawKey).digest();
  }
  return cachedKeyBuffer;
}

/**
 * Encrypt a plaintext string using AES-256-GCM.
 * Output format: enc:gcm:<ivHex>:<authTagHex>:<ciphertextHex>
 */
export function encrypt(text) {
  if (text === null || text === undefined || text === '') return text;
  const str = String(text).trim();
  if (str.startsWith('enc:gcm:')) return str; // Already encrypted

  try {
    const iv = crypto.randomBytes(12); // 96-bit IV recommended for GCM
    const cipher = crypto.createCipheriv('aes-256-gcm', getKey(), iv);
    let ciphertext = cipher.update(str, 'utf8', 'hex');
    ciphertext += cipher.final('hex');
    const authTag = cipher.getAuthTag().toString('hex');
    return `enc:gcm:${iv.toString('hex')}:${authTag}:${ciphertext}`;
  } catch (err) {
    console.error('[CryptoService] Encryption error:', err.message);
    throw new Error('Failed to encrypt sensitive data at rest', { cause: err });
  }
}

/**
 * Decrypt an AES-256-GCM encrypted string.
 * If input is not encrypted (e.g. legacy plain text), returns as-is.
 */
export function decrypt(encryptedText) {
  if (!encryptedText) return encryptedText;
  const str = String(encryptedText).trim();
  if (!str.startsWith('enc:gcm:')) {
    return str; // Legacy plain text fallback
  }

  try {
    const parts = str.slice('enc:gcm:'.length).split(':');
    if (parts.length !== 3) return str;
    const [ivHex, authTagHex, ciphertextHex] = parts;

    const decipher = crypto.createDecipheriv(
      'aes-256-gcm',
      getKey(),
      Buffer.from(ivHex, 'hex')
    );
    decipher.setAuthTag(Buffer.from(authTagHex, 'hex'));
    let decrypted = decipher.update(ciphertextHex, 'hex', 'utf8');
    decrypted += decipher.final('utf8');
    return decrypted;
  } catch (err) {
    console.warn('[CryptoService] Decryption failed (invalid key or corrupted data):', err.message);
    return str;
  }
}

/**
 * Mask PAN: e.g. "ABCDE1234F" -> "XXXXX1234F"
 */
export function maskPan(pan) {
  if (!pan) return pan;
  const dec = decrypt(pan);
  if (dec.length !== 10) return dec;
  return 'XXXXX' + dec.slice(5);
}

/**
 * Mask Phone: e.g. "+91 9876543210" -> "••••••3210"
 */
export function maskPhone(phone) {
  if (!phone) return phone;
  const dec = decrypt(phone);
  if (dec.length < 4) return dec;
  return '••••••' + dec.slice(-4);
}

export default {
  encrypt,
  decrypt,
  maskPan,
  maskPhone
};
