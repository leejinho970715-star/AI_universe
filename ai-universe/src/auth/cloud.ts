// Publishable project configuration. No service-role key or CEO password belongs here.
export const ERP_SUPABASE_URL = 'https://pygkgmigzlcykcajvchp.supabase.co';
export const ERP_PUBLISHABLE_KEY = 'sb_publishable_Gqy9j_Np-7yjlLtaBYFIfA_TyokDpjg';
const ownerEmail = 'ceo-erp-owner@login.enote-labs.invalid';
export async function authRequest(path: string, options: RequestInit = {}) {
  return fetch(ERP_SUPABASE_URL+'/auth/v1/'+path,{
    ...options, cache:'no-store', signal:AbortSignal.timeout(15000),
    headers:{apikey:ERP_PUBLISHABLE_KEY,'Content-Type':'application/json',...options.headers},
  });
}
export async function loginCloud(password:string) {
  const response=await authRequest('token?grant_type=password',{method:'POST',body:JSON.stringify({email:ownerEmail,password})});
  if(!response.ok)throw new Error(response.status===429?'로그인 시도가 많습니다. 잠시 후 다시 시도해 주세요.':'CEO 비밀번호를 확인해 주세요. 인증 서버 연결이 정상인지도 확인이 필요합니다.');
  const data=await response.json();
  if(data.user?.email!==ownerEmail||!data.user?.email_confirmed_at||!data.access_token||!data.refresh_token)throw new Error('CEO 인증을 확인하지 못했습니다.');
  return data as {access_token:string;refresh_token:string;expires_in:number};
}
export async function verifyCloud(token:string) {
  if(!token)return false;
  const r=await authRequest('user',{headers:{Authorization:`Bearer ${token}`}});
  if(!r.ok)return false;
  const user=await r.json();
  return user.email===ownerEmail && !!user.email_confirmed_at;
}
export async function refreshCloud(refresh_token:string) {
  const r=await authRequest('token?grant_type=refresh_token',{method:'POST',body:JSON.stringify({refresh_token})});
  if(!r.ok)throw new Error('UNAUTHORIZED');
  const data=await r.json();
  if(data.user?.email!==ownerEmail||!data.user?.email_confirmed_at||!data.access_token||!data.refresh_token)throw new Error('UNAUTHORIZED');
  return data as {access_token:string;refresh_token:string;expires_in:number};
}
