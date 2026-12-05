import { useState } from 'react'
import Sidebar from './components/sidebar/Sidebar'
import Home from './components/home/Home'
import PriorityFilter from './components/priority_filter/PriorityFilter'
import { LanguageProvider } from './context/LanguageContext'
import './App.css'

const PAGES = {
  home: Home,
  priority_filter: PriorityFilter,
}

function App() {
  const [activePage, setActivePage] = useState('home')
  const Page = PAGES[activePage] ?? Home

  return (
    <LanguageProvider>
      <div className="app">
        <Sidebar activePage={activePage} onNavigate={setActivePage} />
        <main className="app__main">
          <Page />
        </main>
      </div>
    </LanguageProvider>
  )
}

export default App
