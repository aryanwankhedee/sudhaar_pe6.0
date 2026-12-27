import { createRoot } from 'react-dom/client'
import './fonts.css'
import './styles.css'
import App from './App'
import { Store } from './store'

createRoot(document.getElementById('root')!).render(<Store><App /></Store>)
