import './Sidebar.css'
import { LANGUAGES, useLanguage } from '../../context/LanguageContext'

const NAV_ITEMS = [
  { id: 'home', key: 'home' },
  { id: 'priority_filter', key: 'priorityFilter' },
]

export default function Sidebar({ activePage, onNavigate }) {
  const { t, language, setLanguage } = useLanguage()

  return (
    <aside className="sidebar">
      <div className="sidebar__brand">
        <p className="sidebar__brand-name">VisionAid</p>
        <p className="sidebar__brand-tagline">{t('appTagline')}</p>
      </div>

      <nav className="sidebar__nav" aria-label={t('mainNavigation')}>
        {NAV_ITEMS.map(({ id, key }) => {
          const isActive = activePage === id
          return (
            <button
              key={id}
              type="button"
              className={`sidebar__nav-item ${isActive ? 'sidebar__nav-item--active' : ''}`}
              onClick={() => onNavigate?.(id)}
              aria-current={isActive ? 'page' : undefined}
            >
              <span className="sidebar__nav-label">{t(key)}</span>
            </button>
          )
        })}
      </nav>

      <div className="sidebar__lang">
        <p className="sidebar__lang-label" id="language-label">{t('language')}</p>
        <div className="sidebar__lang-switch" aria-labelledby="language-label" role="group">
          {LANGUAGES.map((lang) => {
            const isActive = language === lang.code
            return (
              <button
                key={lang.code}
                type="button"
                className={`sidebar__lang-btn ${isActive ? 'sidebar__lang-btn--active' : ''}`}
                onClick={() => setLanguage(lang.code)}
                aria-pressed={isActive}
              >
                {lang.native}
              </button>
            )
          })}
        </div>
      </div>
    </aside>
  )
}
