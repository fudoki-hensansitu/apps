import type { CSSProperties } from 'react'
import { cn } from '@/lib/utils'

type Rect = readonly [fill: string, x: number, y: number, w: number, h: number]

const P = 'paper'
const L = 'light'
const M = 'mid'
const F = 'far'
const D = 'deep'
const R = 'shu'
const K = 'gold'
const S = 'sakura'
const B = 'ai'
const N = 'nest'
const W = 'wall'

const FILL: Record<string, string> = {
  wall: 'fill-(--town-wall)', paper: 'fill-(--town-paper)', light: 'fill-(--town-light)', mid: 'fill-(--town-mid)', far: 'fill-(--town-far)', deep: 'fill-(--town-deep)',
  shu: 'fill-(--town-shu)', gold: 'fill-(--town-gold)', sakura: 'fill-(--town-sakura)', ai: 'fill-(--town-ai)', nest: 'fill-(--town-nest)',
}

export const GROUND = 44
export const HEIGHT = 52

const at = (x: number, y: number, rects: Rect[]): Rect[] => rects.map(([c, rx, ry, w, h]) => [c, rx + x, ry + y, w, h])

const windows = (cols: number, rows: number, dx: number, dy: number, lit: (i: number) => boolean): Rect[] =>
  Array.from({ length: cols * rows }, (_, i) => [lit(i) ? K : D, 2 + (i % cols) * dx, 3 + Math.floor(i / cols) * dy, 2, 2] as Rect)

const tower = (x: number, w: number, h: number, seed: number, fill = M): Rect[] =>
  at(x, GROUND - h, [[fill, 0, 0, w, h], [fill, 2, -2, 3, 2], ...windows(Math.floor((w - 1) / 4), Math.floor((h - 3) / 5), 4, 5, (i) => (i * 7 + seed) % 5 < 2)])

const tree = (x: number, s = 0): Rect[] => at(x, GROUND - 13 - s, [
  [L, 3, 0, 4, 2], [L, 1, 2, 8, 3], [L, 0, 5, 10, 4], [M, 0, 8, 10, 1], [N, 4, 9, 2, 4 + s],
])

const house = (x: number, roof = R, wall = W): Rect[] => at(x, GROUND - 17, [
  [roof, 6, 0, 10, 2], [roof, 4, 2, 14, 2], [roof, 2, 4, 18, 2], [roof, 0, 6, 22, 2],
  [wall, 2, 8, 18, 9], [K, 4, 10, 4, 3], [N, 13, 10, 4, 7], [K, 16, 13, 1, 1],
])

const lamp = (x: number): Rect[] => at(x, GROUND - 16, [[D, 1, 2, 1, 14], [D, 0, 15, 3, 1], [K, 0, 0, 3, 2]])

const crow: Rect[] = [
  [D, 3, 0, 4, 3], [K, 0, 1, 3, 1], [P, 4, 1, 1, 1], [D, 4, 3, 8, 3], [D, 6, 6, 5, 1], [D, 11, 2, 3, 2], [K, 7, 7, 1, 1], [K, 9, 7, 1, 1],
]

const pole = (x: number): Rect[] => at(x, 0, [
  [L, 7, 10, 2, GROUND - 10], [L, 0, 14, 16, 1], [L, 2, 18, 12, 1], [P, 1, 13, 1, 1], [P, 14, 13, 1, 1],
  [N, 3, 9, 10, 2], [N, 2, 8, 2, 2], [N, 12, 8, 2, 2], [N, 4, 11, 8, 2], [P, 6, 8, 2, 1], [P, 9, 8, 2, 1],
  ...at(12, 1, crow),
])

const civet: Rect[] = [
  [S, 6, 3, 13, 4], [S, 7, 7, 2, 2], [S, 11, 7, 2, 2], [S, 17, 6, 2, 3],
  [D, 1, 1, 6, 5], [D, 1, 0, 1, 1], [D, 5, 0, 1, 1], [P, 3, 1, 1, 5], [P, 2, 3, 1, 1], [P, 5, 3, 1, 1], [S, 0, 5, 2, 1],
  [S, 19, 2, 4, 2], [D, 23, 1, 6, 2],
]

