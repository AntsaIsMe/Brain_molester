import { useEffect, useRef, useState } from 'react'
import { useLanguage } from '../../../context/LanguageContext'
import { cancelSpeech, speakText, subscribeVoices } from '../../../utils/speech'
import './AudioCues.css'

const CUE_TRANSLATIONS = {
  fr: {
    person: 'Personne',
    stairs: 'Escaliers',
    staircase: 'Escaliers',
    steps: 'Marches',
    wall: 'Mur',
    door: 'Porte',
    doorway: 'Entrée',
    chair: 'Chaise',
    stool: 'Tabouret',
    couch: 'Canapé',
    sofa: 'Canapé',
    table: 'Table',
    'dining table': 'Table',
    desk: 'Bureau',
    bed: 'Lit',
    sink: 'Évier',
    toilet: 'Toilettes',
    tv: 'Écran',
    monitor: 'Écran',
    laptop: 'Ordinateur',
    'cell phone': 'Téléphone',
    ahead: 'devant',
    meters: 'mètres',
    center: 'au centre',
    left: 'à gauche',
    right: 'à droite',
    slightlyLeft: 'légèrement à gauche',
    slightlyRight: 'légèrement à droite',
    farLeft: 'très à gauche',
    farRight: 'très à droite',
  },
  mg: {
    person: 'Olona',
    stairs: 'Tohatra',
    staircase: 'Tohatra',
    steps: 'Tohatra',
    wall: 'Rindrina',
    door: 'Varavarana',
    doorway: 'Varavarana',
    chair: 'Seza',
    stool: 'Seza',
    couch: 'Seza',
    sofa: 'Seza',
    table: 'Latabatra',
    'dining table': 'Latabatra',
    desk: 'Birao',
    bed: 'Fandriana',
    sink: 'Evier',
    toilet: 'Trano fivoahana',
    tv: 'Televiziona',
    monitor: 'Ecran',
    laptop: 'Solosaina',
    'cell phone': 'Finday',
    ahead: 'eo aloha',
    meters: 'metatra',
    center: 'eo afovoany',
    left: 'eo ankavia',
    right: 'eo ankavanana',
    slightlyLeft: 'somary ankavia',
    slightlyRight: 'somary ankavanana',
    farLeft: 'ankavia, lavidavitra',
    farRight: 'ankavanana, lavidavitra',
  },
}

const DIRECTION_KEYS = {
  WNW: 'farLeft',
  NW: 'left',
  NNW: 'slightlyLeft',
  N: 'center',
  NNE: 'slightlyRight',
  NE: 'right',
  ENE: 'farRight',
}

function formatCue(cue, language) {
  const dict = CUE_TRANSLATIONS[language] ?? CUE_TRANSLATIONS.fr
  const label = dict[String(cue.class ?? '').toLowerCase()] ?? cue.class ?? ''
  const directionKey = DIRECTION_KEYS[cue.direction] ?? 'center'
  const distance = Number.isFinite(Number(cue.distance)) ? Math.round(Number(cue.distance)) : 0
  return `${label} ${dict.ahead} ${dict[directionKey]}, ${distance} ${dict.meters}.`
}

export default function AudioCues({ detections = [] }) {
  const { language, t } = useLanguage()
  const [cues, setCues] = useState([])
  const [liveMessage, setLiveMessage] = useState('')
  const lastCuedRef = useRef({})

  useEffect(() => {
    const unsubscribe = subscribeVoices()
    return () => {
      unsubscribe()
      cancelSpeech()
    }
  }, [])

  useEffect(() => {
    if (!Array.isArray(detections) || detections.length === 0) return

    const now = Date.now()
    const fresh = []

    for (const item of detections) {
      const key = `${String(item.class ?? '').toLowerCase()}_${item.direction ?? ''}`
      if (now - (lastCuedRef.current[key] ?? 0) < 4000) continue
      lastCuedRef.current[key] = now
      fresh.push({
        id: `${now}-${Math.random().toString(16).slice(2)}`,
        class: item.class,
        direction: item.direction,
        distance: item.distance,
      })
    }

    if (fresh.length === 0) return

    const message = formatCue(fresh[0], language)
    queueMicrotask(() => {
      setCues((previous) => [...fresh, ...previous].slice(0, 8))
      setLiveMessage(message)
    })
    speakText(message, language)
  }, [detections, language])

  return (
    <section className="audiocues" aria-labelledby="alerts-title">
      <div className="audiocues__header">
        <h2 id="alerts-title" className="audiocues__title">{t('audioCuesLive')}</h2>
      </div>

      <p className="sr-only" role="status" aria-live="assertive" aria-atomic="true">
        {liveMessage}
      </p>

      <div className="audiocues__body">
        {cues.length === 0 ? (
          <p className="audiocues__empty">{t('waitingObstacles')}</p>
        ) : (
          <ul className="audiocues__list" aria-label={t('alertsRegionLabel')}>
            {cues.map((cue) => (
              <li key={cue.id} className="audiocues__cue">
                {formatCue(cue, language)}
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  )
}
