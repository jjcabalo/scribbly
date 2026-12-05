# Scribbly — A space for messy creativity

An infinite, playful whiteboard for brainstorming, sketching and mind-mapping. Built with React + Vite.
Everything is saved locally in your browser (IndexedDB): no account, no sign-in.

## Run it

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # production build in dist/
```

## Features

- Infinite canvas: scroll to pan, Ctrl/⌘ + scroll (or pinch) to zoom, Space/H to drag-pan
- Pen (pressure-aware) and highlighter, eraser, text, sticky notes
- Shapes: rectangle, ellipse, diamond, triangle, star, heart, speech bubble, line, arrow (double-click a shape to label it)
- Images: upload, paste from the clipboard, or drag and drop
- 21 hand-drawn doodle stickers + 32 icon badge stickers (stamp mode, recent stickers)
- Select, multi-select (shift / marquee), move, resize, alt-drag to duplicate, layer order, copy/paste
- Undo/redo, color/size/fill/font style panel
- Multiple boards: create, rename, duplicate, delete, import/export (.json); export PNG/SVG
- Workspace customization: paper color (incl. dark papers), dot/grid/lines pattern, toolbar position, pick which tools show in the toolbar
- Tooltips with shortcuts everywhere; press `?` for the full cheat sheet

## Shortcuts

| Key | Tool | Key | Action |
| --- | --- | --- | --- |
| V | Select | Ctrl Z / Ctrl ⇧ Z | Undo / redo |
| H / Space | Hand | Ctrl C / X / V | Copy / cut / paste |
| P | Pen | Ctrl D | Duplicate |
| M | Highlighter | Ctrl A | Select all |
| E | Eraser | Del | Delete |
| R / O / L | Rectangle / ellipse / line | [ / ] | Send back / bring front |
| A | Arrow | ⇧1 / ⇧0 | Zoom to fit / 100% |
| T | Text | + / − | Zoom in / out |
| S | Sticky note | Q | Lock tool |
| I | Image | 1–9 | Toolbar slots |
| K | Stickers | ? | Cheat sheet |
