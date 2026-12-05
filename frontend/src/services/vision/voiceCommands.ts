export type VoiceAction = 'describe' | 'start' | 'stop';

const VOICE_COMMAND_RULES: ReadonlyArray<{ action: VoiceAction; terms: string[] }> = [
  { action: 'describe', terms: ['décri', 'decri', 'scène', 'scene', 'hazavao', 'farito'] },
  { action: 'start', terms: ['démarr', 'demarr', 'allum', 'alefaso'] },
  { action: 'stop', terms: ['arrêt', 'arret', 'stop', 'ajanony'] },
];

/** Associe une transcription (FR ou MG) a une action de l'assistant, ou null. */
export function matchVoiceAction(transcript: string): VoiceAction | null {
  const normalized = transcript.toLowerCase();
  for (const rule of VOICE_COMMAND_RULES) {
    if (rule.terms.some((term) => normalized.includes(term))) {
      return rule.action;
    }
  }
  return null;
}
