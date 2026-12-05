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
    language: 'Langue',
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

    describeScene: 'Décrire la scène',
    describingScene: 'Analyse en cours…',
    sceneDescriptionTitle: 'Description de la scène',
    sceneDescriptionEmpty: 'Démarrez la caméra puis demandez une description.',

    voiceCommandStart: 'Commande vocale',
    voiceCommandStop: 'Arrêter l’écoute',
    voiceTranscribing: 'Transcription…',
    voiceUnavailable: 'Microphone indisponible.',
    voiceHeard: 'Commande entendue',

    backendStatus: 'Serveur',
    backendOnline: 'Connecté',
    backendOffline: 'Hors ligne',

    audioCuesLive: 'Annonces audio',
    waitingObstacles: 'Aucune détection pour le moment.',
    alertsRegionLabel: 'Dernières alertes',
  },
  mg: {
    skipToContent: 'Mandehana any amin’ny votoaty lehibe',
    appTagline: 'Fanampiana amin’ny fandehanana amin’ny alalan’ny feo.',
    language: 'Fiteny',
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

    describeScene: 'Hazavao ny manodidina',
    describingScene: 'Eo am-pandinihana…',
    sceneDescriptionTitle: 'Famaritana ny sary',
    sceneDescriptionEmpty: 'Alefaso ny fakantsary ary mangataha famaritana.',

    voiceCommandStart: 'Baiko amin’ny feo',
    voiceCommandStop: 'Ajanony ny fihainoana',
    voiceTranscribing: 'Eo am-pandikana…',
    voiceUnavailable: 'Tsy afaka ampiasaina ny mikrô.',
    voiceHeard: 'Baiko re',

    backendStatus: 'Mpizara',
    backendOnline: 'Mifandray',
    backendOffline: 'Tsy mifandray',

    audioCuesLive: 'Fampandrenesana feo',
    waitingObstacles: 'Tsy mbola misy zavatra hita.',
    alertsRegionLabel: 'Fampandrenesana farany',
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
