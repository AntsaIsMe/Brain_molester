import { useState, useEffect, useRef } from 'react'

import mediaQuery from '@/hooks/mediaQuery'

import logo from '@/assets/icon-128.webp'
import obstacle from '@/assets/obstacle.png'
import download from '@/assets/downloads.png'
import pdf from '@/assets/pdf-file.png'
import picture from '@/assets/picture.png'

import Desktop from '@/layouts/desktopLayout'
import Mobile from '@/layouts/mobileLayout'

import './App.css'

function App() {
  const [count, setCount] = useState(0)

  const isMobile = mediaQuery('(max-width: 767px)')

  return (
    <>
      {isMobile ? <Mobile Content={Content}/> : <Desktop Content={Content}/>}
    </>
  )
}

function Content() {
  return (
    <>
      <h1> we are all humans </h1>

      <div className="present left">
        <img src={logo}/>
        <div className="block">
          <h2> introduction </h2>
          <p> introducing a way to ease the life of poeple who feels excluded.  </p>
        </div>
      </div>

      <div className="present right">
        <div className="block">
          <h2> obstacle detection </h2>
          <p> featuring live obstacle detection via phone camera to help pople with sight difficulties navigate </p>
        </div>
        <img src={obstacle}/>
      </div>

      <div className="present left">
        <img src={picture}/>
        <div className="block">
          <h2> image description </h2>
          <p> for image files inside pdfs or from other sources.</p>
        </div>
      </div>

      <div className="present right">
        <div className="block">
          <h2> enhanced document analysis </h2>
          <p> featuring live obstacle detection via phone camera to help pople with sight difficulties navigate </p>
        </div>
        <img src={pdf}/>
      </div>

      <div className="download">
        <button>
          download ZAY
          <img src={download}/>
        </button>
      </div>


      <div className="overflow"/>
    </>
  )
}

export default App
