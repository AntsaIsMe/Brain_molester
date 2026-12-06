/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Surcharge de l'URL STT (optionnel). Par défaut : `${VITE_API_BASE_URL}/api/stt`. */
  readonly VITE_STT_API_URL?: string;
  /** URL absolue du backend (sans slash final). Vide = chemins relatifs (proxy Vite en dev). */
  readonly VITE_API_BASE_URL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
