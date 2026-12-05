#!/usr/bin/env node
/**
 * Ajoute au AndroidManifest.xml les permissions necessaires a l'onglet
 * « Environnement » (camera + micro dans la WebView).
 *
 * A lancer apres `npx cap add android` (le dossier android/ est genere, donc
 * absent du depot) :
 *
 *   npm run android:permissions          # camera + micro
 *   npm run android:permissions:http     # + trafic http:// (backend en reseau local)
 *
 * Le script est idempotent : le relancer ne duplique rien.
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const MANIFEST = resolve('android/app/src/main/AndroidManifest.xml');
const withCleartext = process.argv.includes('--cleartext');

const PERMISSIONS = [
  'android.permission.CAMERA',
  'android.permission.RECORD_AUDIO',
  'android.permission.MODIFY_AUDIO_SETTINGS',
];

// Appareils sans camera/autofocus : l'app reste installable.
const FEATURES = ['android.hardware.camera', 'android.hardware.camera.autofocus'];

if (!existsSync(MANIFEST)) {
  console.error(`Manifest introuvable : ${MANIFEST}`);
  console.error('Generez d\'abord le projet Android : npm run build && npm run cap:add:android');
  process.exit(1);
}

let xml = readFileSync(MANIFEST, 'utf8');
const original = xml;
const added = [];

const lines = [];
for (const name of PERMISSIONS) {
  if (!xml.includes(`android:name="${name}"`)) {
    lines.push(`    <uses-permission android:name="${name}" />`);
    added.push(name);
  }
}
for (const name of FEATURES) {
  if (!xml.includes(`android:name="${name}"`)) {
    lines.push(`    <uses-feature android:name="${name}" android:required="false" />`);
    added.push(`${name} (optionnel)`);
  }
}

if (lines.length > 0) {
  if (!xml.includes('</manifest>')) {
    console.error('Balise </manifest> introuvable : manifest inattendu, aucune modification.');
    process.exit(1);
  }
  xml = xml.replace('</manifest>', `\n${lines.join('\n')}\n</manifest>`);
}

if (withCleartext && !xml.includes('android:usesCleartextTraffic')) {
  if (!/<application\b/.test(xml)) {
    console.error('Balise <application> introuvable : manifest inattendu, aucune modification.');
    process.exit(1);
  }
  xml = xml.replace(/<application\b/, '<application\n        android:usesCleartextTraffic="true"');
  added.push('usesCleartextTraffic="true"');
}

if (xml === original) {
  console.log('AndroidManifest.xml deja a jour, rien a faire.');
} else {
  writeFileSync(MANIFEST, xml);
  console.log(`AndroidManifest.xml mis a jour :\n  - ${added.join('\n  - ')}`);
}
