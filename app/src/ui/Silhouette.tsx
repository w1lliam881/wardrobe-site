import type { Category } from '../lib/types'
import { COLORS } from '../lib/types'

const BODY = {
  tee: 'M60 34 L82 24 Q100 42 118 24 L140 34 L180 62 L163 90 L146 80 L146 200 L54 200 L54 80 L37 90 L20 62 Z',
  sweater: 'M64 30 L84 24 Q100 36 116 24 L136 30 L168 62 L188 172 L166 178 L146 96 L146 200 L54 200 L54 96 L34 178 L12 172 L32 62 Z',
  trousers: 'M60 18 L140 18 L152 204 L112 204 L100 74 L88 204 L48 204 Z',
  shorts: 'M54 50 L146 50 L158 152 L110 158 L100 100 L90 158 L42 152 Z',
  boot: 'M66 36 L112 36 L114 128 Q152 130 174 148 Q184 158 180 174 L36 174 Q32 158 42 148 L62 128 Z',
  beanie: 'M40 154 Q40 54 100 50 Q160 54 160 154 Z',
}

const SHAPE: Record<Category, keyof typeof BODY> = {
  'Överdelar': 'tee', 'Tröjor': 'sweater', 'Skjortor': 'sweater', 'Jackor': 'sweater',
  'Byxor': 'trousers', 'Jeans': 'trousers', 'Shorts': 'shorts', 'Skor': 'boot', 'Accessoarer': 'beanie',
}

function shade(hex: string, amt: number) {
  const n = parseInt(hex.slice(1), 16)
  const c = (s: number) => Math.max(0, Math.min(255, ((n >> s) & 255) + amt))
  return `rgb(${c(16)},${c(8)},${c(0)})`
}

export function Silhouette({ category, color, className }: { category: Category; color?: string; className?: string }) {
  const hex = COLORS.find(c => c.name === color)?.hex ?? '#8d8a85'
  const d = BODY[SHAPE[category]]
  const light = hex === '#f6f1e7'
  const stroke = light ? '#9c8f78' : shade(hex, -40)
  const stitch = category === 'Jeans' ? '#d0a43c' : light ? '#b9a27a' : shade(hex, 45)
  const id = `tex-${category}-${hex.slice(1)}`
  return (
    <svg viewBox="0 0 200 220" className={className} role="img" aria-label={`Illustration: ${category}`}>
      <defs>
        <pattern id={id} width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(35)">
          <rect width="6" height="6" fill={hex} />
          <line x1="0" y1="0" x2="0" y2="6" stroke={shade(hex, light ? -12 : 14)} strokeWidth="1.4" opacity=".55" />
        </pattern>
      </defs>
      <g transform="translate(0 6)">
        <path d={d} fill={`url(#${id})`} stroke={stroke} strokeWidth="2" strokeLinejoin="round" />
        <path d={d} fill="none" stroke={stitch} strokeWidth="1.1" strokeDasharray="3 3" transform="translate(100 110) scale(.93) translate(-100 -110)" opacity=".8" />
        {category === 'Skjortor' && (<>
          <path d="M84 24 L100 50 L116 24" fill="none" stroke={stroke} strokeWidth="2" />
          <line x1="100" y1="50" x2="100" y2="198" stroke={stroke} strokeWidth="1.5" />
          {[70, 100, 130, 160, 188].map(y => <circle key={y} cx="104" cy={y} r="2.4" fill={stroke} />)}
        </>)}
        {category === 'Jackor' && (<>
          <path d="M84 24 L94 70 L100 60 L106 70 L116 24" fill="none" stroke={stroke} strokeWidth="2" />
          <line x1="100" y1="60" x2="100" y2="200" stroke={stroke} strokeWidth="2" />
          <rect x="64" y="120" width="26" height="22" fill="none" stroke={stitch} strokeDasharray="3 2" />
          <rect x="110" y="120" width="26" height="22" fill="none" stroke={stitch} strokeDasharray="3 2" />
        </>)}
        {SHAPE[category] === 'sweater' && category === 'Tröjor' && (
          <path d="M56 186 L144 186 M88 26 Q100 40 112 26" fill="none" stroke={stroke} strokeWidth="1.5" />
        )}
        {(category === 'Byxor' || category === 'Jeans') && (<>
          <line x1="60" y1="34" x2="140" y2="34" stroke={stroke} strokeWidth="1.5" />
          <path d="M66 36 Q74 62 92 60 M134 36 Q126 62 108 60" fill="none" stroke={stitch} strokeWidth="1.3" strokeDasharray="3 2" />
        </>)}
        {category === 'Skor' && (<>
          <rect x="34" y="172" width="148" height="12" rx="3" fill={shade(hex, -55)} />
          {[52, 66, 80, 94, 108].map(y => <line key={y} x1="70" y1={y} x2="108" y2={y} stroke={stitch} strokeWidth="1.5" />)}
        </>)}
        {category === 'Accessoarer' && (<>
          <rect x="36" y="128" width="128" height="30" rx="4" fill={shade(hex, -20)} stroke={stroke} strokeWidth="2" />
          {[52, 68, 84, 100, 116, 132, 148].map(x => <line key={x} x1={x} y1="132" x2={x} y2="154" stroke={stroke} strokeWidth="1" opacity=".6" />)}
          <circle cx="100" cy="46" r="14" fill={shade(hex, 10)} stroke={stroke} strokeWidth="2" />
        </>)}
      </g>
    </svg>
  )
}
