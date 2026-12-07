import { useEffect, useRef, useState } from 'react';
import { useLanguage } from '../../hooks/useLanguage';
import { useSettings } from '../../context/SettingsContext';
import { formatCue } from '../../i18n/cues';
import { cancelSpeech, onCueSpeechError, speakText } from '../../services/speech/cueSpeech';
import { StatusMessage } from '../StatusMessage';
import type { Detection, SpeechError } from '../../types';

/** Delai minimal avant de re-annoncer le meme objet dans la meme direction. */
const COOLDOWN_MS = 4_000;
const MAX_CUES = 8;

interface Cue extends Detection {
  id: string;
}

interface AudioCuesProps {
  detections: Detection[];
}

export default function AudioCues({ detections }: AudioCuesProps) {
  const { language, t } = useLanguage();
  const { settings } = useSettings();
  const [cues, setCues] = useState<Cue[]>([]);
  const [liveMessage, setLiveMessage] = useState('');
  const [speechError, setSpeechError] = useState<SpeechError | null>(null);
  const lastCuedRef = useRef<Record<string, number>>({});
  const rateRef = useRef(settings.ttsRate);
  rateRef.current = settings.ttsRate;

  useEffect(() => {
    const off = onCueSpeechError(setSpeechError);
    return () => {
      off();
      cancelSpeech();
    };
  }, []);

  useEffect(() => {
    if (detections.length === 0) return;

    const now = Date.now();
    const fresh: Cue[] = [];

    for (const item of detections) {
      const key = `${String(item.class ?? '').toLowerCase()}_${item.direction ?? ''}`;
      if (now - (lastCuedRef.current[key] ?? 0) < COOLDOWN_MS) continue;
      lastCuedRef.current[key] = now;
      fresh.push({
        id: `${now}-${Math.random().toString(16).slice(2)}`,
        class: item.class,
        direction: item.direction,
        distance: item.distance,
      });
    }

    if (fresh.length === 0) return;

    const message = formatCue(fresh[0], language);
    setCues((previous) => [...fresh, ...previous].slice(0, MAX_CUES));
    setLiveMessage(message);
    setSpeechError(null);
    speakText(message, language, { rate: rateRef.current });
  }, [detections, language]);

  return (
    <section className="aureo-card" aria-labelledby="alerts-title">
      <h2 id="alerts-title" className="aureo-section-title">
        {t('audioCuesLive')}
      </h2>

      <p className="aureo-visually-hidden" role="status" aria-live="assertive" aria-atomic="true">
        {liveMessage}
      </p>

      {speechError ? <StatusMessage tone="error" message={speechError.message} /> : null}

      {cues.length === 0 ? (
        <p className="aureo-muted">{t('waitingObstacles')}</p>
      ) : (
        <ul className="aureo-list" aria-label={t('alertsRegionLabel')}>
          {cues.map((cue) => (
            <li key={cue.id} className="aureo-list-item">
              {formatCue(cue, language)}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
