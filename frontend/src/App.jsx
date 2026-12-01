import { MotionConfig } from 'framer-motion'
import { RouterProvider } from 'react-router-dom'
import { HelmetProvider } from 'react-helmet-async'
import { Router } from './app.routes.jsx'
import { AuthContextProvider } from './features/auth/auth.context.jsx'
import { AIContextProvider } from './context/AIContext.jsx'
import SmoothScrollProvider from './components/layout/SmoothScrollProvider.jsx'
import { ToastProvider } from './components/ui/Toast.jsx'
import ErrorBoundary from './components/ui/ErrorBoundary.jsx'

const App = () => {
  return (
    <HelmetProvider>
      <ErrorBoundary>
        <AuthContextProvider>
          <AIContextProvider>
            <ToastProvider>
              <SmoothScrollProvider>
                <MotionConfig reducedMotion="user">
                  <RouterProvider router={Router} />
                </MotionConfig>
              </SmoothScrollProvider>
            </ToastProvider>
          </AIContextProvider>
        </AuthContextProvider>
      </ErrorBoundary>
    </HelmetProvider>
  )
}

export default App
