/* eslint-disable react-refresh/only-export-components */
import { createContext, useContext, useEffect, useState } from 'react'

const STORAGE_KEY = 'visionaid.filters'

export const FILTER_OBJECTS = [
  { id: 'person', labelKey: 'objPerson', defaultLevel: 'high' },
  { id: 'stairs', labelKey: 'objStairs', defaultLevel: 'high' },
  { id: 'chair', labelKey: 'objChair', defaultLevel: 'high' },
  { id: 'door', labelKey: 'objDoor', defaultLevel: 'high' },
  { id: 'table', labelKey: 'objTable', defaultLevel: 'medium' },
  { id: 'couch', labelKey: 'objCouch', defaultLevel: 'medium' },
  { id: 'bed', labelKey: 'objBed', defaultLevel: 'medium' },
  { id: 'sink', labelKey: 'objSink', defaultLevel: 'low' },
  { id: 'tv', labelKey: 'objTv', defaultLevel: 'low' },
  { id: 'other', labelKey: 'objOther', defaultLevel: 'low' },
]

export const LEVELS = ['high', 'medium', 'low', 'off']

export const BEHAVIORS = ['top3', 'top5', 'all']

const LEVEL_RANK = { high: 3, medium: 2, low: 1, off: 0 }

const CLASS_TO_OBJECT = {
  person: 'person',
  stairs: 'stairs',
  staircase: 'stairs',
  steps: 'stairs',
  chair: 'chair',
  stool: 'chair',
  door: 'door',
  doorway: 'door',
  table: 'table',
  'dining table': 'table',
  desk: 'table',
  couch: 'couch',
  sofa: 'couch',
  bed: 'bed',
  sink: 'sink',
  toilet: 'sink',
  tv: 'tv',
  monitor: 'tv',
  laptop: 'tv',
  'cell phone': 'tv',
}

const DEFAULT_FILTERS = {
  priorities: Object.fromEntries(FILTER_OBJECTS.map((item) => [item.id, item.defaultLevel])),
  behavior: 'top3',
  threshold: 10,
}

function normalizeFilters(value) {
  const priorities = { ...DEFAULT_FILTERS.priorities }
  if (value && typeof value.priorities === 'object' && value.priorities) {
    for (const item of FILTER_OBJECTS) {
      const level = value.priorities[item.id]
      if (LEVELS.includes(level)) priorities[item.id] = level
    }
  }

  const behavior = BEHAVIORS.includes(value?.behavior) ? value.behavior : DEFAULT_FILTERS.behavior
  const thresholdRaw = Number(value?.threshold)
  const threshold = Number.isFinite(thresholdRaw)
    ? Math.min(15, Math.max(1, Math.round(thresholdRaw)))
    : DEFAULT_FILTERS.threshold

  return { priorities, behavior, threshold }
}

function loadFilters() {
  if (typeof window === 'undefined') return DEFAULT_FILTERS
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return DEFAULT_FILTERS
    return normalizeFilters(JSON.parse(raw))
  } catch {
    return DEFAULT_FILTERS
  }
}

export function objectIdForClassName(className) {
  const key = String(className ?? '').toLowerCase().trim()
  return CLASS_TO_OBJECT[key] ?? 'other'
}

export function filterDetections(detections, filters) {
  if (!Array.isArray(detections) || detections.length === 0) return []

  const { priorities, behavior, threshold } = normalizeFilters(filters)

  const eligible = detections
    .map((item) => {
      const objectId = objectIdForClassName(item.class)
      const level = priorities[objectId] ?? 'low'
      const distance = Number(item.distance)
      return { ...item, objectId, level, distance }
    })
    .filter((item) => item.level !== 'off')
    .filter((item) => Number.isFinite(item.distance) && item.distance <= threshold)
    .filter((item) => (behavior === 'all' ? LEVEL_RANK[item.level] >= LEVEL_RANK.medium : true))
    .sort((a, b) => {
      const rankDiff = LEVEL_RANK[b.level] - LEVEL_RANK[a.level]
      if (rankDiff !== 0) return rankDiff
      return a.distance - b.distance
    })

  if (behavior === 'top3') return eligible.slice(0, 3)
  if (behavior === 'top5') return eligible.slice(0, 5)
  return eligible
}

const FilterContext = createContext(null)

export function FilterProvider({ children }) {
  const [filters, setFilters] = useState(loadFilters)

  useEffect(() => {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(filters))
  }, [filters])

  const setPriority = (objectId, level) => {
    if (!LEVELS.includes(level)) return
    setFilters((prev) => ({
      ...prev,
      priorities: { ...prev.priorities, [objectId]: level },
    }))
  }

  const setBehavior = (behavior) => {
    if (!BEHAVIORS.includes(behavior)) return
    setFilters((prev) => ({ ...prev, behavior }))
  }

  const setThreshold = (threshold) => {
    setFilters((prev) => normalizeFilters({ ...prev, threshold }))
  }

  return (
    <FilterContext.Provider value={{ filters, setPriority, setBehavior, setThreshold }}>
      {children}
    </FilterContext.Provider>
  )
}

export function useFilters() {
  return useContext(FilterContext)
}
