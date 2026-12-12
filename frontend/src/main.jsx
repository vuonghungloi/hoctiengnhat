import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
// Tai truoc danh sach giong doc (giong tieng Nhat) ngay khi app khoi dong.
import './utils/speech'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
