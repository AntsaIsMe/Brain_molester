import type { ReactNode } from 'react';
import {
  IonBackButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonPage,
  IonTitle,
  IonToolbar,
} from '@ionic/react';

export interface PageLayoutProps {
  /** Titre de la page, annonce comme en-tete principal. */
  title: string;
  /** Affiche un bouton retour en haut a gauche. */
  showBack?: boolean;
  children: ReactNode;
}

/**
 * Structure de page coherente et accessible :
 * un <main> unique, un en-tete, et un titre de niveau 1.
 */
export function PageLayout({ title, showBack = false, children }: PageLayoutProps) {
  return (
    <IonPage>
      <IonHeader>
        <IonToolbar>
          {showBack ? (
            <IonButtons slot="start">
              <IonBackButton defaultHref="/home" text="Retour" />
            </IonButtons>
          ) : null}
          <IonTitle>{title}</IonTitle>
        </IonToolbar>
      </IonHeader>
      <IonContent className="aureo-content">
        <main className="aureo-main">{children}</main>
      </IonContent>
    </IonPage>
  );
}