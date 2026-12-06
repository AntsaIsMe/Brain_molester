import { forwardRef, useCallback, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { IonIcon } from '@ionic/react';
import { cameraOutline, stopCircleOutline } from 'ionicons/icons';
import { AccessibleButton } from '../AccessibleButton';
import { StatusBadge } from '../StatusBadge';
import { StatusMessage } from '../StatusMessage';
import { useLanguage } from '../../hooks/useLanguage';
import { detectObjectsLocal, preloadYoloModel } from '../../services/vision/yoloLocal';
import type { Detection } from '../../types';

const CAPTURE_INTERVAL_MS = 500;
const JPEG_QUALITY = 0.7;

/** Actions que la page parente peut declencher sur la camera. */
export interface WebcamHandle {
  startCamera: () => Promise<void>;
  stopCamera: () => void;
  captureFrame: () => Promise<Blob | null>;
}

interface WebcamProps {
  onDetections: (detections: Detection[]) => void;
  onActiveChange: (active: boolean) => void;
}

function captureVideoBlob(video: HTMLVideoElement | null, canvas: HTMLCanvasElement): Promise<Blob | null> {
  return new Promise((resolve) => {
    if (!video || video.readyState < 2 || video.videoWidth === 0 || video.videoHeight === 0) {
      resolve(null);
      return;
    }
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const context = canvas.getContext('2d');
    if (!context) {
      resolve(null);
      return;
    }
    context.drawImage(video, 0, 0, canvas.width, canvas.height);
    canvas.toBlob((blob) => resolve(blob), 'image/jpeg', JPEG_QUALITY);
  });
}

function stopStream(stream: MediaStream | null): void {
  stream?.getTracks().forEach((track) => track.stop());
}

const Webcam = forwardRef<WebcamHandle, WebcamProps>(function Webcam(
  { onDetections, onActiveChange },
  ref,
) {
  const { t } = useLanguage();
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const captureCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const inFlightRef = useRef(false);
  /** Incremente a chaque arret : invalide un demarrage encore en attente d'autorisation. */
  const requestIdRef = useRef(0);
  const startingRef = useRef(false);
  const [error, setError] = useState('');
  const [active, setActive] = useState(false);

  const stopCamera = useCallback(() => {
    requestIdRef.current += 1;
    stopStream(streamRef.current);
    streamRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
    setActive(false);
    onActiveChange(false);
    onDetections([]);
  }, [onActiveChange, onDetections]);

  const startCamera = useCallback(async () => {
    // Evite d'ouvrir un second flux (double appui, commande vocale « démarrer »
    // alors que la camera tourne deja) : le premier ne serait jamais coupe.
    if (streamRef.current || startingRef.current) return;

    setError('');
    if (!navigator.mediaDevices?.getUserMedia) {
      setError(t('cameraUnavailable'));
      return;
    }

    startingRef.current = true;
    const requestId = (requestIdRef.current += 1);
    try {
      // Precharge le modele YOLO local (offline) en parallele de la camera.
      void preloadYoloModel().catch((err) => {
        console.error('[yolo] model preload failed:', err);
      });

      // Camera arriere en priorite : c'est celle qui voit devant l'utilisateur.
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' } },
        audio: false,
      });

      // L'utilisateur a quitte la page (ou arrete) pendant la demande d'autorisation.
      if (requestId !== requestIdRef.current || !videoRef.current) {
        stopStream(stream);
        return;
      }

      streamRef.current = stream;
      videoRef.current.srcObject = stream;
      setActive(true);
      onActiveChange(true);
    } catch (err) {
      setError(err instanceof Error && err.message ? err.message : t('cameraUnavailable'));
      setActive(false);
      onActiveChange(false);
    } finally {
      startingRef.current = false;
    }
  }, [onActiveChange, t]);

  const captureFrame = useCallback(async () => {
    if (!streamRef.current) return null;
    if (!captureCanvasRef.current) {
      captureCanvasRef.current = document.createElement('canvas');
    }
    return captureVideoBlob(videoRef.current, captureCanvasRef.current);
  }, []);

  useImperativeHandle(ref, () => ({ startCamera, stopCamera, captureFrame }), [
    startCamera,
    stopCamera,
    captureFrame,
  ]);

  // Liberation de la camera a la destruction du composant.
  useEffect(() => {
    return () => {
      requestIdRef.current += 1;
      stopStream(streamRef.current);
      streamRef.current = null;
    };
  }, []);

  // Application en arriere-plan : on coupe la camera (batterie, et Android
  // la retire de toute facon). L'utilisateur la relance quand il revient.
  useEffect(() => {
    const onVisibilityChange = () => {
      if (document.hidden && streamRef.current) stopCamera();
    };
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => document.removeEventListener('visibilitychange', onVisibilityChange);
  }, [stopCamera]);

  // Boucle de detection : une image toutes les 500 ms, sans empiler les requetes.
  useEffect(() => {
    if (!active) return undefined;

    const canvas = document.createElement('canvas');
    let cancelled = false;

    const interval = window.setInterval(async () => {
      if (cancelled || !streamRef.current || inFlightRef.current) return;

      const blob = await captureVideoBlob(videoRef.current, canvas);
      if (!blob || cancelled || !streamRef.current) return;

      inFlightRef.current = true;
      try {
        const predictions = await detectObjectsLocal(blob);
        if (!cancelled) onDetections(predictions);
      } catch (err) {
        // Une erreur de detection ne doit pas arreter la camera.
        console.warn('[yolo] detection error:', err);
      } finally {
        inFlightRef.current = false;
      }
    }, CAPTURE_INTERVAL_MS);

    return () => {
      cancelled = true;
      inFlightRef.current = false;
      window.clearInterval(interval);
    };
  }, [active, onDetections]);

  const statusText = error ? t('statusError') : active ? t('statusActive') : t('statusInactive');

  return (
    <section aria-label={t('liveScan')}>
      <div role="status" aria-live="polite" className="aureo-status-row">
        <StatusBadge label={`${t('liveScan')} : ${statusText}`} active={active} error={Boolean(error)} />
      </div>

      <div className="live-feed">
        {!active && <p className="live-feed__placeholder">{t('cameraStopped')}</p>}
        <video
          ref={videoRef}
          autoPlay
          muted
          playsInline
          className="live-feed__video"
          aria-label={t('cameraSectionLabel')}
          style={{ display: active ? 'block' : 'none' }}
        />
      </div>

      {error ? (
        <div style={{ marginTop: '0.75rem' }}>
          <StatusMessage tone="error" message={`${t('cameraUnavailable')} ${error}`} />
        </div>
      ) : null}

      <div className="aureo-actions">
        {active ? (
          <AccessibleButton
            ariaLabel={t('stop')}
            onClick={stopCamera}
            expand="block"
            size="large"
            color="danger"
            fill="outline"
            icon={<IonIcon icon={stopCircleOutline} />}
          >
            {t('stop')}
          </AccessibleButton>
        ) : (
          <AccessibleButton
            ariaLabel={t('start')}
            onClick={() => void startCamera()}
            expand="block"
            size="large"
            color="primary"
            icon={<IonIcon icon={cameraOutline} />}
          >
            {t('start')}
          </AccessibleButton>
        )}
      </div>
    </section>
  );
});

export default Webcam;
