import {createServer} from 'node:http';
import {readFileSync,existsSync,mkdirSync,statSync} from 'node:fs';
import {resolve,extname,sep} from 'node:path';
import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
const require=createRequire(import.meta.url);
const {chromium}=require(process.env.PLAYWRIGHT_PATH||'C:/Users/tlscj/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const root=resolve('out-pages');
const server=createServer((req,res)=>{const path=new URL(req.url,'http://localhost').pathname;if(!path.startsWith('/AI_universe/')){res.writeHead(404).end();return;}const file=resolve(root,decodeURIComponent(path.slice('/AI_universe/'.length))||'index.html');if(!file.startsWith(root+sep)||!existsSync(file)||!statSync(file).isFile()){res.writeHead(404).end();return;}res.setHeader('Content-Type',({'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css','.png':'image/png'})[extname(file)]||'application/octet-stream');res.end(readFileSync(file));});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const browser=await chromium.launch({headless:true,channel:'msedge'});
try{
 const page=await browser.newPage({viewport:{width:1512,height:1100}}),errors=[],apiRequests=[];
 page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>{if(new URL(r.url()).pathname.startsWith('/api/'))apiRequests.push(r.url());});
 const base=process.env.PAGES_TEST_URL||`http://127.0.0.1:${server.address().port}/AI_universe/`;
 await page.goto(base);await page.locator('.public-demo-banner').waitFor();
 await page.locator('.executive img').first().waitFor();await page.waitForFunction(()=>[...document.querySelectorAll('.executive img')].every(i=>i.complete&&i.naturalWidth>0));assert.equal(await page.locator('.executive').count(),6);
 assert.equal(await page.getByLabel('CEO 비밀번호').count(),0);
 for(const name of ['AI 임원진','임원 회의실','프로젝트 · 업무','CEO 승인 센터','회사 지식','서비스 연동','성과 · 사용량','회사 설정','대시보드']){await page.locator('nav button').filter({hasText:name}).click();await page.locator('h1').waitFor();}
 await page.locator('nav button').filter({hasText:'임원 회의실'}).click();assert.equal(await page.locator('.chat-message').count(),12);assert.equal(new Set(await page.locator('.speaker b').allTextContents()).size,6);
 mkdirSync('test-results',{recursive:true});await page.screenshot({path:'test-results/pages-boardroom.png',fullPage:true});
 await page.locator('nav button').filter({hasText:'CEO 승인 센터'}).click();await page.getByRole('button',{name:'승인',exact:true}).first().click();
 await page.locator('nav button').filter({hasText:'프로젝트 · 업무'}).click();for(let i=0;i<5;i++)await page.getByRole('button',{name:'검토 완료',exact:false}).first().click();
 await page.reload();await page.locator('.public-demo-banner').waitFor();const raw=await page.evaluate(()=>JSON.parse(localStorage.getItem('ai-universe-public-demo-v1')));assert.ok(raw.tasks.every(t=>t.status==='COMPLETED'));assert.equal(raw.projects[0].status,'COMPLETED');
 await page.locator('nav button').filter({hasText:'서비스 연동'}).click();await page.getByRole('button',{name:'읽기 연결 검증'}).first().click();await page.getByRole('alert').filter({hasText:'공개 데모에서는 외부 서비스에 접근하지 않습니다'}).waitFor();
 await page.getByRole('button',{name:'새 프로젝트 지시'}).click();assert.equal(await page.getByLabel('실행 방식').inputValue(),'mock');assert.equal(await page.locator('option[value=live]').evaluate(o=>o.disabled),true);await page.getByLabel('닫기',{exact:true}).click();
 await page.locator('nav button').filter({hasText:'대시보드'}).click();await page.screenshot({path:'test-results/pages-dashboard.png',fullPage:true});await page.setViewportSize({width:390,height:844});assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
 assert.deepEqual(errors,[]);assert.deepEqual(apiRequests,[]);console.log('Pages 브라우저 검증 통과: 9개 메뉴, 6개 이미지, 12개 발언, 승인/업무/저장 복구, 외부 실행 차단, API 요청 0건, 모바일 넘침 없음.');
}finally{await browser.close();server.close();}
