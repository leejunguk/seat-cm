// 화면 조각을 글자로 만든다. 정적 페이지를 만들 때와 브라우저에서 다시 그릴 때 같은 함수를 쓴다.
import { slack, level, gapText, verdict, tightest, byKnee, byAi, leg, legOf, range, a4, rare } from './fit.js';
import { color } from './seat.js';
export const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
export const kdate = iso => `${+iso.slice(5, 7)}월 ${+iso.slice(8)}일`;
export const planeName = p => p.type ? `${p.type}${p.seats ? ` ${p.seats}석` : ''}${p.ex ? ` (${p.ex})` : ''}` : '직접 넣은 간격';
export const pitchText = p => `좌석 간격 ${range(p.a, p.b)}cm`;
const X = v => Math.max(0, Math.min(100, (v + 10) / 45 * 100)).toFixed(1);
const bar = (g, on) => `<i class="${level(g)}${on ? ' on' : ''}" style="left:${X(g[0] - .6)}%;width:${(X(g[1] + .6) - X(g[0] - .6)).toFixed(1)}%"></i>`;

export const order = (q, by) => [...q.airlines].sort(by === 'ai' ? byAi : byKnee);
export function finding(q) {
  const top = order(q, 'ai')[0], n = order(q, 'knee').findIndex(a => a.id === top.id) + 1;
  return `AI 답에 가장 많이 나온 ${top.name}, 무릎 공간으로는 ${order(q, 'knee').length}곳 중 ${n}번째`;
}
export function ranking(q, s) {
  const l = leg(s.people[s.main]), ai = order(q, 'ai');
  return order(q, s.by).map((a, i) => {
    const open = s.open === a.id, worst = slack(tightest(a.planes), l), r = ai.findIndex(z => z.id === a.id) + 1;
    return `<li data-air="${a.id}"${open ? ' class="open"' : ''}><button type="button" class="air" id="air-${a.id}" aria-expanded="${open}"><span class="no">${i + 1}</span><span class="nm"><b>${a.name}</b>${a.was ? ` <small>${a.was}</small>` : ''}<small class="ct">${s.by === 'ai' ? `AI 답 ${q.total}개 중 ${a.count}개` : `AI 답 순서로는 ${r}번째`}</small></span><span class="cm ${level(worst)}">${gapText(worst)}${a.planes.length > 1 ? `<small>${rare(a.planes)?.rare ?? '제일 좁은 기종'}</small>` : ''}</span><span class="tr"><u style="left:${X(0)}%"></u>${a.planes.map(p => bar(slack(p, l), p.id === s.plane.id)).join('')}</span></button>
<div class="more"${open ? '' : ' hidden'}>${open ? (a.soon ? `<p class="wk soon">${a.soon}</p>` : '') + planes(a, s) + from(a) + weekly(a, q) : ''}</div></li>`;
  }).join('');
}
export const planes = (a, s) => `<div class="pls">${[...a.planes].sort((x, y) => y.a - x.a || y.b - x.b).map(p => { const g = slack(p, leg(s.people[s.main])); return `<button type="button" class="pl" data-plane="${p.id}" id="pl-${p.id}" aria-pressed="${p.id === s.plane.id}"><b>${planeName(p)}</b><span>${range(p.a, p.b)}cm 간격</span><em class="${level(g)}">${gapText(g)}</em></button>`; }).join('')}</div>`;
const link = o => `<a href="${o.url}">${o.name}</a>`;
export const from = a => `<p class="note src">간격 출처: ${[...new Map(a.planes.map(p => [p.from.url, p.from])).values()].map(link).join(', ')}</p>${a.planes.filter(p => p.rare).map(p => `<p class="note">${planeName(p)}: ${p.note}</p>`).join('')}`;
const weekly = (a, q) => { const n = a.weekly.at(-1), was = a.weekly.at(-2); return `<p class="wk"><span class="ws" aria-hidden="true">${a.weekly.map((v, i) => `<i style="height:${Math.round(3 + 23 * v / q.asked[i])}px"></i>`).join('')}</span><span>${kdate(q.latest)} 주 답 ${q.asked.at(-1)}개 중 ${n}개에 나왔습니다. 그 전주는 ${q.asked.at(-2)}개 중 ${was}개. <a href="https://www.genrank.com/ko-kr/q/${q.slug}">GenRank에서 답 보기</a></span></p>`; };

export function people(s) {
  return s.people.map((p, i) => { const g = slack(s.plane, leg(p)); return `<button type="button" class="who" id="who-${i}" data-who="${i}" aria-pressed="${i === s.main}" style="--c:${color(i)}"><i></i><span>${esc(p.n)} ${p.h}</span><em class="${level(g)}">${gapText(g)}</em></button>`; }).join('') + (s.people.length < 6 ? '<button type="button" class="who add" id="add">+ 일행</button>' : '');
}
export function together(s) {
  const r = s.people.map(p => ({ p, v: level(slack(s.plane, leg(p))) })), no = r.filter(x => x.v === 'no'), may = r.filter(x => x.v === 'maybe'), names = l => l.map(x => esc(x.p.n)).join(', ');
  if (s.people.length < 2) return '';
  if (!no.length && !may.length) { const t = [...s.people].sort((a, b) => leg(b) - leg(a))[0]; return `${s.people.length}명 모두 닿지 않습니다. 가장 빠듯한 사람은 ${esc(t.n)}, ${gapText(slack(s.plane, leg(t)))}입니다.`; }
  return [no.length && `${names(no)}: 무릎이 닿습니다.`, may.length && `${names(may)}: 닿을 수도 있습니다.`].filter(Boolean).join(' ');
}
export const where = s => s.plane.type ? `${s.air.name} ${planeName(s.plane)}, ${pitchText(s.plane)}` : `직접 넣은 ${pitchText(s.plane)}`;
export const headline = s => verdict(slack(s.plane, leg(s.people[s.main])));

