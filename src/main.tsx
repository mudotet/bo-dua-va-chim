import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource/pixelify-sans/latin-500.css'
import '@fontsource/pixelify-sans/latin-700.css'
import '@fontsource/m-plus-rounded-1c/latin-400.css'
import '@fontsource/m-plus-rounded-1c/latin-700.css'
import '@fontsource/m-plus-rounded-1c/latin-ext-400.css'
import '@fontsource/m-plus-rounded-1c/latin-ext-700.css'
import '@fontsource/m-plus-rounded-1c/vietnamese-400.css'
import '@fontsource/m-plus-rounded-1c/vietnamese-700.css'
import '@fontsource/m-plus-rounded-1c/latin-800.css'
import '@fontsource/m-plus-rounded-1c/latin-ext-800.css'
import '@fontsource/m-plus-rounded-1c/vietnamese-800.css'
import './index.css'
import App from './App.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