const onsen = (x: number): Rect[] => at(x, GROUND - 24, [
  [P, 27, -14, 4, 16], [R, 27, -14, 4, 2], [P, 26, -20, 3, 3], [P, 30, -24, 4, 3], [P, 27, -28, 2, 2],
  [B, 12, 0, 12, 2], [B, 8, 2, 20, 2], [B, 5, 4, 26, 2], [B, 2, 6, 32, 2], [B, 0, 8, 36, 2],
  [L, 14, 2, 4, 2], [L, 20, 4, 4, 2], [L, 9, 6, 4, 2],
  [P, 3, 10, 30, 14], [K, 5, 13, 5, 4], [K, 26, 13, 5, 4], [N, 12, 12, 12, 12],
  [R, 12, 12, 12, 5], [P, 14, 13, 1, 3], [P, 16, 13, 1, 3], [P, 17, 14, 3, 1], [P, 20, 13, 1, 3], [P, 15, 15, 4, 1],
  [K, 32, 2, 1, 22], [K, 36, 2, 1, 22], ...[4, 8, 12, 16, 20].map((y) => [K, 33, y, 3, 1] as Rect),
])

const truck = (x: number): Rect[] => at(x, GROUND - 21, [
  [P, 11, 0, 28, 17], [L, 11, 15, 28, 2], [B, 0, 6, 11, 11], [P, 2, 8, 5, 4], [K, 0, 13, 1, 2],
  [B, 15, 3, 2, 2], [B, 14, 5, 4, 4], [B, 15, 9, 2, 3], [R, 24, 3, 2, 2], [R, 23, 5, 4, 2], [R, 22, 7, 6, 2], [R, 24, 9, 2, 3],
  [L, 20, 2, 1, 12], [L, 31, 2, 1, 12], [M, 34, 3, 3, 12],
  [D, 3, 16, 5, 5], [L, 5, 18, 1, 1], [D, 28, 16, 5, 5], [L, 30, 18, 1, 1],
])

const rocket = (x: number): Rect[] => at(x, GROUND - 42, [
  [P, 7, 0, 2, 2], [P, 6, 2, 4, 3], [R, 5, 5, 6, 3], [P, 5, 8, 6, 20], [B, 7, 11, 2, 3], [R, 5, 22, 6, 2],
  [R, 2, 24, 3, 6], [R, 11, 24, 3, 6], [R, 1, 27, 1, 5], [R, 14, 27, 1, 5], [D, 6, 28, 4, 2],
  [K, 5, 30, 6, 4], [K, 6, 34, 4, 3], [P, 7, 30, 2, 5], [K, 7, 37, 2, 3],
  [P, -12, 6, 1, 1], [K, -8, 16, 1, 1], [P, 20, 3, 1, 1], [K, 24, 12, 1, 1], [P, 19, 20, 1, 1], [P, -5, 1, 1, 1],
  [K, 26, -2, 5, 1], [K, 25, -1, 7, 5], [K, 26, 4, 5, 1], [P, 27, 0, 1, 1], [P, 29, 2, 1, 1],
])

const elephant = (x: number): Rect[] => at(x, GROUND - 22, [
  [L, 12, 0, 18, 2], [L, 10, 2, 22, 12], [L, 11, 14, 5, 8], [L, 26, 14, 5, 8], [M, 18, 14, 4, 6], [M, 11, 21, 5, 1], [M, 26, 21, 5, 1],
  [L, 4, 1, 10, 11], [L, 1, 6, 4, 4], [L, 0, 9, 3, 9], [L, -3, 16, 4, 2], [L, -3, 14, 1, 2],
  [M, 11, 2, 5, 9], [M, 12, 11, 3, 1], [D, 5, 5, 1, 2], [P, 4, 11, 4, 1], [P, 3, 12, 2, 1], [M, 32, 4, 1, 7], [D, 32, 11, 1, 2],
])

const fence = (x: number, n: number): Rect[] => at(x, GROUND - 7, [[P, 0, 1, n * 4, 1], [P, 0, 4, n * 4, 1], ...Array.from({ length: n + 1 }, (_, i) => [P, i * 4, 0, 1, 7] as Rect)])

const FAR: Rect[] = Array.from({ length: 70 }, (_, i) => {
  const h = 9 + ((i * 37) % 17)
  return [F, i * 11, GROUND - h, 9 + (i % 3) * 2, h] as Rect
})

const NEAR: Rect[] = [
  ...tower(4, 17, 30, 1), ...house(24, B), ...lamp(49), ...tree(55), ...house(67),
  ...pole(98), ...tree(116, 2), ...tower(128, 13, 24, 3),
  ...house(150, K), ...at(147, GROUND - 26, civet), ...tree(178), ...lamp(191), ...tower(196, 21, 34, 2),
  ...onsen(222), ...tree(264, 2), ...house(278, R), ...lamp(303),
  ...truck(312), ...tower(356, 17, 28, 4), ...tree(376),
  ...rocket(404), ...house(436, B), ...tree(460, 2),
  ...elephant(486), ...fence(476, 13), ...tree(532), ...tower(546, 17, 32, 2), ...house(568), ...lamp(594), ...tree(600), ...tower(614, 21, 26, 1), ...house(640, K), ...tower(666, 17, 36, 3), ...tree(686),
]

