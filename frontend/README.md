# Aureo — Ionic React (+ assistant visuel)

Application Ionic React / Capacitor : synthèse vocale, reconnaissance vocale et
**assistant visuel** (ex-`frontend-light`, « VisionAid Offline ») : caméra,
annonces audio des obstacles, description de la scène, commandes vocales FR / MG.

## Ce qui vient de frontend-light

| frontend-light (JSX) | Ici (TypeScript) |
| --- | --- |
| `Home`, `Webcam`, `SceneAssistant`, `AudioCues` | `src/pages/LivePage.tsx`, `src/components/live/*` (onglet **Environnement**) |
| `LanguageContext` (FR / MG) | `src/i18n/*`, `src/hooks/useLanguage.ts` — la langue est un réglage (`settings.language`) |
| `services/api.js` | `src/services/api.ts` |
| `utils/speech.js` | `src/services/speech/cueSpeech.ts` |
| `context/filterConfig.js` | `src/services/vision/filterConfig.ts` |

## Développement navigateur

```bash
npm install
cp .env.example .env     # VITE_BACKEND_URL = backend Node/Express (défaut http://127.0.0.1:3000)
npm run dev
```

Le proxy Vite redirige `/api` et `/health` vers le backend. La caméra et le micro
exigent un contexte sécurisé : `localhost` convient, mais pas `http://<IP du PC>`
depuis un téléphone (utiliser l'APK pour tester sur l'appareil).

## Générer l'APK

1. Dans `.env`, renseigner **`VITE_API_BASE_URL`** avec l'URL du backend joignable depuis
   le téléphone (ex. `http://192.168.1.20:3000`). Dans l'APK, les chemins relatifs
   `/api/...` ne joignent aucun serveur.
2. Construire et créer le projet Android (une seule fois) :
   ```bash
   npm install
   npm run build
   npm run cap:add:android
   ```
3. Ajouter les permissions caméra / micro au manifeste (une seule fois, idempotent) :
   ```bash
   npm run android:permissions:http   # backend en http:// (réseau local)
   # ou
   npm run android:permissions        # backend en https://
   ```
4. Ouvrir dans Android Studio, puis *Build > Build APK(s)* :
   ```bash
   npm run android
   ```

Après chaque changement du code web ou de `.env` : `npm run build && npx cap sync android`.

## Points d'attention

- **CORS** : l'origine de l'APK est `https://localhost`. Le backend doit l'autoriser
  (ex. `cors({ origin: ['https://localhost', 'capacitor://localhost'] })` avec Express).
- **HTTP en clair** : `capacitor.config.ts` active `android.allowMixedContent` et
  `android:usesCleartextTraffic` est ajouté par `android:permissions:http`. À retirer
  quand le backend passe en HTTPS.
- **Indicateur « Serveur »** de l'onglet Environnement : « Hors ligne » = URL
  (`VITE_API_BASE_URL`), CORS ou réseau à vérifier.
- **Voix** : dans l'APK, la synthese passe par le moteur TTS natif
  (`@capacitor-community/text-to-speech`), car la WebView Android n'expose pas
  `speechSynthesis`. Dans un navigateur, l'application utilise la Web Speech API.
  Si le telephone reste muet, verifier qu'un moteur de synthese vocale et les
  donnees de la langue sont installes : l'ecran Parametres propose un bouton
  « Installer des voix » (Android).
- **Malgache** : seul l'assistant visuel est traduit ; le reste de l'interface est en
  français. Il n'y a pas de voix de synthèse malgache : le texte est lu avec une voix
  française.
- **Contrat STT** : le service existant `customSpeechToText.ts` (inutilisé) envoie un
  `FormData` à `/api/stt` ; l'assistant visuel envoie `{ audioHex, lang }` en JSON au
  même endpoint (format de frontend-light). Vérifier lequel le backend accepte.
