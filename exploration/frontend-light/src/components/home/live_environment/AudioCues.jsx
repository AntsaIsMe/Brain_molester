import { useEffect, useRef, useState } from 'react'
import { useLanguage } from '../../../context/LanguageContext'
import './AudioCues.css'

const COLOR_MAP = {
  person: '#10b981',
  stairs: '#ef4444',
  staircase: '#ef4444',
  steps: '#ef4444',
  wall: '#8b5cf6',
  door: '#3b82f6',
  doorway: '#3b82f6',
  chair: '#f59e0b',
  stool: '#f59e0b',
  couch: '#f59e0b',
  sofa: '#f59e0b',
  table: '#f59e0b',
  'dining table': '#f59e0b',
  desk: '#f59e0b',
}

const CUE_TRANSLATIONS = {
  fr: {
    person: 'Piéton', stairs: 'Escaliers', staircase: 'Escaliers', steps: 'Marches',
    wall: 'Mur', door: 'Porte', doorway: 'Entrée', chair: 'Chaise',
    stool: 'Tabouret', couch: 'Canapé', sofa: 'Canapé', table: 'Table',
    'dining table': 'Table', desk: 'Bureau',
    ahead: 'devant', meters: 'mètres',
    center: 'au centre', left: 'à gauche', right: 'à droite',
    slightlyLeft: 'légèrement à gauche', slightlyRight: 'légèrement à droite',
    farLeft: 'très à gauche', farRight: 'très à droite',
  },
  mg: {
    person: 'Olona', stairs: 'Tohatra', staircase: 'Tohatra', steps: 'Tohatra',
    wall: 'Rindrina', door: 'Varavarana', doorway: 'Varavarana', chair: 'Seza',
    stool: 'Seza', couch: 'Seza lava', sofa: 'Sofa', table: 'Latabatra',
    'dining table': 'Latabatra', desk: 'Birao',
    ahead: 'mialoha', meters: 'metatra',
    center: 'eo afovoany', left: 'eo ankavia', right: 'eo ankavanana',
    slightlyLeft: 'somary ankavia', slightlyRight: 'somary ankavanana',
    farLeft: 'lavitra ankavia', farRight: 'lavitra ankavanana',
  },
}

// BCP-47 tags for speechSynthesis voice matching.
const SPEECH_LANG = { fr: 'fr', mg: 'mg' }

// Female name fragments found in common browser voice names
const FEMALE_HINTS = ['female', 'woman', 'girl', 'samantha', 'fiona', 'karen',
  'victoria', 'moira', 'tessa', 'amelie', 'alice', 'zuzana', 'anna',
  'carmit', 'joana', 'lucia', 'lekha', 'veena', 'ioana', 'milena']

const DIR_KEY_MAP = {
  WNW: 'farLeft', NW: 'left', NNW: 'slightlyLeft',
  N: 'center',
  NNE: 'slightlyRight', NE: 'right', ENE: 'farRight',
}

function pickVoice(voices, langCode, gender) {
  const tag = SPEECH_LANG[langCode] ?? 'fr'
  let pool = voices.filter(v => v.lang.toLowerCase().startsWith(tag))
  // Fallback: French voices, then English, if the browser has no voice for the language.
  if (pool.length === 0) pool = voices.filter(v => v.lang.toLowerCase().startsWith('fr'))
  if (pool.length === 0) pool = voices.filter(v => v.lang.toLowerCase().startsWith('en'))

  if (gender === 'Female') {
    const female = pool.find(v =>
      FEMALE_HINTS.some(h => v.name.toLowerCase().includes(h))
    )
    return female ?? pool[0] ?? null
  }
  // Male: prefer voices that are NOT in the female list
  const male = pool.find(v =>
    !FEMALE_HINTS.some(h => v.name.toLowerCase().includes(h))
  )
  return male ?? pool[0] ?? null
}

