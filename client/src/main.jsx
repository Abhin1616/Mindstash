import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.jsx'
import '@fontsource-variable/geist'
import '@fontsource-variable/geist-mono'
import './index.css'
import { BrowserRouter } from 'react-router-dom'
import AppToaster from './components/AppToaster.jsx';

ReactDOM.createRoot(document.getElementById('root')).render(
  <BrowserRouter>
    <App />
    <AppToaster />
  </BrowserRouter>,
)
