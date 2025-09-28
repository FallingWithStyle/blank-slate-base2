import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.tsx'
import { ThemeProvider } from '@/design-system/theme/ThemeProvider'
import { AccessibilityProvider } from '@/design-system/accessibility/AccessibilityProvider'
import { PerformanceProvider } from '@/performance/PerformanceProvider'
import './index.css'

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <PerformanceProvider>
      <ThemeProvider>
        <AccessibilityProvider>
          <App />
        </AccessibilityProvider>
      </ThemeProvider>
    </PerformanceProvider>
  </React.StrictMode>,
)
