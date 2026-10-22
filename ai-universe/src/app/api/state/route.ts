import { NextResponse } from 'next/server';
import { all,config } from '../../../lib/db';
import { seed,instructions } from '../../../agents/registry';
import { requireCEO } from '../../../auth/session';
export const runtime='nodejs';export const dynamic='force-dynamic';
export async function GET(){try{await requireCEO();seed();const tables=['agents','projects','tasks','meetings','messages','approvals','documents','decisions','runs','usage','jobs','audit','executions','schedules'] as const;const data=Object.fromEntries(tables.map(t=>[t,all(t)]));
 const integrations=all('integrations').map(i=>({...i,configured:i.id==='github'?!!process.env.GITHUB_TOKEN:i.id==='figma'?!!process.env.FIGMA_TOKEN:!!(process.env.GOOGLE_CLIENT_ID&&process.env.GOOGLE_CLIENT_SECRET&&process.env.GOOGLE_REFRESH_TOKEN)}));
 return NextResponse.json({authenticated:true,...data,integrations,settings:config(),runtime:{apiConfigured:!!process.env.OPENAI_API_KEY,modelConfigured:!!process.env.OPENAI_MODEL,mode:process.env.AGENT_MODE||'live'},roles:all('agents').map(a=>({id:a.id,content:instructions(a.id)}))},{headers:{'Cache-Control':'no-store'}});
 }catch{return NextResponse.json({authenticated:false},{status:401});}}
