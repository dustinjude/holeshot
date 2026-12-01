// Checks the cloud saves (netlify/server/index.ts) without Netlify or a database: /api/tour-life accepts only `tour1` and
// holeshot.pro.* keys, gives a 409 on a stale revision and a 413 over 600 KB, keeps its own cookie and table, and
// /api/vegas-life behaves as it did. The real drizzle queries run against a stand-in Postgres (drizzle's pg-proxy driver with
// a small in-memory table that understands the three statements the server sends).   npm run test:cloud
import {register} from 'node:module';
// The server imports '../../db/schema' without an extension, as Netlify's bundler allows; Node needs '.ts', so add it.
register('data:text/javascript,' + encodeURIComponent(`export async function resolve(s, c, next) {
  try { return await next(s, c); } catch (e) { if (/^\\.\\.?\\//.test(s) && !/\\.[cm]?[jt]s$/.test(s)) return next(s + '.ts', c); throw e; } }`));
const {drizzle} = await import('drizzle-orm/pg-proxy');
const {serve, config} = await import('../netlify/server/index.ts');
const fail = [];
const check = (ok, what) => { if (!ok) fail.push(what); console.log((ok ? '  ok   ' : '  FAIL ') + what); };

// tables: name -> owner -> {revision, snapshot (JSON text)}
const tables = {};
const seen = [];
const db = drizzle(async (sql, params) => {
  seen.push(sql);
  const name = /(?:from|into|update) "(\w+)"/.exec(sql)?.[1], t = tables[name] ||= new Map();
  if (/^select "revision", "snapshot" from "\w+" where "\w+"\."owner" = \$1$/.test(sql)) {
    const r = t.get(params[0]);
    return {rows: r ? [[r.revision, JSON.parse(r.snapshot)]] : []};
  }
  if (/^insert into "\w+" \("owner", "revision", "snapshot"\) values \(\$1, \$2, \$3\) on conflict do nothing returning "revision"$/.test(sql)) {
    const [owner, revision, snapshot] = params;
    if (t.has(owner)) return {rows: []};
    t.set(owner, {revision, snapshot});
    return {rows: [[revision]]};
  }
  if (/^update "\w+" set "revision" = \$1, "snapshot" = \$2 where \(\("\w+"\."owner" = \$3\) and \("\w+"\."revision" = \$4\)\) returning "revision"$/.test(sql)) {
    const [revision, snapshot, owner, was] = params, r = t.get(owner);
    if (!r || r.revision !== was) return {rows: []};
    t.set(owner, {revision, snapshot});
    return {rows: [[revision]]};
  }
  throw new Error('unexpected SQL: ' + sql);
});

const SITE = 'https://game.example';
const call = (path, method = 'GET', {cookie, body, origin = SITE} = {}) => serve(new Request(SITE + path, {
  method, body: body === undefined ? undefined : typeof body === 'string' ? body : JSON.stringify(body),
  headers: {...(cookie ? {cookie} : {}), ...(origin ? {origin} : {})},
}), db);
// Visits once without a cookie, the way a new phone does, and keeps the cookie it is given.
async function newPlayer(path, name) {
  const r = await call(path);
  const set = r.headers.get('set-cookie') || '';
  return {r, set, cookie: new RegExp(`^${name}=([a-f0-9-]{36});`).exec(set)?.[0].slice(0, -1)};
}

check(Array.isArray(config.path) && config.path.includes('/api/tour-life') && config.path.includes('/api/vegas-life'), 'the server answers at /api/tour-life beside /api/vegas-life');

console.log('/api/tour-life');
const a = await newPlayer('/api/tour-life', '__Host-tour');
check(a.r.status === 200 && (await a.r.json()).revision === 0 && a.cookie && /HttpOnly; Secure; SameSite=Strict/.test(a.set), 'a first visit gets revision 0 and its own __Host-tour cookie');
const snap = {tour1: JSON.stringify({day: 3}), 'holeshot.pro.season': '{"r":1}', 'holeshot.pro.o8.pace': '0.7'};
let r = await call('/api/tour-life', 'PUT', {cookie: a.cookie, body: {revision: 0, snapshot: snap}});
check(r.status === 200 && (await r.json()).revision === 1, 'a first save of tour1 and holeshot.pro.* keys is stored as revision 1');
r = await call('/api/tour-life', 'GET', {cookie: a.cookie});
let got = await r.json();
check(got.revision === 1 && got.snapshot.tour1 === snap.tour1 && got.snapshot['holeshot.pro.o8.pace'] === '0.7' && r.headers.get('cache-control') === 'private, no-store', 'it reads back, privately');
check(tables.tour_lives?.size === 1 && !tables.vegas_lives?.size && !tables.tour_lives.has(a.cookie.split('=')[1]), 'it lives in tour_lives, keyed by a hash of the cookie, not the cookie');
for (const [what, s] of [
  ['a free play key', {...snap, 'holeshot.tour13': '{}'}], ['a Velvet Mile key', {...snap, 'holeshot.velvet.life': '{}'}], ['the Velvet Mile save', {tour1: '{}', 'vegas.life': '{}'}],
  ['a city key', {...snap, shc: '{}'}], ['a bare holeshot.pro.', {...snap, 'holeshot.pro.': '{}'}], ['a key with a slash', {...snap, 'holeshot.pro.a/b': '{}'}],
  ['no tour1', {'holeshot.pro.season': '{}'}], ['a value that is not text', {...snap, 'holeshot.pro.x': 5}],
]) check((await call('/api/tour-life', 'PUT', {cookie: a.cookie, body: {revision: 1, snapshot: s}})).status === 400, 'refused: ' + what);
for (const [what, b] of [['a negative revision', {revision: -1, snapshot: snap}], ['a fractional revision', {revision: 1.5, snapshot: snap}], ['no snapshot', {revision: 1}], ['bad JSON', '{']])
  check((await call('/api/tour-life', 'PUT', {cookie: a.cookie, body: b})).status === 400, 'refused: ' + what);
