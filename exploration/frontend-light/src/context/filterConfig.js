export const FILTER_SETTINGS = {
  priorities: {
    person: 'high',
    stairs: 'high',
    chair: 'high',
    door: 'high',
    table: 'medium',
    couch: 'medium',
    bed: 'medium',
    sink: 'low',
    tv: 'low',
    other: 'low',
  },
  behavior: 'top3',
  threshold: 10,
}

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

function objectIdForClassName(className) {
  const key = String(className ?? '').toLowerCase().trim()
  return CLASS_TO_OBJECT[key] ?? 'other'
}

export function filterDetections(detections, settings = FILTER_SETTINGS) {
  if (!Array.isArray(detections) || detections.length === 0) return []

  const eligible = detections
    .map((item) => {
      const objectId = objectIdForClassName(item.class)
      const level = settings.priorities[objectId] ?? 'low'
      const distance = Number(item.distance)
      return { ...item, objectId, level, distance }
    })
    .filter((item) => item.level !== 'off')
    .filter((item) => Number.isFinite(item.distance) && item.distance <= settings.threshold)
    .filter((item) => (settings.behavior === 'all' ? LEVEL_RANK[item.level] >= LEVEL_RANK.medium : true))
    .sort((a, b) => {
      const rankDiff = LEVEL_RANK[b.level] - LEVEL_RANK[a.level]
      if (rankDiff !== 0) return rankDiff
      return a.distance - b.distance
    })

  if (settings.behavior === 'top3') return eligible.slice(0, 3)
  if (settings.behavior === 'top5') return eligible.slice(0, 5)
  return eligible
}
