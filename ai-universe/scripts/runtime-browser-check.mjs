import {createRequire} from 'node:module';
import {readFileSync,mkdirSync} from 'node:fs';
import assert from 'node:assert/strict';
const require=createRequire(import.meta.url);
const {chromium}=require(process.env.PLAYWRIGHT_PATH||'C:/Users/tlscj/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const browser=await chromium.launch({headless:true,channel:'msedge'});
try{const page=await browser.newPage({viewport:{width:1512,height:1100}});const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('http://127.0.0.1:3001/');await page.getByLabel('CEO 비밀번호').fill(readFileSync('CEO-시작-안내.txt','utf8').match(/비밀번호: (.+)/)[1].trim());await page.getByRole('button',{name:'경영 센터 입장'}).click();
 await page.getByRole('heading',{name:'운영 서버 · LIVE 실행 상태'}).waitFor();await page.getByText('LIVE 준비 미완료',{exact:true}).waitFor();
 await page.getByRole('button',{name:'새 프로젝트 지시'}).click();await page.getByLabel('CEO 지시 · 회의 안건').fill('LIVE 설정 누락 차단 검증 · 유료 호출 금지');await page.getByRole('button',{name:'예산 승인 요청 및 안건 등록'}).click();
 const liveError=page.getByRole('alert').filter({hasText:'LIVE 시작 불가'});await liveError.waitFor();const error=await liveError.textContent();assert.ok(error.includes('OPENAI_API_KEY'));await page.getByLabel('닫기',{exact:true}).click();
 const health=await page.request.get('http://127.0.0.1:3001/api/health');assert.equal(health.status(),200);assert.equal((await health.json()).worker,'ONLINE');
 mkdirSync('test-results',{recursive:true});await page.screenshot({path:'test-results/runtime-status.png',fullPage:true});
 await page.setViewportSize({width:390,height:844});assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);assert.deepEqual(errors,[]);console.log('운영 UI 검증 통과: 새 로그인, worker ONLINE, LIVE 준비 미완료/키 누락 표시, LIVE 요청 선행 차단, health 200, 모바일 넘침 없음.');
}finally{await browser.close();}
