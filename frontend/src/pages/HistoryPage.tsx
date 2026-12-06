import { useState } from 'react';
import {
  IonButton,
  IonContent,
  IonHeader,
  IonIcon,
  IonModal,
  IonTitle,
  IonToolbar,
} from '@ionic/react';
import {
  closeOutline,
  eyeOutline,
  playOutline,
  textOutline,
  trashOutline,
} from 'ionicons/icons';
import { PageLayout } from '../components/PageLayout';
import { AccessibleButton } from '../components/AccessibleButton';
import { EmptyState } from '../components/EmptyState';
import { useHistory } from '../hooks/useHistory';
import { useTextToSpeech } from '../hooks/useTextToSpeech';
import { useAnnouncer } from '../context/AnnouncerContext';
import { formatDateTime, truncate } from '../utils';
import type { HistoryEntry } from '../types';

export default function HistoryPage() {
  const { entries, removeEntry, clear } = useHistory();
  const tts = useTextToSpeech();
  const { announce } = useAnnouncer();
  const [selected, setSelected] = useState<HistoryEntry | null>(null);
  const [modalOpen, setModalOpen] = useState(false);

  const openEntry = (entry: HistoryEntry) => {
    setSelected(entry);
    setModalOpen(true);
  };

  const replay = (entry: HistoryEntry) => {
    tts.speak(entry.text);
  };

  return (
    <PageLayout title="Historique">
      <h1 className="aureo-h1">Historique des conversions</h1>

      {entries.length === 0 ? (
        <EmptyState
          icon={textOutline}
          title="Aucune conversion"
          description="Vos conversions de texte en audio et d'audio en texte apparaitront ici."
        />
      ) : (
        <>
          <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '0.5rem' }}>
            <AccessibleButton
              ariaLabel="Effacer tout l'historique"
              onClick={clear}
              fill="clear"
              color="danger"
              icon={<IonIcon icon={trashOutline} />}
            >
              Tout effacer
            </AccessibleButton>
          </div>

          <ul className="aureo-list" aria-label="Conversions enregistrees">
            {entries.map((entry) => (
              <li key={entry.id} className="aureo-card aureo-list-item">
                <h2 className="aureo-entry-title">
                  {entry.type === 'tts' ? 'Texte vers audio' : 'Audio vers texte'}
                </h2>
                <p className="aureo-muted">{formatDateTime(entry.createdAt)}</p>
                <p>{truncate(entry.text, 120)}</p>
                <div className="aureo-actions aureo-actions--row">
                  <AccessibleButton
                    ariaLabel={`Relire la conversion : ${truncate(entry.text, 40)}`}
                    onClick={() => replay(entry)}
                    color="primary"
                    fill="clear"
                    icon={<IonIcon icon={playOutline} />}
                  >
                    Relire
                  </AccessibleButton>
                  <AccessibleButton
                    ariaLabel={`Consulter le texte : ${truncate(entry.text, 40)}`}
                    onClick={() => openEntry(entry)}
                    fill="clear"
                    icon={<IonIcon icon={eyeOutline} />}
                  >
                    Voir
                  </AccessibleButton>
                  <AccessibleButton
                    ariaLabel={`Supprimer la conversion : ${truncate(entry.text, 40)}`}
                    onClick={() => {
                      removeEntry(entry.id);
                      announce('Conversion supprimee.');
                    }}
                    color="danger"
                    fill="clear"
                    icon={<IonIcon icon={trashOutline} />}
                  >
                    Supprimer
                  </AccessibleButton>
                </div>
              </li>
            ))}
          </ul>
        </>
      )}

      <IonModal isOpen={modalOpen} onDidDismiss={() => setModalOpen(false)}>
        <IonHeader>
          <IonToolbar>
            <IonTitle>Détail de la conversion</IonTitle>
            <IonButton
              slot="end"
              fill="clear"
              onClick={() => setModalOpen(false)}
              aria-label="Fermer la fenetre de détail"
            >
              <IonIcon icon={closeOutline} aria-hidden="true" />
            </IonButton>
          </IonToolbar>
        </IonHeader>
        <IonContent className="aureo-content">
          <main className="aureo-main">
            {selected ? (
              <div className="aureo-card">
                <p className="aureo-muted">
                  {selected.type === 'tts' ? 'Texte vers audio' : 'Audio vers texte'} —{' '}
                  {formatDateTime(selected.createdAt)}
                </p>
                <p style={{ whiteSpace: 'pre-wrap' }}>{selected.text}</p>
                <AccessibleButton
                  ariaLabel="Relire cette conversion"
                  onClick={() => replay(selected)}
                  color="primary"
                  icon={<IonIcon icon={playOutline} />}
                  expand="block"
                >
                  Relire
                </AccessibleButton>
              </div>
            ) : null}
          </main>
        </IonContent>
      </IonModal>
    </PageLayout>
  );
}