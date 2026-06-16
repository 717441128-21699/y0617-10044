import * as crypto from 'crypto';

const API_SECRET = 'order-system-secret-key-2024';

export function generateSignature(params: Record<string, string>, timestamp: string, nonce: string): string {
  const sortedKeys = Object.keys(params).sort();
  const paramString = sortedKeys.map(k => `${k}=${params[k]}`).join('&');
  const signString = `${paramString}&timestamp=${timestamp}&nonce=${nonce}&key=${API_SECRET}`;
  return crypto.createHash('sha256').update(signString).digest('hex');
}

export function verifySignature(
  params: Record<string, string>,
  timestamp: string,
  nonce: string,
  signature: string,
  maxAgeMs: number = 300000
): boolean {
  const now = Date.now();
  const ts = parseInt(timestamp, 10);
  if (isNaN(ts) || Math.abs(now - ts) > maxAgeMs) {
    return false;
  }
  const expected = generateSignature(params, timestamp, nonce);
  return crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(signature));
}
