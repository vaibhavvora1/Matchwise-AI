/**
 * Format raw API errors into clean, user-friendly messages for the UI
 */
export const getErrorMessage = (
  error,
  fallbackMessage = 'An unexpected error occurred. Please try again.'
) => {
  if (!error) return fallbackMessage

  // Timeout error
  if (error.code === 'ECONNABORTED' || error.message?.includes('timeout')) {
    return 'The request timed out. The server may be waking up; please try again shortly.'
  }

  // Network / Connection error
  if (error.message === 'Network Error' || !error.response) {
    return 'Unable to reach MatchWise AI. Check your connection and try again; the server may also be waking up.'
  }

  const status = error.response?.status
  const rawMessage = error.response?.data?.message
  const rawError = error.response?.data?.error
  const backendMsg =
    (typeof rawMessage === 'string' && rawMessage.trim()) ||
    (typeof rawError === 'string' && rawError.trim()) ||
    (typeof rawError?.message === 'string' && rawError.message.trim()) ||
    ''

  switch (status) {
    case 400:
      return backendMsg || 'Invalid request inputs. Please review your entries and try again.'
    case 401:
      return backendMsg || 'Your session has expired. Please sign in again.'
    case 403:
      return backendMsg || 'You do not have permission to perform this action.'
    case 404:
      return backendMsg || 'The requested resource could not be found.'
    case 409:
      return backendMsg || 'A conflict occurred with the current request state.'
    case 429:
      return 'Too many requests. Please wait a moment and try again.'
    case 500:
    case 502:
    case 503:
    case 504:
      return 'Our servers encountered an issue while processing your request. Please try again shortly.'
    default:
      return backendMsg || fallbackMessage
  }
}
