import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App.jsx'
import { TooltipProvider } from './components/ui/Tooltip.jsx'
import { SettingsProvider } from './context/SettingsContext.jsx'
import './styles/app.css'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <SettingsProvider>
      <TooltipProvider delayDuration={300}>
        <App />
      </TooltipProvider>
    </SettingsProvider>
  </StrictMode>,
)
