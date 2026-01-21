import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import { Toaster } from './components/ui/sonner'
import { QueryProvider } from './providers/QueryProvider'
import { ThemeProvider } from './providers/themeProvider'


createRoot(document.getElementById('root')).render(
  <StrictMode>
    <QueryProvider>
     <ThemeProvider defaultTheme="light" storageKey="vite-ui-theme">
      <App />
      <Toaster />
          </ThemeProvider>
    </QueryProvider>
  </StrictMode>
)
