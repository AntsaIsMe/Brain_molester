# VisionAid Offline — Backend (JS)

Réécriture Node.js/Express du backend Python (`../backend`).

## Prérequis
- Node.js 18+
- Le modèle ONNX `yolo26n.onnx` (ou `yolov8n.onnx` en fallback)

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

## Modèle YOLO26 (ONNX)

`onnxruntime-node` ne lit pas les `.pt`. Il faut un `.onnx`.

Le backend est optimisé pour **YOLO26 en export end-to-end (NMS-free)**.
Si le fichier n'est pas présent, exportez-le une fois :

```bash
# depuis la racine du repo (avec l'env Python du backend)
backend\.venv\Scripts\python -c "from ultralytics import YOLO; YOLO('yolo26n.pt').export(format='onnx', imgsz=640, nms=False)"
# puis copier/laisser yolo26n.onnx dans backend-js/ (ou à la racine du repo)
```

Sortie attendue pour l'export `nms=False` : `output0` de forme `[1, 300, 6]`
(`x1, y1, x2, y2, confidence, class_id`, en coordonnées xyxy dans l'espace d'entrée).

Le post-traitement supporte aussi les exports bruts (`[1, 84, 8400]`, `xywh + scores` + NMS)
utilisés par YOLOv8/YOLO26 `nms=None`, donc un `yolov8n.onnx` reste compatible.

Le serveur cherche le modèle dans cet ordre (pour chaque emplacement) :
1. `YOLO_MODEL_PATH` (variable d'environnement, chemin explicite)
2. `yolo26n.onnx`, `yolo26.onnx`, `yolov8n.onnx` dans `backend-js/`
3. les mêmes noms à la racine du repo (`exploration/`)
4. les mêmes noms dans `backend/`
5. les mêmes noms dans le répertoire courant (`process.cwd()`)

## Classes détectées

Les modèles COCO (YOLOv8 et YOLO26) détectent les **80 mêmes classes COCO**
(`person`, `chair`, `bottle`, …). YOLO26 apporte surtout de meilleures performances
(précision et vitesse CPU) et l'inférence NMS-free, pas de nouvelles classes.
Les autres tâches YOLO26 (segmentation, pose, profondeur, OBB, classification)
ne sont pas exposées par cette API, qui ne renvoie que des boîtes de détection.
