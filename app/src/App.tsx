import { useEffect, useState } from 'react'
import { WardrobePage } from './features/wardrobe/WardrobePage'
import { StudioPage } from './features/studio/StudioPage'
import { StylistPage } from './features/stylist/StylistPage'
import { DiaryPage } from './features/diary/DiaryPage'
import { RadarPage } from './features/radar/RadarPage'
import { BoardPage } from './features/board/BoardPage'
import { InsightsPage } from './features/insights/InsightsPage'
import { AppShell, type Route } from './ui/AppShell'

const PATHS: [string, Route][] = [['/studio', 'studio'], ['/stylist', 'stylist'], ['/dagbok', 'diary'], ['/radar', 'radar'], ['/board', 'board'], ['/insikter', 'insights']]

function readRoute(): { route: Route; params: URLSearchParams } {
  const [path, query] = location.hash.replace(/^#/, '').split('?')
  const params = new URLSearchParams(query ?? '')
  return { route: PATHS.find(([p]) => path.startsWith(p))?.[1] ?? 'wardrobe', params }
}

export default function App() {
  const [loc, setLoc] = useState(readRoute)
  useEffect(() => {
    const on = () => { setLoc(readRoute()); window.scrollTo(0, 0) }
    window.addEventListener('hashchange', on)
    return () => window.removeEventListener('hashchange', on)
  }, [])
  const item = loc.params.get('item')
  const page = {
    wardrobe: <WardrobePage />,
    studio: <StudioPage />,
    diary: <DiaryPage key={location.hash} openNew={loc.params.has('ny')} date={loc.params.get('dag')} />,
    stylist: <StylistPage key={item ?? ''} focusItemId={item} />,
    radar: <RadarPage />,
    board: <BoardPage />,
    insights: <InsightsPage />,
  }[loc.route]
  return <AppShell route={loc.route}>{page}</AppShell>
}
