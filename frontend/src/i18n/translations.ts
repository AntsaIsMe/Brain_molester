import type { AppLanguage } from '../types';

/** Langues proposees pour l'assistant visuel. */
export const LANGUAGES: ReadonlyArray<{ code: AppLanguage; native: string }> = [
  { code: 'fr', native: 'Français' },
  { code: 'mg', native: 'Malagasy' },
];

export const DEFAULT_LANGUAGE: AppLanguage = 'fr';

const fr = {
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
};

export type TranslationKey = keyof typeof fr;

const mg: Record<TranslationKey, string> = {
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
};

export const TRANSLATIONS: Record<AppLanguage, Record<TranslationKey, string>> = { fr, mg };

/** Traduit une cle ; retombe sur le francais puis sur la cle elle-meme. */
export function translate(language: AppLanguage, key: TranslationKey): string {
  return TRANSLATIONS[language]?.[key] ?? TRANSLATIONS[DEFAULT_LANGUAGE][key] ?? key;
}