export default function AudioCues({ detections = [] }) {
  const [cuesHistory, setCuesHistory] = useState([])
  const [voice, setVoice] = useState('Female')
  const [speaking, setSpeaking] = useState(false)
  const { language, t } = useLanguage()
  const lastCuedRef = useRef({})
  const voicesRef = useRef([])
  const speakingRef = useRef(false) // mirrors `speaking` but readable inside closures
  const pendingRef = useRef(null)   // latest cue text queued while speaking

  // Load available voices (browser fires onvoiceschanged asynchronously)
  useEffect(() => {
    function loadVoices() {
      voicesRef.current = window.speechSynthesis.getVoices()
    }
    loadVoices()
    window.speechSynthesis.addEventListener('voiceschanged', loadVoices)
    return () => window.speechSynthesis.removeEventListener('voiceschanged', loadVoices)
  }, [])

  const [now, setNow] = useState(0)
  useEffect(() => {
    const clock = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(clock)
  }, [])

  const speakNow = (text) => {
    if (!window.speechSynthesis) return
    const utt = new SpeechSynthesisUtterance(text)
    const picked = pickVoice(voicesRef.current, language, voice)
    if (picked) utt.voice = picked
    utt.lang = picked?.lang ?? (SPEECH_LANG[language] ?? 'fr')
    utt.rate = 0.95
    utt.pitch = voice === 'Female' ? 1.1 : 0.9
    utt.onstart = () => { speakingRef.current = true; setSpeaking(true) }
    utt.onend = () => {
      speakingRef.current = false
      setSpeaking(false)
      // If a newer cue arrived while we were speaking, say it now
      if (pendingRef.current) {
        const next = pendingRef.current
        pendingRef.current = null
        speakNow(next)
      }
    }
    utt.onerror = () => { speakingRef.current = false; setSpeaking(false) }
    window.speechSynthesis.speak(utt)
  }

  const speak = (text) => {
    if (!window.speechSynthesis) return
    if (speakingRef.current) {
      // Don't interrupt — just remember the latest alert
      pendingRef.current = text
    } else {
      speakNow(text)
    }
  }

  useEffect(() => {
    if (!detections || detections.length === 0) return
    const now = Date.now()
    const newCues = []

    detections.forEach(item => {
      const key = `${item.class}_${item.direction}`
      if (now - (lastCuedRef.current[key] || 0) > 4000) {
        lastCuedRef.current[key] = now
        newCues.push({
          id: `${now}-${Math.random()}`,
          class: item.class,
          direction: item.direction,
          distance: item.distance,
          timestamp: now,
          color: COLOR_MAP[item.class.toLowerCase()] || '#a78bfa',
        })
      }
    })

    if (newCues.length > 0) {
      setCuesHistory(prev => [...newCues, ...prev].slice(0, 10))
      // Speak the highest-priority (first) new cue
      const cue = newCues[0]
      const dict = CUE_TRANSLATIONS[language] ?? CUE_TRANSLATIONS.fr
      const label = dict[cue.class.toLowerCase()] ?? cue.class
      const dirKey = DIR_KEY_MAP[cue.direction] ?? 'center'
      const distance = Math.round(cue.distance)
      speak(`${label} ${dict.ahead} ${dict[dirKey]}, ${distance} ${dict.meters}`)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [detections, language])

  const formatCueText = (cue) => {
    const dict = CUE_TRANSLATIONS[language] ?? CUE_TRANSLATIONS.fr
    const label = dict[cue.class.toLowerCase()] ?? cue.class
    const dirKey = DIR_KEY_MAP[cue.direction] ?? 'center'
    const distance = Math.round(cue.distance)
    return `« ${label} ${dict.ahead} ${dict[dirKey]}, ${distance} ${dict.meters}. »`
  }

  const getRelativeTime = (timestamp) => {
    const elapsed = now ? Math.round((now - timestamp) / 1000) : 0
    if (elapsed < 2) return t('justNow')
    return t('secondsAgo', { n: elapsed })
  }

  return (
    <div className="audiocues">
      <div className="audiocues__header">
        <span className="audiocues__title">{t('audioCuesLive')}</span>
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none"
          stroke={speaking ? '#16a34a' : '#2563eb'}
          strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"
          style={{ transition: 'stroke 0.2s' }}>
          <line x1="4" y1="9" x2="4" y2="15" />
          <line x1="9" y1="4" x2="9" y2="20" />
          <line x1="14" y1="7" x2="14" y2="17" />
          <line x1="19" y1="11" x2="19" y2="13" />
        </svg>
      </div>

      <div className="audiocues__body">
        <div className="audiocues__left">
          <div className={`audiocues__speaker-ring ${speaking ? 'audiocues__speaker-ring--active' : ''}`}>
            <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="#eab308" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" fill="#eab308" />
              <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
              <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />
            </svg>
          </div>
          <span className="audiocues__listening-text">
            {speaking ? t('speaking') : t('listening')}
          </span>
        </div>

        <div className="audiocues__right">
          {cuesHistory.length === 0 ? (
            <div className="audiocues__empty">{t('waitingObstacles')}</div>
          ) : (
            cuesHistory.map(cue => (
              <div key={cue.id} className="audiocues__cue">
                <div className="audiocues__cue-content">
                  <div className="audiocues__indicator" style={{ backgroundColor: cue.color }} />
                  <div className="audiocues__cue-info">
                    <span className="audiocues__cue-text">{formatCueText(cue)}</span>
                    <span className="audiocues__cue-time">{getRelativeTime(cue.timestamp)}</span>
                  </div>
                </div>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#cbd5e1" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="6" y1="10" x2="6" y2="14" />
                  <line x1="10" y1="6" x2="10" y2="18" />
                  <line x1="14" y1="8" x2="14" y2="16" />
                  <line x1="18" y1="11" x2="18" y2="13" />
                </svg>
              </div>
            ))
          )}
        </div>
      </div>

      <div className="audiocues__footer">
        <div className="audiocues__voice-select">
          <select
            value={voice}
            onChange={e => setVoice(e.target.value)}
            className="audiocues__dropdown"
          >
            <option value="Female">{t('voiceFemale')}</option>
            <option value="Male">{t('voiceMale')}</option>
          </select>
          <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="#94a3b8" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="6 9 12 15 18 9" />
          </svg>
        </div>
      </div>
    </div>
  )
}
