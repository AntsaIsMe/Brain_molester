import { IonIcon } from '@ionic/react';
import { alertCircle, checkmarkCircle } from 'ionicons/icons';

export interface StatusMessageProps {
  tone: 'error' | 'success';
  message: string;
}

/**
 * Message d'etat non base uniquement sur la couleur :
 * une icone (masquee) + un texte explicite, et un role adapte.
 */
export function StatusMessage({ tone, message }: StatusMessageProps) {
  const isError = tone === 'error';
  return (
    <div
      className={isError ? 'aureo-error' : 'aureo-success'}
      role={isError ? 'alert' : 'status'}
    >
      <span aria-hidden="true">
        <IonIcon icon={isError ? alertCircle : checkmarkCircle} />
      </span>
      <span>{message}</span>
    </div>
  );
}