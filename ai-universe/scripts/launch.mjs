import {spawn} from 'node:child_process';
import {existsSync,mkdirSync,readFileSync,writeFileSync,openSync,closeSync} from 'node:fs';
import {dirname,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const data=resolve(root,'data');mkdirSync(data,{recursive:true});
const base='http://127.0.0.1:3001';
async function healthy(){try{const r=await fetch(base+'/api/state',{signal:AbortSignal.timeout(2000)});const j=await r.json();return [200,401].includes(r.status)&&typeof j.authenticated==='boolean';}catch{return false;}}
function alive(name){try{const pid=Number(readFileSync(resolve(data,name+'.pid'),'utf8'));if(!Number.isInteger(pid)||pid<=0)return false;process.kill(pid,0);return true;}catch{return false;}}
function start(name,args){
 const out=openSync(resolve(data,name+'.log'),'a'),err=openSync(resolve(data,name+'.error.log'),'a');
 try{const child=spawn(process.execPath,args,{cwd:root,env:process.env,detached:true,windowsHide:true,stdio:['ignore',out,err]});
 child.on('error',error=>console.error(name+': '+error.message));
 writeFileSync(resolve(data,name+'.pid'),String(child.pid));child.unref();}finally{closeSync(out);closeSync(err);}
}
if(!existsSync(resolve(root,'.env'))){console.error('npm run setup을 먼저 실행하세요.');process.exit(1);}
if(!existsSync(resolve(root,'.next/BUILD_ID'))){console.error('npm run build를 먼저 실행하세요.');process.exit(1);}
if(!await healthy())start('server',['node_modules/next/dist/bin/next','start','--hostname','127.0.0.1','--port','3001']);
if(!alive('worker'))start('worker',['--env-file-if-exists=.env','--import','tsx','src/workflows/worker.ts']);
let ready=false;for(let i=0;i<30;i++){if(await healthy()){ready=true;break;}await new Promise(r=>setTimeout(r,500));}
if(!ready){console.error('서버 시작 실패. data/server.error.log를 확인하세요.');process.exitCode=1;}
else console.log('AI UNIVERSE 실행 중: '+base+'\n서버와 worker는 창 없이 백그라운드에서 실행됩니다. 로그: data/');
