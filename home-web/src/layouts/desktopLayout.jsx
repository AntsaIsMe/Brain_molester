import {useState, useRef} from 'react'

import {useClickOutside} from '@/hooks/clickOutside'

import '@/styles/layout.css'
import link from '@/assets/forward.png'
import icon from '@/assets/icon-128.webp'

export default function DesktopLayout({Content}) {
	const [showFeatures, setShowFeatures] = useState(false)

	return (
		<div>
			<nav className="topBar">
				<img src={icon}/>
				<p> ZAY </p>
				<ul className="navigation">
					<li onClick={() => setShowFeatures(s => !s)}>
						<a> features </a>
					</li>
					<li>
						<a> download link </a>
						<img src={link}/>
					</li>
				</ul>
			</nav>
			<main className="content">
				{Content ? <Content/> : ""}
			</main>
		</div>
	)
}