import {createHash, randomUUID} from 'node:crypto';
import {and, eq} from 'drizzle-orm';
import {drizzle} from 'drizzle-orm/netlify-db';
import {vegasLives} from '../../db/schema';

const db = drizzle();
export const config = {path:'/api/vegas-life'};
export default async function handle(request: Request) {
  const id = request.headers.get('cookie')?.match(/(?:^|;\s*)__Host-vegas=([a-f0-9-]{36})(?:;|$)/)?.[1];
  const owner = id ? createHash('sha256').update(id).digest('hex') : '';
  const headers = new Headers({'cache-control':'private, no-store'});
  if(request.method === 'GET') {
    if (!id) {
      headers.set('set-cookie',`__Host-vegas=${randomUUID()}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=31536000`);
      return Response.json({revision:0}, {headers});
    }
    const [life] = await db.select({revision:vegasLives.revision,snapshot:vegasLives.snapshot}).from(vegasLives).where(eq(vegasLives.owner,owner));
    return Response.json(life || {revision:0}, {headers});
  }
  if(request.method !== 'PUT') return new Response(null,{status:405});
  if(!id || request.headers.get('origin') !== new URL(request.url).origin) return new Response(null,{status:403});
  const raw=await request.text();
  if(raw.length>600000) return new Response(null,{status:413});
  let body; try{body=JSON.parse(raw);}catch{return new Response(null,{status:400});}
  const {revision,snapshot}=body||{};
  if(!Number.isSafeInteger(revision)||revision<0||!snapshot||typeof snapshot!=='object'||typeof snapshot['vegas.life']!=='string'||Object.entries(snapshot).some(([key,value])=>!(key==='vegas.life'||/^holeshot\.velvet\.[\w.]+$/.test(key))||typeof value!=='string')) return new Response(null,{status:400});
  const row={owner,snapshot,revision:revision+1};
  const saved=revision===0?await db.insert(vegasLives).values(row).onConflictDoNothing().returning({revision:vegasLives.revision}):await db.update(vegasLives).set({snapshot,revision:row.revision}).where(and(eq(vegasLives.owner,owner),eq(vegasLives.revision,revision))).returning({revision:vegasLives.revision});
  return Response.json(saved[0]||{}, {status:saved.length?200:409,headers});
}
