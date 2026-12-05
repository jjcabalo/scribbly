export const PALETTE = {
  light: {
    ink: '#1f2140', blue: '#2b4de0', violet: '#7a4cf0', pink: '#f0569b', red: '#e8453c', orange: '#f5862a',
    yellow: '#f4c21b', green: '#1fa463', teal: '#11a8a8', sky: '#3fa9f5', brown: '#9b6b43', gray: '#9096a3', white: '#ffffff',
  },
  dark: {
    ink: '#f3efe4', blue: '#7590ff', violet: '#ab8dff', pink: '#ff7ab6', red: '#ff6b61', orange: '#ffa24d',
    yellow: '#ffd84d', green: '#4fd18b', teal: '#3fd0d0', sky: '#72c3ff', brown: '#c79466', gray: '#a3a9b6', white: '#1d1e2c',
  },
}
export const COLOR_KEYS = Object.keys(PALETTE.light)

export const STICKY = {
  yellow: '#ffe680', pink: '#ffc2db', blue: '#bfe1ff', green: '#c3efc0', orange: '#ffd2a3', violet: '#dccafe', white: '#fbfaf5',
}
export const STICKY_KEYS = Object.keys(STICKY)

export const SIZE_KEYS = ['s', 'm', 'l', 'xl']
export const SIZES = {
  pen: { s: 3, m: 6, l: 11, xl: 20 },
  highlighter: { s: 14, m: 22, l: 32, xl: 46 },
  shape: { s: 2, m: 3.5, l: 6, xl: 10 },
  text: { s: 20, m: 30, l: 46, xl: 72 },
}

export const FONTS = {
  hand: "'Caveat', 'Comic Sans MS', cursive",
  sans: "'Baloo 2', system-ui, sans-serif",
  mono: "'JetBrains Mono', ui-monospace, monospace",
}
export const FONT_WEIGHT = { hand: 600, sans: 500, mono: 500 }
export const FONT_LABEL = { hand: 'Hand', sans: 'Sans', mono: 'Mono' }

export const PAPERS = [
  { id: 'cream', name: 'Cream', bg: '#f7f2e4', dot: '#d8cdb2', dark: false },
  { id: 'white', name: 'White', bg: '#ffffff', dot: '#d9dbe3', dark: false },
  { id: 'sky', name: 'Sky', bg: '#eef4ff', dot: '#c5d4f3', dark: false },
  { id: 'mint', name: 'Mint', bg: '#eefaf1', dot: '#c2e4cc', dark: false },
  { id: 'blush', name: 'Blush', bg: '#fff1f3', dot: '#f0c9d2', dark: false },
  { id: 'midnight', name: 'Midnight', bg: '#181a26', dot: '#33364d', dark: true },
  { id: 'chalk', name: 'Chalkboard', bg: '#1f2e28', dot: '#3a5247', dark: true },
]
export const PATTERNS = [
  { id: 'dots', name: 'Dots' },
  { id: 'grid', name: 'Grid' },
  { id: 'lines', name: 'Lines' },
  { id: 'none', name: 'Blank' },
]

export const SHAPES = [
  { id: 'rect', label: 'Rectangle', key: 'R' },
  { id: 'ellipse', label: 'Ellipse', key: 'O' },
  { id: 'diamond', label: 'Diamond' },
  { id: 'triangle', label: 'Triangle' },
  { id: 'star', label: 'Star' },
  { id: 'heart', label: 'Heart' },
  { id: 'speech', label: 'Speech bubble' },
  { id: 'line', label: 'Line', key: 'L' },
]

export const TOOLS = [
  { id: 'select', label: 'Select', key: 'V', hint: 'Click, drag, resize' },
  { id: 'hand', label: 'Hand', key: 'H', hint: 'Or hold Space' },
  { id: 'pen', label: 'Pen', key: 'P' },
  { id: 'highlighter', label: 'Highlighter', key: 'M' },
  { id: 'eraser', label: 'Eraser', key: 'E' },
  { id: 'shape', label: 'Shapes', key: 'R' },
  { id: 'arrow', label: 'Arrow', key: 'A' },
  { id: 'text', label: 'Text', key: 'T' },
  { id: 'sticky', label: 'Sticky note', key: 'S' },
  { id: 'image', label: 'Image', key: 'I', hint: 'Or paste / drop' },
  { id: 'sticker', label: 'Stickers', key: 'K' },
]

export const DEFAULT_SETTINGS = {
  paper: 'cream',
  pattern: 'dots',
  dock: 'bottom',
  dockTools: TOOLS.map((t) => t.id),
  recentStickers: [],
}

export const DEFAULT_STYLE = {
  color: 'ink', size: 'm', fill: 'none', font: 'hand', sticky: 'yellow', shape: 'rect',
}

export const BOARD_ICONS = ['bulb', 'rocket', 'palette', 'target', 'flag', 'puzzle', 'book', 'music', 'leaf', 'coffee', 'sparkle', 'compass', 'cloud', 'flame', 'gift', 'star', 'heart', 'bolt']
