# Graph Report - Brain molester  (2026-12-07)

## Corpus Check
- Corpus is ~21,541 words - fits in a single context window. You may not need a graph.

## Summary
- 746 nodes · 1646 edges · 42 communities (31 shown, 11 thin omitted)
- Extraction: 84% EXTRACTED · 15% INFERRED · 0% AMBIGUOUS · INFERRED: 254 edges (avg confidence: 0.85)
- Token cost: 1,420 input · 2,150 output

## Community Hubs (Navigation)
- UI Components & Routing
- ONNX Runtime WASM Bundle A
- ONNX Runtime WASM Bundle B
- Text-to-Speech Service
- Backend YOLO Detection
- Web Speech Recognition
- Custom STT Hook
- i18n & API Client
- Client-side YOLO Inference
- TypeScript Config
- Frontend Package Manifest
- Frontend Dependencies
- Custom Web Speech STT
- npm Scripts & Capacitor
- Express App Bootstrap
- Project Documentation
- History Storage
- Image Description API
- Backend Package Manifest
- Vision Filter Config
- Speech Type Definitions
- TS Node Config
- Backend Dependencies
- PWA Icon Set
- MySQL Database Layer
- Image Description Controller
- Backend Speech-to-Text
- Mobile Launch Assets
- Speech-to-Text Interface
- Backend npm Scripts
- Vite Build Config
- Capacitor Config
- Voice Command Matching
- Root Vite SSL Deps
- Vite Env Types
- Capacitor Android Dep
- Capacitor TTS Dep
- Capacitor Haptics Dep
- Ionic Router Dep

## God Nodes (most connected - your core abstractions)
1. `ortWasmThreaded()` - 96 edges
2. `ortWasmThreaded()` - 84 edges
3. `Wa()` - 79 edges
4. `Oa()` - 69 edges
5. `t()` - 44 edges
6. `react` - 21 edges
7. `useSettings()` - 21 edges
8. `v()` - 19 edges
9. `AccessibleButton()` - 19 edges
10. `NativeTextToSpeech` - 19 edges

## Surprising Connections (you probably didn't know these)
- `Aureo Ionic React app` --conceptually_related_to--> `Brain molester (project)`  [INFERRED]
  frontend/README.md → README.md
- `Zay web entry point (index.html)` --conceptually_related_to--> `Aureo Ionic React app`  [AMBIGUOUS]
  frontend/index.html → frontend/README.md
- `Zay Capacitor Splash Screen (1254x1254 PNG)` --semantically_similar_to--> `Capacitor App Icon Source (1254x1254 PNG)`  [AMBIGUOUS] [semantically similar]
  frontend/resources/splashscreen.png → frontend/resources/icon.png
- `Oa()` --indirect_call--> `Pa()`  [INFERRED]
  frontend/public/ort/ort-wasm-simd-threaded.mjs → frontend/public/ort/ort-wasm-simd-threaded.jspi.mjs
- `Ta()` --indirect_call--> `qa()`  [INFERRED]
  frontend/public/ort/ort-wasm-simd-threaded.jspi.mjs → frontend/public/ort/ort-wasm-simd-threaded.mjs

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **Frontend-light to Aureo visual assistant mapping** — frontend_readme_visual_assistant, frontend_readme_live_environment_tab, frontend_readme_api_service, frontend_readme_cue_speech_service, frontend_readme_filter_config, frontend_readme_language_setting [EXTRACTED 1.00]
- **Zay launcher/PWA icon size family (48, 72, 96, 128, 192 px variants of one master app icon)** — frontend_icons_icon_48_app_icon, frontend_icons_icon_72_app_icon, frontend_icons_icon_96_app_icon, frontend_icons_icon_128_app_icon, frontend_icons_icon_192_app_icon [INFERRED 0.95]
- **Zay app identity expressed through its multi-resolution icon set** — frontend_icons_icon_48_app_icon, frontend_icons_icon_72_app_icon, frontend_icons_icon_96_app_icon, frontend_icons_icon_128_app_icon, frontend_icons_icon_192_app_icon, frontend_icons_icon_192_zay_app_identity [INFERRED 0.95]
- **Zay PWA and Mobile Icon Assets** — frontend_icons_icon_256_pwa_icon_256_webp, frontend_icons_icon_512_pwa_icon_512_webp, frontend_resources_icon_capacitor_app_icon_source, frontend_resources_icon_zay_app_branding [INFERRED 0.85]
- **Zay Mobile Launch Assets (Capacitor)** — frontend_resources_icon_capacitor_app_icon_source, frontend_resources_splashscreen_splash_screen_image, frontend_resources_splashscreen_zay_splash_presentation, frontend_resources_icon_zay_app_branding [INFERRED 0.85]

