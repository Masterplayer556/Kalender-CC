import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import './index.css'
import { applyTheme, isDark, loadMode, skyOf, systemPrefersDark } from './lib/theme'

// Hell/Dunkel und Himmel sofort setzen, damit beim Start nichts in falschen Farben aufblitzt
applyTheme(isDark(loadMode(), systemPrefersDark()), skyOf(new Date().getHours()))

// Den Service Worker (App-Dateien offline speichern, neue Versionen) registriert components/UpdateBanner.tsx.

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
