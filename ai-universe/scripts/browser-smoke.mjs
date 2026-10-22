import {createRequire} from 'node:module';
import {readFileSync,mkdirSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const require=createRequire(import.meta.url);
const {chromium}=require(process.env.PLAYWRIGHT_PATH||'C:/Users/tlscj/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const browser=await chromium.launch({headless:true,channel:'msedge'});
const page=await browser.newPage({viewport:{width:1512,height:1100},deviceScaleFactor:1});
const failures=[];page.on('pageerror',e=>failures.push(e.message));
await page.goto(process.env.TEST_BASE_URL||'http://127.0.0.1:3001');
await page.getByLabel('CEO 비밀번호').waitFor();
const password=readFileSync('CEO-시작-안내.txt','utf8').match(/비밀번호: (.+)/)[1].trim();
await page.getByLabel('CEO 비밀번호').fill(password);await page.getByRole('button',{name:'경영 센터 입장'}).click();
await page.getByRole('heading',{name:'대표님, 오늘도 함께 시작해요.'}).waitFor();
mkdirSync('test-results',{recursive:true});await page.screenshot({path:'test-results/dashboard.png',fullPage:true});
for(const menu of ['AI 임원진','임원 회의실','프로젝트 · 업무','CEO 승인 센터','회사 지식','서비스 연동','성과 · 사용량','회사 설정','대시보드']){await page.locator('nav button').filter({hasText:menu}).click();await page.getByRole('heading',{name:menu==='대시보드'?/대표님, 오늘도 함께 시작해요/:menu,exact:menu!=='대시보드'}).waitFor();}
await page.getByRole('button',{name:'새 프로젝트 지시'}).click();await page.getByLabel('CEO 지시 · 회의 안건').fill('[MOCK 검증] AI SaaS 출시를 위한 전략·제품·기술·마케팅·운영 계획');await page.getByLabel('실행 방식').selectOption('mock');await page.getByRole('button',{name:'MOCK 검증 시작'}).click();
await page.locator('.chat-message.resolution').waitFor({timeout:60000});assert.equal(await page.locator('.chat-message').count(),12);await page.screenshot({path:'test-results/boardroom.png',fullPage:true});
const names=await page.locator('.speaker b').allTextContents();assert.equal(new Set(names).size,6);
await page.locator('nav button').filter({hasText:'CEO 승인 센터'}).click();await page.getByRole('button',{name:'승인',exact:true}).first().click();await page.getByText('승인 사용됨',{exact:true}).first().waitFor();
await page.locator('nav').getByRole('button',{name:'프로젝트 · 업무',exact:true}).click();await page.getByRole('button',{name:'검토 완료',exact:false}).first().waitFor({timeout:20000});
for(let i=0;i<5;i++){const b=page.getByRole('button',{name:'검토 완료',exact:false}).first();await b.waitFor({timeout:20000});await b.click();await page.waitForTimeout(1800);}
await page.locator('nav').getByRole('button',{name:'회사 지식',exact:true}).click();assert.ok(await page.locator('.doc-item').count()>=14);
await page.locator('nav').getByRole('button',{name:'대시보드',exact:true}).click();await page.getByLabel('화면 테마 변경').click();await page.screenshot({path:'test-results/dashboard-light.png',fullPage:true});await page.getByLabel('화면 테마 변경').click();
await page.setViewportSize({width:390,height:844});await page.screenshot({path:'test-results/mobile.png',fullPage:true});const overflow=await page.evaluate(()=>document.documentElement.scrollWidth>window.innerWidth);assert.equal(overflow,false,'모바일 가로 넘침');
await page.setViewportSize({width:1512,height:1100});await page.locator('nav').getByRole('button',{name:'대시보드',exact:true}).click();await page.screenshot({path:'test-results/dashboard.png',fullPage:true});
assert.deepEqual(failures,[]);writeFileSync('test-results/browser.json',JSON.stringify({passed:true,pages:9,meetingMessages:12,uniqueExecutiveSpeakers:6,tasksReviewed:5,mobileOverflow:overflow,pageErrors:failures},null,2));console.log('Browser smoke: 9개 화면, 로그인, Mock 회의 12개 발언/6명, 결의안 승인, 5개 업무 검토, 라이트/다크, 모바일 검증 통과');await browser.close();
