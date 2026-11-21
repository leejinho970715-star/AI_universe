import {NextResponse} from 'next/server';
import {seed} from '../../../agents/registry';
import {workerState} from '../../../lib/readiness';
import {cloudStorage} from '../../../lib/cloud-store';
import {authRequest} from '../../../auth/cloud';
export const runtime='nodejs';export const dynamic='force-dynamic';
export async function GET(){try{
 if(cloudStorage()){
  const response=await authRequest('health');
  return NextResponse.json({ok:response.ok,service:'ai-universe-server',storage:'supabase',database:'CEO_LOGIN_REQUIRED',worker:'OFFLINE'},{status:response.ok?200:503,headers:{'Cache-Control':'no-store'}});
 }
 seed();return NextResponse.json({ok:true,service:'ai-universe-server',storage:'sqlite',worker:workerState().online?'ONLINE':'OFFLINE'},{headers:{'Cache-Control':'no-store'}});
}catch{return NextResponse.json({ok:false,service:'ai-universe-server',error:'DATABASE_UNAVAILABLE'},{status:503});}}
