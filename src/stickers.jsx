import { IconGlyph } from './icons'

// Hand-made doodle stickers (drawn in a 100x100 box) + icon badge stickers.
const OL = '#1f2140'
const S = { stroke: OL, strokeWidth: 4, strokeLinejoin: 'round', strokeLinecap: 'round' }
const T = { fontFamily: "'Baloo 2', sans-serif", fontWeight: 800, textAnchor: 'middle', dominantBaseline: 'central' }

function starPts(cx, cy, ro, ri, n) {
  const pts = []
  for (let i = 0; i < n * 2; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / n
    const r = i % 2 ? ri : ro
    pts.push(`${(cx + Math.cos(a) * r).toFixed(1)},${(cy + Math.sin(a) * r).toFixed(1)}`)
  }
  return pts.join(' ')
}

const doodles = [
  {
    id: 'star', label: 'Star',
    render: () => (<>
      <polygon points={starPts(50, 54, 46, 21, 5)} fill="#ffd23f" {...S} />
      <ellipse cx="38" cy="40" rx="6" ry="3.5" fill="#fff" opacity=".85" transform="rotate(-30 38 40)" />
    </>),
  },
  {
    id: 'heart', label: 'Heart',
    render: () => (<>
      <path d="M50 30 C50 18 40 10 29 10 C16 10 8 20 8 33 C8 56 32 72 50 90 C68 72 92 56 92 33 C92 20 84 10 71 10 C60 10 50 18 50 30Z" fill="#ff6fa8" {...S} />
      <ellipse cx="27" cy="29" rx="7" ry="4" fill="#fff" opacity=".85" transform="rotate(-35 27 29)" />
    </>),
  },
  {
    id: 'sparkle', label: 'Sparkle',
    render: () => (<>
      <path d="M44 10 C48 38 56 46 84 50 C56 54 48 62 44 90 C40 62 32 54 4 50 C32 46 40 38 44 10Z" fill="#ffd23f" {...S} />
      <path d="M82 8 C83.5 16 86 18.5 94 20 C86 21.5 83.5 24 82 32 C80.5 24 78 21.5 70 20 C78 18.5 80.5 16 82 8Z" fill="#8fd3ff" {...S} strokeWidth="3" />
    </>),
  },
  {
    id: 'wow', label: 'WOW!',
    render: () => (<>
      <path d="M50 10 C78 10 96 24 96 44 C96 64 78 78 52 78 L26 94 L34 75 C16 70 4 58 4 44 C4 24 22 10 50 10Z" fill="#fff" {...S} />
      <text x="50" y="45" fontSize="27" fill="#2b4de0" {...T}>WOW!</text>
    </>),
  },
  {
    id: 'idea', label: 'Idea',
    render: () => (<>
      <g stroke="#f4b400" strokeWidth="5" strokeLinecap="round">
        <line x1="50" y1="2" x2="50" y2="8" /><line x1="14" y1="16" x2="19" y2="21" /><line x1="86" y1="16" x2="81" y2="21" />
        <line x1="4" y1="44" x2="11" y2="44" /><line x1="96" y1="44" x2="89" y2="44" />
      </g>
      <rect x="37" y="66" width="26" height="22" rx="5" fill="#c9cbd6" {...S} />
      <line x1="38" y1="75" x2="62" y2="75" {...S} strokeWidth="3" />
      <circle cx="50" cy="42" r="27" fill="#ffe14d" {...S} />
      <path d="M38 34 Q42 24 52 24" fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round" />
    </>),
  },
  {
    id: 'check', label: 'Done',
    render: () => (<>
      <circle cx="50" cy="50" r="42" fill="#3ccf7e" {...S} />
      <path d="M29 52 L44 67 L72 36" fill="none" stroke="#fff" strokeWidth="11" strokeLinecap="round" strokeLinejoin="round" />
    </>),
  },
  {
    id: 'bang', label: 'Important',
    render: () => (<>
      <polygon points={starPts(50, 50, 47, 34, 12)} fill="#ff5a4f" {...S} />
      <text x="50" y="53" fontSize="54" fill="#fff" {...T}>!</text>
    </>),
  },
  {
    id: 'question', label: 'Question',
    render: () => (<>
      <circle cx="50" cy="50" r="42" fill="#5aa9ff" {...S} />
      <text x="50" y="54" fontSize="58" fill="#fff" {...T}>?</text>
    </>),
  },
  {
    id: 'crown', label: 'Crown',
    render: () => (<>
      <path d="M12 72 L16 28 L35 48 L50 18 L65 48 L84 28 L88 72 Z" fill="#ffd23f" {...S} />
      <rect x="12" y="72" width="76" height="14" rx="4" fill="#ffb627" {...S} />
      <circle cx="16" cy="26" r="5" fill="#ff6fa8" {...S} strokeWidth="3" />
      <circle cx="50" cy="16" r="5" fill="#5aa9ff" {...S} strokeWidth="3" />
      <circle cx="84" cy="26" r="5" fill="#ff6fa8" {...S} strokeWidth="3" />
    </>),
  },
  {
    id: 'bolt', label: 'Lightning',
    render: () => <path d="M58 4 L18 56 H46 L38 96 L84 38 H55 Z" fill="#ffc93c" {...S} />,
  },
  {
    id: 'smile', label: 'Smiley',
    render: () => (<>
      <circle cx="50" cy="50" r="42" fill="#ffd84d" {...S} />
      <ellipse cx="36" cy="42" rx="5" ry="7" fill={OL} />
      <ellipse cx="64" cy="42" rx="5" ry="7" fill={OL} />
      <circle cx="26" cy="58" r="6" fill="#ff8fb8" opacity=".7" />
      <circle cx="74" cy="58" r="6" fill="#ff8fb8" opacity=".7" />
      <path d="M33 60 Q50 78 67 60" fill="none" {...S} strokeWidth="5" />
    </>),
  },
  {
    id: 'flame', label: 'Hot',
    render: () => (<>
      <path d="M50 4 C60 26 84 38 84 62 C84 82 68 96 50 96 C32 96 16 82 16 62 C16 46 26 38 31 26 C35 40 41 44 46 44 C43 30 44 16 50 4Z" fill="#ff7a3c" {...S} />
      <path d="M50 52 C56 62 66 66 66 78 C66 87 59 92 50 92 C41 92 34 87 34 78 C34 70 42 64 50 52Z" fill="#ffd23f" />
    </>),
  },
  {
    id: 'swoosh', label: 'Arrow',
    render: () => (<>
      <path d="M10 76 C24 34 56 22 82 38" fill="none" stroke="#2b4de0" strokeWidth="9" strokeLinecap="round" />
      <path d="M66 24 L86 40 L62 50" fill="none" stroke="#2b4de0" strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" />
    </>),
  },
  {
    id: 'rainbow', label: 'Rainbow',
    render: () => (<>
      {[['#ff5a4f', 40], ['#ffa24d', 32], ['#ffd23f', 24], ['#3ccf7e', 16], ['#5aa9ff', 8]].map(([c, r]) => (
        <path key={c} d={`M${50 - r} 74 A${r} ${r} 0 0 1 ${50 + r} 74`} fill="none" stroke={c} strokeWidth="8.5" />
      ))}
      <g fill="#fff" {...S} strokeWidth="3.5">
        <path d="M2 80 C2 70 12 66 18 70 C22 62 34 64 34 74 C40 74 40 86 32 86 H8 C2 86 2 80 2 80Z" />
        <path d="M66 80 C66 70 76 66 82 70 C86 62 98 64 98 74 C100 78 98 86 94 86 H72 C66 86 66 80 66 80Z" />
      </g>
    </>),
  },
  {
    id: 'cloud', label: 'Cloud',
    render: () => (
      <path d="M26 78 C10 78 6 60 18 54 C14 38 32 28 44 36 C50 20 76 22 78 42 C94 42 98 64 86 72 C84 78 78 78 74 78 Z" fill="#fff" {...S} />
    ),
  },
  {
    id: 'new', label: 'NEW!',
    render: () => (<>
      <rect x="6" y="28" width="88" height="44" rx="22" fill="#ff6fa8" {...S} />
      <text x="50" y="52" fontSize="27" fill="#fff" {...T}>NEW!</text>
    </>),
  },
  {
    id: 'pin', label: 'Pin',
    render: () => (<>
      <line x1="50" y1="56" x2="50" y2="96" stroke="#9096a3" strokeWidth="5" strokeLinecap="round" />
      <ellipse cx="50" cy="56" rx="20" ry="6" fill="#d63a3a" {...S} strokeWidth="3" />
      <circle cx="50" cy="32" r="24" fill="#ff5a4f" {...S} />
      <ellipse cx="41" cy="23" rx="6" ry="4" fill="#fff" opacity=".8" transform="rotate(-30 41 23)" />
    </>),
  },
  {
    id: 'plus1', label: '+1',
    render: () => (<>
      <circle cx="50" cy="50" r="42" fill="#9b7bff" {...S} />
      <text x="50" y="54" fontSize="40" fill="#fff" {...T}>+1</text>
    </>),
  },
  {
    id: 'flower', label: 'Flower',
    render: () => (<>
      {[0, 60, 120, 180, 240, 300].map((a) => (
        <ellipse key={a} cx="50" cy="26" rx="14" ry="22" fill="#ff9cc4" {...S} strokeWidth="3.5" transform={`rotate(${a} 50 50)`} />
      ))}
      <circle cx="50" cy="50" r="15" fill="#ffd23f" {...S} strokeWidth="3.5" />
    </>),
  },
  {
    id: 'eyes', label: 'Googly eyes',
    render: () => (<>
      <ellipse cx="30" cy="50" rx="22" ry="28" fill="#fff" {...S} />
      <ellipse cx="72" cy="50" rx="22" ry="28" fill="#fff" {...S} />
      <circle cx="36" cy="58" r="10" fill={OL} />
      <circle cx="78" cy="58" r="10" fill={OL} />
      <circle cx="39" cy="55" r="3" fill="#fff" />
      <circle cx="81" cy="55" r="3" fill="#fff" />
    </>),
  },
  {
    id: 'yes', label: 'YES!',
    render: () => (<>
      <polygon points={starPts(50, 50, 48, 38, 16)} fill="#ffd23f" {...S} />
      <text x="50" y="53" fontSize="25" fill="#1f2140" {...T}>YES!</text>
    </>),
  },
]

