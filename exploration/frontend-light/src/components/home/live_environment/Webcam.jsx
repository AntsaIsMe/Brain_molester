import { useCallback, useEffect, useRef, useState } from 'react'
import { useLanguage } from '../../../context/LanguageContext'
import './Webcam.css'

const CAPTURE_INTERVAL_MS = 500
const JPEG_QUALITY = 0.7

export default function Webcam({ onDetections }) {
  const { t } = useLanguage()
  const videoRef = useRef(null)
  const streamRef = useRef(null)
  const [error, setError] = useState('')
  const [ready, setReady] = useState(false)
  const [active, setActive] = useState(false)

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      for (const track of streamRef.current.getTracks()) track.stop()
    }
    streamRef.current = null
    if (videoRef.current) videoRef.current.srcObject = null
    setReady(false)
    setActive(false)
    onDetections?.([])
  }, [onDetections])

  const startCamera = useCallback(async () => {
    setError('')
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false })
      streamRef.current = stream
      if (videoRef.current) {
        videoRef.current.srcObject = stream
        setReady(true)
        setActive(true)
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : t('cameraUnavailable'))
      setActive(false)
      setReady(false)
    }
  }, [t])

  useEffect(() => {
    return () => {
      if (streamRef.current) {
        for (const track of streamRef.current.getTracks()) track.stop()
      }
    }
  }, [])

  useEffect(() => {
    if (!ready) return undefined

    const canvas = document.createElement('canvas')
    let cancelled = false

    const interval = window.setInterval(() => {
      const video = videoRef.current
      if (!video || !streamRef.current || cancelled) return
      if (video.readyState < 2 || video.videoWidth === 0 || video.videoHeight === 0) return

      canvas.width = video.videoWidth
      canvas.height = video.videoHeight
      const context = canvas.getContext('2d')
      if (!context) return

      context.drawImage(video, 0, 0, canvas.width, canvas.height)
      canvas.toBlob(async (blob) => {
        if (!blob || cancelled || !streamRef.current) return

        const formData = new FormData()
        formData.append('file', blob, 'frame.jpg')

        try {
          const response = await fetch('/yolo/detect', { method: 'POST', body: formData })
          if (!response.ok) return
          const data = await response.json()
          if (!cancelled) onDetections?.(Array.isArray(data.predictions) ? data.predictions : [])
        } catch {
          // Detection errors are ignored so the camera keeps running.
        }
      }, 'image/jpeg', JPEG_QUALITY)
    }, CAPTURE_INTERVAL_MS)

    return () => {
      cancelled = true
      window.clearInterval(interval)
    }
  }, [ready, onDetections])

  const statusText = error ? t('statusError') : ready ? t('statusActive') : t('statusInactive')

  return (
    <section className="webcam" aria-labelledby="camera-title">
      <div className="webcam__header">
        <h2 id="camera-title" className="webcam__title">{t('liveScan')}</h2>
        <p className="webcam__status" role="status" aria-live="polite">
          {statusText}
        </p>
      </div>

      <div className="webcam__feed">
        {!error && !active && (
          <p className="webcam__placeholder">{t('cameraStopped')}</p>
        )}
        {error && (
          <div className="webcam__error" role="alert">
            <p className="webcam__error-title">{t('cameraUnavailable')}</p>
            <p className="webcam__error-detail">{error}</p>
          </div>
        )}
        <video
          ref={videoRef}
          autoPlay
          muted
          playsInline
          className="webcam__video"
          aria-label={t('cameraSectionLabel')}
          style={{ display: active && !error ? 'block' : 'none' }}
        />
      </div>

      <div className="webcam__controls">
        {active ? (
          <button type="button" className="webcam__btn webcam__btn--stop" onClick={stopCamera}>
            {t('stop')}
          </button>
        ) : (
          <button type="button" className="webcam__btn webcam__btn--start" onClick={startCamera}>
            {t('start')}
          </button>
        )}
      </div>
    </section>
  )
}
