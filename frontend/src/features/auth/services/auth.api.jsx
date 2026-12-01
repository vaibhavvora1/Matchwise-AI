import api, { setAuthHeader, setCsrfHeader } from '../../../services/httpClient'

export { setAuthHeader, setCsrfHeader }

export async function register({ username, email, password }) {
  const response = await api.post('/auth/register', { username, email, password })
  return response.data
}

export async function login({ email, password }) {
  const response = await api.post('/auth/login', { email, password })
  return response.data
}

export async function refreshAccessToken() {
  // A 401 here means there is no valid refresh cookie, which is normal on sign-in.
  const response = await api.post('/auth/refresh')
  return response.data
}

export async function logout() {
  const response = await api.post('/auth/logout', { logout: true })
  return response.data
}

export async function logoutAllDevices() {
  const response = await api.post('/auth/logout-all', { logoutAll: true })
  return response.data
}

export async function getUserProfile() {
  const response = await api.get('/user/profile')
  return response.data
}
