import { useState } from 'react'
import Webcam from './live_environment/Webcam'
import AudioCues from './live_environment/AudioCues'
import { useLanguage } from '../../context/LanguageContext'
import { filterDetections, useFilters } from '../../context/FilterContext'
import './Home.css'

export default function Home() {
  const { t } = useLanguage()
  const { filters } = useFilters()
  const [detections, setDetections] = useState([])

  const visibleDetections = filterDetections(detections, filters)

  return (
    <div className="home">
      <header className="home__header">
        <h1 className="home__title">{t('homePageTitle')}</h1>
        <p className="home__subtitle">{t('homePageLead')}</p>
      </header>

      <div className="home__container">
        <Webcam onDetections={setDetections} />
        <AudioCues detections={visibleDetections} />
      </div>
    </div>
  )
}
