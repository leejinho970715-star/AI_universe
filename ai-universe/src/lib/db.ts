import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { randomUUID } from 'node:crypto';
import { AsyncLocalStorage } from 'node:async_hooks';
import { cloudStorage, withSnapshot, type Snapshot, type SnapshotStore } from './cloud-store';

export type Row = { id: string; createdAt: string; updatedAt: string; version: number; [key: string]: any };
const tables = ['users','agents','departments','projects','tasks','meetings','messages','decisions','approvals','runs','executions','integrations','credentialsMetadata','documents','schedules','usage','audit','jobs','settings','researchSources','researchSearches'] as const;
export type Table = typeof tables[number];
const scope = new AsyncLocalStorage<DatabaseSync>();
let local: DatabaseSync | undefined;
function initialize(path: string) {
 if(path!==':memory:') mkdirSync(dirname(path),{recursive:true});
 const connection=new DatabaseSync(path);
 connection.exec('PRAGMA busy_timeout=10000; PRAGMA journal_mode=WAL;');
 for(const t of tables) connection.exec(`CREATE TABLE IF NOT EXISTS "${t}" (id TEXT PRIMARY KEY, data TEXT NOT NULL);`);
 connection.exec("CREATE UNIQUE INDEX IF NOT EXISTS run_key ON runs(json_extract(data,'$.key')); CREATE UNIQUE INDEX IF NOT EXISTS job_key ON jobs(json_extract(data,'$.key'));");
 return connection;
}
function connection() {
 const active=scope.getStore(); if(active)return active;
 if(cloudStorage() && process.env.AI_UNIVERSE_DB!==':memory:') throw new Error('ERP 저장소 요청 범위가 필요합니다.');
 return local ??= initialize(process.env.AI_UNIVERSE_DB===':memory:'?':memory:':resolve(process.env.AI_UNIVERSE_DB||'./data/company.sqlite'));
}
// Lazy initialization lets login and error reporting work even when storage is unavailable.
export const db=new Proxy({} as DatabaseSync,{get(_target,key){const c=connection();const value=Reflect.get(c,key,c);return typeof value==='function'?value.bind(c):value;}});
const depths = new WeakMap<DatabaseSync,number>();
export async function withDatabase<T>(fn:()=>Promise<T>, store?:SnapshotStore):Promise<T> {
 if(!store&&!cloudStorage())return fn();
 if(scope.getStore())return fn();
 if(!store)throw new Error('인증된 ERP 저장소 연결이 필요합니다.');
 return withSnapshot(store,async(snapshot)=>{
  const c=initialize(':memory:');
  try {
   for(const t of tables)for(const row of snapshot[t]??[]){
    if(!row||typeof row.id!=='string')throw new Error('ERP 저장 데이터가 올바르지 않습니다.');
    c.prepare(`INSERT INTO "${t}" (id,data) VALUES (?,?)`).run(row.id,JSON.stringify(row));
   }
   const result=await scope.run(c,fn);
   const output:Snapshot=Object.fromEntries(tables.map(t=>[t,(c.prepare(`SELECT data FROM "${t}"`).all() as {data:string}[]).map(r=>JSON.parse(r.data))]));
   return {result,snapshot:output};
  } finally {c.close();}
 });
}
export function all(t: Table): Row[] { return (db.prepare(`SELECT data FROM "${t}"`).all() as {data: string}[]).map(x => JSON.parse(x.data)); }
export function get(t: Table, id: string): Row { const r = db.prepare(`SELECT data FROM "${t}" WHERE id=?`).get(id) as {data: string}|undefined; if (!r) throw new Error(`${t}: 항목을 찾을 수 없습니다`); return JSON.parse(r.data); }
export function insert(t: Table, data: Record<string, any>): Row {
 const now = new Date().toISOString(); const row = {...data, id: data.id || randomUUID(), createdAt: now, updatedAt: now, version: 1} as Row;
 db.prepare(`INSERT INTO "${t}" (id,data) VALUES (?,?)`).run(row.id, JSON.stringify(row)); return row;
}
export function update(t: Table, id: string, patch: Record<string, any>, version?: number): Row {
 return transaction(() => { const old = get(t,id); if (version !== undefined && old.version !== version) throw new Error('문서 버전 충돌: 새로고침 후 다시 저장하세요');
 const row = {...old, ...patch, id, createdAt: old.createdAt, updatedAt: new Date().toISOString(), version: old.version + 1};
 db.prepare(`UPDATE "${t}" SET data=? WHERE id=?`).run(JSON.stringify(row), id); return row; });
}
export function transaction<T>(fn: () => T): T {
 const c=connection(); if(depths.get(c))return fn(); c.exec('BEGIN IMMEDIATE'); depths.set(c,1);
 try { const r = fn(); db.exec('COMMIT'); return r; } catch(e) { db.exec('ROLLBACK'); throw e; } finally { depths.delete(c); }
}
export function audit(action: string, target: string, details: unknown = {}) { insert('audit', {actor:'CEO/server', action, target, details}); }
export function config() { return get('settings','company'); }
export function assertRunning() { if (config().paused) throw new Error('CEO 긴급 중지: 실행이 일시 중지되었습니다'); }
export function safeError(e: unknown) { return String(e instanceof Error ? e.message : e).replace(/(?:sk-|ghp_|github_pat_)[\w-]+/g,'[MASKED]').replace(/Bearer\s+\S+/gi,'Bearer [MASKED]').slice(0,500); }
