export const SITE_URL = 'https://matchwise-ai-pi.vercel.app'

/**
 * Build a fully-qualified canonical URL from a page path.
 *
 * @param {string} [path='/'] - Absolute path, e.g. '/register' or '/'
 * @returns {string} e.g. 'https://matchwise-ai.vrvora11.workers.dev/register'
 */
export const buildCanonicalUrl = (path = '/') => {
  if (!path || path === '/') return `${SITE_URL}/`
  const cleanPath = path.startsWith('/') ? path : `/${path}`
  return `${SITE_URL}${cleanPath}`
}
