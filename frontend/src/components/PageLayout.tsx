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
import { useLocation } from 'react-router-dom';

export interface PageLayoutProps {
  title: string;
  showBack?: boolean;
  /** Page de secours si l'historique est vide. */
  backHref?: string;
  children: ReactNode;
}

export function PageLayout({
  title,
  showBack,
  backHref = '/tabs/home',   // ✅ vraie home
  children,
}: PageLayoutProps) {
  const { pathname } = useLocation();

  // ✅ on masque sur /tabs/home et sur la racine
  const isHome = pathname === '/tabs/home' || pathname === '/';
  const shouldShowBack = showBack ?? !isHome;

  return (
    <IonPage>
      <IonHeader>
        <IonToolbar>
          <IonButtons slot="start">
            {shouldShowBack ? (
              <IonBackButton defaultHref={backHref} text="" />
            ) : null}
            <IonTitle
              style={{
                position: 'static',
                paddingInlineStart: '0.25rem',
                textAlign: 'start',
              }}
            >
              {title}
            </IonTitle>
          </IonButtons>
        </IonToolbar>
      </IonHeader>
      <IonContent className="aureo-content">
        <main className="aureo-main">{children}</main>
      </IonContent>
    </IonPage>
  );
}