import './Sidebar.css'
import { LANGUAGES, useLanguage } from '../../context/LanguageContext'

export default function Sidebar() {
  const { t, language, setLanguage } = useLanguage()

  return (
    <aside className="sidebar">
      <div className="sidebar__brand">
        <p className="sidebar__brand-name">VisionAid</p>
        <p className="sidebar__brand-tagline">{t('appTagline')}</p>
      </div>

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
