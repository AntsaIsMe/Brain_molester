import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { useSettings } from './SettingsContext';
import { getTextToSpeechService } from '../services/speech/textToSpeech';

interface AnnouncerContextValue {
  /**
   * Annonce un message.
   * - Toujours ecrit dans une region `aria-live` (pour TalkBack / VoiceOver).
   * - Si les annonces vocales complementaires sont activees, le message est
   *   egalement lu par la synthese vocale.
   */
  announce: (message: string) => void;
}

const AnnouncerContext = createContext<AnnouncerContextValue | null>(null);

export function AnnouncerProvider({ children }: { children: ReactNode }) {
  const { settings } = useSettings();
  const [liveMessage, setLiveMessage] = useState('');
  const tts = useMemo(() => getTextToSpeechService(), []);
  // Evite une boucle : une annonce TTS declenche un changement d'etat, qui
  // serait lui-meme re-annonce par la synthese si on n'y pretait pas attention.
  const speakingAnnouncementRef = useRef(false);

  const announce = useCallback(
    (message: string) => {
      // On vide puis on reinjecte pour forcer la re-annonce meme si le message
      // est identique au precedent.
      setLiveMessage('');
      window.setTimeout(() => setLiveMessage(message), 30);

      if (
        settings.extraAnnouncements &&
        message.trim().length > 0 &&
        !speakingAnnouncementRef.current
      ) {
        speakingAnnouncementRef.current = true;
        tts.stop();
        void tts
          .speak({
            text: message,
            lang: settings.ttsLang,
            rate: settings.ttsRate,
            voiceURI: settings.ttsVoiceURI,
          })
          .catch(() => {})
          .finally(() => {
            speakingAnnouncementRef.current = false;
          });
      }
    },
    [settings.extraAnnouncements, settings.ttsLang, settings.ttsRate, settings.ttsVoiceURI, tts],
  );

  // Nettoyage de la synthese a la destruction.
  useEffect(() => {
    return () => tts.stop();
  }, [tts]);

  const value = useMemo<AnnouncerContextValue>(() => ({ announce }), [announce]);

  return (
    <AnnouncerContext.Provider value={value}>
      {children}
      <div
        className="aureo-visually-hidden"
        role="status"
        aria-live="polite"
        aria-atomic="true"
      >
        {liveMessage}
      </div>
    </AnnouncerContext.Provider>
  );
}

export function useAnnouncer(): AnnouncerContextValue {
  const context = useContext(AnnouncerContext);
  if (!context) {
    throw new Error('useAnnouncer doit etre utilise dans un AnnouncerProvider.');
  }
  return context;
}