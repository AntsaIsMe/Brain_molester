import { useEffect, useRef, useState } from 'react'
import { useLanguage } from '../../../context/LanguageContext'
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
    couch: 'Sofa',
    sofa: 'Sofa',
    table: 'Latabatra',
    'dining table': 'Latabatra',
    desk: 'Birao',
    bed: 'Fandriana',
    sink: 'Lavam-pidiovana',
    toilet: 'Trano fivoahana',
    tv: 'Efijery',
    monitor: 'Efijery',
    laptop: 'Solosaina',
    'cell phone': 'Finday',
    ahead: 'eo aloha',
    meters: 'metatra',
    center: 'eo afovoany',
    left: 'eo ankavia',
    right: 'eo ankavanana',
    slightlyLeft: 'somary ankavia',
    slightlyRight: 'somary ankavanana',
    farLeft: 'lavitra ankavia',
    farRight: 'lavitra ankavanana',
  },
}

const SPEECH_LANG = { fr: 'fr-FR', mg: 'fr-FR' }

const DIRECTION_KEYS = {
  WNW: 'farLeft',
  NW: 'left',
  NNW: 'slightlyLeft',
  N: 'center',
  NNE: 'slightlyRight',
  NE: 'right',
  ENE: 'farRight',
}

function pickVoice(voices, language) {
  const tag = (SPEECH_LANG[language] ?? 'fr-FR').toLowerCase()
  const exact = voices.find((voice) => voice.lang.toLowerCase() === tag)
  if (exact) return exact
  const prefix = tag.split('-')[0]
  const partial = voices.find((voice) => voice.lang.toLowerCase().startsWith(prefix))
  if (partial) return partial
  return voices.find((voice) => voice.lang.toLowerCase().startsWith('fr')) ?? voices[0] ?? null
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
  const [speaking, setSpeaking] = useState(false)
  const [liveMessage, setLiveMessage] = useState('')
  const lastCuedRef = useRef({})
  const voicesRef = useRef([])
  const speakingRef = useRef(false)
  const pendingRef = useRef(null)

  useEffect(() => {
    function loadVoices() {
      if (!window.speechSynthesis) return
      voicesRef.current = window.speechSynthesis.getVoices()
    }

    loadVoices()
    window.speechSynthesis?.addEventListener('voiceschanged', loadVoices)
    return () => window.speechSynthesis?.removeEventListener('voiceschanged', loadVoices)
  }, [])

  useEffect(() => {
    return () => {
      window.speechSynthesis?.cancel()
    }
  }, [])

  const speakNow = (text) => {
    if (!window.speechSynthesis || !text) return
    window.speechSynthesis.cancel()

    const utterance = new SpeechSynthesisUtterance(text)
    const voice = pickVoice(voicesRef.current, language)
    if (voice) utterance.voice = voice
    utterance.lang = voice?.lang ?? (SPEECH_LANG[language] ?? 'fr-FR')
    utterance.rate = 0.95
    utterance.onstart = () => {
      speakingRef.current = true
      setSpeaking(true)
    }
    utterance.onend = () => {
      speakingRef.current = false
      setSpeaking(false)
      if (pendingRef.current) {
        const next = pendingRef.current
        pendingRef.current = null
        speakNow(next)
      }
    }
    utterance.onerror = () => {
      speakingRef.current = false
      setSpeaking(false)
    }

    window.speechSynthesis.speak(utterance)
  }

  const speak = (text) => {
    if (!text) return
    if (speakingRef.current) {
      pendingRef.current = text
      return
    }
    speakNow(text)
  }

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
    speak(message)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [detections, language])

  return (
    <section className="audiocues" aria-labelledby="alerts-title">
      <div className="audiocues__header">
        <h2 id="alerts-title" className="audiocues__title">{t('audioCuesLive')}</h2>
        <p className="audiocues__status" role="status" aria-live="polite">
          {speaking ? t('speaking') : t('listening')}
        </p>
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
