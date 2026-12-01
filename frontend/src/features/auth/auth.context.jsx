import { useEffect, useRef, useState } from 'react'
import { getUserProfile, refreshAccessToken, setAuthHeader, setCsrfHeader } from './services/auth.api.jsx'
import { registerRefreshHandlers, clearRefreshHandlers } from '../../services/httpClient'
import { AuthContext } from './auth.context.store.jsx'
export { AuthContext } from './auth.context.store.jsx'

export const AuthContextProvider = ({ children }) => {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(false)
  const [accessToken, setAccessToken] = useState(null)
  const [csrfToken, setCsrfToken] = useState(null)
  const [isAuthReady, setIsAuthReady] = useState(false)
  // Guard: run initializeAuth only once on mount, not on every token change
  const initRan = useRef(false)

  useEffect(() => {
    if (accessToken) {
      setAuthHeader(accessToken)
    } else {
      setAuthHeader(null)
    }
  }, [accessToken])

  useEffect(() => {
    if (csrfToken) {
      setCsrfHeader(csrfToken)
    } else {
      setCsrfHeader(null)
    }
  }, [csrfToken])

  useEffect(() => {
    // Remove tokens saved by older frontend versions; refresh now uses cookies.
    try {
      window.sessionStorage.removeItem('accessToken')
      window.sessionStorage.removeItem('csrfToken')
    } catch {
      // Authentication does not depend on browser storage.
    }
  }, [])

  useEffect(() => {
    registerRefreshHandlers({
      onTokenRefreshed: ({ accessToken: refreshedAccessToken, csrfToken: refreshedCsrfToken }) => {
        if (refreshedAccessToken) setAccessToken(refreshedAccessToken)
        if (refreshedCsrfToken) setCsrfToken(refreshedCsrfToken)
      },
      onRefreshFailed: () => {
        setAccessToken(null)
        setCsrfToken(null)
        setUser(null)
        setAuthHeader(null)
        setCsrfHeader(null)
      },
    })

    return () => {
      clearRefreshHandlers()
    }
  }, [])

  // Run once on mount — not on every accessToken change to avoid loop
  useEffect(() => {
    if (initRan.current) return
    initRan.current = true

    const initializeAuth = async () => {
      try {
        const refreshData = await refreshAccessToken()
        if (refreshData?.accessToken) {
          setAuthHeader(refreshData.accessToken)
          setAccessToken(refreshData.accessToken)
        }
        if (refreshData?.csrfToken) {
          setCsrfHeader(refreshData.csrfToken)
          setCsrfToken(refreshData.csrfToken)
        }

        if (refreshData?.accessToken) {
          const profileData = await getUserProfile()
          if (profileData?.user) {
            setUser(profileData.user)
          }
        }
      } catch {
        setUser(null)
        setAccessToken(null)
        setCsrfToken(null)
        setAuthHeader(null)
        setCsrfHeader(null)
      } finally {
        setIsAuthReady(true)
      }
    }

    initializeAuth()
  }, [])

  return (
    <AuthContext.Provider
      value={{
        user,
        setUser,
        loading,
        setLoading,
        accessToken,
        setAccessToken,
        csrfToken,
        setCsrfToken,
        isAuthReady,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}
