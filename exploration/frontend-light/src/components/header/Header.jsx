import './Header.css'
import { LANGUAGES, useLanguage } from '../../context/LanguageContext'

export default function Header() {
  const { t, language, setLanguage } = useLanguage()

  return (
    <header className="header">
      <div className="header__top">
      <div className="header__page">
        <h1 className="header__title">{t('homePageTitle')}</h1>
      </div>


        <div className="header__lang">
          <p className="header__lang-label" id="language-label">{t('language')}</p>
          <div className="header__lang-switch" aria-labelledby="language-label" role="group">
            {LANGUAGES.map((lang) => {
              const isActive = language === lang.code
              return (
                <button
                  key={lang.code}
                  type="button"
                  className={`header__lang-btn ${isActive ? 'header__lang-btn--active' : ''}`}
                  onClick={() => setLanguage(lang.code)}
                  aria-pressed={isActive}
                >
                  {lang.native}
                </button>
              )
            })}
          </div>
        </div>
      </div>

      
    </header>
  )
}