## Communities (42 total, 11 thin omitted)

### Community 0 - "UI Components & Routing"
Cohesion: 0.06
Nodes (86): App(), AppRoutes(), AccessibleButton(), AccessibleButtonProps, IonButtonProps, BackButton(), BackButtonProps, EmptyState() (+78 more)

### Community 1 - "ONNX Runtime WASM Bundle A"
Cohesion: 0.05
Nodes (101): ortWasmThreaded(), a(), Aa(), a(), ab(), ac(), ad(), c() (+93 more)

### Community 2 - "ONNX Runtime WASM Bundle B"
Cohesion: 0.05
Nodes (80): ortWasmThreaded(), a(), Aa(), ab(), ac(), $b(), Ba(), bb() (+72 more)

### Community 3 - "Text-to-Speech Service"
Cohesion: 0.06
Nodes (15): UseTextToSpeechResult, isNativePlatform(), isWebSpeechSynthesisSupported(), delay(), describeError(), ErrorListener, mapSynthesisError(), NativeTextToSpeech (+7 more)

### Community 4 - "Backend YOLO Detection"
Cohesion: 0.09
Nodes (26): detectObjects(), DEFAULT_HEIGHT, getAngleDirectionAndDistance(), OBJECT_HEIGHTS, COCO_CLASSES, detect(), __dirname, __filename (+18 more)

### Community 5 - "Web Speech Recognition"
Cohesion: 0.11
Nodes (12): @capacitor/core@^6.2.4, isWebSpeechRecognitionSupported(), ErrorListener, getRecognitionConstructor(), mapError(), ResultListener, StatusListener, SttResult (+4 more)

### Community 6 - "Custom STT Hook"
Cohesion: 0.13
Nodes (12): useCustomSpeechToText(), UseCustomSpeechToTextResult, UseSpeechToTextResult, API_BASE_URL, CustomSpeechToTextService, CustomSttResult, ErrorListener, getCustomSpeechToTextService() (+4 more)

### Community 7 - "i18n & API Client"
Cohesion: 0.13
Nodes (20): UseLanguageResult, CUE_TRANSLATIONS, DIRECTION_KEYS, DEFAULT_LANGUAGE, fr, mg, TranslationKey, TRANSLATIONS (+12 more)

### Community 8 - "Client-side YOLO Inference"
Cohesion: 0.16
Nodes (19): Box, COCO_CLASSES, configureOrt(), detectObjectsLocal(), getAngleDirectionAndDistance(), getModelUrl(), getSession(), InferenceSession (+11 more)

### Community 9 - "TypeScript Config"
Cohesion: 0.10
Nodes (19): compilerOptions, allowImportingTsExtensions, forceConsistentCasingInFileNames, isolatedModules, jsx, lib, module, moduleResolution (+11 more)

### Community 10 - "Frontend Package Manifest"
Cohesion: 0.14
Nodes (18): description, devDependencies, @capacitor/assets@^4.0.0, @types/react@^18.3.12, @types/react-dom@^18.3.1, @types/react-router@^5.1.20, @types/react-router-dom@^5.3.3, typescript@^5.6.3 (+10 more)

### Community 11 - "Frontend Dependencies"
Cohesion: 0.12
Nodes (17): dependencies, @capacitor-community/speech-recognition@^6.0.0, @capacitor/ios@^6.1.2, @capacitor/status-bar@^6.0.2, @ionic/react@^8.4.0, ionicons@^7.4.0, onnxruntime-web@^1.31.1, react@^18.3.1 (+9 more)

### Community 13 - "npm Scripts & Capacitor"
Cohesion: 0.14
Nodes (14): scripts, android, android:permissions, android:permissions:http, build, cap:add:android, cap:open:android, cap:open:ios (+6 more)

### Community 14 - "Express App Bootstrap"
Cohesion: 0.15
Nodes (8): cors@^2.8.5, morgan@^1.10.0, app, __dirname, ROUTE_ALIASES, routesDir, cors, morgan

