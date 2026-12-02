import {createHash, randomUUID} from 'node:crypto';
import {and, eq} from 'drizzle-orm';
import {drizzle} from 'drizzle-orm/netlify-db';
import {tourLives, vegasLives} from '../../db/schema';

// The cloud saves. Each address has its own cookie (a random id, stored hashed), its own table, the one key a snapshot must
// carry and the pattern the other keys must match. /api/vegas-life is the Velvet Mile's and stays as it was until merge two;
// /api/tour-life is Plate One's backup of `tour1` and the pro racing keys (holeshot.pro.*).
const LIVES = {
  '/api/vegas-life': {cookie:'__Host-vegas', table:vegasLives, main:'vegas.life', key:/^holeshot\.velvet\.[\w.]+$/},
  '/api/tour-life': {cookie:'__Host-tour', table:tourLives, main:'tour1', key:/^holeshot\.pro\.[\w.]+$/},
};

// The database is opened on the first request, so the module can be loaded where there is none (tests/cloud.mjs).
let real: any;
export const config = {path:Object.keys(LIVES)};
export default function handle(request: Request) {
  return serve(request, real ||= drizzle());
}

// One GET or PUT against the save named by the request's path. db is passed in so the rules can be tested without Netlify.
export async function serve(request: Request, db: any) {
  const life = LIVES[new URL(request.url).pathname as keyof typeof LIVES];
  if (!life) return new Response(null,{status:404});
  const {cookie, table, main, key} = life;
  const id = request.headers.get('cookie')?.match(new RegExp(`(?:^|;\\s*)${cookie}=([a-f0-9-]{36})(?:;|$)`))?.[1];
  const owner = id ? createHash('sha256').update(id).digest('hex') : '';
  const headers = new Headers({'cache-control':'private, no-store'});
  if(request.method === 'GET') {
    if (!id) {
      headers.set('set-cookie',`${cookie}=${randomUUID()}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=31536000`);
      return Response.json({revision:0}, {headers});
    }
    const [saved] = await db.select({revision:table.revision,snapshot:table.snapshot}).from(table).where(eq(table.owner,owner));
    return Response.json(saved || {revision:0}, {headers});
  }
  if(request.method !== 'PUT') return new Response(null,{status:405});
  if(!id || request.headers.get('origin') !== new URL(request.url).origin) return new Response(null,{status:403});
  const raw=await request.text();
  if(raw.length>600000) return new Response(null,{status:413});
  let body; try{body=JSON.parse(raw);}catch{return new Response(null,{status:400});}
  const {revision,snapshot}=body||{};
  if(!Number.isSafeInteger(revision)||revision<0||!snapshot||typeof snapshot!=='object'||typeof snapshot[main]!=='string'||Object.entries(snapshot).some(([k,value])=>!(k===main||key.test(k))||typeof value!=='string')) return new Response(null,{status:400});
  // A save names the revision it was built on; if the stored one has moved on (another device saved), nothing is written: 409.
  const row={owner,snapshot,revision:revision+1};
  const saved=revision===0?await db.insert(table).values(row).onConflictDoNothing().returning({revision:table.revision}):await db.update(table).set({snapshot,revision:row.revision}).where(and(eq(table.owner,owner),eq(table.revision,revision))).returning({revision:table.revision});
  return Response.json(saved[0]||{}, {status:saved.length?200:409,headers});
}