r = await call('/api/tour-life', 'PUT', {cookie: a.cookie, body: {revision: 1, snapshot: {...snap, tour1: '{"day":4}'}}});
check(r.status === 200 && (await r.json()).revision === 2, 'a save built on the stored revision moves it on');
r = await call('/api/tour-life', 'PUT', {cookie: a.cookie, body: {revision: 1, snapshot: {...snap, tour1: '{"day":9}'}}});
check(r.status === 409 && JSON.parse((await call('/api/tour-life', 'GET', {cookie: a.cookie}).then(x => x.text()))).snapshot.tour1 === '{"day":4}', 'a stale revision gets 409 and changes nothing');
r = await call('/api/tour-life', 'PUT', {cookie: a.cookie, body: {revision: 0, snapshot: snap}});
check(r.status === 409, 'a second "first save" on a stored life gets 409');
r = await call('/api/tour-life', 'PUT', {cookie: a.cookie, body: {revision: 7, snapshot: snap}});
check(r.status === 409, 'a revision from the future gets 409');
const big = {tour1: 'x'.repeat(600001)};
check((await call('/api/tour-life', 'PUT', {cookie: a.cookie, body: {revision: 2, snapshot: big}})).status === 413, 'over 600 KB gets 413');
const fits = {tour1: 'x'.repeat(599000)};
check((await call('/api/tour-life', 'PUT', {cookie: a.cookie, body: {revision: 2, snapshot: fits}})).status === 200, 'just under 600 KB is stored');
check((await call('/api/tour-life', 'PUT', {cookie: a.cookie, body: {revision: 3, snapshot: snap}, origin: 'https://elsewhere.example'})).status === 403, 'another site\'s pages may not save');
check((await call('/api/tour-life', 'PUT', {cookie: a.cookie, body: {revision: 3, snapshot: snap}, origin: null})).status === 403, 'a save with no origin is refused');
check((await call('/api/tour-life', 'PUT', {body: {revision: 0, snapshot: snap}})).status === 403, 'a save with no cookie is refused');
check((await call('/api/tour-life', 'PUT', {cookie: '__Host-vegas=' + a.cookie.split('=')[1], body: {revision: 3, snapshot: snap}})).status === 403, 'the Velvet Mile\'s cookie does not open a tour life');
check((await call('/api/tour-life', 'DELETE', {cookie: a.cookie})).status === 405 && (await call('/api/nowhere')).status === 404, 'other methods and paths are refused');
const b = await newPlayer('/api/tour-life', '__Host-tour');
got = await (await call('/api/tour-life', 'GET', {cookie: b.cookie})).json();
check(b.cookie !== a.cookie && got.revision === 0 && !got.snapshot, 'a second player sees nothing of the first');

console.log('/api/vegas-life, unchanged');
const v = await newPlayer('/api/vegas-life', '__Host-vegas');
check(v.r.status === 200 && v.cookie, 'a first visit gets a __Host-vegas cookie');
const vs = {'vegas.life': '{"d":1}', 'holeshot.velvet.garage1': '{}'};
check((await call('/api/vegas-life', 'PUT', {cookie: v.cookie, body: {revision: 0, snapshot: vs}})).status === 200 && tables.vegas_lives.size === 1, 'vegas.life and holeshot.velvet.* save to vegas_lives');
check((await call('/api/vegas-life', 'PUT', {cookie: v.cookie, body: {revision: 1, snapshot: {...vs, tour1: '{}'}}})).status === 400 && (await call('/api/vegas-life', 'PUT', {cookie: v.cookie, body: {revision: 1, snapshot: {tour1: '{}'}}})).status === 400, 'it still refuses keys that are not its own');
check((await call('/api/vegas-life', 'PUT', {cookie: v.cookie, body: {revision: 0, snapshot: vs}})).status === 409 && (await call('/api/vegas-life', 'PUT', {cookie: v.cookie, body: {revision: 1, snapshot: {'vegas.life': 'x'.repeat(600001)}}})).status === 413, 'and still gives 409 and 413');
check((await call('/api/vegas-life', 'PUT', {cookie: '__Host-tour=' + v.cookie.split('=')[1], body: {revision: 1, snapshot: vs}})).status === 403, 'a tour cookie does not open a Velvet Mile life');
check(seen.every(s => /"(tour|vegas)_lives"/.test(s)), 'every statement names one of the two tables');

if (fail.length) { console.log('FAILED'); process.exit(1); }
console.log('OK');
