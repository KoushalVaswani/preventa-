
import React from 'react'
import { createRoot } from 'react-dom/client'

import App from './App'

/* Original global styles */
import './index.css'

/* Premium Midnight dark theme — must load after index.css */
import './dark-theme.css'

const rootElement = document.getElementById('root')

if (!rootElement) {
  throw new Error(
    'PREVENTA Error: Root element #root was not found.'
  )
}

createRoot(rootElement).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
)
