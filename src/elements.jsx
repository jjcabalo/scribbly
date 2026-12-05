import { memo, useLayoutEffect, useRef } from 'react'
import { PALETTE, STICKY, FONTS, FONT_WEIGHT } from './constants'
import { strokePath, shapePath, isLinear, shapeWidth } from './geometry'
import { StickerArt } from './stickers'

const fontCss = (font, size) => `${FONT_WEIGHT[font] || 500} ${size}px/1.25 ${FONTS[font] || FONTS.hand}`

export function TextEditor({ value, onChange, onDone, style, className = '', autoGrow, wrap = 'soft' }) {
  const ref = useRef(null)
  useLayoutEffect(() => {
    const t = ref.current
    t.focus({ preventScroll: true })
    const n = t.value.length
    t.setSelectionRange(n, n)
  }, [])
  useLayoutEffect(() => {
    if (!autoGrow) return
    const t = ref.current
    t.style.height = 'auto'
    t.style.height = t.scrollHeight + 'px'
  }, [value, autoGrow])
  return (
    <textarea
      ref={ref}
      className={'sb-editor ' + className}
      value={value}
      wrap={wrap}
      spellCheck={false}
      style={style}
      placeholder=""
      onChange={(e) => onChange(e.target.value, e.target)}
      onBlur={onDone}
      onPointerDown={(e) => e.stopPropagation()}
      onKeyDown={(e) => {
        e.stopPropagation()
        if (e.key === 'Escape' || (e.key === 'Enter' && (e.metaKey || e.ctrlKey))) {
          e.preventDefault()
          onDone()
        }
      }}
    />
  )
}

function Arrowhead({ x1, y1, x2, y2, sw, color }) {
  const a = Math.atan2(y2 - y1, x2 - x1)
  const len = Math.max(14, sw * 3.6)
  const p1 = [x2 - len * Math.cos(a - 0.45), y2 - len * Math.sin(a - 0.45)]
  const p2 = [x2 - len * Math.cos(a + 0.45), y2 - len * Math.sin(a + 0.45)]
  return <path d={`M${p1[0]} ${p1[1]} L${x2} ${y2} L${p2[0]} ${p2[1]}`} fill="none" stroke={color} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round" />
}

function ShapeView({ el, C, theme, editing, editor }) {
  const sw = shapeWidth(el)
  const col = C[el.color] || C.ink
  const common = {
    stroke: col, strokeWidth: sw, strokeLinejoin: 'round', strokeLinecap: 'round',
    fill: el.fill === 'none' ? (theme === 'dark' ? 'rgba(0,0,0,0.001)' : 'rgba(255,255,255,0.001)') : col,
    fillOpacity: el.fill === 'semi' ? 0.22 : 1,
  }
  if (isLinear(el)) {
    const x2 = el.x + el.w, y2 = el.y + el.h
    return (
      <g>
        <line x1={el.x} y1={el.y} x2={x2} y2={y2} stroke={col} strokeWidth={sw} strokeLinecap="round" />
        {el.shape === 'arrow' && Math.hypot(el.w, el.h) > 4 && <Arrowhead x1={el.x} y1={el.y} x2={x2} y2={y2} sw={sw} color={col} />}
      </g>
    )
  }
  let body
  if (el.shape === 'rect') body = <rect x={el.x} y={el.y} width={el.w} height={el.h} rx={Math.min(14, el.w / 4, el.h / 4)} {...common} />
  else if (el.shape === 'ellipse') body = <ellipse cx={el.x + el.w / 2} cy={el.y + el.h / 2} rx={el.w / 2} ry={el.h / 2} {...common} />
  else body = <path d={shapePath(el.shape, el.w, el.h)} transform={`translate(${el.x} ${el.y})`} {...common} />

  const lh = el.shape === 'speech' ? el.h * 0.8 : el.h
  const ty = el.shape === 'triangle' ? el.y + el.h * 0.3 : el.y
  const th = el.shape === 'triangle' ? el.h * 0.7 : lh
  const solidLight = el.fill === 'solid' && ['yellow', 'white', 'sky', 'teal'].includes(el.color)
  const textColor = el.fill === 'solid' ? (solidLight ? '#1f2140' : theme === 'dark' ? '#1d1e2c' : '#ffffff') : col
  const fs = el.fontSize || 22
  const tstyle = { font: fontCss(el.font, fs), color: textColor }
  return (
    <g>
      {body}
      {(el.text || editing) && (
        <foreignObject x={el.x} y={ty} width={Math.max(el.w, 1)} height={Math.max(th, 1)}>
          <div className="shape-label" style={tstyle}>
            {editing ? (
              <TextEditor
                value={el.text || ''}
                autoGrow
                style={{ ...tstyle, textAlign: 'center', width: '100%' }}
                onChange={(v) => editor.change(el.id, v)}
                onDone={editor.done}
              />
            ) : (
              <span>{el.text}</span>
            )}
          </div>
        </foreignObject>
      )}
    </g>
  )
}

