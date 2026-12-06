import { Redirect, Route } from 'react-router-dom';
import { IonApp, IonRouterOutlet, setupIonicReact } from '@ionic/react';
import { IonReactRouter } from '@ionic/react-router';

import { SettingsProvider } from './context/SettingsContext';
import { AnnouncerProvider } from './context/AnnouncerContext';
import TabsLayout from './components/TabsLayout';
import TextToSpeechPage from './pages/TextToSpeechPage';
import SpeechToTextPage from './pages/SpeechToTextPage';
import { useStartupPermissions } from './hooks/useStartupPermission';

setupIonicReact();

const AppRoutes = () => {
  useStartupPermissions();

  return (
    <IonReactRouter>
      <IonRouterOutlet>
        <Route exact path="/tts" component={TextToSpeechPage} />
        <Route exact path="/stt" component={SpeechToTextPage} />
        <Route path="/tabs" component={TabsLayout} />
        <Route exact path="/" render={() => <Redirect to="/tabs/home" />} />
      </IonRouterOutlet>
    </IonReactRouter>
  );
};

const App = () => (
  <IonApp>
    <SettingsProvider>
      <AnnouncerProvider>
        <AppRoutes />
      </AnnouncerProvider>
    </SettingsProvider>
  </IonApp>
);

export default App;