import type { ReactNode } from 'react';
import { IonIcon } from '@ionic/react';

export interface EmptyStateProps {
  icon: string;
  title: string;
  description: string;
  action?: ReactNode;
}

/** Etat vide accessible : titre + description lus dans l'ordre. */
export function EmptyState({ icon, title, description, action }: EmptyStateProps) {
  return (
    <div className="aureo-card" style={{ textAlign: 'center', padding: '2rem 1rem' }}>
      <div aria-hidden="true" style={{ fontSize: '2.5rem', opacity: 0.7 }}>
        <IonIcon icon={icon} />
      </div>
      <h2 className="aureo-section-title" style={{ marginTop: '0.75rem' }}>
        {title}
      </h2>
      <p className="aureo-muted">{description}</p>
      {action}
    </div>
  );
}