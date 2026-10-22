import {test} from 'node:test';
import assert from 'node:assert/strict';
import {extractResearch} from '../src/agents/research';
import {buildDecisionReport} from '../src/orchestration/report';
import {liveFixture,urls} from './fixtures/live';
test('모델 JSON 본문의 URL은 도구 수집 출처로 인정하지 않는다',()=>{const trace=extractResearch([{responseId:'x',output:[{type:'message',content:[{type:'output_text',text:JSON.stringify({sources:[{url:'https://fake.example.test'}]})}]}]}]);assert.deepEqual(trace.sources,[]);assert.equal(trace.searches,0);});
test('호스팅 검색 출처와 호출 수를 수집하되 비HTTP URL은 거부한다',()=>{const t=extractResearch([{output:[{id:'s1',type:'web_search_call',action:{sources:[{url:urls[0]},{url:'javascript:alert(1)'}]}}]}]);assert.equal(t.searches,1);assert.equal(t.sources.length,1);});
test('출처 없는 보고서는 강제로 잠정 결론이 되며 모델의 검증 주장을 신뢰하지 않는다',()=>{const out=liveFixture('synthesis','chief-of-staff');out.recommendation.provisional=false;const r=buildDecisionReport(out,[]);assert.equal(r.status,'PROVISIONAL');assert.ok(r.opportunities.every(o=>o.sourceUrls.length===0&&o.truthVerified===false));assert.ok(r.recommendation.missingEvidence.length>=3);});
test('TOP3 누락·점수 범위·잘못된 수치·가정 누락은 거부한다',()=>{const a=liveFixture('synthesis','chief-of-staff');a.opportunities.pop();assert.throws(()=>buildDecisionReport(a,[]));const b=liveFixture('synthesis','chief-of-staff');b.opportunities[0].scores.demand=101;assert.throws(()=>buildDecisionReport(b,[]));const c=liveFixture('synthesis','chief-of-staff');c.opportunities[0].economics.unitPrice=-1;assert.throws(()=>buildDecisionReport(c,[]));const d=liveFixture('synthesis','chief-of-staff');d.opportunities[0].economics.assumptions=[];assert.throws(()=>buildDecisionReport(d,[]));});
