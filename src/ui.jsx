import { useState } from 'react'
import { Icon } from './icons'
import {
  TOOLS, SHAPES, PALETTE, COLOR_KEYS, STICKY, STICKY_KEYS, SIZE_KEYS, FONT_LABEL, FONTS, PAPERS, PATTERNS,
} from './constants'
import { STICKERS, StickerArt } from './stickers'

export const IS_MAC = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform)
export const MOD = IS_MAC ? '⌘' : 'Ctrl'

export function Tip({ label, k, side = 'top', children }) {
  return (
    <span className={`tip-wrap tip-${side}`}>
      {children}
      <span className="tip" role="tooltip">
        {label}
        {k && <kbd>{k}</kbd>}
      </span>
    </span>
  )
}

export function Logo({ small }) {
  const size = small ? 26 : 34
  // 2px on screen, same as .panel's border; inset by half so no part of the stroke is clipped
  const sw = (2 * 64) / size
  return (
    <span className={'logo' + (small ? ' small' : '')}>
      <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
        <rect x={sw / 2} y={sw / 2} width={64 - sw} height={64 - sw} rx={18 - sw / 2} fill="#ffd23f" stroke="currentColor" strokeWidth={sw} />
        <path d="M14 40c6-14 12-18 16-12s-6 14 2 14 10-20 18-18" fill="none" stroke="currentColor" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <span className="logo-word">Scribbly</span>
    </span>
  )
}

/* ---------------- Dock ---------------- */
export function Dock({ settings, tool, onTool, style, setStyle, locked, setLocked, pop, setPop, pendingSticker, onPickSticker }) {
  const visible = TOOLS.filter((t) => t.id === 'select' || settings.dockTools.includes(t.id))
  const side = settings.dock === 'left' ? 'right' : 'top'
  return (
    <div className={`dock panel dock-${settings.dock}`} onPointerDown={(e) => e.stopPropagation()}>
      {visible.map((t, i) => {
        const active =
          tool === t.id || (t.id === 'sticker' && pop === 'sticker') || (t.id === 'shape' && pop === 'shape' && tool === 'shape')
        const icon = t.id === 'shape' ? style.shape : t.id
        const keyLabel = t.id === 'shape' ? 'R' : t.key
        return (
          <Tip key={t.id} label={t.label} k={i < 9 ? `${keyLabel} · ${i + 1}` : keyLabel} side={side}>
            <button
              className={'ibtn tool' + (active ? ' active' : '')}
              aria-label={t.label}
              aria-pressed={active}
              onClick={() => onTool(t.id)}
            >
              {t.id === 'sticker' && pendingSticker && tool === 'sticker' ? (
                <svg width="24" height="24" viewBox="0 0 100 100"><StickerArt id={pendingSticker} /></svg>
              ) : (
                <Icon name={icon} />
              )}
              {(t.id === 'shape' || t.id === 'sticker') && <span className="caret" />}
            </button>
          </Tip>
        )
      })}
      <span className="dock-sep" />
      <Tip label={locked ? 'Tool locked' : 'Lock tool'} k="Q" side={side}>
        <button className={'ibtn tool' + (locked ? ' on' : '')} aria-label="Lock tool" onClick={() => setLocked(!locked)}>
          <Icon name={locked ? 'lock' : 'unlock'} size={19} />
        </button>
      </Tip>

      {pop === 'shape' && (
        <div className="popover panel shape-pop">
          {SHAPES.map((s) => (
            <Tip key={s.id} label={s.label} k={s.key} side={side}>
              <button
                className={'ibtn' + (style.shape === s.id ? ' active' : '')}
                aria-label={s.label}
                onClick={() => {
                  setStyle((st) => ({ ...st, shape: s.id }))
                  setPop(null)
                }}
              >
                <Icon name={s.id} />
              </button>
            </Tip>
          ))}
        </div>
      )}
      {pop === 'sticker' && (
        <StickerPicker recent={settings.recentStickers} current={pendingSticker} onPick={onPickSticker} />
      )}
    </div>
  )
}

