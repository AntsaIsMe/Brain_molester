import { useCallback, useEffect, useState } from 'react';
import type { ConversionType, HistoryEntry } from '../types';
import {
  addHistoryEntry,
  clearHistory,
  listHistory,
  removeHistoryEntry,
} from '../services/history';
import { useAnnouncer } from '../context/AnnouncerContext';

export interface UseHistoryResult {
  entries: HistoryEntry[];
  addEntry: (input: { type: ConversionType; text: string; lang: string }) => void;
  removeEntry: (id: string) => void;
  clear: () => void;
  refresh: () => void;
}

/** Hook exposant l'historique et ses mutations, avec annonces accessibles. */
export function useHistory(): UseHistoryResult {
  const [entries, setEntries] = useState<HistoryEntry[]>(() => listHistory());
  const { announce } = useAnnouncer();

  const refresh = useCallback(() => setEntries(listHistory()), []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const addEntry = useCallback(
    (input: { type: ConversionType; text: string; lang: string }) => {
      addHistoryEntry(input);
      refresh();
    },
    [refresh],
  );

  const removeEntry = useCallback(
    (id: string) => {
      removeHistoryEntry(id);
      refresh();
      announce('Element supprime de l’historique.');
    },
    [refresh, announce],
  );

  const clear = useCallback(() => {
    clearHistory();
    refresh();
    announce('Historique entierement efface.');
  }, [refresh, announce]);

  return { entries, addEntry, removeEntry, clear, refresh };
}