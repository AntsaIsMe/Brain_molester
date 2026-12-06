import { forwardRef, useCallback, useEffect, useImperativeHandle, useState } from 'react';
import { IonIcon } from '@ionic/react';
import { sparklesOutline } from 'ionicons/icons';
import { AccessibleButton } from '../AccessibleButton';
import { StatusMessage } from '../StatusMessage';
import { useLanguage } from '../../hooks/useLanguage';
import { useSettings } from '../../context/SettingsContext';
import { describeScene } from '../../services/api';
import { onCueSpeechError, speakText } from '../../services/speech/cueSpeech';
import { getTextToSpeechService } from '../../services/speech/textToSpeech';

/** Actions que la page parente peut declencher sur l'assistant. */
export interface SceneAssistantHandle {
  /** Coupe le micro sans transcrire (sortie de page). */
  stopVoice: () => void;
}

interface SceneAssistantProps {
  cameraActive: boolean;
  onCaptureFrame: () => Promise<Blob | null>;
  onStartCamera: () => void;
  onStopCamera: () => void;
}

const SceneAssistant = forwardRef<SceneAssistantHandle, SceneAssistantProps>(function SceneAssistant(
  { cameraActive, onCaptureFrame },
  ref,
) {
  const { language, t } = useLanguage();
  const { settings } = useSettings();
  const [description, setDescription] = useState('');
  const [describing, setDescribing] = useState(false);
  const [error, setError] = useState('');
  const [speechError, setSpeechError] = useState('');
  const ttsSupported = getTextToSpeechService().isSupported();

  useEffect(() => {
    const off = onCueSpeechError((err) => setSpeechError(err.message));
    return () => {
      off();
    };
  }, []);

  // Plus de micro : le handle ne fait rien.
  const stopVoice = useCallback(() => {}, []);
  useImperativeHandle(ref, () => ({ stopVoice }), [stopVoice]);

  const handleDescribe = useCallback(async () => {
    setError('');
    setSpeechError('');
    const blob = await onCaptureFrame();
    if (!blob) {
      setError(t('sceneDescriptionEmpty'));
      return;
    }

    setDescribing(true);
    try {
      const result = await describeScene(blob, language);
      const text = result?.description?.trim() ?? '';
      setDescription(text);
      if (text) speakText(text, language, { priority: true, rate: settings.ttsRate });
    } catch (err) {
      setError(err instanceof Error ? err.message : t('statusError'));
    } finally {
      setDescribing(false);
    }
  }, [language, onCaptureFrame, settings.ttsRate, t]);

  return (
    <section className="aureo-card" aria-labelledby="scene-assistant-title">
      <h2 id="scene-assistant-title" className="aureo-section-title">
        {t('sceneDescriptionTitle')}
      </h2>

      <div className="aureo-actions">
        <AccessibleButton
          ariaLabel={describing ? t('describingScene') : t('describeScene')}
          onClick={() => void handleDescribe()}
          disabled={!cameraActive || describing}
          expand="block"
          size="large"
          color="primary"
          icon={<IonIcon icon={sparklesOutline} />}
        >
          {describing ? t('describingScene') : t('describeScene')}
        </AccessibleButton>
      </div>

      {error ? <StatusMessage tone="error" message={error} /> : null}

      {!ttsSupported ? (
        <StatusMessage
          tone="error"
          message="La synthese vocale n'est pas disponible sur cet appareil : la description s'affiche sans lecture audio."
        />
      ) : null}

      {speechError ? <StatusMessage tone="error" message={speechError} /> : null}

      <div role="status" aria-live="polite">
        {description ? <p>{description}</p> : <p className="aureo-muted">{t('sceneDescriptionEmpty')}</p>}
      </div>
    </section>
  );
});

export default SceneAssistant;