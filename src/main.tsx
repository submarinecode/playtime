import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource/bodoni-moda/600.css'
import '@fontsource/bodoni-moda/700.css'
import '@fontsource/barlow/400.css'
import '@fontsource/barlow/500.css'
import { App } from './App'
import './index.css'

const root = document.getElementById('root')
if (!root) throw new Error('Missing root')
createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