export const WIDTH = 700

const BRICKS: Rect[] = [2, 1, 0].flatMap((row) =>
  Array.from({ length: Math.ceil(WIDTH / 9) + 1 }, (_, i) => [(i * 5 + row * 3) % 7 < 2 ? F : M, i * 9 - row * 4, GROUND + 1 + row * 2.75, 8.25, 2] as Rect),
)

const Rects = ({ rects }: { rects: Rect[] }) => rects.map(([c, x, y, w, h], i) => <rect key={i} className={FILL[c]} x={x} y={y} width={w} height={h} />)

export function Scene({ far, className }: { far?: boolean; className?: string }) {
  return (
    <svg aria-hidden="true" viewBox={`0 0 ${WIDTH} ${HEIGHT}`} shapeRendering="crispEdges" className={cn('absolute bottom-0 left-0 block max-w-none overflow-visible', className)} style={{ width: `calc(${WIDTH} * var(--u))`, height: `calc(${HEIGHT} * var(--u))` }}>
      {far ? <Rects rects={FAR} /> : <><Rects rects={BRICKS} /><rect className={FILL[L]} x={0} y={GROUND} width={WIDTH} height={0.5} /><Rects rects={NEAR} /></>}
    </svg>
  )
}

type Dot = readonly [x: number, y: number, width: number, height: number]
type Thing = readonly [tone: string, dots: readonly Dot[]]

interface Pose {
  arms: readonly [Dot, Dot]
  legs?: readonly [Dot, Dot]
  eyes?: readonly Dot[]
  holds?: readonly Thing[]
  front?: readonly Thing[]
}

const EYES: readonly Dot[] = [[7, 5, 1, 2], [12, 5, 1, 2]]
const SMILE: readonly Dot[] = [[5, 6, 1, 1], [6, 5, 1, 1], [7, 6, 1, 1], [10, 6, 1, 1], [11, 5, 1, 1], [12, 6, 1, 1]]

const POSES = {
  walk: { arms: [[0, 7, 2, 2], [14, 7, 2, 2]] },
  point: { arms: [[0, 7, 2, 2], [14, 5, 4, 2]] },
  cheer: { arms: [[0, 0, 2, 5], [14, 0, 2, 5]], legs: [[3, 11, 2, 2], [11, 11, 2, 2]], eyes: SMILE },
  page: {
    arms: [[0, 7, 2, 2], [14, 7, 2, 2]],
    legs: [[4, 18, 2, 1], [10, 18, 2, 1]],
    front: [
      ['fill-foreground', [[1, 8, 14, 10]]],
      ['fill-(--town-paper)', [[2, 9, 12, 8]]],
      ['fill-(--town-blank)', [[3, 10, 6, 1], [3, 15, 10, 1]]],
      ['fill-(--town-gold)', [[3, 12, 10, 2]]],
      ['fill-(--creature)', [[0, 11, 2, 2], [14, 11, 2, 2]]],
    ],
  },
  flag: {
    arms: [[0, 7, 2, 2], [14, 4, 3, 2]],
    eyes: SMILE,
    holds: [['fill-foreground', [[17, -7, 1, 18]]], ['fill-(--town-gold)', [[18, -7, 7, 5]]]],
  },
  plug: {
    arms: [[0, 7, 2, 2], [14, 5, 3, 2]],
    holds: [
      ['fill-(--town-gold)', [[17, 4, 3, 4], [-1, 8, 1, 4], [-40, 12, 40, 1]]],
      ['fill-(--town-paper)', [[20, 4, 2, 1], [20, 7, 2, 1]]],
    ],
  },
} satisfies Record<string, Pose>

const Dots = ({ tone, dots }: { tone: string; dots: readonly Dot[] }) => (
  <g className={tone}>{dots.map(([x, y, width, height]) => <rect key={`${x},${y}`} x={x} y={y} width={width} height={height} />)}</g>
)

export function Creature({ pose: name = 'walk', step = 0, className, style, at: box }: { pose?: keyof typeof POSES; step?: number; className?: string; style?: CSSProperties; at?: { x: number; y: number; width: number; height: number } }) {
  const pose: Pose = POSES[name]
  const [a, b] = step % 2 ? [1, 2] : [2, 1]
  return (
    <svg aria-hidden="true" viewBox="0 0 16 13" shapeRendering="crispEdges" className={cn('block overflow-visible', className)} style={style} {...box}>
      {pose.holds?.map(([tone, dots]) => <Dots key={tone} tone={tone} dots={dots} />)}
      <Dots tone="fill-(--town-shu)" dots={[[7, 0, 2, 1]]} />
      <Dots tone="fill-(--creature)" dots={[[7, 1, 2, 2], [2, 3, 12, 8], ...pose.arms, ...(pose.legs ?? ([[4, 11, 2, a], [10, 11, 2, b]] as const))]} />
      <Dots tone="fill-(--creature-eye)" dots={pose.eyes ?? EYES} />
      {pose.front?.map(([tone, dots]) => <Dots key={tone} tone={tone} dots={dots} />)}
    </svg>
  )
}

