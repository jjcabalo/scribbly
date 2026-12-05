import { useCallback, useEffect, useRef, useState } from 'react'
import Board from './Board'
import { Icon } from './icons'
import { Logo } from './ui'
import { listBoards, putBoard, saveData, loadData, removeBoard, uid } from './storage'
import { DEFAULT_SETTINGS, DEFAULT_STYLE, BOARD_ICONS, PAPERS } from './constants'
import { measureText } from './geometry'
import { boardIcon } from './boardIcon'

function usePersisted(key, defaults) {
  const [value, setValue] = useState(() => {
    try {
      return { ...defaults, ...JSON.parse(localStorage.getItem(key) || '{}') }
    } catch {
      return defaults
    }
  })
  useEffect(() => {
    localStorage.setItem(key, JSON.stringify(value))
  }, [key, value])
  return [value, setValue]
}

const pickIcon = () => BOARD_ICONS[Math.floor(Math.random() * BOARD_ICONS.length)]

function timeAgo(t) {
  const s = Math.round((Date.now() - t) / 1000)
  if (s < 45) return 'just now'
  if (s < 3600) return `${Math.round(s / 60)}m ago`
  if (s < 86400) return `${Math.round(s / 3600)}h ago`
  if (s < 86400 * 7) return `${Math.round(s / 86400)}d ago`
  return new Date(t).toLocaleDateString()
}

function welcomeElements() {
  const text = (x, y, t, fontSize, color, font = 'hand') => ({ id: uid(), type: 'text', x, y, text: t, fontSize, color, font, ...measureText(t, fontSize, font) })
  const sticky = (x, y, bg, t) => ({ id: uid(), type: 'sticky', x, y, w: 230, h: 230, bg, text: t, font: 'hand', fontSize: 26 })
  const wave = []
  for (let i = 0; i <= 60; i++) {
    const x = -300 + i * 9
    wave.push([x, 205 + Math.sin(i / 3.2) * 7, 0.5])
  }
  return [
    sticky(-390, -170, 'yellow', 'Welcome to Scribbly!\n\nDouble-click me to edit. Drag me anywhere.'),
    sticky(-120, -140, 'pink', 'Quick keys\nP pen · E eraser\nT text · S sticky\nK stickers · V select\nPress ? for more'),
    sticky(150, -175, 'blue', 'Paste or drop images right onto the board.\n\nScroll to pan, Ctrl+scroll to zoom.'),
    text(-300, 120, 'A space for messy creativity', 58, 'blue'),
    { id: uid(), type: 'sticker', sticker: 'sparkle', x: 250, y: 100, w: 72, h: 72, rot: 10 },
    { id: uid(), type: 'stroke', kind: 'pen', color: 'pink', size: 'm', points: wave, pressure: false },
    { id: uid(), type: 'sticker', sticker: 'star', x: 330, y: -230, w: 96, h: 96, rot: 12 },
    { id: uid(), type: 'sticker', sticker: 'heart', x: -440, y: -225, w: 80, h: 80, rot: -12 },
    { id: uid(), type: 'sticker', sticker: 'idea', x: 400, y: 50, w: 100, h: 100, rot: 8 },
    { id: uid(), type: 'shape', shape: 'arrow', x: 400, y: 150, w: -70, h: 25, color: 'ink', size: 'm', fill: 'none', font: 'hand', fontSize: 22, text: '' },
  ]
}

