
import React from 'react'
import { createRoot } from 'react-dom/client'

import App from './App'
import './index.css'

// Find the root element in index.html
const rootElement = document.getElementById('root')

// Stop immediately if the root element is missing
if (!rootElement) {
  throw new Error(
    'PREVENTA Error: Root element #root was not found in index.html'
  )
}

// Mount the application exactly once
const root = createRoot(rootElement)

root.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
)
