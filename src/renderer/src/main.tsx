import { createRoot } from 'react-dom/client'
import { App } from './App'
import './styles.css'

// Set by the main process when the window has a system material behind it.
if (new URLSearchParams(location.search).has('mica')) document.documentElement.classList.add('mica')

createRoot(document.getElementById('root')!).render(<App />)
