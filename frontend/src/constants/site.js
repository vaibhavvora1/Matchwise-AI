export const SITE_URL = 'https://matchwise-ai-pi.vercel.app'
export const OG_IMAGE_URL = `${SITE_URL}/matchwise-ai-social.png`
export const LOGO_URL = `${SITE_URL}/matchwise-ai-logo.png`
export const SAME_AS = ['https://instagram.com/ivaibhavora']

/**
 * Normalize a relative route path: collapses duplicate slashes,
 * ensures a leading slash, and strips trailing slashes (except '/').
 *
 * @param {string} [path='/']
 * @returns {string}
 */
export const normalizePath = (path = '/') => {
  const raw = String(path || '/').split('?')[0].split('#')[0].trim()
  const collapsed = `/${raw}`.replace(/\/+/g, '/')
  if (collapsed === '/') return '/'
  return collapsed.replace(/\/+$/, '') || '/'
}

/**
 * Build an absolute HTTPS URL under SITE_URL.
 *
 * @param {string} [path='/']
 * @returns {string}
 */
export const buildAbsoluteUrl = (path = '/') => {
  const normalized = normalizePath(path)
  return normalized === '/' ? `${SITE_URL}/` : `${SITE_URL}${normalized}`
}

/**
 * Build a fully-qualified canonical URL from a page path.
 *
 * @param {string} [path='/'] - Absolute path, e.g. '/register' or '/'
 * @returns {string} e.g. 'https://matchwise-ai-pi.vercel.app/register'
 */
export const buildCanonicalUrl = (path = '/') => buildAbsoluteUrl(path)
