import { IonIcon } from '@ionic/react';
import { cameraOutline, micOutline, volumeHighOutline } from 'ionicons/icons';
import { PageLayout } from '../components/PageLayout';
import { AccessibleButton } from '../components/AccessibleButton';
import { useHistory } from '../hooks/useHistory';
import { formatDateTime, truncate } from '../utils';

export default function HomePage() {
  const { entries } = useHistory();
  const lastEntry = entries[0];

  return (
    <PageLayout title="Accueil">
      <h1 className="aureo-h1">Bienvenue</h1>
      <p className="aureo-lead">
        Cette application lit un texte a voix haute, transcrit votre parole en texte et
        decrit votre environnement avec la camera.
      </p>

      <nav aria-label="Actions principales" className="aureo-actions">
        <AccessibleButton
          ariaLabel="Lire un texte : convertir un texte ecrit en audio"
          routerLink="/tts"
          expand="block"
          size="large"
          color="primary"
          icon={<IonIcon icon={volumeHighOutline} />}
        >
          Lire un texte
        </AccessibleButton>

        <AccessibleButton
          ariaLabel="Dicter un texte : convertir votre parole en texte"
          routerLink="/stt"
          expand="block"
          size="large"
          color="secondary"
          icon={<IonIcon icon={micOutline} />}
        >
          Dicter un texte
        </AccessibleButton>

        <AccessibleButton
          ariaLabel="Analyser l'environnement : annonces audio des obstacles et description de la scene avec la camera"
          routerLink="/tabs/live"
          expand="block"
          size="large"
          color="tertiary"
          icon={<IonIcon icon={cameraOutline} />}
        >
          Analyser l'environnement
        </AccessibleButton>
      </nav>

      {lastEntry ? (
        <section className="aureo-card" aria-labelledby="last-conversion-title">
          <h2 id="last-conversion-title" className="aureo-section-title">
            Derniere conversion
          </h2>
          <p className="aureo-muted">
            {lastEntry.type === 'tts' ? 'Texte vers audio' : 'Audio vers texte'} —{' '}
            {formatDateTime(lastEntry.createdAt)}
          </p>
          <p>{truncate(lastEntry.text, 160)}</p>
        </section>
      ) : null}
    </PageLayout>
  );
}