function StickerPicker({ recent, current, onPick }) {
  const [tab, setTab] = useState('doodles')
  const list = STICKERS.filter((s) => (tab === 'doodles' ? s.kind === 'svg' : s.kind === 'icon'))
  const recents = recent.filter((id) => STICKERS.some((s) => s.id === id))
  const cell = (s) => (
    <button
      key={s.id}
      className={'sticker-cell' + (current === s.id ? ' active' : '')}
      title={s.label}
      onClick={() => onPick(s.id)}
    >
      <svg viewBox="0 0 100 100" width="40" height="40"><StickerArt id={s.id} /></svg>
    </button>
  )
  return (
    <div className="popover panel sticker-pop">
      <div className="pop-head">
        <div className="chips">
          <button className={'chip' + (tab === 'doodles' ? ' on' : '')} onClick={() => setTab('doodles')}>Doodles</button>
          <button className={'chip' + (tab === 'icons' ? ' on' : '')} onClick={() => setTab('icons')}>Icons</button>
        </div>
        <span className="muted small">Pick one, then click to stamp</span>
      </div>
      {recents.length > 0 && (
        <>
          <div className="pop-label">Recent</div>
          <div className="sticker-grid recent">{recents.map((id) => cell(STICKERS.find((s) => s.id === id)))}</div>
        </>
      )}
      <div className="sticker-grid">{list.map(cell)}</div>
    </div>
  )
}

/* ---------------- Style panel ---------------- */
export function StylePanel({ ctx, values, theme, onChange, actions, dock }) {
  const C = PALETTE[theme]
  return (
    <div className={`style-panel panel side-${dock === 'left' ? 'right' : 'left'}`} onPointerDown={(e) => e.stopPropagation()}>
      {ctx.color && (
        <div className="sp-section">
          <div className="sp-label">Color</div>
          <div className="swatches">
            {COLOR_KEYS.map((k) => (
              <button
                key={k}
                className={'swatch' + (values.color === k ? ' on' : '')}
                style={{ background: C[k] }}
                aria-label={k}
                title={k}
                onClick={() => onChange('color', k)}
              />
            ))}
          </div>
        </div>
      )}
      {ctx.sticky && (
        <div className="sp-section">
          <div className="sp-label">Note color</div>
          <div className="swatches">
            {STICKY_KEYS.map((k) => (
              <button
                key={k}
                className={'swatch sq' + (values.sticky === k ? ' on' : '')}
                style={{ background: STICKY[k] }}
                aria-label={k}
                title={k}
                onClick={() => onChange('sticky', k)}
              />
            ))}
          </div>
        </div>
      )}
      {ctx.size && (
        <div className="sp-section">
          <div className="sp-label">Size</div>
          <div className="seg">
            {SIZE_KEYS.map((k) => (
              <button key={k} className={values.size === k ? 'on' : ''} onClick={() => onChange('size', k)}>
                {k.toUpperCase()}
              </button>
            ))}
          </div>
        </div>
      )}
      {ctx.fill && (
        <div className="sp-section">
          <div className="sp-label">Fill</div>
          <div className="seg icons">
            {[['none', 'fillNone', 'No fill'], ['semi', 'fillSemi', 'Tint'], ['solid', 'fillSolid', 'Solid']].map(([k, ic, lbl]) => (
              <button key={k} className={values.fill === k ? 'on' : ''} onClick={() => onChange('fill', k)} title={lbl} aria-label={lbl}>
                <Icon name={ic} size={18} />
              </button>
            ))}
          </div>
        </div>
      )}
      {ctx.font && (
        <div className="sp-section">
          <div className="sp-label">Font</div>
          <div className="seg">
            {Object.keys(FONT_LABEL).map((k) => (
              <button key={k} className={values.font === k ? 'on' : ''} style={{ fontFamily: FONTS[k], fontSize: k === 'hand' ? 19 : 13 }} onClick={() => onChange('font', k)}>
                {FONT_LABEL[k]}
              </button>
            ))}
          </div>
        </div>
      )}
      {actions && (
        <div className="sp-section">
          <div className="sp-label">Arrange</div>
          <div className="sp-actions">
            <Tip label="Bring to front" k="]" side="top"><button className="ibtn sm" onClick={actions.front} aria-label="Bring to front"><Icon name="front" size={18} /></button></Tip>
            <Tip label="Send to back" k="[" side="top"><button className="ibtn sm" onClick={actions.back} aria-label="Send to back"><Icon name="back" size={18} /></button></Tip>
            <Tip label="Duplicate" k={`${MOD}+D`} side="top"><button className="ibtn sm" onClick={actions.duplicate} aria-label="Duplicate"><Icon name="copy" size={18} /></button></Tip>
            <Tip label="Delete" k="Del" side="top"><button className="ibtn sm danger" onClick={actions.remove} aria-label="Delete"><Icon name="trash" size={18} /></button></Tip>
          </div>
        </div>
      )}
    </div>
  )
}

