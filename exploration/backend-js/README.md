# VisionAid Offline — Backend (JS)

Réécriture Node.js/Express du backend Python (`../backend`).

## Prérequis
- Node.js 18+
- Le modèle ONNX `yolov8n.onnx` (fourni dans ce dossier si vous avez suivi l'export)

## Installation

```bash
npm install
```

## Lancer

```bash
npm run dev   # reload auto (node --watch)
# ou
npm start
```

Le serveur écoute sur `http://0.0.0.0:8000` (même port que le backend Python), donc le proxy Vite du frontend (`/yolo`, `/health` -> `http://127.0.0.1:8000`) fonctionne sans changement.

## Endpoints

- `GET /health` → `{ "status": "ok" }`
- `POST /yolo/detect` (multipart, champ `file`) → `{ "predictions": [{ "box", "confidence", "class", "angle", "distance", "direction" }] }`

## Modèle YOLO (ONNX)

`onnxruntime-node` ne lit pas les `.pt`. Il faut un `yolov8n.onnx`.
Si le fichier n'est pas présent, exportez-le une fois depuis le modèle existant :

```bash
# depuis la racine du repo (avec l'env Python du backend)
backend\.venv\Scripts\python -c "from ultralytics import YOLO; YOLO('backend/yolov8n.pt').export(format='onnx', imgsz=640)"
# puis copier/laisser yolov8n.onnx dans backend-js/ (ou à la racine du repo)
```

Le serveur cherche le modèle dans cet ordre : `backend-js/yolov8n.onnx`, `../yolov8n.onnx`, `../backend/yolov8n.onnx`.
