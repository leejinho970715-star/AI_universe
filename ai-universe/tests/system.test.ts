import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync,readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
process.env.AI_UNIVERSE_DB=join(mkdtempSync(join(tmpdir(),'ai-universe-')),'test.sqlite');
process.env.SESSION_SECRET='test-only-secret-which-is-at-least-32-characters';
const {seed,roles,instructions}=await import('../src/agents/registry');
const {all,get,insert,update,transaction,config}=await import('../src/lib/db');
const {createMeeting,runMeeting,queueTasks,runTask,completeTask}=await import('../src/orchestration/engine');
const {decide,consumeApproval,requestApproval,digest}=await import('../src/approvals/service');
const {proposeTool,executeTool,readService,validateOperation}=await import('../src/integrations/gateway');
const {mock}=await import('../src/agents/runtime');
const {reserve}=await import('../src/agents/budget');
const {claim,recover,tickSchedules}=await import('../src/workflows/worker');
const {issueSession,validSession,hashPassword,verifyPassword,assertOrigin}=await import('../src/auth/session');
seed();
test('1. 조직: 여섯 역할/정책/개인 페르소나가 실행 지침으로 로드된다',()=>{
 assert.equal(all('agents').length,6);for(const r of roles){const s=instructions(r.id);assert.match(s,/Input Contract/);assert.match(s,/Quality Checklist/);assert.match(s,/LEVEL 3/);assert.match(s,/한국 여성/);assert.equal((s.match(/## \d+\./g)||[]).length,15);assert.match(readFileSync(`.codex/agents/${r.id}.toml`,'utf8'),/developer_instructions/);}
});
test('2~4,10. Mock 종합: 독립 Agent → 의견/반론 → 결의안 → 승인 → 의존 업무 → 산출물',async()=>{
 const job=createMeeting('신규 AI SaaS 제품 출시를 위한 사업 분석, 기획, 개발 및 마케팅 계획을 작성하라.','mock',3000,'e2e');
 const agents=new Map<string,Set<object>>();const execute:typeof mock=async(agent,input,phase,id,signal)=>{assert.equal(agent.name,id);const s=agents.get(id)||new Set();s.add(agent);agents.set(id,s);return mock(agent,input,phase,id,signal);};
 await runMeeting(job,execute);assert.equal(agents.size,6);assert.equal(all('runs').filter(r=>r.jobId===job.id).length,12);
 assert.equal(all('messages').filter(m=>m.meetingId===job.meetingId&&m.phase==='debate').length,5);
 assert.ok(all('decisions')[0].dissent.length>=5);assert.equal(all('tasks').length,5);
 for(const t of all('tasks'))assert.equal(t.status,'BACKLOG');
 const a=all('approvals').find(a=>a.kind==='decision')!;decide(a.id,'APPROVED','');consumeApproval(a.id,'decision',a.target,a.payload,a.agentId);queueTasks(a.target);
 for(let i=0;i<5;i++){const j=claim()!;assert.equal(j.kind,'task');await runTask(j,execute);assert.equal(get('tasks',j.taskId).status,'REVIEW');completeTask(j.taskId);}
 assert.equal(all('tasks').filter(t=>t.status==='COMPLETED').length,5);assert.equal(all('documents').filter(d=>d.taskId).length,5);
 assert.equal(get('projects',job.projectId).status,'COMPLETED');assert.equal(all('documents').filter(d=>d.kind==='CEO_REPORT').length,1);
 const count=all('runs').length;await runMeeting(job,execute);assert.equal(all('runs').length,count,'완료 단계 캐시로 중복 모델 호출 방지');
});
test('5. 네 서비스 읽기는 Mock transport로 검증하고 실제 연결로 오인하지 않는다',async()=>{
 for(const service of ['github','gmail','calendar','figma']){
  const result=await readService(service,{},async(s,p,m)=>{assert.equal(s,service);assert.ok(p.startsWith('/'));assert.equal(m,'GET');return {mock:true};});assert.deepEqual(result,{mock:true});
  update('integrations',service,{status:'DISCONNECTED',verifiedAt:null});
 }
});
test('6. 미승인 외부 쓰기·역할 위반·LEVEL3·범위 변경·만료를 차단한다',async()=>{
 const a=proposeTool('github.issue',{repo:'test/repo',title:'검증',body:'검증 내용'},'cto');let calls=0;
 await assert.rejects(()=>executeTool(a.id,async()=>{calls++;return {};}),/CEO 승인/);assert.equal(calls,0);
 assert.throws(()=>validateOperation('gmail.send',{to:'a@example.com',subject:'a',body:'a',purpose:'test'},'cto'),/허용/);
 assert.throws(()=>validateOperation('database.delete',{},'coo'),/지원/);decide(a.id,'APPROVED','');
 assert.throws(()=>consumeApproval(a.id,'tool',a.target,{...a.payload,title:'변조'},a.agentId),/범위/);
 update('approvals',a.id,{expiresAt:'2020-01-01T00:00:00Z'});await assert.rejects(()=>executeTool(a.id,async()=>({})),/CEO 승인/);
});
test('7. 승인 후 정확히 한번 실행하고 감사 로그를 남긴다',async()=>{
 const a=proposeTool('gmail.send',{to:'ceo@example.com',subject:'테스트 제목',body:'테스트 본문',purpose:'승인 흐름 검증'},'cmo');decide(a.id,'APPROVED','');let calls=0;
 const send=async(s:string,p:string,m:string,body:any)=>{calls++;assert.equal(s,'gmail');assert.equal(p,'/gmail/v1/users/me/messages/send');assert.equal(m,'POST');assert.match(Buffer.from(body.raw,'base64url').toString(),/To: ceo@example.com/);return {id:'mock-message'};};
 const result=await executeTool(a.id,send);assert.equal(result.externalId,'mock-message');await assert.rejects(()=>executeTool(a.id,send));assert.equal(calls,1);assert.ok(all('audit').some(x=>x.action==='tool.after'));
});
test('7b. 외부 응답 불명은 UNKNOWN으로 남기고 승인은 재사용하지 않는다',async()=>{
 const a=proposeTool('github.issue',{repo:'test/repo',title:'네트워크 오류',body:'test'},'cto');decide(a.id,'APPROVED','');await assert.rejects(()=>executeTool(a.id,async()=>{throw new Error('timeout');}));assert.equal(all('executions').find(x=>x.approvalId===a.id)!.status,'UNKNOWN');await assert.rejects(()=>executeTool(a.id,async()=>({id:1})));
});
test('8. 다른 Node 프로세스에서 프로젝트·회의·업무·승인 영속성을 확인한다',()=>{
 const script=`const {DatabaseSync}=require('node:sqlite');const d=new DatabaseSync(process.env.AI_UNIVERSE_DB);const count=t=>d.prepare('select count(*) n from '+t).get().n;console.log(JSON.stringify(['projects','meetings','tasks','approvals'].map(count)));`;
 const r=spawnSync(process.execPath,['-e',script],{encoding:'utf8',env:process.env});assert.equal(r.status,0);const counts=JSON.parse(r.stdout);assert.ok(counts.every((n:number)=>n>0));
});
test('9. 월·프로젝트·임원·작업별 예산을 예약 전에 차단한다',()=>{
 const job=createMeeting('예산 테스트','live',1000,'budget');const original=config().monthlyBudget;update('settings','company',{monthlyBudget:10});assert.throws(()=>reserve(job,'cto',11,'live'),/예산/);update('settings','company',{monthlyBudget:original});
 update('projects',job.projectId,{budget:1});assert.throws(()=>reserve(job,'cto',2,'live'),/예산/);update('projects',job.projectId,{budget:30000});
 const old=get('agents','cto').budget;update('agents','cto',{budget:1});assert.throws(()=>reserve(job,'cto',2,'live'),/예산/);update('agents','cto',{budget:old});assert.throws(()=>reserve(job,'cto',1001,'live'),/예산/);
});
test('9b. 실제 호출 예산 미승인 및 payload 변경을 차단한다',async()=>{
 const job=createMeeting('실제 호출 승인','live',1000,'budget-approval');await assert.rejects(()=>runMeeting(job,mock),/CEO 예산 승인/);
 const a=all('approvals').find(a=>a.target===job.id)!;decide(a.id,'APPROVED','');const j=get('jobs',job.id);update('jobs',j.id,{payload:{...j.payload,goal:'변경된 안건'}});await assert.rejects(()=>runMeeting(get('jobs',j.id),mock),/CEO 예산 승인/);
 update('jobs',j.id,{status:'CANCELLED'});
});
test('중복 enqueue·claim 및 만료 lease 복구',()=>{
 const j=createMeeting('중복 테스트','mock',1000,'same-key');assert.equal(createMeeting('중복 테스트','mock',1000,'same-key').id,j.id);
 update('jobs',j.id,{status:'RUNNING',leaseUntil:Date.now()-1});recover();assert.equal(get('jobs',j.id).status,'NEEDS_REVIEW');
});
test('긴급 중지로 예산 예약·외부 실행·queue claim 차단',async()=>{
 const a=proposeTool('figma.comment',{fileKey:'testFile',message:'검토'},'cpo');decide(a.id,'APPROVED','');update('settings','company',{paused:true});assert.equal(claim(),undefined);await assert.rejects(()=>executeTool(a.id,async()=>({})),/긴급 중지/);assert.equal(get('approvals',a.id).status,'APPROVED');update('settings','company',{paused:false});
});
test('공유 지식의 동시 편집 충돌 방지',()=>{const d=get('documents','vision');update('documents',d.id,{content:'새 비전'},d.version);assert.throws(()=>update('documents',d.id,{content:'덮어쓰기'},d.version),/버전 충돌/);});
test('트랜잭션 실패 시 부분 상태 롤백',()=>{const n=all('projects').length;assert.throws(()=>transaction(()=>{insert('projects',{name:'rollback'});throw new Error('rollback');}));assert.equal(all('projects').length,n);});
test('CEO 인증 · 변조 cookie · 만료 · CSRF 검사',()=>{
 process.env.CEO_PASSWORD_HASH=hashPassword('only-test-password');assert.equal(verifyPassword('only-test-password'),true);assert.equal(verifyPassword('wrong'),false);const token=issueSession();assert.equal(validSession(token),true);assert.equal(validSession(token+'tampered'),false);assert.equal(validSession('bad'),false);
 assert.doesNotThrow(()=>assertOrigin(new Request('http://localhost:3000/api/command',{headers:{origin:'http://localhost:3000'}})));assert.throws(()=>assertOrigin(new Request('http://localhost:3000/api/command',{headers:{origin:'https://evil.example'}})));
});
test('영속 스케줄은 같은 회차를 중복 등록하지 않고 실제 실행은 예산 승인 대기',()=>{
 const s=insert('schedules',{name:'주간 회의',goal:'주간 운영 검토',mode:'live',spendLimit:1000,intervalHours:168,nextRunAt:new Date(Date.now()-1000).toISOString(),enabled:true});tickSchedules();tickSchedules();const jobs=all('jobs').filter(j=>j.key.startsWith(`schedule:${s.id}:`));assert.equal(jobs.length,1);assert.equal(jobs[0].status,'APPROVAL_PENDING');
});
