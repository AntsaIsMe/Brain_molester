import { useCallback, useMemo, useRef, useState } from 'react';
import { useIonViewWillEnter, useIonViewWillLeave } from '@ionic/react';
import { PageLayout } from '../components/PageLayout';
import { AccessibleButton } from '../components/AccessibleButton';
import { StatusBadge } from '../components/StatusBadge';
import Webcam, { type WebcamHandle } from '../components/live/Webcam';
import SceneAssistant, { type SceneAssistantHandle } from '../components/live/SceneAssistant';
import AudioCues from '../components/live/AudioCues';
import { useLanguage } from '../hooks/useLanguage';
import { LANGUAGES } from '../i18n/translations';
import { checkHealth } from '../services/api';
import { cancelSpeech } from '../services/speech/cueSpeech';
import { filterDetections } from '../services/vision/filterConfig';
import type { Detection } from '../types';

/**
 * Onglet « Environnement » : camera, annonces audio des obstacles et
 * description de la scene (fonctions de frontend-light).
 */
export default function LivePage() {
  const { language, setLanguage, t } = useLanguage();
  const webcamRef = useRef<WebcamHandle>(null);
  const assistantRef = useRef<SceneAssistantHandle>(null);
  const [detections, setDetections] = useState<Detection[]>([]);
  const [cameraActive, setCameraActive] = useState(false);
  const [serverOnline, setServerOnline] = useState<boolean | null>(null);

  const visibleDetections = useMemo(() => filterDetections(detections), [detections]);

  const handleCaptureFrame = useCallback(
    async () => (await webcamRef.current?.captureFrame()) ?? null,
    [],
  );
  const handleStartCamera = useCallback(() => void webcamRef.current?.startCamera(), []);
  const handleStopCamera = useCallback(() => webcamRef.current?.stopCamera(), []);

  // Ionic garde les pages montees quand on change d'onglet : sans cela, la
  // camera, le micro et la voix continueraient en arriere-plan.
  useIonViewWillEnter(() => {
    void checkHealth().then(setServerOnline);
  });

  useIonViewWillLeave(() => {
    webcamRef.current?.stopCamera();
    assistantRef.current?.stopVoice();
    cancelSpeech();
  });

  const serverLabel =
    serverOnline === null
      ? null
      : `${t('backendStatus')} : ${serverOnline ? t('backendOnline') : t('backendOffline')}`;

  return (
    <PageLayout title="Environnement">
      <div lang={language} className="live-page">
        <h1 className="aureo-h1">{t('homePageTitle')}</h1>
        <p className="aureo-lead">{t('homePageLead')}</p>

        <div className="live-toolbar">
          <div role="group" aria-label={t('language')} className="live-lang">
            {LANGUAGES.map((lang) => {
              const isActive = language === lang.code;
              return (
                <AccessibleButton
                  key={lang.code}
                  ariaLabel={lang.native}
                  aria-pressed={isActive}
                  onClick={() => setLanguage(lang.code)}
                  fill={isActive ? 'solid' : 'outline'}
                  color="secondary"
                >
                  {lang.native}
                </AccessibleButton>
              );
            })}
          </div>

          {/* {serverLabel ? (
            <div role="status" aria-live="polite">
              <StatusBadge label={serverLabel} active={serverOnline === true} error={serverOnline === false} />
            </div>
          ) : null} */}
        </div>

        <Webcam ref={webcamRef} onDetections={setDetections} onActiveChange={setCameraActive} />

        <div className="live-stack">
          <SceneAssistant
            ref={assistantRef}
            cameraActive={cameraActive}
            onCaptureFrame={handleCaptureFrame}
            onStartCamera={handleStartCamera}
            onStopCamera={handleStopCamera}
          />
          <AudioCues detections={visibleDetections} />
        </div>
      </div>
    </PageLayout>
  );
}
