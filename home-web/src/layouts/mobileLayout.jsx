import '@/styles/layout.css'

import link from '@/assets/forward.png'

export default function MobileLayout({Content}) {
	return (
		<div>
			<nav className="topBar">
				<ul className="navigation">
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