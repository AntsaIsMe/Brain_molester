import { useCallback, useEffect, useRef, useState } from 'react'
import { useLanguage } from '../../../context/LanguageContext'
import { describeScene, transcribeAudio } from '../../../services/api'
import { speakText } from '../../../utils/speech'
import './SceneAssistant.css'

const VOICE_COMMAND_RULES = [
  { action: 'describe', terms: ['décri', 'decri', 'scène', 'scene', 'hazavao', 'farito'] },
  { action: 'start', terms: ['démarr', 'demarr', 'allum', 'alefaso'] },
  { action: 'stop', terms: ['arrêt', 'arret', 'stop', 'ajanony'] },
]

function matchVoiceAction(transcript) {
  const normalized = transcript.toLowerCase()
  for (const rule of VOICE_COMMAND_RULES) {
    if (rule.terms.some((term) => normalized.includes(term))) {
      return rule.action
    }
  }
  return null
}

function getPreferredAudioMimeType() {
  if (typeof MediaRecorder === 'undefined') return ''
  if (MediaRecorder.isTypeSupported('audio/webm;codecs=opus')) return 'audio/webm;codecs=opus'
  if (MediaRecorder.isTypeSupported('audio/webm')) return 'audio/webm'
  return ''
}

export default function SceneAssistant({
  cameraActive,
  onCaptureFrame,
  onStartCamera,
  onStopCamera,
}) {
  const { language, t } = useLanguage()
  const [description, setDescription] = useState('')
  const [describing, setDescribing] = useState(false)
  const [recording, setRecording] = useState(false)
  const [transcribing, setTranscribing] = useState(false)
  const [transcript, setTranscript] = useState('')
  const [error, setError] = useState('')

  const recorderRef = useRef(null)
  const audioStreamRef = useRef(null)
  const chunksRef = useRef([])

  const releaseMic = useCallback(() => {
    if (audioStreamRef.current) {
      for (const track of audioStreamRef.current.getTracks()) track.stop()
      audioStreamRef.current = null
    }
  }, [])

  useEffect(() => {
    return () => {
      if (recorderRef.current && recorderRef.current.state !== 'inactive') {
        recorderRef.current.stop()
      }
      releaseMic()
    }
  }, [releaseMic])

  const handleDescribe = useCallback(async () => {
    setError('')
    const blob = await onCaptureFrame?.()
    if (!blob) {
      setError(t('sceneDescriptionEmpty'))
      return
    }

    setDescribing(true)
    try {
      const result = await describeScene(blob, language)
      const text = result?.description?.trim() ?? ''
      setDescription(text)
      if (text) speakText(text, language, { priority: true })
    } catch (err) {
      setError(err instanceof Error ? err.message : t('statusError'))
    } finally {
      setDescribing(false)
    }
  }, [language, onCaptureFrame, t])

  const runVoiceAction = useCallback(
    (action) => {
      if (action === 'describe') {
        handleDescribe()
      } else if (action === 'start') {
        onStartCamera?.()
      } else if (action === 'stop') {
        onStopCamera?.()
      }
    },
    [handleDescribe, onStartCamera, onStopCamera],
  )

  const handleToggleVoice = useCallback(async () => {
    setError('')

    if (recording && recorderRef.current) {
      recorderRef.current.stop()
      setRecording(false)
      return
    }

    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      setError(t('voiceUnavailable'))
      return
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      audioStreamRef.current = stream
      chunksRef.current = []

      const mimeType = getPreferredAudioMimeType()
      const recorder = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream)
      recorderRef.current = recorder

      recorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) {
          chunksRef.current.push(event.data)
        }
      }

      recorder.onstop = async () => {
        releaseMic()
        const audioBlob = new Blob(chunksRef.current, { type: recorder.mimeType || 'audio/webm' })
        chunksRef.current = []
        if (audioBlob.size === 0) return

        setTranscribing(true)
        try {
          const text = await transcribeAudio(audioBlob, language)
          setTranscript(text)
          const action = matchVoiceAction(text)
          if (action) runVoiceAction(action)
        } catch (err) {
          setError(err instanceof Error ? err.message : t('voiceUnavailable'))
        } finally {
          setTranscribing(false)
        }
      }

      recorder.start()
      setRecording(true)
    } catch (err) {
      releaseMic()
      setError(err instanceof Error ? err.message : t('voiceUnavailable'))
      setRecording(false)
    }
  }, [language, recording, releaseMic, runVoiceAction, t])

  const voiceButtonLabel = recording
    ? t('voiceCommandStop')
    : transcribing
      ? t('voiceTranscribing')
      : t('voiceCommandStart')

  return (
    <section className="scene-assistant" aria-labelledby="scene-assistant-title">
      <div className="scene-assistant__header">
        <h2 id="scene-assistant-title" className="scene-assistant__title">
          {t('sceneDescriptionTitle')}
        </h2>
      </div>

      <div className="scene-assistant__body">
        <div className="scene-assistant__actions">
          <button
            type="button"
            className="scene-assistant__btn scene-assistant__btn--primary"
            onClick={handleDescribe}
            disabled={!cameraActive || describing}
          >
            {describing ? t('describingScene') : t('describeScene')}
          </button>

          <button
            type="button"
            className={`scene-assistant__btn ${recording ? 'scene-assistant__btn--recording' : 'scene-assistant__btn--secondary'}`}
            onClick={handleToggleVoice}
            disabled={transcribing}
            aria-pressed={recording}
          >
            {voiceButtonLabel}
          </button>
        </div>

        {error && (
          <p className="scene-assistant__error" role="alert">
            {error}
          </p>
        )}

        {transcript && (
          <p className="scene-assistant__transcript">
            <strong>{t('voiceHeard')} :</strong> {transcript}
          </p>
        )}

        <div className="scene-assistant__output" role="status" aria-live="polite">
          {description ? (
            <p className="scene-assistant__text">{description}</p>
          ) : (
            <p className="scene-assistant__empty">{t('sceneDescriptionEmpty')}</p>
          )}
        </div>
      </div>
    </section>
  )
}
