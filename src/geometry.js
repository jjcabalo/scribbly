import { getStroke } from 'perfect-freehand'
import { SIZES, FONTS, FONT_WEIGHT } from './constants'

export const isLinear = (el) => el.type === 'shape' && (el.shape === 'line' || el.shape === 'arrow')
export const strokeWidth = (el) => SIZES[el.kind]?.[el.size] ?? 6
export const shapeWidth = (el) => SIZES.shape[el.size] ?? 3.5

/* ---------- bounds ---------- */
const boundsCache = new WeakMap()
export function getBounds(el) {
  const cached = boundsCache.get(el)
  if (cached) return cached
  let b
  if (el.type === 'stroke') {
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity
    for (const [x, y] of el.points) {
      if (x < minX) minX = x
      if (y < minY) minY = y
      if (x > maxX) maxX = x
      if (y > maxY) maxY = y
    }
    const pad = strokeWidth(el) / 2
    b = { x: minX - pad, y: minY - pad, w: maxX - minX + pad * 2, h: maxY - minY + pad * 2 }
  } else if (isLinear(el)) {
    const pad = shapeWidth(el) / 2
    const x = Math.min(el.x, el.x + el.w), y = Math.min(el.y, el.y + el.h)
    b = { x: x - pad, y: y - pad, w: Math.abs(el.w) + pad * 2, h: Math.abs(el.h) + pad * 2 }
  } else {
    b = { x: el.x, y: el.y, w: el.w, h: el.h }
  }
  boundsCache.set(el, b)
  return b
}

export function unionBounds(els) {
  if (!els.length) return null
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity
  for (const el of els) {
    const b = getBounds(el)
    minX = Math.min(minX, b.x)
    minY = Math.min(minY, b.y)
    maxX = Math.max(maxX, b.x + b.w)
    maxY = Math.max(maxY, b.y + b.h)
  }
  return { x: minX, y: minY, w: maxX - minX, h: maxY - minY }
}

export const intersects = (a, b) => a.x <= b.x + b.w && a.x + a.w >= b.x && a.y <= b.y + b.h && a.y + a.h >= b.y
export const inside = (p, b, pad = 0) => p.x >= b.x - pad && p.x <= b.x + b.w + pad && p.y >= b.y - pad && p.y <= b.y + b.h + pad

/* ---------- hit testing ---------- */
export function distToSeg(p, a, b) {
  const dx = b.x - a.x, dy = b.y - a.y
  const len = dx * dx + dy * dy
  let t = len ? ((p.x - a.x) * dx + (p.y - a.y) * dy) / len : 0
  t = Math.max(0, Math.min(1, t))
  return Math.hypot(p.x - (a.x + t * dx), p.y - (a.y + t * dy))
}

export function hitTest(el, p, tol) {
  const b = getBounds(el)
  if (!inside(p, b, tol)) return false
  if (el.type === 'stroke') {
    const r = strokeWidth(el) / 2 + tol
    const pts = el.points
    if (pts.length === 1) return Math.hypot(p.x - pts[0][0], p.y - pts[0][1]) <= r
    for (let i = 1; i < pts.length; i++) {
      if (distToSeg(p, { x: pts[i - 1][0], y: pts[i - 1][1] }, { x: pts[i][0], y: pts[i][1] }) <= r) return true
    }
    return false
  }
  if (isLinear(el)) {
    return distToSeg(p, { x: el.x, y: el.y }, { x: el.x + el.w, y: el.y + el.h }) <= shapeWidth(el) / 2 + tol + 4
  }
  return true
}

/* ---------- transforms ---------- */
export function translateEl(el, dx, dy) {
  if (el.type === 'stroke') return { ...el, points: el.points.map(([x, y, pr]) => [x + dx, y + dy, pr]) }
  return { ...el, x: el.x + dx, y: el.y + dy }
}

export function scaleEl(el, ob, nb) {
  const sx = ob.w ? nb.w / ob.w : 1
  const sy = ob.h ? nb.h / ob.h : 1
  const mx = (x) => nb.x + (x - ob.x) * sx
  const my = (y) => nb.y + (y - ob.y) * sy
  if (el.type === 'stroke') return { ...el, points: el.points.map(([x, y, pr]) => [mx(x), my(y), pr]) }
  if (el.type === 'text') {
    const s = Math.min(sx, sy)
    return { ...el, x: mx(el.x), y: my(el.y), fontSize: Math.max(6, el.fontSize * s), w: el.w * s, h: el.h * s }
  }
  return { ...el, x: mx(el.x), y: my(el.y), w: el.w * sx, h: el.h * sy }
}

