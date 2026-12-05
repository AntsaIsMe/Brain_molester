import { useCallback, useRef, useState } from 'react'
import Webcam from './live_environment/Webcam'
import AudioCues from './live_environment/AudioCues'
import SceneAssistant from './live_environment/SceneAssistant'
import { filterDetections } from '../../context/filterConfig'
import './Home.css'

export default function Home() {
  const webcamRef = useRef(null)
  const [detections, setDetections] = useState([])
  const [cameraActive, setCameraActive] = useState(false)
  const visibleDetections = filterDetections(detections)

  const handleCaptureFrame = useCallback(() => webcamRef.current?.captureFrame(), [])
  const handleStartCamera = useCallback(() => webcamRef.current?.startCamera(), [])
  const handleStopCamera = useCallback(() => webcamRef.current?.stopCamera(), [])

  return (
    <div className="home">
      <div className="home__container">
        <Webcam
          ref={webcamRef}
          onDetections={setDetections}
          onActiveChange={setCameraActive}
        />
        <div className="home__sidebar">
          <SceneAssistant
            cameraActive={cameraActive}
            onCaptureFrame={handleCaptureFrame}
            onStartCamera={handleStartCamera}
            onStopCamera={handleStopCamera}
          />
          <AudioCues detections={visibleDetections} />
        </div>
      </div>
    </div>
  )
}
