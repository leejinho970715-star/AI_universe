import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readApiResponse,requestApi} from '../src/lib/http-response';
import {withSnapshot,type SnapshotStore,type Snapshot} from '../src/lib/cloud-store';
import {withDatabase,insert,all,transaction} from '../src/lib/db';

function store() {
 let snapshot:Snapshot={},revision=0,owner:string|null=null;
 const api:SnapshotStore={
  async acquire(token){if(owner)throw new Error('busy');owner=token;return {revision,snapshot:structuredClone(snapshot)};},
  async commit(token,expected,next){assert.equal(token,owner);assert.equal(expected,revision);snapshot=structuredClone(next);revision++;},
  async release(token){if(owner===token)owner=null;},
 };
 return api;
}
test('a tab serializes polling and save requests, and recovers after a failed response',async()=>{
 const original=globalThis.fetch;let active=0,peak=0,calls=0;
 globalThis.fetch=async()=>{
  active++;peak=Math.max(peak,active);const call=++calls;
  await new Promise(resolve=>setTimeout(resolve,5));active--;
  return call===1?new Response('',{status:500}):Response.json({ok:true});
 };
 try {
  const results=await Promise.allSettled([requestApi('/state'),requestApi('/save'),requestApi('/state')]);
  assert.equal(peak,1);assert.equal(results[0].status,'rejected');
  assert.equal(results[1].status,'fulfilled');assert.equal(results[2].status,'fulfilled');
 } finally {globalThis.fetch=original;}
});
test('empty and HTML platform errors become readable server errors',async()=>{
 for(const body of ['', '<html>platform failure</html>', 'null'])await assert.rejects(()=>readApiResponse(new Response(body,{status:500})),/서버/);
 assert.deepEqual(await readApiResponse(Response.json({authenticated:false},{status:401})),{authenticated:false});
 await assert.rejects(()=>readApiResponse(Response.json({error:'저장소 오류'},{status:503})),/저장소 오류/);
});
test('independent request databases reload only durably committed data',async()=>{
 const backend=store();
 await withDatabase(async()=>{insert('documents',{id:'saved',content:'persisted'});return null;},backend);
 assert.equal(await withDatabase(async()=>all('documents')[0].content,backend),'persisted');
 const isolated=store();
 assert.equal(await withDatabase(async()=>all('documents').length,isolated),0);
});
test('failed transaction and failed request cannot overwrite durable records',async()=>{
 const backend=store();
 await assert.rejects(()=>withDatabase(async()=>{transaction(()=>{insert('documents',{id:'rollback'});throw new Error('rollback');});return null;},backend),/rollback/);
 assert.equal(await withDatabase(async()=>all('documents').length,backend),0);
});
test('failed durable commit is never returned as a successful command',async()=>{
 const backend=store();let released=false;
 backend.commit=async()=>{throw new Error('storage offline');};
 backend.release=async()=>{released=true;};
 await assert.rejects(()=>withSnapshot(backend,async()=>({result:{ok:true},snapshot:{}})),/storage offline/);
 assert.equal(released,true);
});
test('concurrent mutations are refused instead of silently losing an update',async()=>{
 const backend=store();let resume!:()=>void;let entered!:()=>void;
 const ready=new Promise<void>(resolve=>entered=resolve),hold=new Promise<void>(resolve=>resume=resolve);
 const first=withSnapshot(backend,async()=>{entered();await hold;return {result:1,snapshot:{}};});
 await ready;
 await assert.rejects(()=>withSnapshot(backend,async()=>({result:2,snapshot:{}})),/busy/);
 resume();assert.equal(await first,1);
});
