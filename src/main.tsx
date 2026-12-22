import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './app'
import './i18n'
import './index.css'
import { createApp } from './router'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App {...createApp()} />
  </StrictMode>,
)
