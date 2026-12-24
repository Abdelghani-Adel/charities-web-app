import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './app'
import { ready } from './i18n'
import './index.css'
import { createApp } from './router'

void ready.then(() =>
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <App {...createApp()} />
    </StrictMode>,
  ),
)
