/** Never expose platform HTML or a raw JSON parser error to the CEO. */
export async function readApiResponse(response: Response): Promise<Record<string, any>> {
  const body = await response.text();
  let data: any;
  try { data = JSON.parse(body); } catch {
    throw new Error(`서버가 정상 응답을 보내지 못했습니다 (HTTP ${response.status}). 서버 상태와 저장소 연결을 확인해 주세요.`);
  }
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    throw new Error('서버 응답 형식이 올바르지 않습니다. 다시 시도해 주세요.');
  }
  if (!response.ok && response.status !== 401) {
    throw new Error(typeof data.error === 'string' ? data.error : `요청에 실패했습니다 (HTTP ${response.status}).`);
  }
  return data;
}

// Polling and mutations share a queue, so one tab cannot race its own save.
let pending: Promise<unknown> = Promise.resolve();
export function requestApi(url: string, options?: RequestInit) {
  const perform = async () => {
    const response = await fetch(url, options);
    return {response, data: await readApiResponse(response)};
  };
  const result = pending.then(perform, perform);
  pending = result.then(() => undefined, () => undefined);
  return result;
}
