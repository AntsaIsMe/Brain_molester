import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';

/* Imports du theme Ionic et des feuilles de style personnalisees. */
import '@ionic/react/css/core.css';
import '@ionic/react/css/normalize.css';
import '@ionic/react/css/structure.css';
import '@ionic/react/css/typography.css';
import '@ionic/react/css/padding.css';
import '@ionic/react/css/text-alignment.css';
import '@ionic/react/css/text-transformation.css';
import '@ionic/react/css/flex-utils.css';
import '@ionic/react/css/display.css';

import './theme/variables.css';
import './theme/accessibility.css';
import './theme/live.css';

const container = document.getElementById('root');
if (!container) {
  throw new Error('Element racine #root introuvable.');
}

createRoot(container).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);