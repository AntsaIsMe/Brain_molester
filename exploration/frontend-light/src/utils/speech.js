const SPEECH_LANG = { fr: 'fr-FR', mg: 'fr-FR' };

let cachedVoices = [];
let isSpeaking = false;
let pendingUtterance = null;

function pickVoice(voices, language) {
  const tag = (SPEECH_LANG[language] ?? 'fr-FR').toLowerCase();
  const exact = voices.find((voice) => voice.lang.toLowerCase() === tag);
  if (exact) return exact;
  const prefix = tag.split('-')[0];
  const partial = voices.find((voice) => voice.lang.toLowerCase().startsWith(prefix));
  if (partial) return partial;
  return voices.find((voice) => voice.lang.toLowerCase().startsWith('fr')) ?? voices[0] ?? null;
}

/**
 * Subscribes to Web Speech API voice updates and returns an unsubscribe cleanup callback.
 */
export function subscribeVoices() {
  if (typeof window === 'undefined' || !window.speechSynthesis) {
    return () => {};
  }

  const loadVoices = () => {
    cachedVoices = window.speechSynthesis.getVoices();
  };

  loadVoices();
  window.speechSynthesis.addEventListener('voiceschanged', loadVoices);
  return () => window.speechSynthesis.removeEventListener('voiceschanged', loadVoices);
}

function speakNow(text, language) {
  if (typeof window === 'undefined' || !window.speechSynthesis || !text) return;

  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  const voice = pickVoice(cachedVoices, language);
  if (voice) utterance.voice = voice;
  utterance.lang = voice?.lang ?? SPEECH_LANG[language] ?? 'fr-FR';
  utterance.rate = 0.95;

  utterance.onstart = () => {
    isSpeaking = true;
  };
  utterance.onend = () => {
    isSpeaking = false;
    if (pendingUtterance) {
      const next = pendingUtterance;
      pendingUtterance = null;
      speakNow(next.text, next.language);
    }
  };
  utterance.onerror = () => {
    isSpeaking = false;
  };

  window.speechSynthesis.speak(utterance);
}

/**
 * Speaks text via Web Speech API. Queues behind current speech unless priority=true interrupts it.
 */
export function speakText(text, language = 'fr', { priority = false } = {}) {
  if (!text) return;
  if (priority) {
    pendingUtterance = null;
    speakNow(text, language);
    return;
  }
  if (isSpeaking) {
    pendingUtterance = { text, language };
    return;
  }
  speakNow(text, language);
}

/**
 * Stops any ongoing or queued speech synthesis.
 */
export function cancelSpeech() {
  pendingUtterance = null;
  isSpeaking = false;
  if (typeof window !== 'undefined' && window.speechSynthesis) {
    window.speechSynthesis.cancel();
  }
}
