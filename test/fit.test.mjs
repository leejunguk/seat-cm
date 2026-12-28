import test from 'node:test';
import assert from 'node:assert/strict';
import { slack, level, verdict, gapText, tightest, byKnee, byAi, legOf, a4 } from '../src/fit.js';
import { AIRLINES, CODE } from '../data/planes.mjs';
import { load, seatLines } from '../lib/derive.mjs';
import { cabin } from '../src/seat.js';
import { ics, remindOn } from '../src/ics.js';
import { order, finding } from '../src/view.js';

test('키 172cm가 간격 73cm에 앉으면 7~11cm 남는다', () => { assert.equal(legOf(172), 58); assert.deepEqual(slack({ a: 73, b: 73 }, 58), [7, 11]); });
test('닿음, 닿을 수 있음, 빠듯함, 여유를 가른다', () => {
  assert.deepEqual([[-5, -1], [-2, 2], [3, 7], [7, 11]].map(level), ['no', 'maybe', 'tight', 'ok']);
  assert.equal(verdict([-5, 0]), '무릎이 앞좌석에 닿아요'); assert.equal(gapText([-1, 2]), '닿거나 2cm'); assert.equal(gapText([5, 5]), '5cm');
});
test('키가 클수록, 간격이 좁을수록 남는 자리가 준다', () => { for (let h = 146; h <= 200; h++) assert.ok(slack({ a: 76, b: 79 }, legOf(h))[0] <= slack({ a: 76, b: 79 }, legOf(h - 1))[0]); });
test('좌석 표: 번호가 겹치지 않고 값이 말이 된다', () => {
  const all = AIRLINES.flatMap(a => a.planes); assert.equal(new Set(all.map(p => p.id)).size, all.length); assert.equal(AIRLINES.length, 10);
  for (const p of all) { assert.ok(p.a <= p.b && p.a >= 68 && p.b <= 96, p.id); assert.ok(CODE[p.type]); assert.match(p.from.url, /^https:/, p.id); }
});
test('항공사는 가장 좁은 기종으로 견준다', () => assert.equal(tightest(AIRLINES.find(a => a.id === 'airseoul').planes).a, 71));
test('곧 없어질 한 대는 항공사 비교에서 뺀다', () => { const p = AIRLINES.find(a => a.id === 'airpremia').planes; assert.equal(tightest(p).a, 84); assert.equal(tightest(p.filter(x => x.rare)).a, 78); });
test('아시아나로 나온 답은 대한항공으로 한 번만 센다', async () => { for (const q of await load()) assert.equal(q.airlines.find(a => a.id === 'koreanair').count, q.answers.filter(a => /대한항공|아시아나/.test(a.text)).length); });
test('달력 알림은 출발 사흘 전, 이미 지났으면 오늘', () => {
  assert.equal(remindOn('2027-03-02', '2026-12-28'), '2027-02-27'); assert.equal(remindOn('2026-12-30', '2026-12-28'), '2026-12-28');
  const f = ics({ fly: '2027-03-02', today: '2026-12-28', where: '대한항공 B787-9 278석, 좌석 간격 81cm', url: 'https://example.com/#p=%EB%82%98.172' });
  assert.match(f, /DTSTART;VALUE=DATE:20270227\r\nDTEND;VALUE=DATE:20270228\r\n/); for (const l of f.split('\r\n')) assert.ok(Buffer.byteLength(l) <= 75, l);
  assert.match(f.replace(/\r\n /g, ''), /278석\\, 좌석/);
});
test('저장된 답에서 두 순서가 실제로 다르게 나온다', async () => {
  const qs = await load(); assert.equal(qs.length, 4);
  for (const q of qs) {
    const ai = order(q, 'ai'), knee = order(q, 'knee'); assert.equal(ai.length, knee.length); assert.ok(q.total > 0);
    for (let i = 1; i < ai.length; i++) { assert.ok(ai[i - 1].count >= ai[i].count); assert.ok(tightest(knee[i - 1].planes).a >= tightest(knee[i].planes).a); }
    assert.notDeepEqual(ai.map(a => a.id), knee.map(a => a.id)); assert.match(finding(q), /번째$/);
    for (const a of q.airlines) assert.ok(a.weekly.every((v, i) => v <= q.asked[i]));
  }
});
test('옛 티웨이 이름으로 나온 답도 트리니티항공으로 센다', async () => { const q = (await load())[0], n = q.answers.filter(a => /티웨이|트리니티/.test(a.text)).length; assert.equal(q.airlines.find(a => a.id === 'trinity').count, n); });
test('좌석 문장에는 다른 항공사나 비즈니스석 이야기가 섞이지 않는다', async () => {
  const all = (await load()).flatMap(q => q.answers);
  for (const a of AIRLINES) for (const l of seatLines(all, a)) { assert.match(l.text, new RegExp(a.re)); assert.doesNotMatch(l.text, /비즈니스|퍼스트|https?:/); }
});
test('그림 속 무릎 간격은 계산값 범위 안에 있다', () => { const s = cabin({ plane: { a: 84, b: 84 }, people: [{ n: '나', h: 172 }] }); const [, x, w] = s.match(/<rect x="([\d.]+)" y="59" width="([\d.]+)" height="17"/); const [lo, hi] = slack({ a: 84, b: 84 }, 58); assert.ok(+x === 92 && +w >= lo && +w <= hi); });
test('A4로 재는 거리', () => assert.deepEqual(a4({ a: 73, b: 76 }), { d: 69, n: 2, rest: 10 }));
