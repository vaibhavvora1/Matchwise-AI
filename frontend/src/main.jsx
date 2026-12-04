import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'

// Self-hosted fonts (replaces the render-blocking Google Fonts request)
import '@fontsource/dm-sans/400.css'
import '@fontsource/dm-sans/500.css'
import '@fontsource/dm-sans/600.css'
import '@fontsource/dm-sans/700.css'
import '@fontsource/dm-sans/800.css'
import '@fontsource/cormorant-garamond/400-italic.css'
import '@fontsource/cormorant-garamond/600.css'
import '@fontsource/cormorant-garamond/700.css'

import './index.css'
import App from './App.jsx'

// App already wraps AuthContextProvider and AIContextProvider internally
createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>
)