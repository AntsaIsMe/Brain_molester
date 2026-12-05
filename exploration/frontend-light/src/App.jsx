import { useEffect, useRef } from 'react'
import Sidebar from './components/sidebar/Sidebar'
import Home from './components/home/Home'
import { LanguageProvider, useLanguage } from './context/LanguageContext'
import './App.css'

function AppContent() {
  const { t } = useLanguage()
  const mainRef = useRef(null)

  useEffect(() => {
    mainRef.current?.focus()
  }, [])

  return (
    <div className="app">
      <a className="skip-link" href="#main-content">
        {t('skipToContent')}
      </a>
      <Sidebar />
      <main id="main-content" className="app__main" tabIndex={-1} ref={mainRef}>
        <Home />
      </main>
    </div>
  )
}

function App() {
  return (
    <LanguageProvider>
      <AppContent />
    </LanguageProvider>
  )
}

export default App
