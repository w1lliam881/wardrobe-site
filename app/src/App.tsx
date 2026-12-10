import { useEffect, useState } from 'react'
import { WardrobePage } from './features/wardrobe/WardrobePage'
import { StudioPage } from './features/studio/StudioPage'
import { StylistPage } from './features/stylist/StylistPage'
import { AppShell, type Route } from './ui/AppShell'

function readRoute(): { route: Route; item: string | null } {
  const [path, query] = location.hash.replace(/^#/, '').split('?')
  const item = new URLSearchParams(query ?? '').get('item')
  if (path.startsWith('/studio')) return { route: 'studio', item }
  if (path.startsWith('/stylist')) return { route: 'stylist', item }
  return { route: 'wardrobe', item }
}

export default function App() {
  const [loc, setLoc] = useState(readRoute)
  useEffect(() => {
    const on = () => { setLoc(readRoute()); window.scrollTo(0, 0) }
    window.addEventListener('hashchange', on)
    return () => window.removeEventListener('hashchange', on)
  }, [])
  return (
    <AppShell route={loc.route}>
      {loc.route === 'studio' ? <StudioPage /> : loc.route === 'stylist' ? <StylistPage key={loc.item ?? ''} focusItemId={loc.item} /> : <WardrobePage />}
    </AppShell>
  )
}