export function Firework({ tone, size, className }: { tone: 'gold' | 'shu' | 'sakura' | 'paper'; size: number; className?: string }) {
  const c = (size - 1) / 2
  const seen = new Set<string>()
  const dots: [number, number, boolean][] = []
  for (let ring = 2; ring <= c; ring += 2) {
    const n = ring < c / 2 ? 8 : 16
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2
      const x = Math.round(c + Math.cos(a) * ring)
      const y = Math.round(c + Math.sin(a) * ring)
      if (seen.has(`${x},${y}`)) continue
      seen.add(`${x},${y}`)
      dots.push([x, y, ring > c - 2])
    }
  }
  return (
    <svg aria-hidden="true" viewBox={`0 0 ${size} ${size}`} shapeRendering="crispEdges" className={cn('absolute block', className)} style={{ width: `calc(${size} * var(--u))`, height: `calc(${size} * var(--u))` }}>
      {dots.map(([x, y, tip]) => <rect key={`${x},${y}`} className={tip ? 'fill-(--town-paper)' : FILL[tone]} x={x} y={y} width={1} height={1} />)}
    </svg>
  )
}

const CUP: Rect[] = [
    [K, 4, 0, 14, 2], [K, 5, 2, 12, 7], [K, 6, 9, 10, 2], [K, 8, 11, 6, 2], [K, 10, 13, 2, 4], [K, 7, 17, 8, 2], [N, 5, 19, 12, 3],
    [K, 1, 2, 4, 1], [K, 0, 3, 2, 4], [K, 1, 7, 2, 1], [K, 3, 8, 3, 1], [K, 17, 2, 4, 1], [K, 20, 3, 2, 4], [K, 19, 7, 2, 1], [K, 16, 8, 3, 1],
    [P, 7, 3, 1, 5], [R, 10, 4, 2, 3],
]

const HERO: Rect[] = [
  [R, 7, 0, 2, 1], [P, 7, 1, 2, 2], [P, 2, 3, 12, 8], [P, 0, 4, 2, 2], [P, 14, 4, 2, 2], [P, 4, 11, 2, 2], [P, 10, 11, 2, 2], [D, 5, 5, 1, 2], [D, 10, 5, 1, 2],
]

const crowd: Rect[] = Array.from({ length: 17 }, (_, i) => {
  const x = i * 6 - 2
  const y = 49 + ((i * 5) % 3)
  return [[D, x, y, 5, 8], [D, x + 1, y - 1, 3, 1]] as Rect[]
}).flat()

export function Stage({ className }: { className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 96 54" shapeRendering="crispEdges" className={cn('block', className)}>
      <Rects rects={[[M, 0, 0, 96, 54], [F, 12, 0, 72, 40]]} />
      <path d="M40 0H56L68 40H28Z" className="fill-(--town-mid)" opacity={0.55} />
      <Rects rects={[
        ...[0, 4, 8].map((x) => [x % 8 ? S : R, x, 0, 4, 42 - x] as Rect), ...[92, 88, 84].map((x) => [(92 - x) % 8 ? S : R, x, 0, 4, 42 - (92 - x)] as Rect),
        ...Array.from({ length: 16 }, (_, i) => [i % 2 ? S : R, i * 6, 0, 6, 4] as Rect),
        [N, 0, 40, 96, 14], [K, 0, 40, 96, 1], [L, 36, 36, 24, 4], [P, 36, 36, 24, 1],
        ...at(40, 23, HERO), ...at(37, 6, CUP.map(([c, x, y, w, h]) => [c, x * 1, y * 0.8, w, h * 0.8] as Rect)),
        [K, 22, 14, 1, 1], [P, 26, 22, 1, 1], [S, 20, 28, 1, 1], [K, 30, 9, 1, 1], [P, 66, 11, 1, 1], [K, 71, 20, 1, 1], [S, 67, 27, 1, 1], [K, 75, 30, 1, 1], [P, 24, 33, 1, 1], [P, 74, 9, 1, 1],
        ...crowd,
      ]} />
    </svg>
  )
}

export function Crow({ className }: { className?: string }) {
  return <svg aria-hidden="true" viewBox="0 0 14 8" shapeRendering="crispEdges" className={cn('block', className)}><Rects rects={crow} /></svg>
}