/* ---------- shape paths (in a local 0..w, 0..h box) ---------- */
function starPoints(w, h, n = 5, inner = 0.46) {
  const raw = []
  for (let i = 0; i < n * 2; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / n
    const r = i % 2 ? inner : 1
    raw.push([Math.cos(a) * r, Math.sin(a) * r])
  }
  const xs = raw.map((p) => p[0]), ys = raw.map((p) => p[1])
  const minX = Math.min(...xs), maxX = Math.max(...xs), minY = Math.min(...ys), maxY = Math.max(...ys)
  return raw.map(([x, y]) => [((x - minX) / (maxX - minX)) * w, ((y - minY) / (maxY - minY)) * h])
}

export function shapePath(shape, w, h) {
  switch (shape) {
    case 'diamond':
      return `M${w / 2} 0 L${w} ${h / 2} L${w / 2} ${h} L0 ${h / 2} Z`
    case 'triangle':
      return `M${w / 2} 0 L${w} ${h} L0 ${h} Z`
    case 'star':
      return 'M' + starPoints(w, h).map((p) => p.join(' ')).join(' L') + ' Z'
    case 'heart': {
      const P = (x, y) => `${x * w} ${y * h}`
      return `M${P(0.5, 0.25)} C${P(0.5, 0.1)} ${P(0.36, 0)} ${P(0.23, 0)} C${P(0.08, 0)} ${P(0, 0.13)} ${P(0, 0.29)} C${P(0, 0.56)} ${P(0.3, 0.76)} ${P(0.5, 1)} C${P(0.7, 0.76)} ${P(1, 0.56)} ${P(1, 0.29)} C${P(1, 0.13)} ${P(0.92, 0)} ${P(0.77, 0)} C${P(0.64, 0)} ${P(0.5, 0.1)} ${P(0.5, 0.25)} Z`
    }
    case 'speech': {
      const bh = h * 0.8
      const r = Math.min(18, w / 5, bh / 3)
      return `M${r} 0 H${w - r} Q${w} 0 ${w} ${r} V${bh - r} Q${w} ${bh} ${w - r} ${bh} H${w * 0.42} L${w * 0.22} ${h} L${w * 0.26} ${bh} H${r} Q0 ${bh} 0 ${bh - r} V${r} Q0 0 ${r} 0 Z`
    }
    default:
      return null
  }
}

/* ---------- freehand strokes ---------- */
const pathCache = new WeakMap()
function pathFromOutline(points) {
  if (!points.length) return ''
  const d = points.reduce(
    (acc, [x0, y0], i, arr) => {
      const [x1, y1] = arr[(i + 1) % arr.length]
      acc.push(x0.toFixed(2), y0.toFixed(2), ((x0 + x1) / 2).toFixed(2), ((y0 + y1) / 2).toFixed(2))
      return acc
    },
    ['M', points[0][0].toFixed(2), points[0][1].toFixed(2), 'Q'],
  )
  d.push('Z')
  return d.join(' ')
}

export function strokePath(el) {
  const cached = pathCache.get(el)
  if (cached) return cached
  const hl = el.kind === 'highlighter'
  const outline = getStroke(el.points, {
    size: strokeWidth(el),
    thinning: hl ? 0 : 0.55,
    smoothing: 0.5,
    streamline: hl ? 0.6 : 0.45,
    simulatePressure: !el.pressure && !hl,
    last: true,
  })
  const d = pathFromOutline(outline)
  pathCache.set(el, d)
  return d
}

/* ---------- text measuring ---------- */
let measurer
export function measureText(text, fontSize, font) {
  if (!measurer) {
    measurer = document.createElement('div')
    Object.assign(measurer.style, {
      position: 'absolute', left: '-99999px', top: '-99999px', whiteSpace: 'pre', visibility: 'hidden',
      lineHeight: '1.25', padding: '0', margin: '0',
    })
    document.body.appendChild(measurer)
  }
  measurer.style.fontFamily = FONTS[font] || FONTS.hand
  measurer.style.fontWeight = FONT_WEIGHT[font] || 500
  measurer.style.fontSize = fontSize + 'px'
  let t = text || ' '
  if (t.endsWith('\n')) t += ' '
  measurer.textContent = t
  return { w: Math.ceil(measurer.offsetWidth) + 4, h: Math.ceil(measurer.offsetHeight) }
}

export const remeasure = (el) => (el.type === 'text' ? { ...el, ...measureText(el.text, el.fontSize, el.font) } : el)
