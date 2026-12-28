// 질문마다 최근 9주 AI 답을 받아 data/answers/<path>/<주>.json 으로 저장한다.
// 이미 받은 주는 다시 부르지 않으므로, 매주 돌리면 새 주만 추가된다.
import { mkdir, readFile, writeFile, access } from 'node:fs/promises';
import { get } from '../lib/genrank.mjs';

const WEEKS = 9, GAP_MS = 2100; // 분당 30회 한도 안에서
const root = new URL('../data/', import.meta.url);
const questions = JSON.parse(await readFile(new URL('questions.json', root)));
const exists = u => access(u).then(() => true, () => false);
const back = (iso, n) => new Date(Date.parse(iso + 'T00:00:00Z') - n * 7 * 864e5).toISOString().slice(0, 10);

let added = 0, failed = 0;
async function save(q, res) {
  const dir = new URL(`answers/${q.path}/`, root);
  await mkdir(dir, { recursive: true });
  const names = Object.fromEntries(res.models.map(m => [m.model_id, m.name]));
  const answers = res.responses.filter(r => r.status === 'ok' && r.response_text?.trim())
    .map(r => ({ ai: names[r.model_id] ?? r.model_id, id: r.model_id, text: r.response_text }));
  if (!answers.length) { console.log(`  ${q.path} ${res.week_start}: 답이 비어 있어 건너뜀`); return; }
  await writeFile(new URL(`${res.week_start}.json`, dir), JSON.stringify({ question: res.question.text, slug: q.slug, week: res.week_start, measured_at: res.meta.measured_at, answers }, null, 1) + '\n');
  added++; console.log(`  ${q.path} ${res.week_start}: 답 ${answers.length}개`);
}
for (const q of questions) {
  try {
    const latest = await get(`/questions/${q.slug}/results`); await new Promise(r => setTimeout(r, GAP_MS));
    if (!latest) { console.warn(`${q.path}: 질문을 찾을 수 없음`); failed++; continue; }
    if (!await exists(new URL(`answers/${q.path}/${latest.week_start}.json`, root))) await save(q, latest);
    for (let i = 1; i < WEEKS; i++) {
      const week = back(latest.week_start, i);
      if (await exists(new URL(`answers/${q.path}/${week}.json`, root))) continue;
      const res = await get(`/questions/${q.slug}/results`, { week }); await new Promise(r => setTimeout(r, GAP_MS));
      if (res && res.week_start === week) await save(q, res);
    }
  } catch (e) { console.error(`${q.path}: ${e.message}`); failed++; }
}
console.log(`새로 저장한 주 ${added}개, 실패한 질문 ${failed}개`);
if (failed) process.exitCode = 1; // 실패해도 이미 저장된 주로 화면은 그대로 만들어진다.