function TextView({ el, C, editing, editor }) {
  const style = { font: fontCss(el.font, el.fontSize), color: C[el.color] || C.ink }
  if (editing) {
    return (
      <foreignObject x={el.x} y={el.y} width={el.w + el.fontSize * 2} height={el.h + 4}>
        <TextEditor
          value={el.text}
          wrap="off"
          className="text-editor"
          style={{ ...style, width: el.w + el.fontSize, height: el.h }}
          onChange={(v) => editor.change(el.id, v)}
          onDone={editor.done}
        />
      </foreignObject>
    )
  }
  return (
    <foreignObject x={el.x} y={el.y} width={el.w + 2} height={el.h + 2}>
      <div className="text-el" style={style}>{el.text}</div>
    </foreignObject>
  )
}

function StickyView({ el, editing, editor }) {
  const style = { font: fontCss(el.font, el.fontSize || 24) }
  const tw = Math.min(el.w * 0.36, 90)
  return (
    <g>
      <rect x={el.x} y={el.y} width={el.w} height={el.h} rx={6} fill={STICKY[el.bg] || STICKY.yellow} className="sticky-paper" />
      <path
        d={`M${el.x} ${el.y + el.h - 26} L${el.x} ${el.y + el.h} L${el.x + 26} ${el.y + el.h}`}
        fill="none" stroke="rgba(0,0,0,.06)" strokeWidth="2"
      />
      <rect
        x={el.x + el.w / 2 - tw / 2} y={el.y - 11} width={tw} height={22} rx={2}
        fill="rgba(255,255,255,.6)" stroke="rgba(0,0,0,.06)"
        transform={`rotate(-3 ${el.x + el.w / 2} ${el.y})`}
      />
      <foreignObject x={el.x} y={el.y} width={el.w} height={el.h}>
        {editing ? (
          <TextEditor
            value={el.text}
            className="sticky-text"
            style={style}
            onChange={(v, ta) => editor.change(el.id, v, ta)}
            onDone={editor.done}
          />
        ) : (
          <div className="sticky-text" style={style}>{el.text}</div>
        )}
      </foreignObject>
    </g>
  )
}

function StickerView({ el }) {
  const t = `translate(${el.x + el.w / 2} ${el.y + el.h / 2}) rotate(${el.rot || 0}) translate(${-el.w / 2} ${-el.h / 2}) scale(${el.w / 100} ${el.h / 100})`
  return (
    <g transform={t} className="sticker-el">
      <StickerArt id={el.sticker} />
    </g>
  )
}

export const ElementView = memo(function ElementView({ el, theme, editing, faded, fresh, editor }) {
  const C = PALETTE[theme]
  let node = null
  switch (el.type) {
    case 'stroke': {
      const hl = el.kind === 'highlighter'
      node = (
        <path
          d={strokePath(el)}
          fill={C[el.color] || C.ink}
          opacity={hl ? 0.42 : 1}
          style={hl && theme === 'light' ? { mixBlendMode: 'multiply' } : undefined}
        />
      )
      break
    }
    case 'shape':
      node = <ShapeView el={el} C={C} theme={theme} editing={editing} editor={editor} />
      break
    case 'text':
      node = <TextView el={el} C={C} editing={editing} editor={editor} />
      break
    case 'sticky':
      node = <StickyView el={el} editing={editing} editor={editor} />
      break
    case 'image':
      node = <image href={el.src} x={el.x} y={el.y} width={el.w} height={el.h} preserveAspectRatio="none" />
      break
    case 'sticker':
      node = <StickerView el={el} />
      break
  }
  // stickers apply their own rotation; every other box element rotates around its center here
  if (el.rot && el.type !== 'sticker' && el.type !== 'stroke' && !isLinear(el)) {
    node = <g transform={`rotate(${el.rot} ${el.x + el.w / 2} ${el.y + el.h / 2})`}>{node}</g>
  }
  return (
    <g className={fresh ? 'pop' : undefined} opacity={faded ? 0.25 : undefined}>
      {node}
    </g>
  )
})
