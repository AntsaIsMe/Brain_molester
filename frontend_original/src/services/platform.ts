import { Capacitor } from '@capacitor/core';

/** Indique si l'application s'execute dans un conteneur natif (Android/iOS). */
export function isNativePlatform(): boolean {
  return Capacitor.isNativePlatform();
}

/** Plateforme courante normalisee. */
export function getPlatformName(): 'ios' | 'android' | 'web' {
  if (Capacitor.getPlatform() === 'ios') {
    return 'ios';
  }
  if (Capacitor.getPlatform() === 'android') {
    return 'android';
  }
  return 'web';
}

/** Verifie la presence d'une API sur l'objet global. */
export function isWebSpeechRecognitionSupported(): boolean {
  if (typeof window === 'undefined') {
    return false;
  }
  const w = window as unknown as {
    SpeechRecognition?: unknown;
    webkitSpeechRecognition?: unknown;
  };
  return Boolean(w.SpeechRecognition || w.webkitSpeechRecognition);
}

/** Verifie la presence de la synthese vocale du navigateur / WebView. */
export function isWebSpeechSynthesisSupported(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window;
}