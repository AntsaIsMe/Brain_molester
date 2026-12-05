/* eslint-disable react-refresh/only-export-components */
import { createContext, useContext, useEffect, useState } from 'react'

export const LANGUAGES = [
  { code: 'fr', label: 'Français', native: 'Français' },
  { code: 'mg', label: 'Malagasy', native: 'Malagasy' },
]

export const DEFAULT_LANGUAGE = 'fr'
const STORAGE_KEY = 'visionaid.language'

export const TRANSLATIONS = {
  fr: {
    skipToContent: 'Aller au contenu principal',
    appTagline: 'Aide à la navigation par audio.',
    home: 'Accueil',
    priorityFilter: 'Filtre de priorité',
    language: 'Langue',
    mainNavigation: 'Navigation principale',
    homePageTitle: 'Analyse de l’environnement',
    homePageLead: 'Démarrez la caméra pour recevoir des annonces audio sur les obstacles.',

    liveScan: 'Caméra',
    cameraSectionLabel: 'Flux de la caméra',
    statusActive: 'Actif',
    statusInactive: 'Inactif',
    statusError: 'Erreur',
    start: 'Démarrer la caméra',
    stop: 'Arrêter la caméra',
    cameraStopped: 'Caméra arrêtée.',
    cameraUnavailable: 'Caméra indisponible.',

    audioCuesLive: 'Annonces audio',
    speaking: 'Annonce en cours',
    listening: 'En écoute',
    waitingObstacles: 'Aucune détection pour le moment.',
    alertsRegionLabel: 'Dernières alertes',

    pfTitle: 'Filtre de priorité',
    pfSubtitle: 'Choisissez les objets à signaler et la distance d’alerte.',
    pfObjectPriorities: 'Priorités des objets',
    pfObjectHint: 'Définissez le niveau de priorité pour chaque type d’objet.',
    pfBehavior: 'Comportement des annonces',
    pfBehaviorHint: 'Choisissez combien d’objets sont annoncés.',
    pfThreshold: 'Distance d’alerte',
    pfThresholdHint: 'Annoncer uniquement les objets situés à cette distance ou moins.',
    pfAlertWithin: 'Alerte jusqu’à {value}',
    levelHigh: 'Élevée',
    levelMedium: 'Moyenne',
    levelLow: 'Faible',
    levelOff: 'Désactivée',
    objPerson: 'Personne',
    objStairs: 'Escaliers',
    objChair: 'Chaise',
    objDoor: 'Porte',
    objTable: 'Table',
    objCouch: 'Canapé',
    objBed: 'Lit',
    objSink: 'Évier ou toilettes',
    objTv: 'Écran ou appareil',
    objOther: 'Autres objets',
    behTop3Label: '3 objets prioritaires',
    behTop3Desc: 'Annoncer les 3 objets les plus importants.',
    behTop5Label: '5 objets prioritaires',
    behTop5Desc: 'Annoncer les 5 objets les plus importants.',
    behAllLabel: 'Tous les objets importants',
    behAllDesc: 'Annoncer tous les objets de priorité moyenne ou élevée.',
  },
  mg: {
    skipToContent: 'Mandehana any amin’ny votoaty lehibe',
    appTagline: 'Fanampiana amin’ny fandehanana amin’ny alalan’ny feo.',
    home: 'Fandraisana',
    priorityFilter: 'Sivana laharam-pahamehana',
    language: 'Fiteny',
    mainNavigation: 'Fizotran’ny pejy',
    homePageTitle: 'Fandinihana ny manodidina',
    homePageLead: 'Alefaso ny fakantsary mba handraisana fampandrenesana feo momba ny sakana.',

    liveScan: 'Fakantsary',
    cameraSectionLabel: 'Sary avy amin’ny fakantsary',
    statusActive: 'Miasa',
    statusInactive: 'Tsy miasa',
    statusError: 'Hadisoana',
    start: 'Alefaso ny fakantsary',
    stop: 'Ajanony ny fakantsary',
    cameraStopped: 'Najanona ny fakantsary.',
    cameraUnavailable: 'Tsy afaka ampiasaina ny fakantsary.',

    audioCuesLive: 'Fampandrenesana feo',
    speaking: 'Miteny',
    listening: 'Mihaino',
    waitingObstacles: 'Tsy mbola misy zavatra hita.',
    alertsRegionLabel: 'Fampandrenesana farany',

    pfTitle: 'Sivana laharam-pahamehana',
    pfSubtitle: 'Safidio ny zavatra holazaina sy ny halaviran’ny fampandrenesana.',
    pfObjectPriorities: 'Laharam-pahamehan’ny zavatra',
    pfObjectHint: 'Farito ny laharam-pahamehana ho an’ny karazana zavatra tsirairay.',
    pfBehavior: 'Fomba fampandrenesana',
    pfBehaviorHint: 'Safidio hoe firy ny zavatra holazaina.',
    pfThreshold: 'Halaviran’ny fampandrenesana',
    pfThresholdHint: 'Lazao ihany ny zavatra amin’ity halavirana ity na akaiky kokoa.',
    pfAlertWithin: 'Fampandrenesana hatramin’ny {value}',
    levelHigh: 'Avo',
    levelMedium: 'Antonony',
    levelLow: 'Ambany',
    levelOff: 'Atsahatra',
    objPerson: 'Olona',
    objStairs: 'Tohatra',
    objChair: 'Seza',
    objDoor: 'Varavarana',
    objTable: 'Latabatra',
    objCouch: 'Sofa',
    objBed: 'Fandriana',
    objSink: 'Lavam-pidiovana na trano fivoahana',
    objTv: 'Efijery na fitaovana',
    objOther: 'Zavatra hafa',
    behTop3Label: 'Zavatra 3 manan-danja',
    behTop3Desc: 'Lazao ny zavatra 3 manan-danja indrindra.',
    behTop5Label: 'Zavatra 5 manan-danja',
    behTop5Desc: 'Lazao ny zavatra 5 manan-danja indrindra.',
    behAllLabel: 'Zavatra manan-danja rehetra',
    behAllDesc: 'Lazao ny zavatra rehetra antonony na avo laharam-pahamehana.',
  },
}

const LanguageContext = createContext(null)

function getInitialLanguage() {
  if (typeof window === 'undefined') return DEFAULT_LANGUAGE
  const stored = window.localStorage.getItem(STORAGE_KEY)
  return LANGUAGES.some((lang) => lang.code === stored) ? stored : DEFAULT_LANGUAGE
}

export function LanguageProvider({ children }) {
  const [language, setLanguage] = useState(getInitialLanguage)

  useEffect(() => {
    window.localStorage.setItem(STORAGE_KEY, language)
    document.documentElement.lang = language
  }, [language])

  const t = (key, vars) => {
    const dict = TRANSLATIONS[language] ?? TRANSLATIONS[DEFAULT_LANGUAGE]
    let text = dict[key] ?? TRANSLATIONS[DEFAULT_LANGUAGE][key] ?? key
    if (vars) {
      for (const [name, value] of Object.entries(vars)) {
        text = text.replaceAll(`{${name}}`, String(value))
      }
    }
    return text
  }

  return (
    <LanguageContext.Provider value={{ language, setLanguage, t }}>
      {children}
    </LanguageContext.Provider>
  )
}

export function useLanguage() {
  return useContext(LanguageContext)
}
