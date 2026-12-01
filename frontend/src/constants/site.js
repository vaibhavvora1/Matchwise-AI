/**
 * Single source-of-truth for the production site origin.
 *
 * Uses VITE_SITE_URL if configured in environment, otherwise falls back
 * to the production deployment URL.
 */
export const SITE_URL = (
  (typeof import.meta !== 'undefined' && import.meta.env && import.meta.env.VITE_SITE_URL) ||
  'https://matchwise-ai-latest.onrender.com'
).replace(/\/+$/, '')

/**
 * Build a fully-qualified canonical URL from a page path.
 *
 * @param {string} [path='/'] - Absolute path, e.g. '/register' or '/'
 * @returns {string} e.g. 'https://matchwise-ai-latest.onrender.com/register'
 */
export const buildCanonicalUrl = (path = '/') => {
  if (!path || path === '/') return `${SITE_URL}/`
  const cleanPath = path.startsWith('/') ? path : `/${path}`
  return `${SITE_URL}${cleanPath}`
}
