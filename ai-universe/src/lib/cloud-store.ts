import {randomUUID} from 'node:crypto';
import {ERP_SUPABASE_URL,ERP_PUBLISHABLE_KEY} from '../auth/cloud';

export type Snapshot = Record<string, Record<string, unknown>[]>;
export type Lease = {revision: number; snapshot: Snapshot};
export interface SnapshotStore {
  acquire(token: string): Promise<Lease>;
  commit(token: string, revision: number, snapshot: Snapshot): Promise<void>;
  release(token: string): Promise<void>;
}
export const cloudStorage = () => process.env.ERP_STORAGE === 'supabase' || process.env.VERCEL === '1';
export function storageConfiguration() {
  return {provider: cloudStorage() ? 'supabase' : 'sqlite', missing: []};
}
export function supabaseStore(token:string): SnapshotStore {
  if(!token)throw new Error('UNAUTHORIZED');
  const origin = new URL(ERP_SUPABASE_URL);
  async function rpc(p_action: string, p_token: string, p_revision = 0, p_snapshot: Snapshot | null = null) {
    let response: Response;
    try {
      response = await fetch(new URL('/rest/v1/rpc/ceo_erp_store',origin), {
        method:'POST', cache:'no-store', signal:AbortSignal.timeout(15000),
        headers:{'Content-Type':'application/json', apikey:ERP_PUBLISHABLE_KEY, Authorization:`Bearer ${token}`},
        body:JSON.stringify({p_action,p_token,p_revision,p_snapshot}),
      });
    } catch { throw new Error('ERP 저장소에 연결하지 못했습니다. 잠시 후 다시 시도해 주세요.'); }
    // Do not include the upstream body: it may contain database details or credentials.
    if (!response.ok) throw new Error(response.status === 409 ? '다른 작업이 처리 중입니다. 잠시 후 다시 시도해 주세요.' : `ERP 저장소 요청에 실패했습니다 (HTTP ${response.status}). DB 상태와 전용 SQL 설치를 확인해 주세요.`);
    const data = await response.json().catch(() => null);
    if (p_action === 'acquire' && (!data || !Number.isSafeInteger(data.revision) || !data.snapshot || typeof data.snapshot !== 'object' || Array.isArray(data.snapshot))) throw new Error('ERP 저장소 응답이 올바르지 않습니다.');
    return data;
  }
  return {acquire:token => rpc('acquire',token), commit:async(token,revision,snapshot)=>{await rpc('commit',token,revision,snapshot);}, release:async token=>{await rpc('release',token);}};
}

/** A database lease serializes CEO mutations across independent Vercel instances.
 * No mutation is acknowledged until the durable commit succeeds. Never retry a
 * command automatically: it may have caused an external side effect.
 */
export async function withSnapshot<T>(store: SnapshotStore, use: (snapshot: Snapshot) => Promise<{result:T; snapshot:Snapshot}>) {
  const token = randomUUID();
  const lease = await store.acquire(token);
  try {
    const {result,snapshot} = await use(lease.snapshot);
    await store.commit(token,lease.revision,snapshot);
    return result;
  } finally { await store.release(token).catch(()=>{}); }
}
