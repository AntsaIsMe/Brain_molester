import type { AppLanguage, Detection } from '../types';

/** Vocabulaire des annonces audio (objets, directions, unites). */
const CUE_TRANSLATIONS: Record<AppLanguage, Record<string, string>> = {
  fr: {
    person: 'Personne',
    stairs: 'Escaliers',
    staircase: 'Escaliers',
    steps: 'Marches',
    wall: 'Mur',
    door: 'Porte',
    doorway: 'Entrée',
    chair: 'Chaise',
    stool: 'Tabouret',
    couch: 'Canapé',
    sofa: 'Canapé',
    table: 'Table',
    'dining table': 'Table',
    desk: 'Bureau',
    bed: 'Lit',
    sink: 'Évier',
    toilet: 'Toilettes',
    tv: 'Écran',
    monitor: 'Écran',
    laptop: 'Ordinateur',
    'cell phone': 'Téléphone',
    ahead: 'devant',
    meters: 'mètres',
    center: 'au centre',
    left: 'à gauche',
    right: 'à droite',
    slightlyLeft: 'légèrement à gauche',
    slightlyRight: 'légèrement à droite',
    farLeft: 'très à gauche',
    farRight: 'très à droite',
  },
  mg: {
    person: 'Olona',
    stairs: 'Tohatra',
    staircase: 'Tohatra',
    steps: 'Tohatra',
    wall: 'Rindrina',
    door: 'Varavarana',
    doorway: 'Varavarana',
    chair: 'Seza',
    stool: 'Seza',
    couch: 'Sofa',
    sofa: 'Sofa',
    table: 'Latabatra',
    'dining table': 'Latabatra',
    desk: 'Birao',
    bed: 'Fandriana',
    sink: 'Lavam-pidiovana',
    toilet: 'Trano fivoahana',
    tv: 'Efijery',
    monitor: 'Efijery',
    laptop: 'Solosaina',
    'cell phone': 'Finday',
    ahead: 'eo aloha',
    meters: 'metatra',
    center: 'eo afovoany',
    left: 'eo ankavia',
    right: 'eo ankavanana',
    slightlyLeft: 'somary ankavia',
    slightlyRight: 'somary ankavanana',
    farLeft: 'lavitra ankavia',
    farRight: 'lavitra ankavanana',
  },
};

const DIRECTION_KEYS: Record<string, string> = {
  WNW: 'farLeft',
  NW: 'left',
  NNW: 'slightlyLeft',
  N: 'center',
  NNE: 'slightlyRight',
  NE: 'right',
  ENE: 'farRight',
};

/** Phrase annoncee a voix haute pour une detection, ex. « Porte devant à gauche, 2 mètres. » */
export function formatCue(cue: Detection, language: AppLanguage): string {
  const dict = CUE_TRANSLATIONS[language] ?? CUE_TRANSLATIONS.fr;
  const className = String(cue.class ?? '');
  const label = dict[className.toLowerCase()] ?? className;
  const directionKey = DIRECTION_KEYS[cue.direction ?? ''] ?? 'center';
  const distance = Number.isFinite(Number(cue.distance)) ? Math.round(Number(cue.distance)) : 0;
  return `${label} ${dict.ahead} ${dict[directionKey]}, ${distance} ${dict.meters}.`;
}
