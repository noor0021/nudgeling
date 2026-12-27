import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '../install' // the browser may offer installing before the app is open
import '../styles.css'
import './landing.css'
import { goOffline } from '../offline'
import { Front } from './Front'

goOffline()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Front />
  </StrictMode>,
)
