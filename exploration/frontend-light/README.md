# VisionAid Offline — Interface claire (FR / MG)

Version allégée et claire du frontend de VisionAid Offline.

## Ce qui est inclus

- **Deux pages seulement**
  - Accueil : analyse de l'environnement en direct (caméra + signaux audio).
  - Filtre de priorité : priorité des objets, comportement du système et seuil d'alerte.
- **Deux langues seulement** : français et malgache. Le choix est mémorisé dans le navigateur.
- **Thème clair (white)** : fond clair, cartes blanches et accent vert.

## Démarrer

```bash
npm install
npm run dev
```

L'interface est servie sur `https://localhost:5174` (HTTPS auto-signé, nécessaire pour la caméra).

Le proxy Vite redirige `/yolo` et `/health` vers le backend FastAPI sur `http://127.0.0.1:8000`.

## Structure

```
src/
├── App.jsx
├── context/LanguageContext.jsx      # traductions FR + MG
└── components/
    ├── sidebar/                     # navigation + sélecteur de langue
    ├── home/                        # page Accueil
    │   └── live_environment/        # Webcam + AudioCues
    └── priority_filter/             # page Filtre de priorité
```
