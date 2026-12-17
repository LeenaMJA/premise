import {api,type Repository} from './api.ts'
import {directory,listingFor} from './directory.ts'
declare const SITE_HTML:string

interface Statement {
  bind(...params:unknown[]):Statement
  first<T>():Promise<T|null>
  run():Promise<{meta:{changes:number}}>
}
export interface Database {
  prepare(sql:string):Statement
  batch(statements:Statement[]):Promise<{meta:{changes:number}}[]>
}

const leaseMs=30_000
const renewAfterMs=10_000

export function repository(db:Database):Repository {
  return {
    read:id=>db.prepare('SELECT revision, body FROM rooms WHERE id = ?').bind(id).first(),
    async write(id,expected,body){
      // A listing must appear or disappear with the exact revision that
      // opened, closed or delisted it. Stale writers cannot update it alone.
      const {published,listing}=listingFor(id,body)
      const update=expected===0
        ? db.prepare('INSERT OR IGNORE INTO rooms(id,revision,body,listed_at,listing) VALUES (?,1,?,?,?)')
            .bind(id,body,published,listing)
        : db.prepare('UPDATE rooms SET revision=revision+1,body=?,listed_at=?,listing=? WHERE id=? AND revision=?')
            .bind(body,published,listing,id,expected)
      return (await update.run()).meta.changes===1
    },
    async permit(key,max,expires,now) {
      const [,change]=await db.batch([
        db.prepare('DELETE FROM quotas WHERE expires <= ?').bind(now),
        db.prepare('INSERT INTO quotas(key,used,expires) VALUES (?,1,?) ON CONFLICT(key) DO UPDATE SET used=used+1 WHERE used < ?').bind(key,expires,max),
      ])
      return change.meta.changes===1
    },
    async here(id,now,author) {
      const row=await db.prepare(
        'SELECT json_group_array(author) AS active, MAX(CASE WHEN author=? THEN expires END) AS lease '+
        'FROM presence WHERE room=? AND expires>?'
      ).bind(author??null,id,now).first<{active:string,lease:number|null}>()
      const active:string[]=JSON.parse(row?.active??'[]')
      const expires=now+leaseMs
      // Readers and duplicate tabs usually stop at one read. Recheck the
      // renewal window on conflict so simultaneous heartbeats cannot churn.
      if(author && (!row?.lease || row.lease<=expires-renewAfterMs)) {
        await db.batch([
          db.prepare('DELETE FROM presence WHERE rowid IN (SELECT rowid FROM presence WHERE expires<=? LIMIT 64)').bind(now),
          db.prepare('INSERT INTO presence(room,author,expires) VALUES (?,?,?) '+
            'ON CONFLICT(room,author) DO UPDATE SET expires=excluded.expires WHERE presence.expires<=?')
            .bind(id,author,expires,expires-renewAfterMs),
        ])
        if(!row?.lease)active.push(author)
      }
      return active
    }
  }
}

export default {
  async fetch(request:Request,env:{DB:Database}) {
    const {pathname}=new URL(request.url)
    if(pathname==='/api/debates') return directory(request,env.DB)
    if(pathname==='/api/room') return api(request,repository(env.DB))
    if(pathname!=='/' && pathname!=='/index.html') return new Response('Not found',{status:404})
    if(!['GET','HEAD'].includes(request.method)) return new Response(null,{status:405})
    return new Response(request.method==='HEAD'?null:SITE_HTML,{headers:{
      'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-cache',
      'X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer',
      'Permissions-Policy':'camera=(), microphone=(), geolocation=()',
      'Content-Security-Policy':"default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data:; font-src data:; connect-src 'self'; base-uri 'none'; form-action 'none'; object-src 'none'",
    }})
  }
}
