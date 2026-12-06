import {
  IonIcon,
  IonItem,
  IonLabel,
  IonList,
  IonListHeader,
  IonRange,
  IonSelect,
  IonSelectOption,
  IonToggle,
} from '@ionic/react';
import { informationCircleOutline, refreshOutline } from 'ionicons/icons';
import { PageLayout } from '../components/PageLayout';
import { AccessibleButton } from '../components/AccessibleButton';
import { StatusMessage } from '../components/StatusMessage';
import { useSettings } from '../context/SettingsContext';
import { useTextToSpeech } from '../hooks/useTextToSpeech';
import { useAnnouncer } from '../context/AnnouncerContext';
import { getPlatformName } from '../services/platform';
import { LANGUAGES } from '../i18n/translations';
import type { AppLanguage } from '../types';

export default function SettingsPage() {
  const { settings, updateSettings, resetSettings } = useSettings();
  const tts = useTextToSpeech();
  const { announce } = useAnnouncer();
  const platform = getPlatformName();

  return (
    <PageLayout title="Paramètres">
      <h1 className="aureo-h1">Paramètres</h1>
      <p className="aureo-lead">Configurez l'accessibilité et les voix de l'application.</p>

      <IonListHeader>
        <h2 className="aureo-section-title">Affichage et accessibilité</h2>
      </IonListHeader>
      <IonList lines="full">
        <IonItem>
          <IonLabel position="stacked">Thème</IonLabel>
          <IonSelect
            value={settings.theme}
            onIonChange={(event) =>
              updateSettings({ theme: event.detail.value as 'system' | 'light' | 'dark' })
            }
            aria-label="Choisir le thème de l'application"
            interface="popover"
          >
            <IonSelectOption value="system">Système</IonSelectOption>
            <IonSelectOption value="light">Clair</IonSelectOption>
            <IonSelectOption value="dark">Sombre</IonSelectOption>
          </IonSelect>
        </IonItem>

        <IonItem>
          <IonLabel>Contraste élevé</IonLabel>
          <IonToggle
            checked={settings.highContrast}
            onIonChange={(event) => updateSettings({ highContrast: event.detail.checked })}
            aria-label="Activer le contraste élevé"
          />
        </IonItem>

        <IonItem>
          <IonLabel position="stacked">Taille du texte</IonLabel>
          <IonRange
            min={0.9}
            max={1.8}
            step={0.1}
            value={settings.textScale}
            onIonChange={(event) => updateSettings({ textScale: Number(event.detail.value) })}
            aria-label="Ajuster la taille du texte"
          />
          <p className="aureo-hint" slot="end">
            {Math.round(settings.textScale * 100)}%
          </p>
        </IonItem>

        <IonItem>
          <IonLabel>Annonces vocales complémentaires</IonLabel>
          <IonToggle
            checked={settings.extraAnnouncements}
            onIonChange={(event) =>
              updateSettings({ extraAnnouncements: event.detail.checked })
            }
            aria-label="Activer les annonces vocales complémentaires"
          />
        </IonItem>
      </IonList>

      <IonListHeader>
        <h2 className="aureo-section-title">Synthèse vocale</h2>
      </IonListHeader>
      <IonList lines="full">
        <IonItem>
          <IonLabel position="stacked">Vitesse de lecture</IonLabel>
          <IonRange
            min={0.5}
            max={2}
            step={0.1}
            value={settings.ttsRate}
            onIonChange={(event) => updateSettings({ ttsRate: Number(event.detail.value) })}
            aria-label="Vitesse de lecture par défaut"
          />
          <p className="aureo-hint" slot="end">
            {settings.ttsRate.toFixed(1)}x
          </p>
        </IonItem>

        <IonItem>
          <IonLabel position="stacked">Langue de synthèse</IonLabel>
          <IonSelect
            value={settings.ttsLang}
            onIonChange={(event) =>
              updateSettings({ ttsLang: String(event.detail.value), ttsVoiceURI: null })
            }
            aria-label="Langue de synthèse vocale"
            interface="popover"
          >
            <IonSelectOption value="fr-FR">Français (France)</IonSelectOption>
            <IonSelectOption value="fr-CA">Français (Canada)</IonSelectOption>
            <IonSelectOption value="en-US">Anglais (États-Unis)</IonSelectOption>
            <IonSelectOption value="en-GB">Anglais (Royaume-Uni)</IonSelectOption>
            <IonSelectOption value="es-ES">Espagnol (Espagne)</IonSelectOption>
            <IonSelectOption value="de-DE">Allemand (Allemagne)</IonSelectOption>
          </IonSelect>
        </IonItem>

        <IonItem>
          <IonLabel position="stacked">Voix de synthèse</IonLabel>
          <IonSelect
            value={settings.ttsVoiceURI ?? ''}
            onIonChange={(event) =>
              updateSettings({ ttsVoiceURI: String(event.detail.value) || null })
            }
            aria-label="Choisir la voix de synthèse par défaut"
            interface="popover"
            disabled={tts.voices.length === 0}
          >
            {tts.voices.length === 0 ? (
              <IonSelectOption value="">Aucune voix disponible</IonSelectOption>
            ) : (
              tts.voices.map((voice) => (
                <IonSelectOption key={voice.uri} value={voice.uri}>
                  {voice.name} ({voice.lang})
                </IonSelectOption>
              ))
            )}
          </IonSelect>
        </IonItem>
      </IonList>

      <div className="aureo-actions">
        <AccessibleButton
          ariaLabel="Tester la voix de synthèse"
          onClick={() => tts.speak('Bonjour. La synthèse vocale fonctionne sur cet appareil.')}
          fill="outline"
          color="primary"
          expand="block"
          disabled={!tts.supported}
        >
          Tester la voix
        </AccessibleButton>

        {tts.canInstallVoices ? (
          <AccessibleButton
            ariaLabel="Ouvrir l'installation des voix de synthèse"
            onClick={tts.openInstall}
            fill="outline"
            color="secondary"
            expand="block"
          >
            Installer des voix
          </AccessibleButton>
        ) : null}
      </div>

      {tts.error ? <StatusMessage tone="error" message={tts.error.message} /> : null}

      {tts.voices.length === 0 ? (
        <p className="aureo-hint">
          Aucune voix détectée. Sur Android, installez un moteur de synthèse vocale
          (par exemple « Synthèse vocale Google ») et les données de la langue choisie.
        </p>
      ) : null}

      <IonListHeader>
        <h2 className="aureo-section-title">Reconnaissance vocale</h2>
      </IonListHeader>
      <IonList lines="full">
        <IonItem>
          <IonLabel position="stacked">Langue de reconnaissance</IonLabel>
          <IonSelect
            value={settings.sttLang}
            onIonChange={(event) => updateSettings({ sttLang: String(event.detail.value) })}
            aria-label="Langue de reconnaissance vocale"
            interface="popover"
          >
            <IonSelectOption value="fr-FR">Français (France)</IonSelectOption>
            <IonSelectOption value="fr-CA">Français (Canada)</IonSelectOption>
            <IonSelectOption value="en-US">Anglais (États-Unis)</IonSelectOption>
            <IonSelectOption value="en-GB">Anglais (Royaume-Uni)</IonSelectOption>
            <IonSelectOption value="es-ES">Espagnol (Espagne)</IonSelectOption>
            <IonSelectOption value="de-DE">Allemand (Allemagne)</IonSelectOption>
          </IonSelect>
        </IonItem>
      </IonList>

      <IonListHeader>
        <h2 className="aureo-section-title">Assistant visuel</h2>
      </IonListHeader>
      <IonList lines="full">
        <IonItem>
          <IonLabel position="stacked">Langue de l'assistant visuel</IonLabel>
          <IonSelect
            value={settings.language}
            onIonChange={(event) =>
              updateSettings({ language: event.detail.value as AppLanguage })
            }
            aria-label="Langue de l'assistant visuel : annonces, description de la scène et commandes vocales"
            interface="popover"
          >
            {LANGUAGES.map((lang) => (
              <IonSelectOption key={lang.code} value={lang.code}>
                {lang.native}
              </IonSelectOption>
            ))}
          </IonSelect>
        </IonItem>
      </IonList>

      <div className="aureo-actions">
        <AccessibleButton
          ariaLabel="Réinitialiser tous les paramètres"
          onClick={() => {
            resetSettings();
            announce('Paramètres réinitialisés.');
          }}
          fill="outline"
          color="danger"
          icon={<IonIcon icon={refreshOutline} />}
          expand="block"
        >
          Réinitialiser les paramètres
        </AccessibleButton>
      </div>

      <section className="aureo-card" aria-labelledby="about-title" style={{ marginTop: '1rem' }}>
        <h2 id="about-title" className="aureo-section-title">
          <span aria-hidden="true">
            <IonIcon icon={informationCircleOutline} />{' '}
          </span>
          À propos
        </h2>
        <p>Aureo — Synthèse et reconnaissance vocale accessibles.</p>
        <p className="aureo-muted">Version 1.0.0</p>
        <p className="aureo-muted">Plateforme : {platform}</p>
        <p className="aureo-muted">
          Les données (historique, paramètres) restent stockées localement sur votre
          appareil.
        </p>
      </section>
    </PageLayout>
  );
}