/**
 * Service d'historique des conversions.
 * Persistance locale via localStorage (aucune donnee n'est envoyee a un
 * serveur). Fournit des methodes de lecture/ecriture synchrones.
 */

import type { ConversionType, HistoryEntry } from '../types';
import { createId } from '../utils';

const STORAGE_KEY = 'aureo.history.v1';
const MAX_ENTRIES = 100;

function readStore(): HistoryEntry[] {
  if (typeof localStorage === 'undefined') {
    return [];
  }
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return [];
    }
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) {
      return [];
    }
    return parsed as HistoryEntry[];
  } catch {
    return [];
  }
}

function writeStore(entries: HistoryEntry[]): void {
  if (typeof localStorage === 'undefined') {
    return;
  }
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
  } catch {
    // Quota depasse ou stockage indisponible : on ignore silencieusement.
  }
}

export function listHistory(): HistoryEntry[] {
  return readStore().sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export function addHistoryEntry(input: {
  type: ConversionType;
  text: string;
  lang: string;
}): HistoryEntry {
  const entry: HistoryEntry = {
    id: createId(),
    type: input.type,
    text: input.text,
    lang: input.lang,
    createdAt: new Date().toISOString(),
  };
  const entries = [entry, ...readStore()].slice(0, MAX_ENTRIES);
  writeStore(entries);
  return entry;
}

export function removeHistoryEntry(id: string): void {
  writeStore(readStore().filter((entry) => entry.id !== id));
}

export function clearHistory(): void {
  writeStore([]);
}