import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
process.env.AI_UNIVERSE_DB=join(mkdtempSync(join(tmpdir(),'ai-universe-sdk-')),'sdk.sqlite');
const {Agent,Runner,OpenAIProvider}=await import('@openai/agents');
const {default:OpenAI}=await import('openai');
const {outputSchema}=await import('../src/agents/runtime');
const {roles,instructions}=await import('../src/agents/registry');
test('실제 Agents SDK Runner로 여섯 Agent를 개별 실행한다 (API 응답만 Mock, 유료 호출 없음)',async()=>{
 const calls:any[]=[];
 const client=new OpenAI({apiKey:'mock-not-a-real-key',maxRetries:0,fetch:async(_url,init)=>{
  const body=JSON.parse(String(init?.body));calls.push(body);
  const output={summary:'SDK 프로토콜 테스트 결과',evidence:['Mock API 응답'],dissent:[],participants:[],tasks:[]};
  return new Response(JSON.stringify({id:`resp_${calls.length}`,object:'response',created_at:Math.floor(Date.now()/1000),status:'completed',model:'test-model',output:[{id:`msg_${calls.length}`,type:'message',role:'assistant',status:'completed',content:[{type:'output_text',text:JSON.stringify(output),annotations:[]}]}],usage:{input_tokens:100,output_tokens:50,total_tokens:150,input_tokens_details:{cached_tokens:0},output_tokens_details:{reasoning_tokens:0}}}),{headers:{'content-type':'application/json'}});
 }});
 const runner=new Runner({modelProvider:new OpenAIProvider({openAIClient:client}),tracingDisabled:true});
 const agents=roles.map(r=>new Agent({name:r.id,model:'test-model',instructions:instructions(r.id),outputType:outputSchema,modelSettings:{maxTokens:1800}}));
 assert.equal(new Set(agents).size,6);
 for(const agent of agents){const result=await runner.run(agent,'CEO 요청: 전문 분야의 실행 계획을 제안하세요.',{maxTurns:1});assert.equal((result.finalOutput as any).summary,'SDK 프로토콜 테스트 결과');assert.equal(result.state.usage.inputTokens,100);assert.equal(result.state.usage.outputTokens,50);}
 assert.equal(calls.length,6);for(let i=0;i<calls.length;i++){const serialized=JSON.stringify(calls[i]);assert.ok(serialized.includes(roles[i].title));assert.equal(calls[i].max_output_tokens,1800);}
});
