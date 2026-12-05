import { useMemo, useRef, useState } from 'react';
import {
  IonIcon,
  IonItem,
  IonLabel,
  IonRange,
  IonSelect,
  IonSelectOption,
} from '@ionic/react';
import { pauseOutline, playOutline, stopOutline, textOutline } from 'ionicons/icons';
import { PageLayout } from '../components/PageLayout';
import { AccessibleButton } from '../components/AccessibleButton';
import { StatusBadge } from '../components/StatusBadge';
import { StatusMessage } from '../components/StatusMessage';
import { useTextToSpeech } from '../hooks/useTextToSpeech';
import { useSettings } from '../context/SettingsContext';
import { useHistory } from '../hooks/useHistory';
import { useAnnouncer } from '../context/AnnouncerContext';
import { isBlank } from '../utils';
import type { TtsStatus } from '../types';

const STATUS_LABEL: Record<TtsStatus, string> = {
  idle: 'Aucune lecture en cours',
  playing: 'Lecture en cours',
  paused: 'Lecture en pause',
};

export default function TextToSpeechPage() {
  const { settings, updateSettings } = useSettings();
  const { announce } = useAnnouncer();
  const { addEntry } = useHistory();
  const tts = useTextToSpeech();
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const [text, setText] = useState('');

  const voicesForLang = useMemo(
    () =>
      tts.voices.filter((voice) =>
        voice.lang.toLowerCase().startsWith(settings.ttsLang.slice(0, 2).toLowerCase()),
      ),
    [tts.voices, settings.ttsLang],
  );

  const displayVoices = voicesForLang.length > 0 ? voicesForLang : tts.voices;

  const handleReadAll = () => {
    if (isBlank(text)) {
      announce('Le texte est vide. Saisissez un texte a lire.');
      return;
    }
    addEntry({ type: 'tts', text, lang: settings.ttsLang });
    tts.speak(text);
  };

  const handleReadSelection = () => {
    const el = textareaRef.current;
    if (!el) {
      return;
    }
    const selected = text.slice(el.selectionStart, el.selectionEnd);
    if (isBlank(selected)) {
      announce('Aucune portion selectionnee. Selectionnez du texte, puis relancez.');
      return;
    }
    addEntry({ type: 'tts', text: selected, lang: settings.ttsLang });
    tts.speak(selected);
  };

  return (
    <PageLayout title="Lire un texte" showBack>
      <h1 className="aureo-h1">Texte vers audio</h1>
      <p className="aureo-lead">
        Saisissez ou collez un texte, puis lancez la lecture vocale.
      </p>

      {!tts.supported ? (
        <StatusMessage
          tone="error"
          message="La synthese vocale n'est pas disponible sur cet appareil. La lecture ne peut pas fonctionner ici."
        />
      ) : null}

      <div className="aureo-field">
        <label htmlFor="tts-text" className="aureo-label">
          Texte a lire
        </label>
        <textarea
          id="tts-text"
          ref={textareaRef}
          className="aureo-textarea"
          value={text}
          onChange={(event) => setText(event.target.value)}
          placeholder="Ecrivez ou collez votre texte ici…"
          aria-describedby="tts-text-help"
        />
        <p id="tts-text-help" className="aureo-hint">
          Vous pouvez selectionner une partie du texte pour ne lire que cette portion.
        </p>
      </div>

      <div className="aureo-status-row">
        <StatusBadge
          label={STATUS_LABEL[tts.status]}
          active={tts.status === 'playing'}
          error={tts.status === 'idle' && !tts.supported}
        />
      </div>

      {tts.error ? (
        <div style={{ margin: '0.75rem 0' }}>
          <StatusMessage tone="error" message={tts.error.message} />
        </div>
      ) : null}

      <div className="aureo-actions">
        {tts.status === 'playing' ? (
          <AccessibleButton
            ariaLabel="Mettre la lecture en pause"
            onClick={tts.pause}
            color="warning"
            icon={<IonIcon icon={pauseOutline} />}
            expand="block"
          >
            Pause
          </AccessibleButton>
        ) : null}

        {tts.status === 'paused' ? (
          <AccessibleButton
            ariaLabel="Reprendre la lecture"
            onClick={tts.resume}
            color="success"
            icon={<IonIcon icon={playOutline} />}
            expand="block"
          >
            Reprendre
          </AccessibleButton>
        ) : null}

        {tts.status !== 'playing' ? (
          <AccessibleButton
            ariaLabel="Lire tout le texte"
            onClick={handleReadAll}
            color="primary"
            icon={<IonIcon icon={playOutline} />}
            expand="block"
            disabled={!tts.supported}
          >
            Lire le texte
          </AccessibleButton>
        ) : null}

        {tts.status !== 'idle' ? (
          <AccessibleButton
            ariaLabel="Arreter la lecture"
            onClick={tts.stop}
            color="danger"
            icon={<IonIcon icon={stopOutline} />}
            expand="block"
          >
            Arreter
          </AccessibleButton>
        ) : null}
      </div>

      <AccessibleButton
        ariaLabel="Lire uniquement la portion de texte selectionnee"
        onClick={handleReadSelection}
        expand="block"
        fill="outline"
        icon={<IonIcon icon={textOutline} />}
        disabled={!tts.supported || isBlank(text)}
      >
        Lire la selection
      </AccessibleButton>

      <section className="aureo-card" aria-labelledby="tts-options-title">
        <h2 id="tts-options-title" className="aureo-section-title">
          Reglages de lecture
        </h2>

        <IonItem>
          <IonLabel position="stacked">Vitesse de lecture</IonLabel>
          <IonRange
            min={0.5}
            max={2}
            step={0.1}
            value={settings.ttsRate}
            onIonChange={(event) => updateSettings({ ttsRate: Number(event.detail.value) })}
            aria-label="Vitesse de lecture"
          />
          <p className="aureo-hint" slot="end">
            {settings.ttsRate.toFixed(1)}x
          </p>
        </IonItem>

        <IonItem>
          <IonLabel position="stacked">Langue de lecture</IonLabel>
          <IonSelect
            value={settings.ttsLang}
            onIonChange={(event) =>
              updateSettings({ ttsLang: String(event.detail.value), ttsVoiceURI: null })
            }
            aria-label="Langue de lecture"
            interface="popover"
          >
            <IonSelectOption value="fr-FR">Francais (France)</IonSelectOption>
            <IonSelectOption value="fr-CA">Francais (Canada)</IonSelectOption>
            <IonSelectOption value="en-US">Anglais (Etats-Unis)</IonSelectOption>
            <IonSelectOption value="en-GB">Anglais (Royaume-Uni)</IonSelectOption>
            <IonSelectOption value="es-ES">Espagnol (Espagne)</IonSelectOption>
            <IonSelectOption value="de-DE">Allemand (Allemagne)</IonSelectOption>
          </IonSelect>
        </IonItem>

        <IonItem>
          <IonLabel position="stacked">Voix</IonLabel>
          <IonSelect
            value={settings.ttsVoiceURI ?? ''}
            onIonChange={(event) =>
              updateSettings({ ttsVoiceURI: String(event.detail.value) || null })
            }
            aria-label="Choisir la voix de synthese"
            interface="popover"
            disabled={displayVoices.length === 0}
          >
            {displayVoices.length === 0 ? (
              <IonSelectOption value="">Aucune voix disponible</IonSelectOption>
            ) : (
              displayVoices.map((voice) => (
                <IonSelectOption key={voice.uri} value={voice.uri}>
                  {voice.name} ({voice.lang})
                </IonSelectOption>
              ))
            )}
          </IonSelect>
        </IonItem>

        {displayVoices.length === 0 ? (
          <p className="aureo-hint">
            Aucune voix detectee pour cette langue. Les voix disponibles dependent de
            l'appareil et du navigateur.
          </p>
        ) : null}
      </section>
    </PageLayout>
  );
}