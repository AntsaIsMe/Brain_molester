import { useState } from 'react'
import Webcam from './live_environment/Webcam'
import AudioCues from './live_environment/AudioCues'
import { useLanguage } from '../../context/LanguageContext'
import './Home.css'

export default function Home() {
  const { t } = useLanguage()
  const [detections, setDetections] = useState([])

  return (
    <div className="home">
      <header className="home__header">
        <h1 className="home__title">{t('welcome')}</h1>
        <p className="home__subtitle">{t('welcomeSub')}</p>
      </header>

      <div className="home__container">
        <Webcam onDetections={setDetections} />
        <AudioCues detections={detections} />
      </div>
    </div>
  )
}
