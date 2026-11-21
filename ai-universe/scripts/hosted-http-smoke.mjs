import assert from 'node:assert/strict';
const origin=process.env.ERP_QA_URL||'https://aiuniverse-omega.vercel.app';
const password=process.env.ERP_QA_PASSWORD;
if(!password)throw new Error('Set ERP_QA_PASSWORD privately; do not pass it as a CLI argument.');
const jar=new Map();
async function request(path,body,options={}) {
 const response=await fetch(origin+path,{method:body?'POST':'GET',headers:{...(body?{'Content-Type':'application/json',Origin:origin}:{}),...(jar.size?{Cookie:[...jar].map(([k,v])=>k+'='+v).join('; ')}:{}),...options.headers},...(body?{body:JSON.stringify(body)}:{})});
 for(const cookie of response.headers.getSetCookie()){
  const [pair]=cookie.split(';'),i=pair.indexOf('=');
  if(/Max-Age=0/i.test(cookie)||!pair.slice(i+1))jar.delete(pair.slice(0,i));else jar.set(pair.slice(0,i),pair.slice(i+1));
 }
 const text=await response.text();let data;try{data=JSON.parse(text);}catch{throw new Error('Non-JSON response on '+path+' HTTP '+response.status);}
 return {response,data};
}
let r=await request('/api/health');assert.equal(r.response.status,200);assert.equal(r.data.storage,'supabase');
r=await request('/api/state');assert.equal(r.response.status,401);
r=await request('/api/command',{action:'login',password:'wrong-qa-password'});assert.notEqual(r.response.status,200);
r=await request('/api/command',{action:'login',password});assert.equal(r.response.status,200);assert.equal(r.data.ok,true);
assert(r.response.headers.getSetCookie().some(x=>/HttpOnly/i.test(x)&&/Secure/i.test(x)&&/SameSite=strict/i.test(x)));
r=await request('/api/state');assert.equal(r.response.status,200);assert.equal(r.data.authenticated,true);assert.equal(r.data.runtime.storage,'supabase');
assert(r.data.agents.some(a=>a.id==='clo'));assert(r.data.documents.length>=29);assert.match(r.response.headers.get('cache-control'),/no-store/);
const record=r.data.documents.find(x=>x.id==='qa-vercel-login');assert(record,'Dedicated QA document must exist; never mutate a customer document.');
const original=record.content,marker='\nHTTP save/reload verification: '+new Date().toISOString();
try {
 r=await request('/api/command',{action:'document',id:record.id,version:record.version,content:original+marker});assert.equal(r.response.status,200);
 r=await request('/api/state');const persisted=r.data.documents.find(x=>x.id===record.id);assert.equal(persisted.content,original+marker);
 r=await request('/api/command',{action:'document',id:record.id,version:record.version,content:'stale overwrite'});assert.notEqual(r.response.status,200);
} finally {
 const current=await request('/api/state');const fresh=current.data.documents.find(x=>x.id===record.id);
 if(fresh?.content===original+marker){const restored=await request('/api/command',{action:'document',id:record.id,version:fresh.version,content:original});assert.equal(restored.response.status,200);}
}
r=await request('/api/command',{action:'login',password},{headers:{Origin:'https://untrusted.example'}});assert.notEqual(r.response.status,200);
r=await request('/api/command',{action:'logout'});assert.equal(r.response.status,200);
r=await request('/api/state');assert.equal(r.response.status,401);
jar.set('ai-universe-session','forged-token');r=await request('/api/state');assert.equal(r.response.status,401);
console.log(JSON.stringify({origin,health:'passed',passwordLogin:'passed',privateCookies:'passed',recordsReload:'passed',saveAndReload:'passed',staleVersionRejected:'passed',crossOriginRejected:'passed',logout:'passed',forgedCookieRejected:'passed',paidCalls:0}));
