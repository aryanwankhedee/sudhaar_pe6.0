import { createRoot } from 'react-dom/client'
import '../fonts.css'
import '../styles.css'
import './portal.css'
import { Portal } from './Portal'
import { Store } from '../store'

createRoot(document.getElementById('root')!).render(<Store><Portal /></Store>)
