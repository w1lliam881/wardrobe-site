import { useEffect, useState } from 'react'
import { WardrobePage } from './features/wardrobe/WardrobePage'
import { StudioPage } from './features/studio/StudioPage'
import { AppShell, type Route } from './ui/AppShell'

const readRoute = (): Route => (location.hash.startsWith('#/studio') ? 'studio' : 'wardrobe')

export default function App() {
  const [route, setRoute] = useState<Route>(readRoute)
  useEffect(() => {
    const on = () => { setRoute(readRoute()); window.scrollTo(0, 0) }
    window.addEventListener('hashchange', on)
    return () => window.removeEventListener('hashchange', on)
  }, [])
  return <AppShell route={route}>{route === 'studio' ? <StudioPage /> : <WardrobePage />}</AppShell>
}
