// GenRank API v2 호출. 키는 환경 변수에서만 읽고, 어디에도 적거나 출력하지 않는다.
const BASE = 'https://www.genrank.com/api/v2';
const sleep = ms => new Promise(r => setTimeout(r, ms));

export async function get(path, params = {}, { tries = 4, fetchImpl = fetch, wait = sleep } = {}) {
  const key = process.env.GENRANK_API_KEY;
  if (!key) throw new Error('GENRANK_API_KEY 환경 변수가 없습니다. README의 "데이터 새로 받기"를 보세요.');
  const url = `${BASE}${path}?${new URLSearchParams({ ...params, language: 'ko' })}`;
  for (let i = 1; ; i++) {
    let res;
    try {
      res = await fetchImpl(url, { headers: { Authorization: `Bearer ${key}` }, signal: AbortSignal.timeout(60_000) });
    } catch (e) {
      if (i >= tries) throw new Error(`GenRank 연결 실패: ${path} (${e.name})`);
      await wait(2000 * i); continue;
    }
    if (res.ok) return res.json();
    if (res.status === 404) return null;
    const body = await res.json().catch(() => ({}));
    // 하루·한 달 한도가 끝났으면 기다려도 소용없다.
    if (body.code === 'QUOTA_EXCEEDED' || (res.status !== 429 && res.status < 500) || i >= tries)
      throw new Error(`GenRank ${res.status} ${body.code ?? ''}: ${path}`);
    await wait(Math.min(Number(res.headers.get('retry-after')) || 5 * i, 65) * 1000);
  }
}
