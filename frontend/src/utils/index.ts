/** Utilitaires divers, sans dependance aux composants React. */

/** Genere un identifiant unique simple (suffisant pour l'historique local). */
export function createId(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

/** Formate une date ISO en date/heure lisible, localisee en francais. */
export function formatDateTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return '';
  }
  return new Intl.DateTimeFormat('fr-FR', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date);
}

/** Coupe un texte long pour l'apercu dans les listes. */
export function truncate(text: string, max = 120): string {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (clean.length <= max) {
    return clean;
  }
  return `${clean.slice(0, max - 1)}…`;
}

/** Somme de securite pour eviter la lecture d'un texte vide. */
export function isBlank(text: string): boolean {
  return text.trim().length === 0;
}