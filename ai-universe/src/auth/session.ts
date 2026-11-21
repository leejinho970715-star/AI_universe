import { createHmac, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
import { cookies } from 'next/headers';
import {cloudStorage} from '../lib/cloud-store';
import {verifyCloud,refreshCloud} from './cloud';
export async function saveCloudSession(data:{access_token:string;refresh_token:string;expires_in:number}) {
 const jar=await cookies();const options={httpOnly:true,sameSite:'strict' as const,secure:true,path:'/'};
 jar.set('ai-universe-session',data.access_token,{...options,maxAge:data.expires_in});
 jar.set('ai-universe-refresh',data.refresh_token,{...options,maxAge:8*3600});
}
export function hashPassword(password: string, salt = randomBytes(16).toString('hex')) { return `${salt}:${scryptSync(password,salt,64).toString('hex')}`; }
export function verifyPassword(password: string) {
 const expected = process.env.CEO_PASSWORD_HASH || ''; if (!expected.includes(':')) return false;
 const actual = hashPassword(password,expected.split(':')[0]);
 return actual.length===expected.length && timingSafeEqual(Buffer.from(actual),Buffer.from(expected));
}
function sign(s:string) { if (!process.env.SESSION_SECRET || process.env.SESSION_SECRET.length<32) throw new Error('npm run setup으로 로그인 설정이 필요합니다'); return createHmac('sha256',process.env.SESSION_SECRET).update(s).digest('hex'); }
export function issueSession() { const data = `CEO:${Date.now()+8*3600000}:${randomBytes(16).toString('hex')}`; return Buffer.from(`${data}:${sign(data)}`).toString('base64url'); }
export function validSession(token:string) { try {const parts=Buffer.from(token,'base64url').toString().split(':'); const sig=parts.pop()||''; const expected=sign(parts.join(':')); return parts[0]==='CEO' && Number(parts[1])>Date.now() && sig.length===expected.length && timingSafeEqual(Buffer.from(sig),Buffer.from(expected));}catch{return false;} }
export async function requireCEO() {
 const jar=await cookies();let token=jar.get('ai-universe-session')?.value||'';
 if(cloudStorage()) {
  if(await verifyCloud(token))return token;
  const refresh=jar.get('ai-universe-refresh')?.value;
  if(!refresh)throw new Error('UNAUTHORIZED');
  const session=await refreshCloud(refresh);await saveCloudSession(session);return session.access_token;
 }
 if(!validSession(token))throw new Error('UNAUTHORIZED');return token;
}
export function assertOrigin(req:Request) {
 const origin=req.headers.get('origin'),host=req.headers.get('host')||new URL(req.url).host;
 const url=new URL(req.url);
 if(cloudStorage()&&!process.env.APP_ORIGIN){const allowed='https://'+(process.env.VERCEL_PROJECT_PRODUCTION_URL||'aiuniverse-omega.vercel.app');if(origin!==allowed)throw new Error('요청 출처가 허용되지 않습니다');return;}
 if(process.env.APP_ORIGIN){if(origin!==new URL(process.env.APP_ORIGIN).origin)throw new Error('요청 출처가 허용되지 않습니다');return;}
 if (!/^(localhost|127\.0\.0\.1)(:\d+)?$/.test(host)||!origin||origin!==`${url.protocol}//${host}`) throw new Error('요청 출처가 허용되지 않습니다');
}
