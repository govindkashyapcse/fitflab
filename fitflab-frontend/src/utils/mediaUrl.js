/**
 * mediaUrl(key)
 *
 * Converts an S3 key (stored in DB) into a full URL.
 *
 * Rules:
 *   - null / undefined / ''          → ''          (nothing to show)
 *   - already a full URL (http/https) → returned as-is (legacy / direct URLs)
 *   - blob: URL                       → returned as-is (local preview)
 *   - anything else                   → VITE_S3_BASE_URL + '/' + key
 *
 * Set VITE_S3_BASE_URL in your .env:
 *   VITE_S3_BASE_URL=https://your-bucket.s3.ap-south-1.amazonaws.com
 */

const S3_BASE = (import.meta.env.VITE_S3_BASE_URL || '').replace(/\/+$/, '');

export function mediaUrl(key) {
  if (!key) return '';
  if (key.startsWith('blob:'))  return key;          // local object URL
  if (key.startsWith('http://') || key.startsWith('https://')) return key; // already full
  // S3 key — strip any leading slash to avoid double-slash
  const clean = key.replace(/^\/+/, '');
  return S3_BASE ? `${S3_BASE}/${clean}` : clean;
}

/**
 * isMediaKey(value)
 * Returns true when the value looks like a stored S3 key (not a full URL).
 * Useful for deciding whether to show a media element at all.
 */
export function isMediaKey(value) {
  return !!value && !value.startsWith('http') && !value.startsWith('blob:');
}
