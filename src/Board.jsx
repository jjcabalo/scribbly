import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { ElementView } from './elements'
import { Icon } from './icons'
import { Dock, StylePanel, ZoomBar, SettingsPanel, ExportMenu, ShortcutsModal, EmptyHint, Tip, Logo, MOD } from './ui'
import { PAPERS, PALETTE, SIZES, SIZE_KEYS, TOOLS } from './constants'
import {
  getBounds, unionBounds, intersects, inside, hitTest, translateEl, scaleEl, isLinear, measureText, remeasure,
  isBoxEl, rad, center, rotatePt, rotateEl, normDeg,
} from './geometry'
import { loadData, saveData, uid } from './storage'
import { StickerArt } from './stickers'
import { boardIcon } from './boardIcon'

const MIN_Z = 0.1
const MAX_Z = 8
const clampZ = (z) => Math.min(MAX_Z, Math.max(MIN_Z, z))
const isTyping = (t) => t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)
const HANDLE_CURSORS = { nw: 'nwse-resize', se: 'nwse-resize', ne: 'nesw-resize', sw: 'nesw-resize', n: 'ns-resize', s: 'ns-resize', e: 'ew-resize', w: 'ew-resize', start: 'crosshair', end: 'crosshair' }
const LOCKED_TYPES = ['image', 'sticker', 'text']

const ROT_GAP = 26 // px between the selection frame and the rotate handle
const ROT_CURSOR = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='24' height='24' viewBox='0 0 24 24'%3E%3Cg fill='none' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M5 13a7 7 0 1 0 2-5.5' stroke='white' stroke-width='5'/%3E%3Cpath d='M4 4v4h4' stroke='white' stroke-width='5'/%3E%3Cpath d='M5 13a7 7 0 1 0 2-5.5' stroke='%231f2140' stroke-width='2'/%3E%3Cpath d='M4 4v4h4' stroke='%231f2140' stroke-width='2'/%3E%3C/g%3E%3C/svg%3E") 12 12, grab`

/**
 * The frame drawn around a selection. A single box element gets a frame that
 * turns with it; anything else gets an upright box around everything selected.
 * `b` is the (unrotated) padded box, `c` its pivot, `rot` the frame angle in degrees.
 */
function selectionFrame(selEls, z) {
  const pad = 6 / z
  if (selEls.length === 1 && isBoxEl(selEls[0])) {
    const e = selEls[0]
    return { b: { x: e.x - pad, y: e.y - pad, w: e.w + pad * 2, h: e.h + pad * 2 }, c: center(e), rot: e.rot || 0, single: e }
  }
  const b0 = unionBounds(selEls)
  const b = { x: b0.x - pad, y: b0.y - pad, w: b0.w + pad * 2, h: b0.h + pad * 2 }
  return { b, c: { x: b.x + b.w / 2, y: b.y + b.h / 2 }, rot: 0, single: null }
}

/** Resize cursor that matches the handle's on-screen direction, even when the frame is turned. */
function handleCursor(id, rot) {
  if (id === 'rot') return ROT_CURSOR
  const base = { e: 0, se: 45, s: 90, sw: 135, w: 180, nw: 225, n: 270, ne: 315 }[id]
  if (base === undefined) return HANDLE_CURSORS[id] || 'default'
  const d = (((base + rot) % 180) + 180) % 180
  return ['ew-resize', 'nwse-resize', 'ns-resize', 'nesw-resize'][Math.round(d / 45) % 4]
}

function nearestSizeKey(fontSize) {
  let best = 'm', d = Infinity
  for (const k of SIZE_KEYS) {
    const dd = Math.abs(SIZES.text[k] - fontSize)
    if (dd < d) { d = dd; best = k }
  }
  return best
}

function readFile(file) {
  return new Promise((res, rej) => {
    const r = new FileReader()
    r.onload = () => res(r.result)
    r.onerror = rej
    r.readAsDataURL(file)
  })
}
function loadImage(src) {
  return new Promise((res, rej) => {
    const img = new Image()
    img.onload = () => res(img)
    img.onerror = rej
    img.src = src
  })
}
async function prepareImage(file) {
  let src = await readFile(file)
  let img = await loadImage(src)
  const MAX = 1800
  const big = Math.max(img.naturalWidth, img.naturalHeight)
  if (big > MAX && !/gif|svg/.test(file.type)) {
    const s = MAX / big
    const c = document.createElement('canvas')
    c.width = Math.round(img.naturalWidth * s)
    c.height = Math.round(img.naturalHeight * s)
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height)
    src = c.toDataURL(file.type === 'image/png' ? 'image/png' : 'image/jpeg', 0.9)
    img = await loadImage(src)
  }
  return { src, w: img.naturalWidth || 300, h: img.naturalHeight || 200 }
}
function download(name, blob) {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = name
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(a.href), 2000)
}

