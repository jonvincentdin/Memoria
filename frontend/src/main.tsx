/**
 * ============================================================================
 * FILE: src/main.tsx
 * PURPOSE:
 *   Application entry point. Mounts React 18 into `#root` inside `index.html`
 *   and wraps `<App />` with `<BrowserRouter>` for HTML5 History API routing.
 * ============================================================================
 */

import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import App from './App'
import './index.css'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </StrictMode>,
)
