import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/inter-tight/wght.css'
import './index.css'
import App from './App.tsx'
import { removeLegacyExamples, seedDemo } from './db/seed.ts'

const boot = new URLSearchParams(location.search).has('demo') ? seedDemo() : removeLegacyExamples()
boot.catch(console.error).finally(() => {
  createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>)
})
