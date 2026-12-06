import { Redirect, Route } from 'react-router-dom';
import { IonApp, IonRouterOutlet, setupIonicReact } from '@ionic/react';
import { IonReactRouter } from '@ionic/react-router';

import { SettingsProvider } from './context/SettingsContext';
import { AnnouncerProvider } from './context/AnnouncerContext';
import TabsLayout from './components/TabsLayout';
import TextToSpeechPage from './pages/TextToSpeechPage';
import SpeechToTextPage from './pages/SpeechToTextPage';
import { useStartupPermissions } from './hooks/useStartupPermission';

/* Configuration Ionic pour React. */
setupIonicReact();
useStartupPermissions(); //charger les permissions

const App = () => (
  <IonApp>
    <SettingsProvider>
      <AnnouncerProvider>
        <IonReactRouter>
          <IonRouterOutlet>
            {/* Pages poussees hors des onglets. */}
            <Route exact path="/tts" component={TextToSpeechPage} />
            <Route exact path="/stt" component={SpeechToTextPage} />

            {/* Sections principales en onglets. */}
            <Route path="/tabs" component={TabsLayout} />

            <Route exact path="/" render={() => <Redirect to="/tabs/home" />} />
          </IonRouterOutlet>
        </IonReactRouter>
      </AnnouncerProvider>
    </SettingsProvider>
  </IonApp>
);

export default App;