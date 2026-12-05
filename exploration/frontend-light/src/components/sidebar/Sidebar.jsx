import './Sidebar.css'
import { useLanguage, LANGUAGES } from '../../context/LanguageContext'

const NAV_ITEMS = [
  { id: 'home', key: 'home', icon: HomeIcon },
  { id: 'priority_filter', key: 'priorityFilter', icon: FilterIcon },
]

export default function Sidebar({ activePage, onNavigate }) {
  const { t, language, setLanguage } = useLanguage()

  return (
    <aside className="sidebar">
      <div className="sidebar__brand">
        <BrandLogo />
        <div>
          <p className="sidebar__brand-name">VisionAid Offline</p>
          <p className="sidebar__brand-tagline">{t('appTagline')}</p>
        </div>
      </div>

      <nav className="sidebar__nav">
        {NAV_ITEMS.map(({ id, key, icon: Icon }) => (
          <button
            key={id}
            className={`sidebar__nav-item ${activePage === id ? 'sidebar__nav-item--active' : ''}`}
            onClick={() => onNavigate?.(id)}
          >
            <Icon className="sidebar__nav-icon" />
            <span className="sidebar__nav-label">{t(key)}</span>
          </button>
        ))}
      </nav>

      <div className="sidebar__lang">
        <p className="sidebar__lang-label">{t('language')}</p>
        <div className="sidebar__lang-switch">
          {LANGUAGES.map(lang => (
            <button
              key={lang.code}
              className={`sidebar__lang-btn ${language === lang.code ? 'sidebar__lang-btn--active' : ''}`}
              onClick={() => setLanguage(lang.code)}
              aria-pressed={language === lang.code}
            >
              <span className="sidebar__lang-flag">{lang.flag}</span>
              {lang.native}
            </button>
          ))}
        </div>
      </div>
    </aside>
  )
}

/* ── Icons (inline SVG, no dependency needed) ── */

function HomeIcon({ className }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 9.5L12 3l9 6.5V20a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9.5z" />
      <path d="M9 21V12h6v9" />
    </svg>
  )
}

function FilterIcon({ className }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M22 3H2l8 9.46V19l4 2v-8.54L22 3z" />
    </svg>
  )
}

function BrandLogo() {
  return (
    <svg className="sidebar__brand-logo" viewBox="0 0 60 60" fill="none">
      <circle cx="30" cy="30" r="28" stroke="#16a34a" strokeWidth="2" opacity="0.3" />
      <circle cx="30" cy="30" r="18" stroke="#16a34a" strokeWidth="2" opacity="0.5" />
      <circle cx="30" cy="30" r="8" fill="#16a34a" opacity="0.9" />
      <path d="M30 8 Q42 20 42 30 Q42 42 30 52 Q18 42 18 30 Q18 20 30 8Z"
        stroke="#16a34a" strokeWidth="1.5" fill="none" opacity="0.6" />
    </svg>
  )
}