// Icon badge stickers: a colored disc with a chunky line icon, same outline style as the doodles.
const BADGES = [
  ['check', '#3ccf7e', 'Yes'], ['close', '#ff6b61', 'No'], ['alert', '#ffa24d', 'Warning'], ['help', '#5aa9ff', 'Question'],
  ['thumbUp', '#72c3ff', 'Thumbs up'], ['thumbDown', '#ff9cc4', 'Thumbs down'], ['heart', '#ff6fa8', 'Love'], ['star', '#ffd23f', 'Favorite'],
  ['bulb', '#ffe14d', 'Idea'], ['flame', '#ff8a3c', 'Hot'], ['bolt', '#ffc93c', 'Quick win'], ['rocket', '#ab8dff', 'Launch'],
  ['target', '#ff6b61', 'Goal'], ['flag', '#3fd0d0', 'Milestone'], ['pin', '#ff5a4f', 'Pin'], ['chat', '#8fd3ff', 'Discuss'],
  ['trophy', '#ffd23f', 'Win'], ['clock', '#5ed6c0', 'Later'], ['calendar', '#9fb4ff', 'Date'], ['smile', '#ffd84d', 'Happy'],
  ['sad', '#9fd0ff', 'Sad'], ['eye', '#c3a8ff', 'Look'], ['music', '#ff9cc4', 'Vibes'], ['coffee', '#e0b48a', 'Break'],
  ['gift', '#ff8fb8', 'Gift'], ['key', '#ffd23f', 'Key point'], ['coin', '#a6e36b', 'Budget'], ['sparkle', '#c3a8ff', 'Magic'],
  ['cloud', '#bfe1ff', 'Cloud'], ['leaf', '#7ddc8f', 'Grow'], ['lock', '#c9cbd6', 'Locked'], ['puzzle', '#ffb4d0', 'Piece'],
]

function Badge({ icon, color }) {
  return (<>
    <circle cx="50" cy="50" r="43" fill={color} {...S} />
    <g transform="translate(19 19) scale(2.58)" fill="none" stroke={OL} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ color: OL }}>
      <IconGlyph name={icon} />
    </g>
  </>)
}

export const STICKERS = [
  ...doodles.map((d) => ({ ...d, kind: 'svg' })),
  ...BADGES.map(([icon, color, label]) => ({ id: 'i:' + icon, kind: 'icon', label, render: () => <Badge icon={icon} color={color} /> })),
]
const byId = new Map(STICKERS.map((s) => [s.id, s]))
// stickers saved by older versions (emoji) fall back to a smiley badge
export const getSticker = (id) => byId.get(id) || (id && id.startsWith('e:') ? byId.get('i:smile') : undefined)

export function StickerArt({ id }) {
  const s = getSticker(id)
  return s ? s.render() : null
}