export default function App() {
  const [settings, setSettings] = usePersisted('scribbly:settings', DEFAULT_SETTINGS)
  const [style, setStyle] = usePersisted('scribbly:style', DEFAULT_STYLE)
  const [tool, setTool] = useState('select')
  const [locked, setLocked] = useState(false)
  const [boards, setBoards] = useState(null)
  const [currentId, setCurrentId] = useState(null)
  const [sidebar, setSidebar] = useState(false)
  const [renaming, setRenaming] = useState(null)
  const [toasts, setToasts] = useState([])
  const importRef = useRef(null)

  const toast = useCallback((msg) => {
    const id = uid()
    setToasts((t) => [...t, { id, msg }])
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 2600)
  }, [])

  const createBoard = useCallback(async (name, elements = []) => {
    const now = Date.now()
    const b = { id: uid(), name, icon: pickIcon(), createdAt: now, updatedAt: now, count: elements.length }
    await putBoard(b)
    await saveData(b.id, { elements, camera: null })
    return b
  }, [])

  useEffect(() => {
    ;(async () => {
      try {
        let list = await listBoards()
        if (!list.length) {
          await document.fonts?.ready
          list = [await createBoard('My first board', welcomeElements())]
        }
        list.sort((a, b) => b.updatedAt - a.updatedAt)
        setBoards(list)
        const last = localStorage.getItem('scribbly:last')
        setCurrentId(list.find((b) => b.id === last)?.id || list[0].id)
      } catch (err) {
        console.error(err)
        setBoards([])
        toast('Local storage is unavailable in this browser')
      }
    })()
  }, [createBoard, toast])

  useEffect(() => {
    if (currentId) localStorage.setItem('scribbly:last', currentId)
  }, [currentId])

  const updateBoard = useCallback((id, patch) => {
    setBoards((list) => {
      if (!list) return list
      const next = list.map((b) => (b.id === id ? { ...b, ...patch } : b))
      const b = next.find((x) => x.id === id)
      if (b) putBoard(b)
      return next
    })
  }, [])

  const onMeta = useCallback((id, patch) => updateBoard(id, patch), [updateBoard])
  const onRename = useCallback((id, name) => updateBoard(id, { name }), [updateBoard])

  const newBoard = async () => {
    const n = (boards?.length || 0) + 1
    const b = await createBoard(`Board #${n}`)
    setBoards((l) => [b, ...l])
    setCurrentId(b.id)
    setSidebar(false)
    setTool('select')
    toast('Fresh board, fresh ideas!')
  }

  const duplicateBoard = async (src) => {
    const data = await loadData(src.id)
    const b = await createBoard(`${src.name} copy`, data?.elements || [])
    setBoards((l) => [b, ...l])
    setCurrentId(b.id)
  }

  const deleteBoard = async (b) => {
    if (!window.confirm(`Delete “${b.name}”? This can't be undone.`)) return
    await removeBoard(b.id)
    let rest = boards.filter((x) => x.id !== b.id)
    if (!rest.length) rest = [await createBoard('Board #1')]
    setBoards(rest)
    if (currentId === b.id) setCurrentId(rest[0].id)
    toast('Board deleted')
  }

  const importBoard = async (file) => {
    try {
      const data = JSON.parse(await file.text())
      if (!Array.isArray(data.elements)) throw new Error('bad file')
      const b = await createBoard(data.name || file.name.replace(/\..*$/, ''), data.elements)
      setBoards((l) => [b, ...l])
      setCurrentId(b.id)
      setSidebar(false)
      toast('Board imported')
    } catch {
      toast('That file is not a Scribbly backup')
    }
  }

  const current = boards?.find((b) => b.id === currentId)
  const paper = PAPERS.find((p) => p.id === settings.paper) || PAPERS[0]
  const theme = paper.dark ? 'dark' : 'light'

  if (!boards || !current) {
    return (
      <div className="loading" style={{ background: paper.bg }}>
        <Logo />
      </div>
    )
  }

  const sorted = [...boards].sort((a, b) => b.updatedAt - a.updatedAt)

  return (
    <div className="app" data-theme={theme}>
      <Board
        key={current.id}
        board={current}
        settings={settings}
        setSettings={setSettings}
        tool={tool}
        setTool={setTool}
        style={style}
        setStyle={setStyle}
        locked={locked}
        setLocked={setLocked}
        onRename={onRename}
        onMeta={onMeta}
        onOpenSidebar={() => setSidebar(true)}
        toast={toast}
      />

      <div className={'sidebar-backdrop' + (sidebar ? ' open' : '')} onPointerDown={() => setSidebar(false)} />
      <aside className={'sidebar panel' + (sidebar ? ' open' : '')} aria-hidden={!sidebar}>
        <div className="sidebar-head">
          <Logo />
          <button className="ibtn sm" onClick={() => setSidebar(false)} aria-label="Close"><Icon name="close" size={16} /></button>
        </div>
        <p className="slogan">A space for messy creativity.</p>
        <button className="btn primary block" onClick={newBoard}><Icon name="plus" size={18} /> New board</button>
        <div className="pop-label" style={{ marginTop: 16 }}>Your boards · {boards.length}</div>
        <ul className="board-list">
          {sorted.map((b) => (
            <li key={b.id} className={'board-item' + (b.id === currentId ? ' on' : '')}>
              <button
                className="board-open"
                onClick={() => { setCurrentId(b.id); setSidebar(false) }}
                onDoubleClick={() => setRenaming({ id: b.id, name: b.name })}
              >
                <span className="board-icon"><Icon name={boardIcon(b)} size={20} /></span>
                <span className="board-meta">
                  {renaming?.id === b.id ? (
                    <input
                      autoFocus
                      className="board-rename"
                      value={renaming.name}
                      onClick={(e) => e.stopPropagation()}
                      onChange={(e) => setRenaming({ ...renaming, name: e.target.value })}
                      onBlur={() => { onRename(b.id, renaming.name.trim() || b.name); setRenaming(null) }}
                      onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur(); if (e.key === 'Escape') setRenaming(null) }}
                    />
                  ) : (
                    <span className="board-title">{b.name}</span>
                  )}
                  <span className="muted small">{b.count || 0} items · {timeAgo(b.updatedAt)}</span>
                </span>
              </button>
              <span className="board-actions">
                <button className="ibtn xs" title="Rename" onClick={() => setRenaming({ id: b.id, name: b.name })}><Icon name="edit" size={15} /></button>
                <button className="ibtn xs" title="Duplicate" onClick={() => duplicateBoard(b)}><Icon name="copy" size={15} /></button>
                <button className="ibtn xs danger" title="Delete" onClick={() => deleteBoard(b)}><Icon name="trash" size={15} /></button>
              </span>
            </li>
          ))}
        </ul>
        <div className="sidebar-foot">
          <button className="btn ghost block" onClick={() => importRef.current?.click()}><Icon name="upload" size={17} /> Import backup</button>
          <p className="muted small">Everything is saved in this browser. No account, no sign-in.</p>
        </div>
        <input ref={importRef} type="file" accept=".json,application/json" hidden onChange={(e) => { if (e.target.files[0]) importBoard(e.target.files[0]); e.target.value = '' }} />
      </aside>

      <div className="toasts">
        {toasts.map((t) => (
          <div key={t.id} className="toast panel">{t.msg}</div>
        ))}
      </div>
    </div>
  )
}