export default function Board({
  board, settings, setSettings, tool, setTool, style, setStyle, locked, setLocked, onRename, onMeta, onOpenSidebar, toast,
}) {
  const paper = PAPERS.find((p) => p.id === settings.paper) || PAPERS[0]
  const theme = paper.dark ? 'dark' : 'light'

  const [elements, setElements] = useState([])
  const [loaded, setLoaded] = useState(false)
  const [camera, setCamera] = useState({ x: 0, y: 0, z: 1 })
  const [selected, setSelected] = useState([])
  const [editingId, setEditingId] = useState(null)
  const [overlay, setOverlay] = useState(null) // marquee / eraser trail
  const [hover, setHover] = useState({ id: null, handle: null })
  const [ghost, setGhost] = useState(null)
  const [space, setSpace] = useState(false)
  const [panning, setPanning] = useState(false)
  const [pop, setPop] = useState(null) // 'shape' | 'sticker' | 'settings' | 'export'
  const [help, setHelp] = useState(false)
  const [pendingSticker, setPendingSticker] = useState(null)
  const [fresh, setFresh] = useState(() => new Set())
  const [saveState, setSaveState] = useState('saved')
  const [, setHistTick] = useState(0)
  const [, setActTick] = useState(0) // re-render when a drag ends (act is a ref)
  const [vp, setVp] = useState({ w: window.innerWidth, h: window.innerHeight })
  const [nameDraft, setNameDraft] = useState(null)

  const elsRef = useRef(elements)
  const camRef = useRef(camera)
  const selRef = useRef(selected)
  const toolRef = useRef(tool)
  const styleRef = useRef(style)
  const lockedRef = useRef(locked)
  const spaceRef = useRef(false)
  const editingRef = useRef(null)
  const editInfo = useRef(null)
  const act = useRef(null)
  const pointers = useRef(new Map())
  const pinch = useRef(null)
  const past = useRef([])
  const future = useRef([])
  const lastPointer = useRef(null)
  const dirty = useRef(false)
  const wrapRef = useRef(null)
  const worldRef = useRef(null)
  const fileRef = useRef(null)
  const pendingRef = useRef(null)

  camRef.current = camera
  selRef.current = selected
  toolRef.current = tool
  styleRef.current = style
  lockedRef.current = locked
  pendingRef.current = pendingSticker

  /* ---------- state helpers ---------- */
  const apply = useCallback((next) => {
    elsRef.current = next
    dirty.current = true
    setElements(next)
  }, [])
  const pushHistory = useCallback((before) => {
    past.current.push(before)
    if (past.current.length > 200) past.current.shift()
    future.current = []
    setHistTick((t) => t + 1)
  }, [])
  const commit = useCallback((next, before = elsRef.current) => {
    pushHistory(before)
    apply(next)
  }, [apply, pushHistory])
  const setSel = useCallback((ids) => {
    selRef.current = ids
    setSelected(ids)
  }, [])
  const setCam = useCallback((c) => {
    camRef.current = c
    setCamera(c)
  }, [])
  const markFresh = useCallback((ids) => {
    setFresh((f) => new Set([...f, ...ids]))
    setTimeout(() => setFresh((f) => { const n = new Set(f); ids.forEach((i) => n.delete(i)); return n }), 500)
  }, [])

  const undo = useCallback(() => {
    if (!past.current.length) return
    future.current.push(elsRef.current)
    apply(past.current.pop())
    const ids = new Set(elsRef.current.map((e) => e.id))
    setSel(selRef.current.filter((i) => ids.has(i)))
    setHistTick((t) => t + 1)
  }, [apply, setSel])
  const redo = useCallback(() => {
    if (!future.current.length) return
    past.current.push(elsRef.current)
    apply(future.current.pop())
    const ids = new Set(elsRef.current.map((e) => e.id))
    setSel(selRef.current.filter((i) => ids.has(i)))
    setHistTick((t) => t + 1)
  }, [apply, setSel])

  /* ---------- load / save ---------- */
  useEffect(() => {
    let alive = true
    loadData(board.id).then((d) => {
      if (!alive) return
      const els = d?.elements || []
      elsRef.current = els
      setElements(els)
      setCam(d?.camera || { x: window.innerWidth / 2, y: window.innerHeight / 2, z: 1 })
      setLoaded(true)
      document.fonts?.ready.then(() => {
        if (!alive) return
        const next = elsRef.current.map(remeasure)
        elsRef.current = next
        setElements(next)
      })
    })
    return () => { alive = false }
  }, [board.id, setCam])

  useEffect(() => {
    if (!loaded || !dirty.current) return
    setSaveState('saving')
    const t = setTimeout(() => {
      dirty.current = false
      saveData(board.id, { elements: elsRef.current, camera: camRef.current })
        .then(() => setSaveState('saved'))
        .catch(() => { setSaveState('error'); toast('Could not save — browser storage may be full') })
      onMeta(board.id, { count: elsRef.current.length, updatedAt: Date.now() })
    }, 450)
    return () => clearTimeout(t)
  }, [elements, loaded, board.id, onMeta, toast])

  // camera saved quietly (no "updated" bump)
  useEffect(() => {
    if (!loaded) return
    const t = setTimeout(() => saveData(board.id, { elements: elsRef.current, camera: camRef.current }), 800)
    return () => clearTimeout(t)
  }, [camera, loaded, board.id])

  // flush on board switch / page hide
  useEffect(() => {
    const flush = () => { if (dirty.current) { dirty.current = false; saveData(board.id, { elements: elsRef.current, camera: camRef.current }) } }
    window.addEventListener('pagehide', flush)
    return () => { window.removeEventListener('pagehide', flush); flush() }
  }, [board.id])

  useEffect(() => {
    const r = () => setVp({ w: window.innerWidth, h: window.innerHeight })
    window.addEventListener('resize', r)
    return () => window.removeEventListener('resize', r)
  }, [])

  /* ---------- coordinates & camera ---------- */
  const toWorld = (cx, cy) => {
    const c = camRef.current
    return { x: (cx - c.x) / c.z, y: (cy - c.y) / c.z }
  }
  const zoomAt = useCallback((sx, sy, z) => {
    const c = camRef.current
    const nz = clampZ(z)
    const wx = (sx - c.x) / c.z, wy = (sy - c.y) / c.z
    setCam({ x: sx - wx * nz, y: sy - wy * nz, z: nz })
  }, [setCam])
  const zoomBy = (f) => zoomAt(window.innerWidth / 2, window.innerHeight / 2, camRef.current.z * f)
  const zoomReset = () => zoomAt(window.innerWidth / 2, window.innerHeight / 2, 1)
  const zoomFit = useCallback(() => {
    const b = unionBounds(elsRef.current)
    const W = window.innerWidth, H = window.innerHeight
    if (!b) return setCam({ x: W / 2, y: H / 2, z: 1 })
    const z = clampZ(Math.min((W - 160) / Math.max(b.w, 1), (H - 200) / Math.max(b.h, 1), 2))
    setCam({ x: W / 2 - (b.x + b.w / 2) * z, y: H / 2 - (b.y + b.h / 2) * z, z })
  }, [setCam])
  const viewCenter = () => toWorld(window.innerWidth / 2, window.innerHeight / 2)

  useEffect(() => {
    const el = wrapRef.current
    const onWheel = (e) => {
      if (e.target.closest?.('.panel')) return
      e.preventDefault()
      const c = camRef.current
      if (e.ctrlKey || e.metaKey) {
        zoomAt(e.clientX, e.clientY, c.z * Math.exp(-e.deltaY * (e.deltaMode ? 0.05 : 0.0022) * (e.ctrlKey && !e.metaKey && Math.abs(e.deltaY) < 50 ? 4 : 1)))
      } else {
        let dx = e.deltaX, dy = e.deltaY
        if (e.shiftKey && !dx) { dx = dy; dy = 0 }
        const m = e.deltaMode ? 20 : 1
        setCam({ ...c, x: c.x - dx * m, y: c.y - dy * m })
      }
    }
    el.addEventListener('wheel', onWheel, { passive: false })
    return () => el.removeEventListener('wheel', onWheel)
  }, [zoomAt, setCam])

  /* ---------- queries ---------- */
  const topHit = (p, tolPx = 6) => {
    const els = elsRef.current
    const tol = tolPx / camRef.current.z
    for (let i = els.length - 1; i >= 0; i--) if (hitTest(els[i], p, tol)) return els[i]
    return null
  }
  const selectedEls = useMemo(() => elements.filter((e) => selected.includes(e.id)), [elements, selected])

  const handleList = (selEls) => {
    if (!selEls.length) return []
    const z = camRef.current.z
    if (selEls.length === 1 && isLinear(selEls[0])) {
      const e = selEls[0]
      return [{ id: 'start', x: e.x, y: e.y }, { id: 'end', x: e.x + e.w, y: e.y + e.h }]
    }
    const { b, c, rot } = selectionFrame(selEls, z)
    const a = rad(rot)
    const at = (id, x, y) => ({ id, ...rotatePt({ x, y }, c, a) })
    const corners = [
      at('nw', b.x, b.y), at('ne', b.x + b.w, b.y), at('se', b.x + b.w, b.y + b.h), at('sw', b.x, b.y + b.h),
    ]
    const spin = at('rot', b.x + b.w / 2, b.y - ROT_GAP / z)
    const locked = selEls.every((e) => LOCKED_TYPES.includes(e.type))
    if (locked || b.w * z < 40 || b.h * z < 40) return [...corners, spin]
    return [...corners,
      at('n', b.x + b.w / 2, b.y), at('s', b.x + b.w / 2, b.y + b.h),
      at('e', b.x + b.w, b.y + b.h / 2), at('w', b.x, b.y + b.h / 2), spin]
  }
  const handleAt = (p) => {
    const sel = elsRef.current.filter((e) => selRef.current.includes(e.id))
    const z = camRef.current.z
    for (const h of handleList(sel)) if (Math.hypot(p.x - h.x, p.y - h.y) * z <= 9) return h.id
    return null
  }

  /* ---------- editing ---------- */
  const startEditing = useCallback((id, before = elsRef.current, created = false) => {
    const orig = elsRef.current.find((e) => e.id === id)
    editInfo.current = { before, orig: created ? null : orig }
    editingRef.current = id
    setEditingId(id)
    setSel([id])
  }, [setSel])

  const finishEditing = useCallback(() => {
    const id = editingRef.current
    if (!id) return
    editingRef.current = null
    setEditingId(null)
    const { before, orig } = editInfo.current || {}
    let el = elsRef.current.find((e) => e.id === id)
    if (el && el.type === 'text' && !el.text.trim()) {
      apply(elsRef.current.filter((e) => e.id !== id))
      setSel([])
      el = null
    }
    if (!orig && !el) return
    if (orig && el && orig.text === el.text) return
    pushHistory(before)
  }, [apply, pushHistory, setSel])

  const editor = useMemo(() => ({
    change: (id, text, ta) => {
      apply(elsRef.current.map((e) => {
        if (e.id !== id) return e
        if (e.type === 'text') return { ...e, text, ...measureText(text, e.fontSize, e.font) }
        if (e.type === 'sticky' && ta) {
          const need = ta.scrollHeight
          return { ...e, text, h: need > e.h ? need + 8 : e.h }
        }
        return { ...e, text }
      }))
    },
    done: () => finishEditing(),
  }), [apply, finishEditing])

  /* ---------- element creation ---------- */
  const afterCreate = () => { if (!lockedRef.current) setTool('select') }

  const createText = (p, text = '') => {
    const st = styleRef.current
    const fontSize = SIZES.text[st.size]
    const el = { id: uid(), type: 'text', x: p.x, y: p.y - fontSize * 0.62, text, color: st.color, fontSize, font: st.font }
    Object.assign(el, measureText(text, fontSize, st.font))
    return el
  }

  const insertImages = async (files, at) => {
    const imgs = files.filter((f) => f.type.startsWith('image/'))
    if (!imgs.length) return
    const z = camRef.current.z
    const c = at || viewCenter()
    const made = []
    for (let i = 0; i < imgs.length; i++) {
      try {
        const { src, w, h } = await prepareImage(imgs[i])
        const s = Math.min(1, (window.innerWidth * 0.42) / w, (window.innerHeight * 0.5) / h) / z
        const W = w * s, H = h * s
        made.push({ id: uid(), type: 'image', src, x: c.x - W / 2 + (i * 28) / z, y: c.y - H / 2 + (i * 28) / z, w: W, h: H })
      } catch {
        toast('That image could not be read')
      }
    }
    if (!made.length) return
    commit([...elsRef.current, ...made])
    setSel(made.map((m) => m.id))
    markFresh(made.map((m) => m.id))
    setTool('select')
  }

  const pasteElements = (items) => {
    if (!Array.isArray(items) || !items.length) return
    const b = unionBounds(items)
    const target = lastPointer.current && inside(lastPointer.current, { x: -1e9, y: -1e9, w: 2e9, h: 2e9 }) ? lastPointer.current : viewCenter()
    const dx = target.x - (b.x + b.w / 2), dy = target.y - (b.y + b.h / 2)
    const clones = items.map((e) => translateEl({ ...e, id: uid() }, dx, dy))
    commit([...elsRef.current, ...clones])
    setSel(clones.map((c) => c.id))
    markFresh(clones.map((c) => c.id))
  }

  /* ---------- selection actions ---------- */
  const deleteSelected = () => {
    const ids = new Set(selRef.current)
    if (!ids.size) return
    commit(elsRef.current.filter((e) => !ids.has(e.id)))
    setSel([])
  }
  const duplicateSelected = () => {
    const sel = elsRef.current.filter((e) => selRef.current.includes(e.id))
    if (!sel.length) return
    const off = 24 / camRef.current.z
    const clones = sel.map((e) => translateEl({ ...e, id: uid() }, off, off))
    commit([...elsRef.current, ...clones])
    setSel(clones.map((c) => c.id))
  }
  const bringFront = () => {
    const ids = new Set(selRef.current)
    if (!ids.size) return
    const els = elsRef.current
    commit([...els.filter((e) => !ids.has(e.id)), ...els.filter((e) => ids.has(e.id))])
  }
  const sendBack = () => {
    const ids = new Set(selRef.current)
    if (!ids.size) return
    const els = elsRef.current
    commit([...els.filter((e) => ids.has(e.id)), ...els.filter((e) => !ids.has(e.id))])
  }
  /** Turn the selection by `deg` degrees around the middle of its frame. */
  const rotateSelected = (deg) => {
    const sel = elsRef.current.filter((e) => selRef.current.includes(e.id))
    if (!sel.length) return
    const { c } = selectionFrame(sel, camRef.current.z)
    const ids = new Set(selRef.current)
    commit(elsRef.current.map((e) => (ids.has(e.id) ? rotateEl(e, c, rad(deg)) : e)))
  }
  /** Reset box elements in the selection to upright (double-click the rotate handle). */
  const straightenSelected = () => {
    const ids = new Set(selRef.current)
    if (!elsRef.current.some((e) => ids.has(e.id) && e.rot)) return
    commit(elsRef.current.map((e) => (ids.has(e.id) && isBoxEl(e) && e.rot ? { ...e, rot: 0 } : e)))
  }
  const nudge = (dx, dy) => {
    const ids = new Set(selRef.current)
    if (!ids.size) return
    commit(elsRef.current.map((e) => (ids.has(e.id) ? translateEl(e, dx, dy) : e)))
  }

  /* ---------- tools ---------- */
  const chooseTool = useCallback((id) => {
    if (id === 'image') { setPop(null); fileRef.current?.click(); return }
    if (id === 'sticker') {
      setPop((p) => (p === 'sticker' ? null : 'sticker'))
      if (pendingRef.current) setTool('sticker')
      return
    }
    if (id === 'shape') {
      setPop((p) => (p === 'shape' && toolRef.current === 'shape' ? null : 'shape'))
      setTool('shape')
      return
    }
    setPop(null)
    setTool(id)
    if (id !== 'select') setSel([])
  }, [setTool, setSel])

  const pickSticker = (id) => {
    setPendingSticker(id)
    setTool('sticker')
    setPop(null)
    setSel([])
  }

  /* ---------- pointer handling ---------- */
  const cancelAct = () => {
    const a = act.current
    if (a && a.before && ['draw', 'shape', 'move', 'resize', 'rotate'].includes(a.type)) apply(a.before)
    act.current = null
    setOverlay(null)
  }

  const eraseAt = (p) => {
    const a = act.current
    const r = 10 / camRef.current.z
    const els = elsRef.current
    let changed = false
    for (let i = els.length - 1; i >= 0; i--) {
      const e = els[i]
      if (!a.ids.has(e.id) && hitTest(e, p, r)) { a.ids.add(e.id); changed = true }
    }
    return changed
  }

  const onPointerDown = (e) => {
    if (e.target.closest?.('.sb-editor')) return
    if (e.button === 2) return
    wrapRef.current.setPointerCapture?.(e.pointerId)
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
    if (pop) setPop(null)
    if (document.activeElement && document.activeElement !== document.body && !isTyping(document.activeElement)) document.activeElement.blur()

    if (pointers.current.size === 2) {
      cancelAct()
      const [a, b] = [...pointers.current.values()]
      pinch.current = { d: Math.hypot(a.x - b.x, a.y - b.y) || 1, c: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, cam: { ...camRef.current } }
      return
    }
    if (pointers.current.size > 2) return
    if (editingRef.current) { finishEditing(); return }

    const p = toWorld(e.clientX, e.clientY)
    const t = toolRef.current
    const st = styleRef.current

    if (e.button === 1 || spaceRef.current || t === 'hand') {
      act.current = { type: 'pan', sx: e.clientX, sy: e.clientY, cam: { ...camRef.current } }
      setPanning(true)
      return
    }

    if (t === 'select') {
      const sel = selRef.current
      const els = elsRef.current
      if (sel.length) {
        const h = handleAt(p)
        if (h) {
          const selEls = els.filter((x) => sel.includes(x.id))
          const originals = new Map(selEls.map((x) => [x.id, x]))
          const frame = selectionFrame(selEls, camRef.current.z)
          if (h === 'rot') {
            act.current = {
              type: 'rotate', before: els, originals, c: frame.c, single: frame.single,
              a0: Math.atan2(p.y - frame.c.y, p.x - frame.c.x), base: frame.rot,
            }
            return
          }
          act.current = {
            type: 'resize', handle: h, before: els, originals, single: frame.single,
            // a single box element resizes in its own (unrotated) frame, so turned elements keep their shape
            ob: frame.single ? { x: frame.single.x, y: frame.single.y, w: frame.single.w, h: frame.single.h } : unionBounds(selEls),
            lock: selEls.every((x) => LOCKED_TYPES.includes(x.type)),
          }
          return
        }
      }
      const hit = topHit(p)
      let ids = null
      if (hit) {
        if (e.shiftKey) {
          const next = sel.includes(hit.id) ? sel.filter((i) => i !== hit.id) : [...sel, hit.id]
          setSel(next)
          if (!next.includes(hit.id)) return
          ids = next
        } else {
          ids = sel.includes(hit.id) ? sel : [hit.id]
          setSel(ids)
        }
      } else if (sel.length > 1 && inside(p, unionBounds(els.filter((x) => sel.includes(x.id))))) {
        ids = sel
      }
      if (ids) {
        let cur = els
        const before = els
        if (e.altKey) {
          const clones = els.filter((x) => ids.includes(x.id)).map((x) => ({ ...x, id: uid() }))
          cur = [...els, ...clones]
          apply(cur)
          ids = clones.map((c) => c.id)
          setSel(ids)
        }
        act.current = { type: 'move', start: p, before, dup: !!e.altKey, moved: false, originals: new Map(cur.filter((x) => ids.includes(x.id)).map((x) => [x.id, x])) }
        return
      }
      if (!e.shiftKey) setSel([])
      act.current = { type: 'marquee', start: p, base: e.shiftKey ? sel : [] }
      setOverlay({ marquee: { x: p.x, y: p.y, w: 0, h: 0 } })
      return
    }

    if (t === 'pen' || t === 'highlighter') {
      const el = { id: uid(), type: 'stroke', kind: t, color: st.color, size: st.size, points: [[p.x, p.y, e.pressure || 0.5]], pressure: e.pointerType === 'pen' }
      act.current = { type: 'draw', id: el.id, before: elsRef.current }
      apply([...elsRef.current, el])
      return
    }

    if (t === 'eraser') {
      act.current = { type: 'erase', before: elsRef.current, ids: new Set(), last: p, trail: [p] }
      eraseAt(p)
      setOverlay({ trail: [p], erasing: new Set(act.current.ids) })
      return
    }

    if (t === 'shape' || t === 'arrow') {
      const shape = t === 'arrow' ? 'arrow' : st.shape
      const el = { id: uid(), type: 'shape', shape, x: p.x, y: p.y, w: 0, h: 0, color: st.color, size: st.size, fill: st.fill, font: st.font, fontSize: 22, text: '' }
      act.current = { type: 'shape', id: el.id, start: p, before: elsRef.current }
      apply([...elsRef.current, el])
      return
    }

    if (t === 'text') {
      const hit = topHit(p)
      if (hit && hit.type === 'text') { startEditing(hit.id); return }
      const before = elsRef.current
      const el = createText(p)
      apply([...before, el])
      startEditing(el.id, before, true)
      afterCreate()
      return
    }

    if (t === 'sticky') {
      const before = elsRef.current
      const el = { id: uid(), type: 'sticky', x: p.x - 110, y: p.y - 110, w: 220, h: 220, bg: st.sticky, text: '', font: st.font, fontSize: 26 }
      apply([...before, el])
      markFresh([el.id])
      startEditing(el.id, before, true)
      afterCreate()
      return
    }

    if (t === 'sticker') {
      const sid = pendingRef.current
      if (!sid) { setPop('sticker'); return }
      const size = 110 / camRef.current.z
      const el = { id: uid(), type: 'sticker', sticker: sid, x: p.x - size / 2, y: p.y - size / 2, w: size, h: size, rot: Math.round(Math.random() * 28 - 14) }
      commit([...elsRef.current, el])
      markFresh([el.id])
      setSettings((s) => ({ ...s, recentStickers: [sid, ...s.recentStickers.filter((x) => x !== sid)].slice(0, 8) }))
      if (!lockedRef.current && !e.shiftKey) {
        // stay in stamping mode — stickers are fun to spam. Esc or V exits.
      }
    }
  }

  const onPointerMove = (e) => {
    if (pointers.current.has(e.pointerId)) pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
    if (pinch.current && pointers.current.size >= 2) {
      const [a, b] = [...pointers.current.values()]
      const pc = pinch.current
      const d = Math.hypot(a.x - b.x, a.y - b.y)
      const c = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }
      const z = clampZ((pc.cam.z * d) / pc.d)
      const wx = (pc.c.x - pc.cam.x) / pc.cam.z, wy = (pc.c.y - pc.cam.y) / pc.cam.z
      setCam({ x: c.x - wx * z, y: c.y - wy * z, z })
      return
    }
    const p = toWorld(e.clientX, e.clientY)
    lastPointer.current = p
    const a = act.current
    const z = camRef.current.z

    if (!a) {
      const t = toolRef.current
      if (t === 'select' && !spaceRef.current) {
        const h = selRef.current.length ? handleAt(p) : null
        const hit = h ? null : topHit(p)
        const id = hit ? hit.id : null
        setHover((o) => (o.id === id && o.handle === h ? o : { id, handle: h }))
      } else if (hover.id || hover.handle) setHover({ id: null, handle: null })
      if (t === 'sticker') setGhost(p)
      return
    }

    switch (a.type) {
      case 'pan':
        setCam({ ...a.cam, x: a.cam.x + e.clientX - a.sx, y: a.cam.y + e.clientY - a.sy })
        break
      case 'move': {
        let dx = p.x - a.start.x, dy = p.y - a.start.y
        if (!a.moved && Math.hypot(dx, dy) * z < 3) return
        a.moved = true
        if (e.shiftKey) { if (Math.abs(dx) > Math.abs(dy)) dy = 0; else dx = 0 }
        apply(elsRef.current.map((x) => (a.originals.has(x.id) ? translateEl(a.originals.get(x.id), dx, dy) : x)))
        break
      }
      case 'resize': {
        a.moved = true
        if (a.handle === 'start' || a.handle === 'end') {
          const o = [...a.originals.values()][0]
          const n = a.handle === 'start'
            ? { ...o, x: p.x, y: p.y, w: o.x + o.w - p.x, h: o.y + o.h - p.y }
            : { ...o, w: p.x - o.x, h: p.y - o.y }
          apply(elsRef.current.map((x) => (x.id === o.id ? n : x)))
          break
        }
        const { ob, handle, single } = a
        const theta = single?.rot ? rad(single.rot) : 0
        const pivot = single ? center(single) : null
        // work in the element's own frame: un-turn the pointer around the element's original center
        const q = theta ? rotatePt(p, pivot, -theta) : p
        const min = 6 / z
        let l = ob.x, r = ob.x + ob.w, t = ob.y, b = ob.y + ob.h
        if (handle.includes('w')) l = Math.min(q.x, r - min)
        if (handle.includes('e')) r = Math.max(q.x, l + min)
        if (handle.includes('n')) t = Math.min(q.y, b - min)
        if (handle.includes('s')) b = Math.max(q.y, t + min)
        let nb = { x: l, y: t, w: r - l, h: b - t }
        if ((a.lock || e.shiftKey) && handle.length === 2 && ob.w && ob.h) {
          const s = Math.max(nb.w / ob.w, nb.h / ob.h)
          const w = ob.w * s, h = ob.h * s
          nb = { x: handle.includes('w') ? r - w : l, y: handle.includes('n') ? b - h : t, w, h }
        }
        apply(elsRef.current.map((x) => {
          if (!a.originals.has(x.id)) return x
          const n = scaleEl(a.originals.get(x.id), ob, nb)
          if (!theta) return n
          // turn the resized box back so the opposite corner stays pinned on screen
          const lc = center(n)
          const wc = rotatePt(lc, pivot, theta)
          return { ...n, x: n.x + wc.x - lc.x, y: n.y + wc.y - lc.y }
        }))
        break
      }
      case 'rotate': {
        a.moved = true
        let delta = ((Math.atan2(p.y - a.c.y, p.x - a.c.x) - a.a0) * 180) / Math.PI
        let target = normDeg(a.base + delta)
        if (e.shiftKey) target = Math.round(target / 15) * 15
        else {
          const near = Math.round(target / 90) * 90 // gentle snap to upright / sideways
          if (Math.abs(target - near) < 4) target = near
        }
        delta = target - a.base
        a.deg = normDeg(target)
        const ang = rad(delta)
        apply(elsRef.current.map((x) => (a.originals.has(x.id) ? rotateEl(a.originals.get(x.id), a.c, ang) : x)))
        setOverlay({ angle: { deg: Math.round(a.deg), x: e.clientX, y: e.clientY } })
        break
      }
      case 'marquee': {
        const rect = { x: Math.min(a.start.x, p.x), y: Math.min(a.start.y, p.y), w: Math.abs(p.x - a.start.x), h: Math.abs(p.y - a.start.y) }
        setOverlay({ marquee: rect })
        const ids = elsRef.current.filter((x) => intersects(getBounds(x), rect)).map((x) => x.id)
        setSel([...new Set([...a.base, ...ids])])
        break
      }
      case 'draw': {
        const evs = e.nativeEvent.getCoalescedEvents ? e.nativeEvent.getCoalescedEvents() : []
        const list = evs.length ? evs : [e]
        const els = elsRef.current
        const idx = els.length - 1 // drawing stroke is always last
        const cur = els[idx]
        if (!cur || cur.id !== a.id) return
        const pts = cur.points.slice()
        for (const ev of list) {
          const q = toWorld(ev.clientX, ev.clientY)
          const last = pts[pts.length - 1]
          if (Math.hypot(q.x - last[0], q.y - last[1]) * z < 1) continue
          pts.push([q.x, q.y, ev.pressure || 0.5])
        }
        const next = els.slice()
        next[idx] = { ...cur, points: pts }
        apply(next)
        break
      }
      case 'erase': {
        const r = 5 / z
        const dist = Math.hypot(p.x - a.last.x, p.y - a.last.y)
        const steps = Math.max(1, Math.ceil(dist / r))
        for (let i = 1; i <= steps; i++) eraseAt({ x: a.last.x + ((p.x - a.last.x) * i) / steps, y: a.last.y + ((p.y - a.last.y) * i) / steps })
        a.last = p
        a.trail = [...a.trail.slice(-10), p]
        setOverlay({ trail: a.trail, erasing: new Set(a.ids) })
        break
      }
      case 'shape': {
        const els = elsRef.current
        const cur = els.find((x) => x.id === a.id)
        if (!cur) return
        let n
        if (isLinear(cur)) {
          let w = p.x - a.start.x, h = p.y - a.start.y
          if (e.shiftKey) {
            const ang = Math.round(Math.atan2(h, w) / (Math.PI / 12)) * (Math.PI / 12)
            const len = Math.hypot(w, h)
            w = Math.cos(ang) * len
            h = Math.sin(ang) * len
          }
          n = { ...cur, w, h }
        } else {
          let w = Math.abs(p.x - a.start.x), h = Math.abs(p.y - a.start.y)
          if (e.shiftKey) w = h = Math.max(w, h)
          const x = p.x < a.start.x ? a.start.x - w : a.start.x
          const y = p.y < a.start.y ? a.start.y - h : a.start.y
          if (e.altKey) n = { ...cur, x: a.start.x - w, y: a.start.y - h, w: w * 2, h: h * 2 }
          else n = { ...cur, x, y, w, h }
        }
        apply(els.map((x) => (x.id === a.id ? n : x)))
        break
      }
    }
  }

  const onPointerUp = (e) => {
    pointers.current.delete(e.pointerId)
    if (pinch.current) {
      if (pointers.current.size < 2) pinch.current = null
      return
    }
    const a = act.current
    act.current = null
    setPanning(false)
    if (!a) return
    setActTick((t) => t + 1)
    const z = camRef.current.z
    switch (a.type) {
      case 'move':
      case 'resize':
        if (a.moved || a.dup) pushHistory(a.before)
        break
      case 'rotate':
        setOverlay(null)
        if (a.moved) pushHistory(a.before)
        break
      case 'marquee':
        setOverlay(null)
        break
      case 'draw':
        pushHistory(a.before)
        break
      case 'erase':
        setOverlay(null)
        if (a.ids.size) commit(elsRef.current.filter((x) => !a.ids.has(x.id)), a.before)
        break
      case 'shape': {
        const cur = elsRef.current.find((x) => x.id === a.id)
        if (!cur) break
        const tiny = (Math.abs(cur.w) + Math.abs(cur.h)) * z < 8
        if (tiny) {
          if (isLinear(cur)) {
            const n = { ...cur, w: 140 / z, h: 0 }
            apply(elsRef.current.map((x) => (x.id === a.id ? n : x)))
          } else {
            const sq = ['star', 'heart', 'ellipse', 'diamond'].includes(cur.shape)
            const w = (sq ? 130 : 170) / z, h = (sq ? 130 : 110) / z
            const n = { ...cur, x: a.start.x - w / 2, y: a.start.y - h / 2, w, h }
            apply(elsRef.current.map((x) => (x.id === a.id ? n : x)))
            markFresh([a.id])
          }
        }
        pushHistory(a.before)
        setSel([a.id])
        afterCreate()
        break
      }
    }
  }

  const onDoubleClick = (e) => {
    if (toolRef.current !== 'select' || e.target.closest?.('.sb-editor') || e.target.closest?.('.panel')) return
    const p = toWorld(e.clientX, e.clientY)
    if (selRef.current.length && handleAt(p) === 'rot') { straightenSelected(); return }
    const hit = topHit(p)
    if (hit) {
      if (hit.type === 'text' || hit.type === 'sticky' || (hit.type === 'shape' && !isLinear(hit))) startEditing(hit.id)
      return
    }
    const before = elsRef.current
    const el = createText(p)
    apply([...before, el])
    startEditing(el.id, before, true)
  }

  const onDrop = (e) => {
    e.preventDefault()
    const files = [...(e.dataTransfer?.files || [])]
    if (files.length) insertImages(files, toWorld(e.clientX, e.clientY))
  }

  /* ---------- keyboard / clipboard ---------- */
  const keyHandler = useRef(null)
  keyHandler.current = (e) => {
    if (isTyping(e.target)) return
    const mod = e.metaKey || e.ctrlKey
    const k = e.key.toLowerCase()

    if (e.key === ' ') {
      e.preventDefault()
      if (!e.repeat) { spaceRef.current = true; setSpace(true) }
      return
    }
    if (mod) {
      if (k === 'z') { e.preventDefault(); e.shiftKey ? redo() : undo(); return }
      if (k === 'y') { e.preventDefault(); redo(); return }
      if (k === 'a') { e.preventDefault(); setTool('select'); setSel(elsRef.current.map((x) => x.id)); return }
      if (k === 'd') { e.preventDefault(); duplicateSelected(); return }
      if (k === 's') {
        e.preventDefault()
        saveData(board.id, { elements: elsRef.current, camera: camRef.current }).then(() => toast('Saved to this browser'))
        return
      }
      if (k === '=' || k === '+') { e.preventDefault(); zoomBy(1.25); return }
      if (k === '-') { e.preventDefault(); zoomBy(0.8); return }
      if (k === '0') { e.preventDefault(); zoomReset(); return }
      return
    }
    if (e.altKey) return
    if (e.key === 'Escape') {
      if (help) return setHelp(false)
      if (pop) return setPop(null)
      if (selRef.current.length) return setSel([])
      setTool('select')
      setPendingSticker(null)
      return
    }
    if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); deleteSelected(); return }
    if (e.key.startsWith('Arrow')) {
      if (!selRef.current.length) return
      e.preventDefault()
      const d = e.shiftKey ? 10 : 1
      nudge(e.key === 'ArrowLeft' ? -d : e.key === 'ArrowRight' ? d : 0, e.key === 'ArrowUp' ? -d : e.key === 'ArrowDown' ? d : 0)
      return
    }
    if (e.shiftKey && e.code === 'Digit1') { zoomFit(); return }
    if (e.shiftKey && e.code === 'Digit0') { zoomReset(); return }
    if (e.key === '?' || (e.shiftKey && e.code === 'Slash')) { setHelp((h) => !h); return }
    if (e.key === '=' || e.key === '+') { zoomBy(1.25); return }
    if (e.key === '-' || e.key === '_') { zoomBy(0.8); return }
    if (e.key === ']') { bringFront(); return }
    if (e.key === '[') { sendBack(); return }
    if (/^[1-9]$/.test(e.key) && !e.shiftKey) {
      const visible = TOOLS.filter((t) => t.id === 'select' || settings.dockTools.includes(t.id))
      const t = visible[Number(e.key) - 1]
      if (t) chooseTool(t.id)
      return
    }
    // Shift+R / Shift+L turn the selection 90° clockwise / counter-clockwise
    if (e.shiftKey && (k === 'r' || k === 'l') && selRef.current.length) { rotateSelected(k === 'r' ? 90 : -90); return }
    const map = { v: 'select', h: 'hand', p: 'pen', m: 'highlighter', e: 'eraser', t: 'text', s: 'sticky', a: 'arrow', i: 'image', k: 'sticker' }
    if (map[k]) { chooseTool(map[k]); return }
    const shapeKeys = { r: 'rect', o: 'ellipse', l: 'line' }
    if (shapeKeys[k]) { setStyle((s) => ({ ...s, shape: shapeKeys[k] })); setPop(null); setTool('shape'); setSel([]); return }
    if (k === 'q') { setLocked(!lockedRef.current); return }
  }

  useEffect(() => {
    const down = (e) => keyHandler.current(e)
    const up = (e) => { if (e.key === ' ') { spaceRef.current = false; setSpace(false) } }
    const blur = () => { spaceRef.current = false; setSpace(false) }
    const copy = (e) => {
      if (isTyping(e.target) || editingRef.current) return
      const sel = elsRef.current.filter((x) => selRef.current.includes(x.id))
      if (!sel.length) return
      e.preventDefault()
      e.clipboardData.setData('text/plain', 'scribbly:' + JSON.stringify(sel))
      if (e.type === 'cut') {
        const ids = new Set(selRef.current)
        commit(elsRef.current.filter((x) => !ids.has(x.id)))
        setSel([])
      }
    }
    const paste = (e) => {
      if (isTyping(e.target) || editingRef.current) return
      const dt = e.clipboardData
      if (!dt) return
      const files = [...dt.files].filter((f) => f.type.startsWith('image/'))
      if (files.length) { e.preventDefault(); insertImages(files, lastPointer.current); return }
      const txt = dt.getData('text/plain')
      if (!txt) return
      e.preventDefault()
      if (txt.startsWith('scribbly:')) {
        try { pasteElements(JSON.parse(txt.slice(9))) } catch { /* ignore */ }
        return
      }
      const el = createText(lastPointer.current || viewCenter(), txt.replace(/\r\n/g, '\n'))
      commit([...elsRef.current, el])
      setSel([el.id])
    }
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    window.addEventListener('blur', blur)
    window.addEventListener('copy', copy)
    window.addEventListener('cut', copy)
    window.addEventListener('paste', paste)
    return () => {
      window.removeEventListener('keydown', down)
      window.removeEventListener('keyup', up)
      window.removeEventListener('blur', blur)
      window.removeEventListener('copy', copy)
      window.removeEventListener('cut', copy)
      window.removeEventListener('paste', paste)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // leaving the select tool clears hover; leaving sticker clears ghost
  useEffect(() => { if (tool !== 'sticker') setGhost(null) }, [tool])

  /* ---------- export ---------- */
  const exportBoard = async (kind) => {
    const els = elsRef.current
    if (kind === 'json') {
      const blob = new Blob([JSON.stringify({ app: 'scribbly', version: 1, name: board.name, elements: els }, null, 1)], { type: 'application/json' })
      download(`${board.name || 'board'}.scribbly.json`, blob)
      return
    }
    if (!els.length) { toast('Nothing to export yet — scribble something first!'); return }
    const b0 = unionBounds(els)
    const pad = 40
    const b = { x: b0.x - pad, y: b0.y - pad, w: b0.w + pad * 2, h: b0.h + pad * 2 }
    const NS = 'http://www.w3.org/2000/svg'
    const svg = document.createElementNS(NS, 'svg')
    svg.setAttribute('xmlns', NS)
    svg.setAttribute('viewBox', `${b.x} ${b.y} ${b.w} ${b.h}`)
    svg.setAttribute('width', Math.round(b.w))
    svg.setAttribute('height', Math.round(b.h))
    const styleEl = document.createElementNS(NS, 'style')
    styleEl.textContent = `.text-el{white-space:pre}.sticky-text{box-sizing:border-box;width:100%;height:100%;padding:18px;color:#2a2b3d;white-space:pre-wrap;overflow-wrap:break-word;overflow:hidden}.shape-label{box-sizing:border-box;width:100%;height:100%;display:flex;align-items:center;justify-content:center;text-align:center;padding:8px;white-space:pre-wrap;overflow-wrap:break-word}.pop{animation:none}`
    svg.appendChild(styleEl)
    const bg = document.createElementNS(NS, 'rect')
    Object.entries({ x: b.x, y: b.y, width: b.w, height: b.h, fill: paper.bg }).forEach(([k, v]) => bg.setAttribute(k, v))
    svg.appendChild(bg)
    const g = worldRef.current.cloneNode(true)
    g.removeAttribute('transform')
    svg.appendChild(g)
    const str = new XMLSerializer().serializeToString(svg)
    const name = board.name || 'board'
    if (kind === 'svg') { download(`${name}.svg`, new Blob([str], { type: 'image/svg+xml' })); return }
    try {
      const img = await loadImage('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(str))
      const scale = Math.min(2, 8000 / Math.max(b.w, b.h))
      const c = document.createElement('canvas')
      c.width = Math.round(b.w * scale)
      c.height = Math.round(b.h * scale)
      const ctx = c.getContext('2d')
      ctx.scale(scale, scale)
      ctx.drawImage(img, 0, 0, b.w, b.h)
      c.toBlob((blob) => {
        if (blob) download(`${name}.png`, blob)
        else throw new Error('blob')
      }, 'image/png')
    } catch {
      toast('PNG export was blocked by the browser — saved as SVG instead')
      download(`${name}.svg`, new Blob([str], { type: 'image/svg+xml' }))
    }
  }

  /* ---------- style panel ---------- */
  const DRAW_TOOLS = ['pen', 'highlighter', 'shape', 'arrow', 'text', 'sticky']
  let ctx = null
  let values = style
  if (selectedEls.length) {
    ctx = { color: false, sticky: false, size: false, fill: false, font: false }
    for (const el of selectedEls) {
      if (el.type === 'stroke') Object.assign(ctx, { color: true, size: true })
      if (el.type === 'shape') Object.assign(ctx, { color: true, size: true, ...(isLinear(el) ? {} : { fill: true, font: true }) })
      if (el.type === 'text') Object.assign(ctx, { color: true, size: true, font: true })
      if (el.type === 'sticky') Object.assign(ctx, { sticky: true, font: true })
    }
    const f = selectedEls[0]
    values = {
      ...style,
      color: f.color && f.type !== 'sticky' ? f.color : style.color,
      sticky: f.type === 'sticky' ? f.bg : style.sticky,
      size: f.type === 'text' ? nearestSizeKey(f.fontSize) : f.size || style.size,
      fill: f.fill || style.fill,
      font: f.font || style.font,
    }
  } else if (DRAW_TOOLS.includes(tool)) {
    ctx = {
      color: tool !== 'sticky', sticky: tool === 'sticky', size: tool !== 'sticky', fill: tool === 'shape', font: tool === 'text' || tool === 'sticky',
    }
  }

  const onStyleChange = (key, val) => {
    setStyle((s) => ({ ...s, [key]: val }))
    const ids = new Set(selRef.current)
    if (!ids.size) return
    commit(elsRef.current.map((el) => {
      if (!ids.has(el.id)) return el
      switch (key) {
        case 'color': return ['stroke', 'shape', 'text'].includes(el.type) ? { ...el, color: val } : el
        case 'sticky': return el.type === 'sticky' ? { ...el, bg: val } : el
        case 'size':
          if (el.type === 'text') return remeasure({ ...el, fontSize: SIZES.text[val] })
          return el.type === 'stroke' || el.type === 'shape' ? { ...el, size: val } : el
        case 'fill': return el.type === 'shape' ? { ...el, fill: val } : el
        case 'font':
          if (el.type === 'text') return remeasure({ ...el, font: val })
          return el.type === 'sticky' || el.type === 'shape' ? { ...el, font: val } : el
        default: return el
      }
    }))
  }

  /* ---------- render ---------- */
  const z = camera.z
  const C = PALETTE[theme]
  let gap = 26 * z
  while (gap < 14) gap *= 2
  while (gap > 80) gap /= 2
  const ox = ((camera.x % gap) + gap) % gap
  const oy = ((camera.y % gap) + gap) % gap

  const showHandles = selectedEls.length > 0 && !editingId && (!act.current || act.current.type === 'marquee')
  const frame = selectedEls.length ? selectionFrame(selectedEls, z) : null
  const handles = showHandles ? handleList(selectedEls) : []
  const spinHandle = handles.find((h) => h.id === 'rot')
  // outline that follows an element's own rotation
  const outline = (el, props, pad = 0) => {
    if (isBoxEl(el)) {
      const c = center(el)
      return <rect x={el.x - pad} y={el.y - pad} width={el.w + pad * 2} height={el.h + pad * 2} transform={el.rot ? `rotate(${el.rot} ${c.x} ${c.y})` : undefined} {...props} />
    }
    const b = getBounds(el)
    return <rect x={b.x - pad} y={b.y - pad} width={b.w + pad * 2} height={b.h + pad * 2} {...props} />
  }
  const hoverEl = hover.id && !selected.includes(hover.id) && !act.current ? elements.find((e) => e.id === hover.id) : null

  const penCursor = (() => {
    const col = encodeURIComponent(C[style.color] || C.ink)
    const r = tool === 'highlighter' ? 7 : 4
    return `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='24' height='24'%3E%3Ccircle cx='12' cy='12' r='${r}' fill='${col}' fill-opacity='${tool === 'highlighter' ? 0.5 : 1}' stroke='white' stroke-width='1.5'/%3E%3C/svg%3E") 12 12, crosshair`
  })()
  const eraserCursor = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='24' height='24'%3E%3Ccircle cx='12' cy='12' r='9' fill='white' fill-opacity='.6' stroke='%23555' stroke-width='1.5'/%3E%3C/svg%3E") 12 12, auto`
  let cursor = 'default'
  if (panning) cursor = 'grabbing'
  else if (space || tool === 'hand') cursor = 'grab'
  else if (act.current?.type === 'rotate') cursor = ROT_CURSOR
  else if (tool === 'select') cursor = hover.handle ? handleCursor(hover.handle, frame?.rot || 0) : hover.id ? 'move' : 'default'
  else if (tool === 'pen' || tool === 'highlighter') cursor = penCursor
  else if (tool === 'eraser') cursor = eraserCursor
  else if (tool === 'text') cursor = 'text'
  else if (tool === 'sticker') cursor = pendingSticker ? 'none' : 'default'
  else cursor = 'crosshair'

  const canUndo = past.current.length > 0
  const canRedo = future.current.length > 0

  return (
    <div className={`board theme-${theme} dock-pos-${settings.dock}`} data-theme={theme} style={{ background: paper.bg }}>
      <div
        ref={wrapRef}
        className="canvas-wrap"
        style={{ cursor }}
        onPointerDown={onPointerDown}
        onMouseDown={(e) => { if (!e.target.closest?.('.sb-editor')) e.preventDefault() }}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onPointerLeave={() => setGhost(null)}
        onDoubleClick={onDoubleClick}
        onDragOver={(e) => e.preventDefault()}
        onDrop={onDrop}
        onContextMenu={(e) => e.preventDefault()}
      >
        <svg className="canvas" width={vp.w} height={vp.h}>
          <defs>
            <pattern id="bgpat" width={gap} height={gap} patternUnits="userSpaceOnUse" x={ox} y={oy}>
              {settings.pattern === 'dots' && <circle cx={gap / 2} cy={gap / 2} r={Math.max(0.9, Math.min(1.6, 1.4 * z))} fill={paper.dot} />}
              {settings.pattern === 'grid' && <path d={`M${gap} 0H0V${gap}`} fill="none" stroke={paper.dot} strokeWidth="1" />}
              {settings.pattern === 'lines' && <path d={`M0 ${gap - 0.5}H${gap}`} fill="none" stroke={paper.dot} strokeWidth="1" />}
            </pattern>
          </defs>
          {settings.pattern !== 'none' && <rect width="100%" height="100%" fill="url(#bgpat)" />}

          <g ref={worldRef} transform={`translate(${camera.x} ${camera.y}) scale(${z})`}>
            {elements.map((el) => (
              <ElementView
                key={el.id}
                el={el}
                theme={theme}
                editing={editingId === el.id}
                faded={overlay?.erasing?.has(el.id)}
                fresh={fresh.has(el.id)}
                editor={editor}
              />
            ))}
          </g>

          <g transform={`translate(${camera.x} ${camera.y}) scale(${z})`} className="overlay">
            {hoverEl && outline(hoverEl, { rx: 4 / z, fill: 'none', stroke: 'var(--sel)', strokeOpacity: 0.45, strokeWidth: 1.5 / z }, 3 / z)}
            {selectedEls.length > 1 && selectedEls.map((el) => (
              <g key={el.id}>{outline(el, { fill: 'none', stroke: 'var(--sel)', strokeOpacity: 0.5, strokeWidth: 1 / z })}</g>
            ))}
            {frame && !(selectedEls.length === 1 && isLinear(selectedEls[0])) && (
              <g transform={frame.rot ? `rotate(${frame.rot} ${frame.c.x} ${frame.c.y})` : undefined}>
                <rect
                  x={frame.b.x} y={frame.b.y} width={frame.b.w} height={frame.b.h}
                  rx={4 / z} fill="none" stroke="var(--sel)" strokeWidth={1.6 / z} strokeDasharray={editingId ? `${4 / z} ${4 / z}` : undefined}
                />
                {spinHandle && (
                  <line
                    x1={frame.b.x + frame.b.w / 2} y1={frame.b.y}
                    x2={frame.b.x + frame.b.w / 2} y2={frame.b.y - ROT_GAP / z + 7 / z}
                    stroke="var(--sel)" strokeWidth={1.6 / z}
                  />
                )}
              </g>
            )}
            {handles.map((h) => {
              if (h.id === 'start' || h.id === 'end') return <circle key={h.id} cx={h.x} cy={h.y} r={6 / z} fill="#fff" stroke="var(--sel)" strokeWidth={2 / z} />
              if (h.id === 'rot') {
                return (
                  <g key="rot" className="rot-handle">
                    <circle cx={h.x} cy={h.y} r={8 / z} fill="#fff" stroke="var(--sel)" strokeWidth={2 / z} />
                    <path
                      d={`M${h.x - 3.2 / z} ${h.y + 1.6 / z} A${3.4 / z} ${3.4 / z} 0 1 0 ${h.x - 1.4 / z} ${h.y - 3 / z}`}
                      fill="none" stroke="var(--sel)" strokeWidth={1.6 / z} strokeLinecap="round"
                    />
                    <path d={`M${h.x - 3.8 / z} ${h.y - 4.6 / z} L${h.x - 1.2 / z} ${h.y - 3.1 / z} L${h.x - 3 / z} ${h.y - 0.8 / z}`} fill="none" stroke="var(--sel)" strokeWidth={1.4 / z} strokeLinecap="round" strokeLinejoin="round" />
                  </g>
                )
              }
              return (
                <rect
                  key={h.id} x={h.x - 5 / z} y={h.y - 5 / z} width={10 / z} height={10 / z} rx={3 / z}
                  transform={frame?.rot ? `rotate(${frame.rot} ${h.x} ${h.y})` : undefined}
                  fill="#fff" stroke="var(--sel)" strokeWidth={2 / z}
                />
              )
            })}
            {overlay?.marquee && (
              <rect x={overlay.marquee.x} y={overlay.marquee.y} width={overlay.marquee.w} height={overlay.marquee.h} fill="var(--sel)" fillOpacity=".08" stroke="var(--sel)" strokeWidth={1 / z} rx={2 / z} />
            )}
            {overlay?.trail && overlay.trail.length > 1 && (
              <polyline points={overlay.trail.map((p) => `${p.x},${p.y}`).join(' ')} fill="none" stroke={theme === 'dark' ? '#fff' : '#555'} strokeOpacity=".25" strokeWidth={14 / z} strokeLinecap="round" strokeLinejoin="round" />
            )}
            {ghost && pendingSticker && tool === 'sticker' && (
              <g transform={`translate(${ghost.x - 55 / z} ${ghost.y - 55 / z}) scale(${110 / z / 100})`} opacity=".6" style={{ pointerEvents: 'none' }}>
                <StickerArt id={pendingSticker} />
              </g>
            )}
          </g>
        </svg>
      </div>

      {overlay?.angle && (
        <div className="angle-chip" style={{ left: overlay.angle.x + 16, top: overlay.angle.y + 16 }}>{overlay.angle.deg}°</div>
      )}

      {loaded && elements.length === 0 && <EmptyHint />}

      {/* top-left: brand + board name */}
      <div className="topbar left panel" onPointerDown={(e) => e.stopPropagation()}>
        <Tip label="Boards" k="" side="bottom">
          <button className="ibtn" onClick={onOpenSidebar} aria-label="Open boards"><Icon name="menu" /></button>
        </Tip>
        <Logo small />
        <span className="topbar-sep" />
        {nameDraft !== null ? (
          <input
            className="board-name-input"
            autoFocus
            value={nameDraft}
            onChange={(e) => setNameDraft(e.target.value)}
            onBlur={() => { onRename(board.id, nameDraft.trim() || board.name); setNameDraft(null) }}
            onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur(); if (e.key === 'Escape') setNameDraft(null) }}
          />
        ) : (
          <Tip label="Click to rename" side="bottom">
            <button className="board-name" onClick={() => setNameDraft(board.name)}><Icon name={boardIcon(board)} size={17} /> {board.name}</button>
          </Tip>
        )}
        <span className={'save-dot ' + saveState} title={saveState === 'saved' ? 'Saved in this browser' : 'Saving…'} />
      </div>

      {/* top-right: history + menus */}
      <div className="topbar right panel" onPointerDown={(e) => e.stopPropagation()}>
        <Tip label="Undo" k={`${MOD}+Z`} side="bottom"><button className="ibtn" disabled={!canUndo} onClick={undo} aria-label="Undo"><Icon name="undo" /></button></Tip>
        <Tip label="Redo" k={`${MOD}+⇧+Z`} side="bottom"><button className="ibtn" disabled={!canRedo} onClick={redo} aria-label="Redo"><Icon name="redo" /></button></Tip>
        <span className="topbar-sep" />
        <Tip label="Export" side="bottom"><button className={'ibtn' + (pop === 'export' ? ' active' : '')} onClick={() => setPop(pop === 'export' ? null : 'export')} aria-label="Export"><Icon name="download" /></button></Tip>
        <Tip label="Customize workspace" side="bottom"><button className={'ibtn' + (pop === 'settings' ? ' active' : '')} onClick={() => setPop(pop === 'settings' ? null : 'settings')} aria-label="Settings"><Icon name="gear" /></button></Tip>
        <Tip label="Shortcuts" k="?" side="bottom"><button className="ibtn" onClick={() => setHelp(true)} aria-label="Keyboard shortcuts"><Icon name="keyboard" /></button></Tip>
        {pop === 'export' && <ExportMenu onExport={exportBoard} onClose={() => setPop(null)} />}
        {pop === 'settings' && <SettingsPanel settings={settings} setSettings={setSettings} onClose={() => setPop(null)} />}
      </div>

      {ctx && (
        <StylePanel
          ctx={ctx}
          values={values}
          theme={theme}
          dock={settings.dock}
          onChange={onStyleChange}
          actions={selectedEls.length ? { rotate: () => rotateSelected(90), front: bringFront, back: sendBack, duplicate: duplicateSelected, remove: deleteSelected } : null}
        />
      )}

      <Dock
        settings={settings}
        tool={tool}
        onTool={chooseTool}
        style={style}
        setStyle={setStyle}
        locked={locked}
        setLocked={setLocked}
        pop={pop}
        setPop={setPop}
        pendingSticker={pendingSticker}
        onPickSticker={pickSticker}
      />

      <ZoomBar zoom={z} onIn={() => zoomBy(1.25)} onOut={() => zoomBy(0.8)} onReset={zoomReset} onFit={zoomFit} />

      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        multiple
        hidden
        onChange={(e) => { insertImages([...e.target.files]); e.target.value = '' }}
      />

      {help && <ShortcutsModal onClose={() => setHelp(false)} />}
    </div>
  )
}
