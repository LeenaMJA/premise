import {useEffect,useRef,type ReactNode} from 'react'
import {X} from 'lucide-react'

export function Dialog({title,children,close,busy=false}:{title:string,children:ReactNode,close:()=>void,busy?:boolean}){
  const el=useRef<HTMLDialogElement>(null)
  useEffect(()=>{
    const d=el.current!
    d.showModal()
    return ()=>d.close()
  },[])
  return <dialog ref={el} className="room-modal" aria-labelledby="modal-title"
    onCancel={e=>{e.preventDefault();if(!busy)close()}}>
    <header><h2 id="modal-title">{title}</h2><button className="round" aria-label="Close" disabled={busy} onClick={close}><X/></button></header>
    {children}
  </dialog>
}
