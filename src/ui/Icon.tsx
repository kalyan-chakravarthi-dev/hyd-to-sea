/**
 * Pixel icon set. Every icon is an 8x8 grid drawn as <rect>s, so the whole UI
 * shares one stroke weight and stays crisp at any scale. Colour comes from currentColor.
 */
const ICONS = {
  coin: ['..XXXX..', '.XX..XX.', 'XX.XX.XX', 'XX.XX.XX', 'XX.XX.XX', 'XX.XX.XX', '.XX..XX.', '..XXXX..'],
  bolt: ['....XX..', '...XX...', '..XX....', '.XXXXXX.', '...XX...', '..XX....', '.XX.....', '.X......'],
  terminal: ['XXXXXXXX', 'X......X', 'X.X....X', 'X..X...X', 'X.X.XX.X', 'X......X', 'XXXXXXXX', '........'],
  people: ['.XX..XX.', '.XX..XX.', 'XXXXXXXX', 'XXXXXXXX', '.XX..XX.', '.XX..XX.', '.XX..XX.', '........'],
  bag: ['..XXXX..', '.X....X.', 'XXXXXXXX', 'X.XXXX.X', 'X.X..X.X', 'X.XXXX.X', 'X......X', 'XXXXXXXX'],
  sound: ['...X....', '..XX..X.', 'XXXX...X', 'XXXX.X.X', 'XXXX.X.X', 'XXXX...X', '..XX..X.', '...X....'],
  mute: ['...X....', '..XX.X.X', 'XXXX..X.', 'XXXX...X', 'XXXX...X', 'XXXX..X.', '..XX.X.X', '...X....'],
  heart: ['.XX..XX.', 'XXXXXXXX', 'XXXXXXXX', 'XXXXXXXX', '.XXXXXX.', '..XXXX..', '...XX...', '........'],
  close: ['X......X', 'XX....XX', '.XX..XX.', '..XXXX..', '..XXXX..', '.XX..XX.', 'XX....XX', 'X......X'],
  next: ['XXXXXXXX', '.XXXXXX.', '..XXXX..', '...XX...', '........', '........', '........', '........'],
  left: ['....X...', '...XX...', '..XXX...', '.XXXXXXX', '.XXXXXXX', '..XXX...', '...XX...', '....X...'],
  right: ['...X....', '...XX...', '...XXX..', 'XXXXXXX.', 'XXXXXXX.', '...XXX..', '...XX...', '...X....'],
  up: ['...XX...', '..XXXX..', '.XXXXXX.', 'XXXXXXXX', '...XX...', '...XX...', '...XX...', '...XX...'],
  sparkle: ['...XX...', '...XX...', '..XXXX..', 'XXXXXXXX', 'XXXXXXXX', '..XXXX..', '...XX...', '...XX...'],
  lock: ['..XXXX..', '.X....X.', '.X....X.', 'XXXXXXXX', 'XXX..XXX', 'XXX..XXX', 'XXXXXXXX', 'XXXXXXXX'],
} as const

export type IconName = keyof typeof ICONS

export function Icon(props: { name: IconName; size?: number; className?: string }) {
  const rows = ICONS[props.name]
  const rects: React.ReactElement[] = []
  rows.forEach((row, y) => {
    let x = 0
    while (x < 8) {
      if (row[x] !== 'X') {
        x++
        continue
      }
      let w = 1
      while (x + w < 8 && row[x + w] === 'X') w++
      rects.push(<rect key={`${x}-${y}`} x={x} y={y} width={w} height={1} />)
      x += w
    }
  })
  const s = props.size ?? 24
  return (
    <svg viewBox="0 0 8 8" width={s} height={s} fill="currentColor" shapeRendering="crispEdges" aria-hidden="true" className={props.className} style={{ flex: 'none' }}>
      {rects}
    </svg>
  )
}
