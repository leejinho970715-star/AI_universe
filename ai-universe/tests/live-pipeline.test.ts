import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {liveFixture,urls} from './fixtures/live';
process.env.AI_UNIVERSE_DB=join(mkdtempSync(join(tmpdir(),'universe-live-protocol-')),'test.sqlite');
Object.assign(process.env,{OPENAI_API_KEY:'test-only-no-real-api',OPENAI_MODEL:'protocol-test-model',INPUT_USD_PER_MILLION:'1',OUTPUT_USD_PER_MILLION:'1',USD_KRW:'1',WEB_SEARCH_USD_PER_CALL:'0.01'});
const {default:OpenAI}=await import('openai');
const {createLiveExecutor}=await import('../src/agents/live-executor');
const {seed}=await import('../src/agents/registry');
const {all,get,update}=await import('../src/lib/db');
const {createMeeting,runMeeting,queueTasks,runTask}=await import('../src/orchestration/engine');
const {decide,consumeApproval}=await import('../src/approvals/service');
const {runApprovedToolJob}=await import('../src/workflows/worker');
seed();update('settings','company',{maxOutputTokens:8000,maxInputChars:48000});
test('SDK LIVE 경로 통합: 실제 Agent/Runner → 검색 응답 대역 → 출처 → 토론 → TOP3 → 승인/업무 → 외부 요청 (실제 네트워크 없음)',async()=>{
 const calls:any[]=[];
 const client=new OpenAI({apiKey:'test-only-no-real-api',maxRetries:0,fetch:async(_url,init)=>{
  const b=JSON.parse(String(init?.body));calls.push(b);const user=b.input.filter((x:any)=>x.role==='user').at(-1);const text=typeof user.content==='string'?user.content:user.content.find((c:any)=>c.type==='input_text').text;const input=JSON.parse(text);const id=input.task?.agentId||calls.length===1&&'chief-of-staff'||(/ID: ([a-z-]+)/.exec(b.instructions||'')?.[1])||'chief-of-staff';
  const out=liveFixture(input.phase,id);if(input.phase==='task')out.proposedActions=[{operation:'github.issue',payloadJson:JSON.stringify({repo:'test/repo',title:'승인된 실제 업무',body:'검증 내용'}),purpose:'기술 업무 기록'}];
  const output:any[]=[];if(input.phase==='opinion'){assert.equal(b.max_tool_calls,1);assert.equal(b.tool_choice,'required');assert.ok(b.include.includes('web_search_call.action.sources'));assert.ok(b.tools.some((t:any)=>t.type==='web_search'));output.push({id:'ws_'+calls.length,type:'web_search_call',status:'completed',action:{type:'search',query:id+' 수요',sources:urls.map(url=>({type:'url',url}))}});}
  output.push({id:'msg_'+calls.length,type:'message',status:'completed',role:'assistant',content:[{type:'output_text',text:JSON.stringify(out),annotations:[]}]});
  return new Response(JSON.stringify({id:'resp_'+calls.length,object:'response',status:'completed',created_at:123,model:'protocol-test-model',output,usage:{input_tokens:100,output_tokens:100,total_tokens:200,input_tokens_details:{cached_tokens:0},output_tokens_details:{reasoning_tokens:0}}}),{headers:{'content-type':'application/json'}});
 }});
 const execute=createLiveExecutor(client),job=createMeeting('실제 실행 경로 통합 검증','live',10000,'sdk-live');const a=all('approvals').find(a=>a.target===job.id)!;decide(a.id,'APPROVED','프로토콜 대역 검증');await runMeeting(get('jobs',job.id),execute);
 assert.equal(calls.length,12);assert.equal(new Set(all('runs').map(r=>r.agentId)).size,6);assert.equal(all('researchSearches').filter(s=>s.searchCalls===1).length,5);assert.equal(all('researchSources').filter(s=>s.verification==='RETRIEVED').length,10);assert.ok(all('researchSources').every(s=>s.truthVerified===false));
 const decision=all('decisions')[0];assert.equal(decision.report.opportunities.length,3);assert.equal(decision.report.status,'PROVISIONAL');assert.equal(decision.report.opportunities[0].economics.revenue,1000000);assert.equal(decision.report.opportunities[0].economics.cost,300000);assert.equal(decision.report.opportunities[0].economics.profit,700000);assert.ok(all('documents').some(d=>d.kind==='DECISION_REPORT'));
 const approval=all('approvals').find(a=>a.kind==='decision')!;decide(approval.id,'APPROVED','');consumeApproval(approval.id,'decision',approval.target,approval.payload,approval.agentId);queueTasks(decision.id);
 const task=all('tasks').find(t=>t.agentId==='cto')!,taskJob=all('jobs').find(j=>j.taskId===task.id)!;assert.equal(taskJob.status,'APPROVAL_PENDING');const budget=all('approvals').find(a=>a.target===taskJob.id)!;decide(budget.id,'APPROVED','');await runTask(get('jobs',taskJob.id),execute);
 assert.equal(get('tasks',task.id).status,'APPROVAL_PENDING');const toolApproval=all('approvals').find(a=>a.kind==='tool')!;assert.equal(toolApproval.agentId,'cto');assert.equal(all('jobs').filter(j=>j.kind==='tool').length,0);decide(toolApproval.id,'APPROVED','');assert.equal(all('jobs').filter(j=>j.kind==='tool').length,1);
 const toolJob=all('jobs').find(j=>j.kind==='tool')!;let externalCalls=0;await runApprovedToolJob(toolJob,async(service,path,method)=>{externalCalls++;assert.equal(service,'github');assert.equal(method,'POST');assert.equal(path,'/repos/test/repo/issues');return {id:'fake-issue',html_url:'https://example.test/issues/1'};});assert.equal(externalCalls,1);assert.equal(get('tasks',task.id).status,'REVIEW');await assert.rejects(()=>runApprovedToolJob(toolJob,async()=>({})));assert.equal(externalCalls,1);
});
test('SDK 함수 도구 루프: CTO의 실제 읽기 함수 → 서버 권한/고정 API 경로 → 후속 모델 결과 (HTTP만 대역)',async()=>{
 const originalFetch=globalThis.fetch;let reads=0,models=0;
 process.env.GITHUB_TOKEN='test-only-no-real-github-token';
 globalThis.fetch=async(url)=>{assert.ok(String(url).startsWith('https://api.github.com/repos/test/repo/issues'));reads++;return new Response(JSON.stringify([{id:1,title:'대역 Issue'}]),{headers:{'content-type':'application/json'}});};
 try{
  const {insert}=await import('../src/lib/db');const project=insert('projects',{name:'도구 루프',goal:'GitHub 읽기',budget:10000});const task=insert('tasks',{projectId:project.id,agentId:'cto',title:'Issue 조사',description:'저장소 이슈 확인',dependencies:[],artifacts:[],status:'READY'});
  const job=insert('jobs',{key:'sdk-function-loop',kind:'task',taskId:task.id,projectId:project.id,status:'APPROVAL_PENDING',payload:{mode:'live',goal:'GitHub 이슈 조회',spendLimit:1000},spendLimit:1000});
  const {requestApproval}=await import('../src/approvals/service');const budget=requestApproval('ai_budget',job.id,{spendLimit:1000,maxCalls:3},'chief-of-staff');decide(budget.id,'APPROVED','');
  const client=new OpenAI({apiKey:'test-only-no-real-api',maxRetries:0,fetch:async(_url,init)=>{
   models++;const body=JSON.parse(String(init?.body));assert.ok(body.tools.some((t:any)=>t.name==='read_connected_service'));
   const output=models===1?[{type:'function_call',id:'fc_read',call_id:'call_read',name:'read_connected_service',arguments:JSON.stringify({service:'github',queryJson:JSON.stringify({repo:'test/repo',resource:'issues'})})}]:[{type:'message',id:'msg_read',role:'assistant',status:'completed',content:[{type:'output_text',text:JSON.stringify(liveFixture('task','cto')),annotations:[]}]}];
   return new Response(JSON.stringify({id:'resp_read_'+models,object:'response',status:'completed',model:'protocol-test-model',output,usage:{input_tokens:100,output_tokens:100,total_tokens:200}}),{headers:{'content-type':'application/json'}});
  }});
  await runTask(get('jobs',job.id),createLiveExecutor(client));assert.equal(reads,1);assert.equal(models,2);assert.equal(get('tasks',task.id).status,'REVIEW');assert.ok(all('executions').some(e=>e.jobId===job.id&&e.operation==='github.read'&&e.status==='COMPLETED'));
 }finally{globalThis.fetch=originalFetch;delete process.env.GITHUB_TOKEN;}
});
