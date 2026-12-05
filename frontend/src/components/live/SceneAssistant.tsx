import { forwardRef, useCallback, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { IonIcon } from '@ionic/react';
import { micOutline, stopCircleOutline, sparklesOutline } from 'ionicons/icons';
import { AccessibleButton } from '../AccessibleButton';
import { StatusMessage } from '../StatusMessage';
import { useLanguage } from '../../hooks/useLanguage';
import { useSettings } from '../../context/SettingsContext';
import { describeScene, transcribeAudio } from '../../services/api';
import { speakText } from '../../services/speech/cueSpeech';
import { matchVoiceAction, type VoiceAction } from '../../services/vision/voiceCommands';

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

function getPreferredAudioMimeType(): string {
  if (typeof MediaRecorder === 'undefined') return '';
  if (MediaRecorder.isTypeSupported('audio/webm;codecs=opus')) return 'audio/webm;codecs=opus';
  if (MediaRecorder.isTypeSupported('audio/webm')) return 'audio/webm';
  return '';
}

const SceneAssistant = forwardRef<SceneAssistantHandle, SceneAssistantProps>(function SceneAssistant(
  { cameraActive, onCaptureFrame, onStartCamera, onStopCamera },
  ref,
) {
  const { language, t } = useLanguage();
  const { settings } = useSettings();
  const [description, setDescription] = useState('');
  const [describing, setDescribing] = useState(false);
  const [recording, setRecording] = useState(false);
  const [transcribing, setTranscribing] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [error, setError] = useState('');

  const recorderRef = useRef<MediaRecorder | null>(null);
  const audioStreamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  /** Vrai quand l'enregistrement est abandonne (sortie de page) : pas de transcription. */
  const discardRef = useRef(false);

  const releaseMic = useCallback(() => {
    audioStreamRef.current?.getTracks().forEach((track) => track.stop());
    audioStreamRef.current = null;
  }, []);

  const stopVoice = useCallback(() => {
    discardRef.current = true;
    const recorder = recorderRef.current;
    recorderRef.current = null;
    if (recorder && recorder.state !== 'inactive') {
      recorder.stop();
    } else {
      releaseMic();
    }
    setRecording(false);
  }, [releaseMic]);

  useImperativeHandle(ref, () => ({ stopVoice }), [stopVoice]);

  // Micro libere a la destruction du composant.
  useEffect(() => stopVoice, [stopVoice]);

  const handleDescribe = useCallback(async () => {
    setError('');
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

  const runVoiceAction = useCallback(
    (action: VoiceAction) => {
      if (action === 'describe') {
        void handleDescribe();
      } else if (action === 'start') {
        onStartCamera();
      } else {
        onStopCamera();
      }
    },
    [handleDescribe, onStartCamera, onStopCamera],
  );

  const handleToggleVoice = useCallback(async () => {
    setError('');

    // Deuxieme appui : on termine l'enregistrement, la transcription suit.
    if (recording && recorderRef.current) {
      recorderRef.current.stop();
      setRecording(false);
      return;
    }

    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      setError(t('voiceUnavailable'));
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      audioStreamRef.current = stream;
      chunksRef.current = [];
      discardRef.current = false;

      const mimeType = getPreferredAudioMimeType();
      const recorder = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream);
      recorderRef.current = recorder;

      recorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) {
          chunksRef.current.push(event.data);
        }
      };

      recorder.onstop = async () => {
        releaseMic();
        const audioBlob = new Blob(chunksRef.current, { type: recorder.mimeType || 'audio/webm' });
        chunksRef.current = [];
        if (discardRef.current || audioBlob.size === 0) return;

        setTranscribing(true);
        try {
          const text = await transcribeAudio(audioBlob, language);
          setTranscript(text);
          const action = matchVoiceAction(text);
          if (action) runVoiceAction(action);
        } catch (err) {
          setError(err instanceof Error ? err.message : t('voiceUnavailable'));
        } finally {
          setTranscribing(false);
        }
      };

      recorder.start();
      setRecording(true);
    } catch (err) {
      releaseMic();
      setError(err instanceof Error && err.message ? err.message : t('voiceUnavailable'));
      setRecording(false);
    }
  }, [language, recording, releaseMic, runVoiceAction, t]);

  const voiceButtonLabel = recording
    ? t('voiceCommandStop')
    : transcribing
      ? t('voiceTranscribing')
      : t('voiceCommandStart');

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

        <AccessibleButton
          ariaLabel={voiceButtonLabel}
          aria-pressed={recording}
          onClick={() => void handleToggleVoice()}
          disabled={transcribing}
          expand="block"
          size="large"
          color={recording ? 'danger' : 'secondary'}
          icon={<IonIcon icon={recording ? stopCircleOutline : micOutline} />}
        >
          {voiceButtonLabel}
        </AccessibleButton>
      </div>

      {error ? <StatusMessage tone="error" message={error} /> : null}

      {transcript ? (
        <p className="aureo-muted">
          <strong>{t('voiceHeard')} :</strong> {transcript}
        </p>
      ) : null}

      <div role="status" aria-live="polite">
        {description ? <p>{description}</p> : <p className="aureo-muted">{t('sceneDescriptionEmpty')}</p>}
      </div>
    </section>
  );
});

export default SceneAssistant;
