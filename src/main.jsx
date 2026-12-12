import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './fonts.js'
import './index.css'
import './lib/theme.js'
import App from './App.jsx'
import { startSync } from './lib/syncer'
import { startUpdates } from './lib/update'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

startSync()
startUpdates()
