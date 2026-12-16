import { Check, ListFilter, Route as RouteIcon, CircleCheck, CircleDashed, CirclePlus, CircleMinus, MoveLeft, MoveRight, MoveHorizontal } from 'lucide-react'
import { Menu } from './common.tsx'
import { useEditor } from './editor.ts'
import { CARD_H, CARD_W } from './layout.ts'
import { traceIds } from './analysis.ts'
import type { Point } from './model.ts'
import type { Bounds,Camera,Route } from './geometry.ts'

const layers = {all:'All paths', active:'Active', inactive:'Inactive', support:'Support', objection:'Objections', upstream:'Upstream', downstream:'Downstream', both:'Through selection'}
const layerIcon={all:RouteIcon,active:CircleCheck,inactive:CircleDashed,support:CirclePlus,objection:CircleMinus,upstream:MoveLeft,downstream:MoveRight,both:MoveHorizontal}
export type Layer = keyof typeof layers
export function useLayer(mode:Layer) {
  const {map,selected,active}=useEditor()
  if(mode==='all')return null
  if(mode==='both'||mode==='upstream'||mode==='downstream')return selected?traceIds(map,selected,mode):null
  const ids=new Set<string>()
  for (const arg of map.arguments) {
    if(mode==='active'?active.has(arg.id):mode==='inactive'?!active.has(arg.id):arg.kind===mode){
      ids.add(arg.id)
      ids.add(arg.target)
      for (const input of arg.inputs)ids.add(input)
    }
  }
  return ids
}

export function LayerMenu({value,set}:{value: Layer,set:(m:Layer)=>void}){
  const {selected}=useEditor()
  return <Menu className={'btn surface paths-btn'+(value==='all'?'':' tinted')} label="Filter paths" button={<><ListFilter/><span>{layers[value]}</span></>}>
    {(Object.keys(layers) as Layer[]).map(key=>{const Icon=layerIcon[key]; return <button key={key} aria-pressed={key===value}
      disabled={!selected&&['both','upstream','downstream'].includes(key)} onClick={()=>set(key)}>
      <Icon/>{layers[key]}{key===value&&<Check className="mark"/>}
    </button>})}
  </Menu>
}

export function MiniMap({points, paths, camera, size, pan}:{
  points:Map<string,Point>, paths:Map<string,Route>, camera:Camera, size:Bounds, pan:(p:Point)=>void
}) {
  const {selected,map,statuses}=useEditor()
  if(!points.size||!size.w)return null
  const xs=Array.from(points.values(),p=>p.x), ys=Array.from(points.values(),p=>p.y)
  const x=Math.min(...xs)-45,y=Math.min(...ys)-45
  const w=Math.max(...xs)+CARD_W+45-x,h=Math.max(...ys)+CARD_H+45-y
  function shift(el: SVGSVGElement, clientX:number,clientY:number){
    const matrix=el.getScreenCTM()
    if(!matrix)return
    const p=new DOMPoint(clientX,clientY).matrixTransform(matrix.inverse())
    pan({x:size.w/2-camera.zoom*p.x,y:size.h/2-camera.zoom*p.y})
  }
  return <div className="mini surface" title="Click or drag to navigate">
    <svg viewBox={[x,y,w,h].join(' ')} aria-label="Map overview" onPointerDown={e=>{
      e.currentTarget.setPointerCapture(e.pointerId)
      shift(e.currentTarget,e.clientX,e.clientY)
    }} onPointerMove={e=>{
      if(e.currentTarget.hasPointerCapture(e.pointerId))shift(e.currentTarget,e.clientX,e.clientY)
    }}>
      {map.arguments.map(a=><path key={a.id} d={paths.get(a.id)!.path} fill="none" stroke={a.kind==='support'?'#43b594':'#da8194'} strokeWidth={13}/>)}
      {[...points].map(([id,p])=><rect key={id} {...p} width={CARD_W} height={CARD_H} rx={24} className={selected===id?'chosen':'mini-'+statuses.get(id)}/>)}
      <rect x={-camera.x/camera.zoom} y={-camera.y/camera.zoom} width={size.w/camera.zoom}
        height={size.h/camera.zoom} className="mini-view" strokeWidth={9}/>
    </svg>
  </div>
}
