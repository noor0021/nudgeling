import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { goOffline } from './offline'
import { App } from './ready'

goOffline()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
