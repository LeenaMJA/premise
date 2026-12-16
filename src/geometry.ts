import type { ArgumentMap, Point } from './model.ts'
import { CARD_H, CARD_W } from './layout.ts'

export type Camera = Point & { zoom: number }
export type Bounds = { w: number, h: number }
export type Route = { junction: Point, start: Point[], end: Point, path: string, side: number }

export function fit(points: Point[], size: Bounds): Camera {
  const { w, h } = size
  if (!points.length || !w || !h) return { x: 0, y: 0, zoom: 1 }
  const xs = points.map(p => p.x)
  const ys = points.map(p => p.y)
  const left = Math.min(...xs), top = Math.min(...ys)
  const width = Math.max(...xs) - left + CARD_W
  const height = Math.max(...ys) - top + CARD_H
  const zoom = Math.min(1.2, (w - (w < 650 ? 36 : 62)) / width, Math.max(120, h - 150) / height)
  return { zoom, x: (w - width * zoom) / 2 - left * zoom, y: (h - height * zoom) / 2 - top * zoom }
}

export function rescale(camera: Camera, factor: number, anchor: Point, minimum: number): Camera {
  const zoom = Math.min(2.2, Math.max(minimum, camera.zoom * factor))
  const ratio = zoom / camera.zoom
  return { zoom, x: anchor.x + (camera.x - anchor.x) * ratio, y: anchor.y + (camera.y - anchor.y) * ratio }
}

function curve(a: Point, b: Point, from: number, to: number) {
  const dx = Math.max(30, Math.abs(a.x - b.x) * 0.52)
  return 'M' + a.x + ',' + a.y + ' C' + (a.x + from * dx) + ',' + a.y + ' ' +
    (b.x - to * dx) + ',' + b.y + ' ' + b.x + ',' + b.y
}

// Give each argument its own junction and distribute arrowheads on the target.
// Reversed or vertically stacked nodes can connect on the other side.
export function routes(map: ArgumentMap, points: Map<string, Point>) {
  const result = new Map<string, Route>()
  const grouped = new Map<string, {id:string, y:number, near:number, side:number}[]>()
  for (const arg of map.arguments) {
    const sources = arg.inputs.map(id => points.get(id)!)
    const target = points.get(arg.target)!
    const avgX = sources.reduce((sum, p) => sum + p.x, 0) / sources.length
    const side = avgX > target.x ? -1 : 1
    const near = side > 0 ? Math.max(...sources.map(p => p.x)) : Math.min(...sources.map(p => p.x))
    const y = sources.reduce((sum, p) => sum + p.y, 0) / sources.length + CARD_H / 2
    const key = arg.target + ':' + side
    if (!grouped.has(key)) grouped.set(key, [])
    grouped.get(key)!.push({id:arg.id, y, near, side})
  }
  const byId = new Map(map.arguments.map(arg => [arg.id, arg]))
  const occupied: Point[] = []
  for (const group of grouped.values()) {
    group.sort((a, b) => a.y - b.y)
    group.forEach(({ id, y, side, near }, i) => {
      const arg = byId.get(id)!
      const target = points.get(arg.target)!
      const gap = Math.min(42, (CARD_H - 42) / Math.max(1, group.length - 1))
      const end = { x: target.x + (side > 0 ? -3 : CARD_W + 3),
        y: target.y + CARD_H / 2 + (i - (group.length - 1) / 2) * gap }
      const distance = (target.x - near) * side - CARD_W
      const junction = {
        x: end.x - side * Math.max(64, Math.min(95, distance / 2 - 3)),
        y: (y + end.y) / 2,
      }
      while (occupied.some(p => Math.abs(p.x - junction.x) < 62 && Math.abs(p.y - junction.y) < 40)) junction.y += 42
      occupied.push(junction)
      const start = arg.inputs.map(key => {
        const p = points.get(key)!
        return { x: p.x + (junction.x > p.x + CARD_W / 2 ? CARD_W : 0), y: p.y + CARD_H / 2 }
      })
      const path = start.map(p => curve(p, junction, p.x < junction.x ? 1 : -1, side)).join(' ') + ' ' + curve(junction, end, side, side)
      result.set(id, { junction, start, end, path, side })
    })
  }
  return result
}