/* ---------------- Zoom ---------------- */
export function ZoomBar({ zoom, onIn, onOut, onReset, onFit }) {
  return (
    <div className="zoombar panel" onPointerDown={(e) => e.stopPropagation()}>
      <Tip label="Zoom out" k="−"><button className="ibtn sm" onClick={onOut} aria-label="Zoom out"><Icon name="minus" size={18} /></button></Tip>
      <Tip label="Reset to 100%" k="⇧0"><button className="zoom-pct" onClick={onReset}>{Math.round(zoom * 100)}%</button></Tip>
      <Tip label="Zoom in" k="+"><button className="ibtn sm" onClick={onIn} aria-label="Zoom in"><Icon name="plus" size={18} /></button></Tip>
      <Tip label="Zoom to fit" k="⇧1"><button className="ibtn sm" onClick={onFit} aria-label="Zoom to fit"><Icon name="fit" size={18} /></button></Tip>
    </div>
  )
}

/* ---------------- Settings ---------------- */
export function SettingsPanel({ settings, setSettings, onClose }) {
  const set = (patch) => setSettings((s) => ({ ...s, ...patch }))
  const toggleTool = (id) =>
    set({
      dockTools: settings.dockTools.includes(id) ? settings.dockTools.filter((t) => t !== id) : TOOLS.map((t) => t.id).filter((t) => t === id || settings.dockTools.includes(t)),
    })
  return (
    <div className="popover panel settings-pop" onPointerDown={(e) => e.stopPropagation()}>
      <div className="pop-head">
        <strong>Workspace</strong>
        <button className="ibtn sm" onClick={onClose} aria-label="Close"><Icon name="close" size={16} /></button>
      </div>
      <div className="pop-label">Paper</div>
      <div className="paper-row">
        {PAPERS.map((p) => (
          <button
            key={p.id}
            className={'paper' + (settings.paper === p.id ? ' on' : '')}
            style={{ background: p.bg, backgroundImage: `radial-gradient(${p.dot} 1.2px, transparent 1.4px)`, backgroundSize: '8px 8px' }}
            title={p.name}
            aria-label={p.name}
            onClick={() => set({ paper: p.id })}
          />
        ))}
      </div>
      <div className="pop-label">Pattern</div>
      <div className="chips">
        {PATTERNS.map((p) => (
          <button key={p.id} className={'chip' + (settings.pattern === p.id ? ' on' : '')} onClick={() => set({ pattern: p.id })}>{p.name}</button>
        ))}
      </div>
      <div className="pop-label">Toolbar position</div>
      <div className="chips">
        {['bottom', 'left'].map((d) => (
          <button key={d} className={'chip' + (settings.dock === d ? ' on' : '')} onClick={() => set({ dock: d })}>{d === 'bottom' ? 'Bottom' : 'Left'}</button>
        ))}
      </div>
      <div className="pop-label">Toolbar tools <span className="muted">— keep your favorites handy</span></div>
      <div className="chips wrap">
        {TOOLS.filter((t) => t.id !== 'select').map((t) => (
          <button key={t.id} className={'chip tool-chip' + (settings.dockTools.includes(t.id) ? ' on' : '')} onClick={() => toggleTool(t.id)}>
            <Icon name={t.id} size={15} /> {t.label}
          </button>
        ))}
      </div>
      <p className="muted small" style={{ marginTop: 10 }}>Number keys 1–9 jump to toolbar slots. Hidden tools still work with their letter shortcut.</p>
    </div>
  )
}

