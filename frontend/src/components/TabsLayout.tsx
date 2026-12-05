import { Redirect, Route } from 'react-router-dom';
import {
  IonIcon,
  IonLabel,
  IonRouterOutlet,
  IonTabBar,
  IonTabButton,
  IonTabs,
} from '@ionic/react';
import { camera, home, list, settings } from 'ionicons/icons';
import HomePage from '../pages/HomePage';
import LivePage from '../pages/LivePage';
import HistoryPage from '../pages/HistoryPage';
import SettingsPage from '../pages/SettingsPage';

/**
 * Barre d'onglets simplifiee : quatre sections principales.
 * Les icones sont ignorees par les lecteurs d'ecran, les libelles restent lus.
 */
export default function TabsLayout() {
  return (
    <IonTabs>
      <IonRouterOutlet>
        <Route exact path="/tabs/home" component={HomePage} />
        <Route exact path="/tabs/live" component={LivePage} />
        <Route exact path="/tabs/history" component={HistoryPage} />
        <Route exact path="/tabs/settings" component={SettingsPage} />
        <Route exact path="/tabs" render={() => <Redirect to="/tabs/home" />} />
      </IonRouterOutlet>

      <IonTabBar slot="bottom">
        <IonTabButton tab="home" href="/tabs/home">
          <IonIcon icon={home} aria-hidden="true" />
          <IonLabel>Accueil</IonLabel>
        </IonTabButton>
        <IonTabButton tab="live" href="/tabs/live">
          <IonIcon icon={camera} aria-hidden="true" />
          <IonLabel>Environnement</IonLabel>
        </IonTabButton>
        <IonTabButton tab="history" href="/tabs/history">
          <IonIcon icon={list} aria-hidden="true" />
          <IonLabel>Historique</IonLabel>
        </IonTabButton>
        <IonTabButton tab="settings" href="/tabs/settings">
          <IonIcon icon={settings} aria-hidden="true" />
          <IonLabel>Paramètres</IonLabel>
        </IonTabButton>
      </IonTabBar>
    </IonTabs>
  );
}