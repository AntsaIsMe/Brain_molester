import { useState } from 'react'
import Webcam from './live_environment/Webcam'
import AudioCues from './live_environment/AudioCues'
import { filterDetections } from '../../context/filterConfig'
import './Home.css'

export default function Home() {
  const [detections, setDetections] = useState([])
  const visibleDetections = filterDetections(detections)

  return (
    <div className="home">
      <div className="home__container">
        <Webcam onDetections={setDetections} />
        <AudioCues detections={visibleDetections} />
      </div>
    </div>
  )
}
