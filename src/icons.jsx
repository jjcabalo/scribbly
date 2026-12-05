const base = { width: 22, height: 22, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round' }

const paths = {
  select: <path d="M5 3l14 7.5-6.2 1.6L10 18.5z" fill="currentColor" fillOpacity=".15" />,
  hand: <path d="M8 13V5.5a1.5 1.5 0 013 0V11m0-6.5a1.5 1.5 0 013 0V11m0-5a1.5 1.5 0 013 0v7c0 4-2.5 7-6.5 7-3 0-4.5-1.5-6-4l-2-3.5a1.5 1.5 0 012.5-1.6L8 13" />,
  pen: <><path d="M15.5 4.5l4 4L9 19l-5 1 1-5z" /><path d="M13.5 6.5l4 4" /></>,
  highlighter: <><path d="M9 15l-3 3h5l1-1" /><path d="M9 15l7.5-10.5a2 2 0 012.8-.4l.6.4a2 2 0 01.4 2.8L13 17z" /><path d="M3 21h18" opacity=".5" /></>,
  eraser: <><path d="M8.5 20H20" /><path d="M5.3 14.3l9-9a2 2 0 012.8 0l2.6 2.6a2 2 0 010 2.8L11 19.4a2 2 0 01-2.8 0l-2.9-2.9a1.5 1.5 0 010-2.2z" /><path d="M9 10.5l5.5 5.5" /></>,
  shape: <><rect x="3" y="11" width="9" height="9" rx="2" /><circle cx="16.5" cy="7.5" r="4.5" /></>,
  rect: <rect x="3.5" y="5.5" width="17" height="13" rx="2.5" />,
  ellipse: <ellipse cx="12" cy="12" rx="9" ry="7" />,
  diamond: <path d="M12 3l9 9-9 9-9-9z" />,
  triangle: <path d="M12 4l9 16H3z" />,
  star: <path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z" />,
  heart: <path d="M12 20s-8-4.6-8-10.2A4.3 4.3 0 0112 7a4.3 4.3 0 018 2.8C20 15.4 12 20 12 20z" />,
  speech: <path d="M5 4h14a2 2 0 012 2v9a2 2 0 01-2 2h-8l-4.5 3.5V17H5a2 2 0 01-2-2V6a2 2 0 012-2z" />,
  line: <path d="M5 19L19 5" />,
  arrow: <><path d="M5 19L19 5" /><path d="M10 5h9v9" /></>,
  text: <><path d="M5 6V4.5h14V6" /><path d="M12 4.5v15" /><path d="M9 19.5h6" /></>,
  sticky: <><path d="M5 4h14a1 1 0 011 1v9.5L14.5 20H5a1 1 0 01-1-1V5a1 1 0 011-1z" /><path d="M20 14.5h-4.5a1 1 0 00-1 1V20" /></>,
  image: <><rect x="3" y="4" width="18" height="16" rx="3" /><circle cx="9" cy="10" r="1.8" /><path d="M21 16l-5-5-9 9" /></>,
  sticker: <><path d="M12 3a9 9 0 109 9 4 4 0 01-4.5-4.5A4 4 0 0112 3z" /><path d="M8.5 14.5s1.2 2 3.5 2 3.5-2 3.5-2" /><path d="M9 10h.01M14 10h.01" strokeWidth="2.6" /></>,
  lock: <><rect x="5" y="11" width="14" height="10" rx="2.5" /><path d="M8 11V8a4 4 0 018 0v3" /></>,
  unlock: <><rect x="5" y="11" width="14" height="10" rx="2.5" /><path d="M8 11V8a4 4 0 017.6-1.7" /></>,
  undo: <><path d="M9 14L4 9l5-5" /><path d="M4 9h10.5a5.5 5.5 0 010 11H11" /></>,
  redo: <><path d="M15 14l5-5-5-5" /><path d="M20 9H9.5a5.5 5.5 0 000 11H13" /></>,
  download: <><path d="M12 4v11" /><path d="M7 10l5 5 5-5" /><path d="M5 20h14" /></>,
  gear: <><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.7 1.7 0 00.3 1.8l.1.1a2 2 0 11-2.8 2.8l-.1-.1a1.7 1.7 0 00-1.8-.3 1.7 1.7 0 00-1 1.5V21a2 2 0 11-4 0v-.1a1.7 1.7 0 00-1.1-1.5 1.7 1.7 0 00-1.8.3l-.1.1a2 2 0 11-2.8-2.8l.1-.1a1.7 1.7 0 00.3-1.8 1.7 1.7 0 00-1.5-1H3a2 2 0 110-4h.1a1.7 1.7 0 001.5-1.1 1.7 1.7 0 00-.3-1.8l-.1-.1a2 2 0 112.8-2.8l.1.1a1.7 1.7 0 001.8.3H9a1.7 1.7 0 001-1.5V3a2 2 0 114 0v.1a1.7 1.7 0 001 1.5 1.7 1.7 0 001.8-.3l.1-.1a2 2 0 112.8 2.8l-.1.1a1.7 1.7 0 00-.3 1.8V9a1.7 1.7 0 001.5 1H21a2 2 0 110 4h-.1a1.7 1.7 0 00-1.5 1z" /></>,
  help: <><circle cx="12" cy="12" r="9" /><path d="M9.5 9.5a2.5 2.5 0 015 .5c0 1.7-2.5 2-2.5 3.5" /><path d="M12 17h.01" strokeWidth="2.6" /></>,
  menu: <><path d="M4 7h16" /><path d="M4 12h16" /><path d="M4 17h10" /></>,
  plus: <><path d="M12 5v14" /><path d="M5 12h14" /></>,
  minus: <path d="M5 12h14" />,
  trash: <><path d="M4 7h16" /><path d="M10 11v6M14 11v6" /><path d="M6 7l1 12a2 2 0 002 2h6a2 2 0 002-2l1-12" /><path d="M9 7V4h6v3" /></>,
  copy: <><rect x="8" y="8" width="12" height="12" rx="2.5" /><path d="M16 8V6a2 2 0 00-2-2H6a2 2 0 00-2 2v8a2 2 0 002 2h2" /></>,
  front: <><rect x="8" y="8" width="12" height="12" rx="2" fill="currentColor" fillOpacity=".25" /><path d="M4 16V5a1 1 0 011-1h11" /></>,
  back: <><rect x="4" y="4" width="12" height="12" rx="2" fill="currentColor" fillOpacity=".25" /><path d="M20 8v11a1 1 0 01-1 1H8" /></>,
  fit: <><path d="M4 9V5a1 1 0 011-1h4M15 4h4a1 1 0 011 1v4M20 15v4a1 1 0 01-1 1h-4M9 20H5a1 1 0 01-1-1v-4" /></>,
  close: <><path d="M6 6l12 12" /><path d="M18 6L6 18" /></>,
  edit: <><path d="M4 20h4L19 9l-4-4L4 16z" /><path d="M13.5 6.5l4 4" /></>,
  upload: <><path d="M12 16V5" /><path d="M7 10l5-5 5 5" /><path d="M5 20h14" /></>,
  fillNone: <rect x="4" y="4" width="16" height="16" rx="3" />,
  fillSemi: <><rect x="4" y="4" width="16" height="16" rx="3" fill="currentColor" fillOpacity=".3" /></>,
  fillSolid: <rect x="4" y="4" width="16" height="16" rx="3" fill="currentColor" />,
  keyboard: <><rect x="2.5" y="6" width="19" height="12" rx="2.5" /><path d="M6 10h.01M10 10h.01M14 10h.01M18 10h.01M8 14h8" /></>,

  rotate: <><path d="M20 12a8 8 0 11-2.4-5.7" /><path d="M20 4v5h-5" /></>,
  more: <><circle cx="5.5" cy="12" r="1.4" fill="currentColor" /><circle cx="12" cy="12" r="1.4" fill="currentColor" /><circle cx="18.5" cy="12" r="1.4" fill="currentColor" /></>,
  search: <><circle cx="11" cy="11" r="6.5" /><path d="M16 16l4.5 4.5" /></>,
  save: <><path d="M5 4h11l3 3v12a1 1 0 01-1 1H6a1 1 0 01-1-1V5a1 1 0 011-1z" /><path d="M8 4v5h7V4" /><rect x="8" y="13" width="8" height="5" rx="1" /></>,

  /* board + sticker glyphs */
  bulb: <><path d="M9 18h6" /><path d="M10 21h4" /><path d="M12 3a6 6 0 00-3.5 10.9c.6.5 1 1.2 1 2V16h5v-.1c0-.8.4-1.5 1-2A6 6 0 0012 3z" /></>,
  rocket: <><path d="M5 15c-1.5 1.3-2 5-2 5s3.7-.5 5-2c.7-.8.7-2.1-.1-2.9a2.2 2.2 0 00-2.9-.1z" /><path d="M12 15l-3-3a22 22 0 012-3.9A12.9 12.9 0 0122 2c0 2.7-.8 7.5-6 11a22.4 22.4 0 01-4 2z" /><path d="M9 12H4s.6-3 2-4c1.6-1.1 5 0 5 0" /><path d="M12 15v5s3-.6 4-2c1.1-1.6 0-5 0-5" /></>,
  palette: <><path d="M12 3a9 9 0 000 18c1.1 0 1.7-.8 1.7-1.7 0-.4-.2-.8-.4-1.1-.3-.3-.4-.7-.4-1.1 0-.9.8-1.7 1.7-1.7h2a5 5 0 005-5C21.5 6.5 17.2 3 12 3z" /><circle cx="7.5" cy="11" r="1.2" fill="currentColor" /><circle cx="10.5" cy="7" r="1.2" fill="currentColor" /><circle cx="15.5" cy="7.5" r="1.2" fill="currentColor" /></>,
  target: <><circle cx="12" cy="12" r="9" /><circle cx="12" cy="12" r="5" /><circle cx="12" cy="12" r="1.3" fill="currentColor" /></>,
  flag: <><path d="M5 21V4" /><path d="M5 4h12l-2.5 4L17 12H5" /></>,
  puzzle: <path d="M4 8h3.5a2 2 0 114 0H15v3.5a2 2 0 110 4V19H4v-3.5a2 2 0 100-4z" />,
  book: <><path d="M4 5a2 2 0 012-2h13v16H6a2 2 0 00-2 2z" /><path d="M4 21V5" /><path d="M8.5 7.5h6" /></>,
  music: <><path d="M9 18V5l11-2v13" /><circle cx="6.5" cy="18" r="2.5" /><circle cx="17.5" cy="16" r="2.5" /></>,
  leaf: <><path d="M5 19c0-9 6-14 15-14 0 9-5 15-14 15" /><path d="M5 19c3-4 6-7 10-9" /></>,
  coffee: <><path d="M4 8h13v6a5 5 0 01-5 5H9a5 5 0 01-5-5z" /><path d="M17 10h1.5a2.5 2.5 0 010 5H17" /><path d="M8 2.5V5M12 2.5V5" /></>,
  sparkle: <><path d="M11 3c.8 4.6 2.4 6.2 7 7-4.6.8-6.2 2.4-7 7-.8-4.6-2.4-6.2-7-7 4.6-.8 6.2-2.4 7-7z" /><path d="M19 15.5c.3 1.6.9 2.2 2.5 2.5-1.6.3-2.2.9-2.5 2.5-.3-1.6-.9-2.2-2.5-2.5 1.6-.3 2.2-.9 2.5-2.5z" /></>,
  compass: <><circle cx="12" cy="12" r="9" /><path d="M15.5 8.5l-2 5-5 2 2-5z" /></>,
  cloud: <path d="M7 18a4 4 0 01-.6-8 5.5 5.5 0 0110.6-1.2A4.5 4.5 0 0117.5 18z" />,
  flame: <path d="M12 3c1 3 5 5 5 10a5 5 0 01-10 0c0-2 1-3.5 2-4.5.3 1.5 1 2.5 2 2.5-.5-3 0-5.5 1-8z" />,
  gift: <><rect x="3.5" y="8" width="17" height="4" rx="1" /><path d="M5 12v8h14v-8" /><path d="M12 8v12" /><path d="M12 8c-1.5-3-5-3.5-5-1.5S10 8 12 8zM12 8c1.5-3 5-3.5 5-1.5S14 8 12 8z" /></>,
  pin: <><path d="M12 22s7-6.5 7-12a7 7 0 00-14 0c0 5.5 7 12 7 12z" /><circle cx="12" cy="10" r="2.5" /></>,
  chat: <path d="M21 11.5a8.4 8.4 0 01-9 8.3 9 9 0 01-3.8-.8L3 20.5l1.5-4.6A8 8 0 013 11.5 8.4 8.4 0 0112 3.2a8.4 8.4 0 019 8.3z" />,
  trophy: <><path d="M7 4h10v5a5 5 0 01-10 0z" /><path d="M7 6H4.5a2.5 2.5 0 002.7 3.5M17 6h2.5a2.5 2.5 0 01-2.7 3.5" /><path d="M12 14v3.5" /><rect x="8.5" y="17.5" width="7" height="3" rx="1" /></>,
  thumbUp: <><path d="M7 10v11H4V10z" /><path d="M7 10l4-7c1.7 0 2.7 1.2 2.4 2.8L12.8 9H19a2 2 0 012 2.3l-1.3 7.6A2.5 2.5 0 0117.2 21H7" /></>,
  thumbDown: <g transform="matrix(1 0 0 -1 0 24)"><path d="M7 10v11H4V10z" /><path d="M7 10l4-7c1.7 0 2.7 1.2 2.4 2.8L12.8 9H19a2 2 0 012 2.3l-1.3 7.6A2.5 2.5 0 0117.2 21H7" /></g>,
  clock: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
  calendar: <><rect x="3.5" y="5" width="17" height="15" rx="2.5" /><path d="M3.5 10h17M8 3v4M16 3v4" /></>,
  smile: <><circle cx="12" cy="12" r="9" /><path d="M8.5 14.5s1.2 2 3.5 2 3.5-2 3.5-2" /><path d="M9 9.5h.01M15 9.5h.01" strokeWidth="2.8" /></>,
  sad: <><circle cx="12" cy="12" r="9" /><path d="M8.5 16.5s1.2-2 3.5-2 3.5 2 3.5 2" /><path d="M9 9.5h.01M15 9.5h.01" strokeWidth="2.8" /></>,
  eye: <><path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z" /><circle cx="12" cy="12" r="3" /></>,
  key: <><circle cx="8" cy="15" r="4" /><path d="M11 12l9-9M17 6l3 3M14.5 8.5l2 2" /></>,
  coin: <><circle cx="12" cy="12" r="9" /><path d="M14.8 9.2c-.5-.9-1.5-1.4-2.8-1.4-1.6 0-2.8.8-2.8 2.1 0 3 5.8 1.4 5.8 4.3 0 1.3-1.2 2.1-3 2.1-1.4 0-2.5-.6-3-1.6M12 6v1.8M12 16.3V18" /></>,
  alert: <><path d="M12 3.5L2.5 20h19z" /><path d="M12 10v4.5M12 17.5h.01" /></>,
  check: <path d="M5 12.5l4.5 4.5L19 7.5" />,
  bolt: <path d="M13 2.5L4.5 14H12l-1 7.5L19.5 10H12z" />,
}

/** Bare icon paths (24×24, stroke = currentColor) for embedding inside other SVGs. */
export const IconGlyph = ({ name }) => paths[name] || null

export function Icon({ name, size = 22, ...rest }) {
  return (
    <svg {...base} width={size} height={size} aria-hidden="true" {...rest}>
      {paths[name]}
    </svg>
  )
}
