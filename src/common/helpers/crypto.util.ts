import { randomBytes, createCipheriv, createDecipheriv } from 'crypto';

const ALGO = 'aes-256-gcm';

// Lazy load KEY to ensure ConfigModule has loaded environment variables
function getKey(): Buffer {
  const masterKeyBase64 = process.env.MASTER_KEY_BASE64;
  if (!masterKeyBase64) {
    throw new Error('MASTER_KEY_BASE64 environment variable is not set');
  }
  const key = Buffer.from(masterKeyBase64, 'base64');
  if (key.length !== 32) {
    throw new Error('MASTER_KEY_BASE64 must be 32 bytes');
  }
  return key;
}

export function encryptText(plain: string) {
  const iv = randomBytes(12); // 96-bit nonce
  const cipher = createCipheriv(ALGO, getKey(), iv);
  const ciphertext = Buffer.concat([
    cipher.update(plain, 'utf8'),
    cipher.final(),
  ]);
  const tag = cipher.getAuthTag();
  return {
    cipher: ciphertext.toString('base64'),
    iv: iv.toString('base64'),
    tag: tag.toString('base64'),
  };
}

export function decryptText(cipherB64: string, ivB64: string, tagB64: string) {
  const iv = Buffer.from(ivB64, 'base64');
  const tag = Buffer.from(tagB64, 'base64');
  const cipherBuf = Buffer.from(cipherB64, 'base64');
  const decipher = createDecipheriv(ALGO, getKey(), iv);
  decipher.setAuthTag(tag);
  const plain = Buffer.concat([decipher.update(cipherBuf), decipher.final()]);
  return plain.toString('utf8');
}
