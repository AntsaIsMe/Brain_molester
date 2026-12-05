/* eslint-disable react-refresh/only-export-components */
import { createContext, useContext, useEffect, useState } from 'react'

// Seules deux langues sont proposées : le français et le malgache.
export const LANGUAGES = [
  { code: 'fr', label: 'Français', native: 'Français', flag: '🇫🇷' },
  { code: 'mg', label: 'Malagasy', native: 'Malagasy', flag: '🇲🇬' },
]

export const DEFAULT_LANGUAGE = 'fr'
const STORAGE_KEY = 'visionaid.language'

export const TRANSLATIONS = {
  fr: {
    // Général
    appTagline: 'Voyez le monde. Avancez avec confiance.',
    home: 'Accueil',
    priorityFilter: 'Filtre de priorité',
    language: 'Langue',

    // Accueil
    welcome: 'Bienvenue sur VisionAid Offline',
    welcomeSub: "Votre assistant IA pour une meilleure conscience et indépendance.",

    // Caméra
    liveScan: "ANALYSE DE L'ENVIRONNEMENT",
    statusActive: '● ACTIF',
    statusInactive: '● INACTIF',
    statusError: '● ERREUR',
    start: 'Démarrer',
    stop: 'Arrêter',
    cameraStopped: 'Caméra arrêtée',
    cameraUnavailable: 'Caméra indisponible',

    // Signaux audio
    audioCuesLive: 'SIGNAUX AUDIO (LIVE)',
    speaking: 'Parle...',
    listening: 'Écoute...',
    waitingObstacles: "En attente d'obstacles...",
    justNow: "À l'instant",
    secondsAgo: 'il y a {n} s',
    voiceFemale: 'Voix : Féminine',
    voiceMale: 'Voix : Masculine',

    // Filtre de priorité
    pfTitle: 'Filtre de priorité',
    pfSubtitle: "Concentrez-vous sur l'essentiel. Choisissez les objets importants.",
    pfObjectPriorities: 'Priorités des objets',
    pfObjectHint: 'Définissez les niveaux de priorité des objets détectés.',
    pfBehavior: 'Comportement des priorités',
    pfBehaviorHint: 'Comment le système doit se comporter.',
    pfThreshold: "Seuil d'alerte",
    pfThresholdHint: "Alerter uniquement lorsque les objets sont à cette distance.",
    pfAlertWithin: 'Alerte à moins de {value}',
    levelHigh: 'Élevée',
    levelMedium: 'Moyenne',
    levelLow: 'Faible',
    levelOff: 'Désactivée',
    objPerson: 'Personne / Piéton',
    objStairs: 'Escaliers / Marches',
    objChair: 'Chaise / Tabouret',
    objDoor: 'Porte / Entrée',
    objTable: 'Table / Bureau',
    objCouch: 'Canapé / Sofa',
    objBed: 'Lit',
    objSink: 'Évier / Toilettes',
    objTv: 'TV / Électronique',
    objOther: 'Autres objets',
    behTop3Label: 'Top 3 des objets',
    behTop3Desc: 'Annoncer uniquement les 3 objets les plus prioritaires.',
    behTop5Label: 'Top 5 des objets',
    behTop5Desc: 'Annoncer les 5 objets les plus prioritaires.',
    behAllLabel: 'Tous les objets importants',
    behAllDesc: 'Annoncer tous les objets de priorité moyenne ou supérieure.',
  },
  mg: {
    // Ankapobeny
    appTagline: 'Jereo ny tontolo. Mandehana am-pahatokisana.',
    home: 'Fandraisana',
    priorityFilter: 'Sivana laharam-pahamehana',
    language: 'Fiteny',

    // Fandraisana
    welcome: "Tongasoa eto amin'ny VisionAid Offline",
    welcomeSub: 'Ny mpanampy AI anao mba hanatsara ny fahitana sy ny fahaleovantena.',

    // Fakan-tsary
    liveScan: 'FANDINIHANA NY TOERANA',
    statusActive: '● MIASA',
    statusInactive: '● TSY MIASA',
    statusError: '● HADISOANA',
    start: 'Atombohy',
    stop: 'Ajanony',
    cameraStopped: 'Najanona ny fakan-tsary',
    cameraUnavailable: 'Tsy misy fakan-tsary',

    // Fanairana feo
    audioCuesLive: 'FANAIRANA FEO (MIVANTANA)',
    speaking: 'Miteny...',
    listening: 'Mihaino...',
    waitingObstacles: 'Miandry sakana...',
    justNow: 'Vao izao',
    secondsAgo: '{n} segondra lasa izay',
    voiceFemale: 'Feo : Vehivavy',
    voiceMale: 'Feo : Lehilahy',

    // Sivana laharam-pahamehana
    pfTitle: 'Sivana laharam-pahamehana',
    pfSubtitle: "Mifantoha amin'izay tena zava-dehibe. Safidio ny zavatra zava-dehibe.",
    pfObjectPriorities: "Laharam-pahamehan'ny zavatra",
    pfObjectHint: 'Ampifanaraho ny laharam-pahamehana amin’ny zavatra hita.',
    pfBehavior: 'Fihetsiky ny rafitra',
    pfBehaviorHint: "Ny fomba tokony hiasan'ny rafitra.",
    pfThreshold: 'Fetra fanairana',
    pfThresholdHint: "Mampandrenesa fotsiny rehefa ao anatin'ity halavirana ity ny zavatra.",
    pfAlertWithin: "Fanairana ao anatin'ny {value}",
    levelHigh: 'Avo',
    levelMedium: 'Antonony',
    levelLow: 'Ambany',
    levelOff: 'Vonoina',
    objPerson: 'Olona / Mpandeha an-tongotra',
    objStairs: 'Tohatra',
    objChair: 'Seza',
    objDoor: 'Varavarana',
    objTable: 'Latabatra / Birao',
    objCouch: 'Seza lava / Sofa',
    objBed: 'Fandriana',
    objSink: 'Fitoeran-drano / Toilety',
    objTv: 'Fahitalavitra / Fitaovana elektronika',
    objOther: 'Zavatra hafa',
    behTop3Label: 'Zavatra 3 laharam-pahamehana',
    behTop3Desc: 'Lazao ireo zavatra 3 manana laharam-pahamehana ambony indrindra.',
    behTop5Label: 'Zavatra 5 laharam-pahamehana',
    behTop5Desc: 'Lazao ireo zavatra 5 manana laharam-pahamehana ambony indrindra.',
    behAllLabel: 'Zavatra zava-dehibe rehetra',
    behAllDesc: 'Lazao ny zavatra rehetra mihoatra ny laharam-pahamehana antonony.',
  },
}

const LanguageContext = createContext(null)

function getInitialLanguage() {
  if (typeof window === 'undefined') return DEFAULT_LANGUAGE
  const stored = window.localStorage.getItem(STORAGE_KEY)
  return LANGUAGES.some(lang => lang.code === stored) ? stored : DEFAULT_LANGUAGE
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
        text = text.replaceAll(`{${name}}`, value)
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
