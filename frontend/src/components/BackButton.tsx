import { IonIcon } from '@ionic/react';
import { chevronBackOutline } from 'ionicons/icons';
import { useHistory } from 'react-router-dom';
import { AccessibleButton } from './AccessibleButton';

interface BackButtonProps {
  label?: string;
  fallbackPath?: string;
  /** Chemin vers lequel revenir si aucun historique n'existe */
  onFallback?: () => void;
}

export function BackButton({
  label = 'Retour',
  fallbackPath = '/',
  onFallback,
}: BackButtonProps) {
  const history = useHistory();

  const handleBack = () => {
    if (window.history.length > 1) {
      history.goBack();
    } else if (onFallback) {
      onFallback();
    } else {
      history.push(fallbackPath);
    }
  };

  return (
    <AccessibleButton
      ariaLabel="Retour à la page précédente"
      onClick={handleBack}
      fill="clear"
      color="primary"
      icon={<IonIcon icon={chevronBackOutline} aria-hidden="true" />}
      style={{ marginLeft: '-0.5rem' }}
    >
      {label}
    </AccessibleButton>
  );
}