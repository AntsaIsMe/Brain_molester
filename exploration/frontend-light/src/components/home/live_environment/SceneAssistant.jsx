import { useCallback, useState } from 'react'
import { useLanguage } from '../../../context/LanguageContext'
import { describeScene } from '../../../services/api'
import { speakText } from '../../../utils/speech'
import './SceneAssistant.css'

export default function SceneAssistant({ cameraActive, onCaptureFrame }) {
  const { language, t } = useLanguage()
  const [description, setDescription] = useState('')
  const [describing, setDescribing] = useState(false)
  const [error, setError] = useState('')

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

  return (
    <section className="scene-assistant" aria-labelledby="scene-assistant-title">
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
        </div>

        {error && (
          <p className="scene-assistant__error" role="alert">{error}</p>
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