import { forwardRef, useCallback, useEffect, useImperativeHandle, useRef, useState } from 'react'
import { useLanguage } from '../../../context/LanguageContext'
import { detectObjects } from '../../../services/api'
import './Webcam.css'

const CAPTURE_INTERVAL_MS = 500
const JPEG_QUALITY = 0.7

function captureVideoBlob(video, canvas) {
  return new Promise((resolve) => {
    if (!video || video.readyState < 2 || video.videoWidth === 0 || video.videoHeight === 0) {
      resolve(null)
      return
    }
    canvas.width = video.videoWidth
    canvas.height = video.videoHeight
    const context = canvas.getContext('2d')
    if (!context) {
      resolve(null)
      return
    }
    context.drawImage(video, 0, 0, canvas.width, canvas.height)
    canvas.toBlob((blob) => resolve(blob), 'image/jpeg', JPEG_QUALITY)
  })
}

const Webcam = forwardRef(function Webcam({ onDetections, onActiveChange }, ref) {
  const { t } = useLanguage()
  const videoRef = useRef(null)
  const streamRef = useRef(null)
  const captureCanvasRef = useRef(null)
  const inFlightRef = useRef(false)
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
    onActiveChange?.(false)
    onDetections?.([])
  }, [onActiveChange, onDetections])

  const startCamera = useCallback(async () => {
    setError('')
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false })
      streamRef.current = stream
      if (videoRef.current) {
        videoRef.current.srcObject = stream
        setReady(true)
        setActive(true)
        onActiveChange?.(true)
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : t('cameraUnavailable'))
      setActive(false)
      setReady(false)
      onActiveChange?.(false)
    }
  }, [onActiveChange, t])

  const captureFrame = useCallback(async () => {
    if (!streamRef.current) return null
    if (!captureCanvasRef.current) {
      captureCanvasRef.current = document.createElement('canvas')
    }
    return captureVideoBlob(videoRef.current, captureCanvasRef.current)
  }, [])

  useImperativeHandle(
    ref,
    () => ({
      startCamera,
      stopCamera,
      captureFrame,
    }),
    [startCamera, stopCamera, captureFrame],
  )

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

    const interval = window.setInterval(async () => {
      if (cancelled || !streamRef.current || inFlightRef.current) return

      const blob = await captureVideoBlob(videoRef.current, canvas)
      if (!blob || cancelled || !streamRef.current) return

      inFlightRef.current = true
      try {
        const predictions = await detectObjects(blob)
        if (!cancelled) onDetections?.(predictions)
      } catch {
        // Detection errors are ignored so the camera keeps running.
      } finally {
        inFlightRef.current = false
      }
    }, CAPTURE_INTERVAL_MS)

    return () => {
      cancelled = true
      inFlightRef.current = false
      window.clearInterval(interval)
    }
  }, [ready, onDetections])

  const statusText = error ? t('statusError') : ready ? t('statusActive') : t('statusInactive')

  return (
    <section className="webcam" aria-label={t('liveScan')}>
      <p className="webcam__status" role="status" aria-live="polite">
        {t('liveScan')} : {statusText}
      </p>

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
})

export default Webcam
