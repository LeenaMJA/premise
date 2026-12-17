// A listing contains only aggregates and the public statement. It is safe to
// show before a visitor opens a discussion or registers a live position.
export const pageSize=9
export type Debate={
  id:string, prompt:string, topic:string, participants:number,
  points:number, live:number, published:number, featured:boolean
}
export type DebatePage={items:Debate[],total:number,page:number}