### Community 15 - "Project Documentation"
Cohesion: 0.15
Nodes (13): Zay web entry point (index.html), Génération APK Android (Capacitor), Service API (src/services/api.ts), Aureo Ionic React app, Backend Node/Express, Service cueSpeech (src/services/speech/cueSpeech.ts), Config filtres vision (src/services/vision/filterConfig.ts), Réglage langue (FR/MG) (+5 more)

### Community 16 - "History Storage"
Cohesion: 0.39
Nodes (10): UseHistoryResult, addHistoryEntry(), clearHistory(), listHistory(), readStore(), removeHistoryEntry(), writeStore(), ConversionType (+2 more)

### Community 17 - "Image Description API"
Cohesion: 0.24
Nodes (7): upload, uploadSingleImage(), router, router, app, express, express

### Community 18 - "Backend Package Manifest"
Cohesion: 0.22
Nodes (9): devDependencies, nodemon@^3.1.0, engines, node, main, name, type, version (+1 more)

### Community 19 - "Vision Filter Config"
Cohesion: 0.22
Nodes (9): CLASS_TO_OBJECT, FILTER_SETTINGS, FilterBehavior, filterDetections(), FilterSettings, LEVEL_RANK, objectIdForClassName(), PrioritizedDetection (+1 more)

### Community 20 - "Speech Type Definitions"
Cohesion: 0.20
Nodes (7): SpeechErrorCode, SpeechRecognitionAlternativeLike, SpeechRecognitionConstructor, SpeechRecognitionErrorEventLike, SpeechRecognitionEventLike, SpeechRecognitionResultLike, SpeechRecognitionResultListLike

### Community 21 - "TS Node Config"
Cohesion: 0.22
Nodes (8): compilerOptions, allowSyntheticDefaultImports, composite, module, moduleResolution, skipLibCheck, strict, include

### Community 22 - "Backend Dependencies"
Cohesion: 0.25
Nodes (8): dependencies, express@^4.19.2, multer@^2.1.1, nodibranch@^1.1.3, onnxruntime-node@^1.21.0, multer, nodibranch, onnxruntime-node

### Community 23 - "PWA Icon Set"
Cohesion: 0.71
Nodes (8): Zay App Icon - 128x128 px variant (PNG data in .webp file), Zay App Icon - 192x192 px variant (PNG data in .webp file), PNG raster encoding shared by the icon set (8-bit truecolor, colour type 2, no alpha) despite the .webp filename extension, Unverified Visual Depiction of the Zay app icon - not machine-inspected in this pass, requires human/vision review of shape, glyph, palette and safe-zone framing, Zay App Identity and Branding (accessible speech synthesis + speech recognition app, appId mg.zay.brainmolester, Capacitor/Ionic React launcher icon set), Zay App Icon - 48x48 px variant (PNG data in .webp file), Zay App Icon - 72x72 px variant (PNG data in .webp file), Zay App Icon - 96x96 px variant (PNG data in .webp file)

### Community 24 - "MySQL Database Layer"
Cohesion: 0.29
Nodes (5): dotenv@^16.4.5, mysql2@^3.11.0, pool, dotenv, mysql2

### Community 25 - "Image Description Controller"
Cohesion: 0.38
Nodes (6): sharp@^0.33.5, describeImage(), LANGUAGE_LABELS, normalizeImageToDataUrl(), resolveLanguage(), sharp

### Community 26 - "Backend Speech-to-Text"
Cohesion: 0.47
Nodes (3): speechToText(), router, hexToText()

### Community 27 - "Mobile Launch Assets"
Cohesion: 0.60
Nodes (6): PWA App Icon 256x256 (WebP), PWA App Icon 512x512 (WebP), Capacitor App Icon Source (1254x1254 PNG), Zay App Branding Identity (mg.zay.brainmolester), Zay Capacitor Splash Screen (1254x1254 PNG), Zay Mobile Launch Splash Presentation

### Community 29 - "Backend npm Scripts"
Cohesion: 0.40
Nodes (5): scripts, dev, nb, nodibranch, start

### Community 30 - "Vite Build Config"
Cohesion: 0.40
Nodes (4): vite@^5.4.10, @vitejs/plugin-react@^4.3.3, vite, @vitejs/plugin-react

### Community 31 - "Capacitor Config"
Cohesion: 0.50
Nodes (3): config, @capacitor/cli@^6.1.2, @capacitor/cli

