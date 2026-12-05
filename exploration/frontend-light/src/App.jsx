import { useEffect, useRef, useState } from 'react'
import Sidebar from './components/sidebar/Sidebar'
import Home from './components/home/Home'
import PriorityFilter from './components/priority_filter/PriorityFilter'
import { LanguageProvider, useLanguage } from './context/LanguageContext'
import { FilterProvider } from './context/FilterContext'
import './App.css'

const PAGES = {
  home: Home,
  priority_filter: PriorityFilter,
}

function AppContent() {
  const { t } = useLanguage()
  const [activePage, setActivePage] = useState('home')
  const mainRef = useRef(null)
  const Page = PAGES[activePage] ?? Home

  useEffect(() => {
    mainRef.current?.focus()
  }, [activePage])

  return (
    <div className="app">
      <a className="skip-link" href="#main-content">
        {t('skipToContent')}
      </a>
      <Sidebar activePage={activePage} onNavigate={setActivePage} />
      <main id="main-content" className="app__main" tabIndex={-1} ref={mainRef}>
        <Page />
      </main>
    </div>
  )
}

function App() {
  return (
    <LanguageProvider>
      <FilterProvider>
        <AppContent />
      </FilterProvider>
    </LanguageProvider>
  )
}

export default App
