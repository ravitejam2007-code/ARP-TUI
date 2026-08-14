import crypto from 'crypto';
import os from 'os';

const ALGORITHM = 'aes-256-gcm';
const SALT = 'arp-code-secure-storage-v2-salt';
const KEY_LEN = 32;
const ITERATIONS = 100000;

function getDerivedKey(): Buffer {
  const machineId = `${os.hostname()}-${os.userInfo().username}-arpcode`;
  return crypto.pbkdf2Sync(machineId, SALT, ITERATIONS, KEY_LEN, 'sha256');
}

export function encryptSecret(plaintext: string): string {
  if (!plaintext) return '';
  const key = getDerivedKey();
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv(ALGORITHM, key, iv);
  
  let encrypted = cipher.update(plaintext, 'utf8', 'hex');
  encrypted += cipher.final('hex');
  const authTag = cipher.getAuthTag().toString('hex');
  
  return `${iv.toString('hex')}:${authTag}:${encrypted}`;
}

export function decryptSecret(encryptedPayload: string): string {
  if (!encryptedPayload) return '';
  const parts = encryptedPayload.split(':');
  if (parts.length !== 3) return '';

  const [ivHex, authTagHex, encryptedText] = parts;
  const key = getDerivedKey();
  const iv = Buffer.from(ivHex, 'hex');
  const authTag = Buffer.from(authTagHex, 'hex');
  
  const decipher = crypto.createDecipheriv(ALGORITHM, key, iv);
  decipher.setAuthTag(authTag);
  
  let decrypted = decipher.update(encryptedText, 'hex', 'utf8');
  decrypted += decipher.final('utf8');
  return decrypted;
}