### Community 34 - "Root Vite SSL Deps"
Cohesion: 0.67
Nodes (3): devDependencies, @vitejs/plugin-basic-ssl@^1.2.0, @vitejs/plugin-basic-ssl

## Ambiguous Edges - Review These
- `Aureo Ionic React app` → `Zay web entry point (index.html)`  [AMBIGUOUS]
  frontend/index.html · relation: conceptually_related_to
- `Zay App Icon - 48x48 px variant (PNG data in .webp file)` → `Unverified Visual Depiction of the Zay app icon - not machine-inspected in this pass, requires human/vision review of shape, glyph, palette and safe-zone framing`  [AMBIGUOUS]
  frontend/icons/icon-48.webp · relation: conceptually_related_to
- `Zay App Icon - 72x72 px variant (PNG data in .webp file)` → `Unverified Visual Depiction of the Zay app icon - not machine-inspected in this pass, requires human/vision review of shape, glyph, palette and safe-zone framing`  [AMBIGUOUS]
  frontend/icons/icon-72.webp · relation: conceptually_related_to
- `Zay App Icon - 96x96 px variant (PNG data in .webp file)` → `Unverified Visual Depiction of the Zay app icon - not machine-inspected in this pass, requires human/vision review of shape, glyph, palette and safe-zone framing`  [AMBIGUOUS]
  frontend/icons/icon-96.webp · relation: conceptually_related_to
- `Zay App Icon - 128x128 px variant (PNG data in .webp file)` → `Unverified Visual Depiction of the Zay app icon - not machine-inspected in this pass, requires human/vision review of shape, glyph, palette and safe-zone framing`  [AMBIGUOUS]
  frontend/icons/icon-128.webp · relation: conceptually_related_to
- `Zay App Icon - 192x192 px variant (PNG data in .webp file)` → `Unverified Visual Depiction of the Zay app icon - not machine-inspected in this pass, requires human/vision review of shape, glyph, palette and safe-zone framing`  [AMBIGUOUS]
  frontend/icons/icon-192.webp · relation: conceptually_related_to
- `Capacitor App Icon Source (1254x1254 PNG)` → `Zay Capacitor Splash Screen (1254x1254 PNG)`  [AMBIGUOUS]
  frontend/resources/splashscreen.png · relation: semantically_similar_to

## Knowledge Gaps
- **10 isolated node(s):** `Brain molester (project)`, `LivePage (onglet Environnement)`, `Réglage langue (FR/MG)`, `Service API (src/services/api.ts)`, `Service cueSpeech (src/services/speech/cueSpeech.ts)` (+5 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 201 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **11 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `ortWasmThreaded()` connect `ONNX Runtime WASM Bundle A` to `ORT WASM Modules`, `ONNX Runtime WASM Bundle B`, `Express App Bootstrap`?**
  _High betweenness centrality (0.056) - this node is a cross-community bridge._
- **Are the 24 inferred relationships involving `ortWasmThreaded()` (e.g. with `ab()` and `bb()`) actually correct?**
  _`ortWasmThreaded()` has 24 INFERRED edges - model-reasoned connections that need verification._
- **What connects `Brain molester (project)`, `LivePage (onglet Environnement)`, `Réglage langue (FR/MG)` to the rest of the system?**
  _10 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `UI Components & Routing` be split into smaller, more focused modules?**
  _Cohesion score 0.05787106446776612 - nodes in this community are weakly interconnected._
- **Why does `ortWasmThreaded()` connect `ONNX Runtime WASM Bundle B` to `ORT WASM Modules`, `Express App Bootstrap`?**
  _High betweenness centrality (0.046) - this node is a cross-community bridge._

### Low-confidence Hints
_AMBIGUOUS edges — the extractor was unsure. Verify before acting on these._

- **What is the exact relationship between `Aureo Ionic React app` and `Zay web entry point (index.html)`?**
  _Edge tagged AMBIGUOUS (relation: conceptually_related_to) - confidence is low._
- **What is the exact relationship between `Zay App Icon - 48x48 px variant (PNG data in .webp file)` and `Unverified Visual Depiction of the Zay app icon - not machine-inspected in this pass, requires human/vision review of shape, glyph, palette and safe-zone framing`?**
  _Edge tagged AMBIGUOUS (relation: conceptually_related_to) - confidence is low._