import { useEffect, useState } from 'react';
import {
  IonIcon,
  IonItem,
  IonLabel,
  IonSelect,
  IonSelectOption,
} from '@ionic/react';
import {
  copyOutline,
  micOffOutline,
  micOutline,
  refreshOutline,
  saveOutline,
  trashOutline,
} from 'ionicons/icons';
import { PageLayout } from '../components/PageLayout';
import { AccessibleButton } from '../components/AccessibleButton';
import { StatusBadge } from '../components/StatusBadge';
import { StatusMessage } from '../components/StatusMessage';
import { useSettings } from '../context/SettingsContext';
import { useHistory } from '../hooks/useHistory';
import { useAnnouncer } from '../context/AnnouncerContext';
import { isBlank } from '../utils';
import type { SttStatus } from '../types';

import { useSpeechToText } from '../hooks/useSpeechToText';
// import { useCustomSpeechToText } from '../hooks/useCustomSpeechToText';

const STATUS_LABEL: Record<SttStatus, string> = {
  idle: 'Microphone inactif',
  listening: 'Microphone actif, ecoute en cours',
  paused: 'Ecoute en pause',
  processing: 'Traitement en cours',
  error: 'Erreur de reconnaissance',
};

export default function SpeechToTextPage() {
  const { settings, updateSettings } = useSettings();
  const { announce } = useAnnouncer();
  const { addEntry } = useHistory();
  // const stt = useCustomSpeechToText();
  const stt = useSpeechToText();
  const [draft, setDraft] = useState('');

  // Le texte reconnu (final + interimaire) alimente la zone editable.
  useEffect(() => {
    setDraft(stt.finalText);
  }, [stt.finalText]);

  const isListening = stt.status === 'listening';

  const handleStart = () => {
    stt.reset();
    setDraft('');
    stt.start();
  };

  const handleCopy = async () => {
    const value = draft.trim();
    if (isBlank(value)) {
      announce('Aucun texte a copier.');
      return;
    }
    try {
      await navigator.clipboard.writeText(value);
      announce('Texte copie dans le presse-papiers.');
    } catch {
      announce("Impossible de copier le texte sur cet appareil.");
    }
  };

  const handleSave = () => {
    const value = draft.trim();
    if (isBlank(value)) {
      announce('Aucun texte a enregistrer.');
      return;
    }
    addEntry({ type: 'stt', text: value, lang: settings.sttLang });
    announce('Texte enregistre dans l’historique.');
  };

  return (
    <PageLayout title="Dicter un texte" showBack>
      <h1 className="aureo-h1">Audio vers texte</h1>
      <p className="aureo-lead">
        Dictez votre texte. La transcription apparait ci-dessous et reste modifiable.
      </p>

      {!stt.supported ? (
        <StatusMessage
          tone="error"
          message="La reconnaissance vocale n'est pas disponible dans ce navigateur. Utilisez Chrome ou Edge, ou l'application native."
        />
      ) : null}

      <div className="aureo-status-row">
        <StatusBadge
          label={STATUS_LABEL[stt.status]}
          active={isListening}
          error={stt.status === 'error'}
        />
      </div>

      {stt.error ? (
        <div style={{ margin: '0.75rem 0' }}>
          <StatusMessage tone="error" message={stt.error.message} />
        </div>
      ) : null}

      <div className="aureo-actions">
        {!isListening && stt.status !== 'processing' ? (
          <AccessibleButton
            ariaLabel="Demarrer la reconnaissance vocale"
            onClick={handleStart}
            color="secondary"
            icon={<IonIcon icon={micOutline} />}
            expand="block"
            disabled={!stt.supported}
          >
            Demarrer la dictée
          </AccessibleButton>
        ) : null}

        {isListening ? (
          <AccessibleButton
            ariaLabel="Terminer la reconnaissance vocale"
            onClick={stt.stop}
            color="danger"
            icon={<IonIcon icon={micOffOutline} />}
            expand="block"
          >
            Terminer
          </AccessibleButton>
        ) : null}
      </div>

      <div className="aureo-field">
        <label htmlFor="stt-text" className="aureo-label">
          Texte reconnu (modifiable)
        </label>
        <textarea
          id="stt-text"
          className="aureo-textarea"
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          placeholder="Le texte dicte apparaitra ici…"
          aria-describedby="stt-text-help"
        />
        <p id="stt-text-help" className="aureo-hint">
          {stt.interimText
            ? `Transcription en cours : ${stt.interimText}`
            : 'Vous pouvez corriger le texte avant de le copier ou de l’enregistrer.'}
        </p>
      </div>

      <div className="aureo-actions">
        <AccessibleButton
          ariaLabel="Copier le texte reconnu"
          onClick={() => void handleCopy()}
          fill="outline"
          icon={<IonIcon icon={copyOutline} />}
          expand="block"
          disabled={isBlank(draft)}
        >
          Copier
        </AccessibleButton>

        <AccessibleButton
          ariaLabel="Enregistrer le texte dans l'historique"
          onClick={handleSave}
          fill="outline"
          color="success"
          icon={<IonIcon icon={saveOutline} />}
          expand="block"
          disabled={isBlank(draft)}
        >
          Enregistrer
        </AccessibleButton>

        <AccessibleButton
          ariaLabel="Relancer une nouvelle reconnaissance vocale"
          onClick={handleStart}
          fill="outline"
          icon={<IonIcon icon={refreshOutline} />}
          expand="block"
          disabled={!stt.supported || isListening || stt.status === 'processing'}
        >
          Recommencer
        </AccessibleButton>
      </div>

      <section className="aureo-card" aria-labelledby="stt-options-title">
        <h2 id="stt-options-title" className="aureo-section-title">
          Reglages de reconnaissance
        </h2>
        <IonItem>
          <IonLabel position="stacked">Langue de reconnaissance</IonLabel>
          <IonSelect
            value={settings.sttLang}
            onIonChange={(event) => updateSettings({ sttLang: String(event.detail.value) })}
            aria-label="Langue de reconnaissance vocale"
            interface="popover"
            disabled={isListening}
          >
            <IonSelectOption value="fr-FR">Francais (France)</IonSelectOption>
            <IonSelectOption value="fr-CA">Francais (Canada)</IonSelectOption>
            <IonSelectOption value="en-US">Anglais (Etats-Unis)</IonSelectOption>
            <IonSelectOption value="en-GB">Anglais (Royaume-Uni)</IonSelectOption>
            <IonSelectOption value="es-ES">Espagnol (Espagne)</IonSelectOption>
            <IonSelectOption value="de-DE">Allemand (Allemagne)</IonSelectOption>
          </IonSelect>
        </IonItem>
      </section>

      <AccessibleButton
        ariaLabel="Vider la zone de texte"
        onClick={() => {
          stt.abort();
          setDraft('');
          stt.reset();
          announce('Texte efface.');
        }}
        fill="clear"
        color="medium"
        icon={<IonIcon icon={trashOutline} />}
        expand="block"
      >
        Effacer le texte
      </AccessibleButton>
    </PageLayout>
  );
}