// 지금 고른 비행기보다 나은 선택: 같은 항공사의 넓은 기종, 같은 질문의 AI 답에 나온 다른 항공사
export function better(q, s) {
  if (!s.plane.type) return '<p>아래 목록에서 비행기를 고르면 더 넓은 선택을 찾아 드립니다.</p>';
  const mid = p => (p.a + p.b) / 2, me = mid(s.plane), out = [], add = d => `약 ${Math.round(d)}cm 넓음`;
  const same = [...s.air.planes].filter(p => mid(p) - me >= 2).sort((a, b) => mid(b) - mid(a))[0];
  if (same) out.push(`<button type="button" class="go" data-air="${s.air.id}" data-plane="${same.id}"><b>${s.air.name} ${planeName(same)}</b><span>${add(mid(same) - me)}</span></button>`);
  for (const a of order(q, 'knee')) { if (a.id === s.air.id || out.length > 2) continue; const t = tightest(a.planes); if (mid(t) - me >= 2) out.push(`<button type="button" class="go" data-air="${a.id}" data-plane="${t.id}"><b>${a.name}</b><span>${rare(a.planes) ? `${rare(a.planes).rare} ` : '제일 좁은 기종도 '}${add(mid(t) - me)}</span></button>`); }
  return out.length ? out.join('') : '<p>이 질문에 나온 항공사 중에서는 이 비행기가 가장 넓은 편입니다.</p>';
}
export const ask = s => { const tall = [...s.people].sort((a, b) => b.h - a.h)[0]; return `안녕하세요. ○월 ○일 ${s.plane.type ? s.air.name : '○○항공'} ○○편을 예약하려고 합니다.\n이 편에 들어가는 비행기의 기종과 총좌석 수, 일반석 앞뒤 간격(피치)을 알려 주세요.\n키 ${tall.h}cm인 사람이 타서 무릎 앞 공간을 미리 확인하려고 합니다.`; };
export const levelOf = s => level(slack(s.plane, leg(s.people[s.main])));
export function says(q, s) {
  const lines = q.says[s.air.id];
  if (!lines?.length) return `<li class="none">최근 9주 답에서 ${s.air.name} 일반석 넓이만 따로 말한 문장은 찾지 못했습니다.</li>`;
  const table = lines.some(l => l.num) ? `<li class="none">이 사이트가 쓰는 표에는 ${s.air.planes.map(p => `${planeName(p)} ${range(p.a, p.b)}cm`).join(', ')}로 적혀 있습니다. 숫자가 다르면 기내 배치가 다른 비행기일 수 있으니 예약한 편으로 확인하세요.</li>` : '';
  return lines.map(l => `<li><q>${esc(l.text)}</q><cite>${esc(l.ai)}, ${kdate(l.week)} 주</cite></li>`).join('') + table;
}
export const counted = q => `${kdate(q.weeks[0])} 주부터 ${kdate(q.latest)} 주까지 GenRank의 <a href="https://www.genrank.com/ko-kr/q/${q.slug}">“${esc(q.question)}”</a>에 쌓인 AI 답 ${q.total}개에서 이름이 나온 답을 셌습니다. 많이 나왔다고 좋은 항공사라는 뜻은 아닙니다. 출처: GenRank.com${q.wide ? '. 장거리라서 통로가 두 개인 큰 비행기만 견줬습니다.' : ''}`;
export const others = q => [q.others.length && `좌석 간격을 확인하지 못해 세우지 않은 항공사: ${q.others.map(o => `${o.name}(${o.count})`).join(', ')}.`, q.small.length && `큰 비행기 자료가 없어 뺀 항공사: ${q.small.join(', ')}.`].filter(Boolean).join(' ');
export const paper = p => { const { d, n, rest } = a4(p); return `벽에 엉덩이를 붙이고 의자에 앉은 뒤, 벽에서 <b>${d}cm</b> 앞에 상자를 세우세요. A4 용지를 길게 ${n}장${rest > 0 ? ` 잇고 ${rest}cm 더 간` : ' 이은'} 자리입니다. 그 상자가 앞좌석 등받이입니다.`; };
export const heightTable = (a, hs = [155, 160, 165, 170, 175, 180, 185, 190, 195]) => `<div class="scroll"><table><thead><tr><th>키</th>${a.planes.map(p => `<th>${planeName(p)}</th>`).join('')}</tr></thead><tbody>${hs.map(h => `<tr><th>${h}cm</th>${a.planes.map(p => { const g = slack(p, legOf(h)); return `<td class="${level(g)}">${gapText(g)}</td>`; }).join('')}</tr>`).join('')}</tbody></table></div>`;