/* ---------------- Export ---------------- */
export function ExportMenu({ onExport, onClose }) {
  return (
    <div className="popover panel menu-pop" onPointerDown={(e) => e.stopPropagation()}>
      <button className="menu-item" onClick={() => { onExport('png'); onClose() }}><Icon name="image" size={18} /> Export as PNG</button>
      <button className="menu-item" onClick={() => { onExport('svg'); onClose() }}><Icon name="shape" size={18} /> Export as SVG</button>
      <button className="menu-item" onClick={() => { onExport('json'); onClose() }}><Icon name="download" size={18} /> Save backup (.json)</button>
    </div>
  )
}

/* ---------------- Shortcuts modal ---------------- */
const SHORTCUT_GROUPS = [
  ['Tools', [['V', 'Select'], ['H / Space', 'Hand (pan)'], ['P', 'Pen'], ['M', 'Highlighter'], ['E', 'Eraser'], ['R', 'Rectangle'], ['O', 'Ellipse'], ['L', 'Line'], ['A', 'Arrow'], ['T', 'Text'], ['S', 'Sticky note'], ['I', 'Upload image'], ['K', 'Stickers'], ['Q', 'Lock tool'], ['1–9', 'Toolbar slot']]],
  ['Edit', [[`${MOD} Z`, 'Undo'], [`${MOD} ⇧ Z`, 'Redo'], [`${MOD} C / X / V`, 'Copy / cut / paste'], [`${MOD} D`, 'Duplicate'], [`${MOD} A`, 'Select all'], ['Del', 'Delete'], ['[  ]', 'Send back / bring front'], ['Arrows', 'Nudge (⇧ = 10px)'], ['Alt + drag', 'Duplicate while dragging'], ['Double-click', 'Edit text / add text'], ['Esc', 'Deselect / finish']]],
  ['View', [['Scroll', 'Pan'], [`${MOD} + scroll`, 'Zoom'], ['+ / −', 'Zoom in / out'], ['⇧ 1', 'Zoom to fit'], ['⇧ 0', 'Zoom to 100%'], ['?', 'This cheat sheet']]],
]

export function ShortcutsModal({ onClose }) {
  return (
    <div className="modal-backdrop" onPointerDown={onClose}>
      <div className="modal panel" onPointerDown={(e) => e.stopPropagation()}>
        <div className="pop-head">
          <h2>Keyboard shortcuts</h2>
          <button className="ibtn sm" onClick={onClose} aria-label="Close"><Icon name="close" size={16} /></button>
        </div>
        <div className="shortcut-cols">
          {SHORTCUT_GROUPS.map(([title, items]) => (
            <div key={title}>
              <h3>{title}</h3>
              {items.map(([k, d]) => (
                <div className="sc-row" key={d}>
                  <span>{d}</span>
                  <kbd>{k}</kbd>
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

/* ---------------- Empty state ---------------- */
export function EmptyHint() {
  return (
    <div className="empty-hint">
      <svg width="120" height="110" viewBox="0 0 120 110" aria-hidden="true">
        <path d="M24 62c-6-26 14-46 38-46s40 18 36 42c-3 22-20 34-40 34S28 82 24 62z" fill="#ffd23f" stroke="currentColor" strokeWidth="4" strokeLinejoin="round" />
        <circle cx="48" cy="52" r="5" fill="currentColor" />
        <circle cx="74" cy="52" r="5" fill="currentColor" />
        <path d="M50 68q11 9 22 0" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
        <path d="M96 30l14-12M100 44l16-2M90 18l4-14" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
        <path d="M8 96c10-8 18 6 28-2s16 6 26-2" fill="none" stroke="#ff6fa8" strokeWidth="4" strokeLinecap="round" />
      </svg>
      <h2>Your board is wide open.</h2>
      <p>Press <kbd>P</kbd> to scribble, <kbd>S</kbd> for a sticky, <kbd>T</kbd> to type — or paste an image.</p>
    </div>
  )
}
