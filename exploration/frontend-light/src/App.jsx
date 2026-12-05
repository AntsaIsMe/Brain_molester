import Header from './components/header/Header'
import Home from './components/home/Home'
import { LanguageProvider, useLanguage } from './context/LanguageContext'
import './App.css'

function AppContent() {
  const { t } = useLanguage()

  return (
    <div className="app">
      <a className="skip-link" href="#main-content">
        {t('skipToContent')}
      </a>
      <Header />
      <main id="main-content" className="app__main" tabIndex={-1}>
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
