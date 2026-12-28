// data/ 의 저장된 답을 읽어 dist/ 에 완성된 HTML을 만든다. 네트워크도 키도 쓰지 않는다.
//   SITE_URL=https://example.com BASE_PATH=/seat/ node scripts/build.mjs
import { mkdir, readFile, rm, writeFile, copyFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import * as esbuild from 'esbuild';
import { load, seatLines } from '../lib/derive.mjs';
import { card } from '../lib/card.mjs';
import { AIRLINES, CODE, TABLE, SRC, MERGED, MERGING } from '../data/planes.mjs';
import { H, LEG, BACK, RATIO, legOf, slack, tightest, rare, level, verdict, range } from '../src/fit.js';
import { cabin, LIVE, color } from '../src/seat.js';
import * as V from '../src/view.js';

const root = new URL('../', import.meta.url), out = new URL('dist/', root), one = new URL('preview/', root);
const SITE = (process.env.SITE_URL ?? 'http://localhost:4200').replace(/\/$/, ''), BASE = `/${(process.env.BASE_PATH ?? '').replace(/^\/|\/$/g, '')}/`.replace('//', '/');
const NAME = '앞좌석까지 몇 cm', { esc, kdate } = V, HEIGHTS = [155, 160, 165, 170, 175, 180, 185, 190, 195];
const PEOPLE = [{ n: '나', h: 172 }, { n: '일행', h: 183 }];

const full = await load(), everything = full.flatMap(q => q.answers);
const says = Object.fromEntries(AIRLINES.map(a => [a.id, seatLines(everything, a)]));
const qs = full.map(({ answers, slug, path, short, wide, question, weeks, latest, asked, total, airlines, small, others }) => ({ slug, path, short, wide, question, weeks, latest, asked, total, airlines, small, others, says }));
if (!everything.length) throw new Error('data/answers 가 비어 있습니다. npm run collect 를 먼저 돌리세요.');
for (const d of [out, one]) { await rm(d, { recursive: true, force: true }); await mkdir(d, { recursive: true }); }
await mkdir(new URL('assets/', out)); await mkdir(new URL('og/', out));

let fontCss = '';
for (const [pkg, w] of [['do-hyeon', 400], ['ibm-plex-sans-kr', 400], ['ibm-plex-sans-kr', 600]]) {
  const css = await readFile(new URL(`node_modules/@fontsource/${pkg}/${w}.css`, root), 'utf8');
  await Promise.all([...css.matchAll(/url\(\.\/files\/([\w-]+\.woff2)\)/g)].map(([, f]) => copyFile(new URL(`node_modules/@fontsource/${pkg}/files/${f}`, root), new URL(`assets/${f}`, out))));
  fontCss += css.replace(/url\(\.\/files\/([\w-]+\.woff2)\)/g, 'url(./$1)').replace(/,\s*url\([^)]*\.woff\)\s*format\(['"]woff['"]\)/g, '');
}
const built = await esbuild.build({ entryPoints: { main: fileURLToPath(new URL('src/main.js', root)) }, bundle: true, format: 'esm', minify: true, target: 'es2022', outdir: fileURLToPath(new URL('assets/', out)), entryNames: '[name]-[hash]', metafile: true, legalComments: 'none' });
const js = Object.keys(built.metafile.outputs)[0].split('/').pop(), style = await readFile(new URL('src/style.css', root), 'utf8');
const min = async s => (await esbuild.transform(s, { loader: 'css', minify: true })).code;
await writeFile(new URL('assets/style.css', out), await min(fontCss + style));

const top = `<header class="top"><div class="wrap"><a class="brand" href="${BASE}">${NAME}</a><a href="${BASE}about/">자료와 계산</a></div></header>`;
const foot = `<footer><div class="wrap"><p>AI 답 출처: <a href="https://www.genrank.com/">GenRank.com</a></p><p>좌석 간격은 <a href="${TABLE.url}">${TABLE.name}</a>를 바탕으로 기사와 정리 글에서 채웠습니다. 항공사를 열면 출처가 나옵니다.</p><p>계산은 어림입니다. 기내 배치는 바뀔 수 있으니 예약한 편으로 확인하세요.</p></div></footer>`;
const json = d => `<script type="application/json" id="data">${JSON.stringify(d).replaceAll('<', '\\u003c')}</script>`;
const urls = [];
async function page(path, { title, desc, img = 'home', body, data, index = true }) {
  const canon = SITE + BASE + path; if (index) urls.push(canon);
  const ld = index ? `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@type': 'WebPage', name: title, description: desc, url: canon, inLanguage: 'ko', citation: ['https://www.genrank.com/', TABLE.url] }).replaceAll('<', '\\u003c')}</script>` : '';
  const dir = new URL(path === '404' ? '' : path, out); await mkdir(dir, { recursive: true });
  await writeFile(new URL(path === '404' ? '404.html' : 'index.html', dir), `<!doctype html>
<html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title><meta name="description" content="${esc(desc)}">
${index ? `<link rel="canonical" href="${canon}">` : '<meta name="robots" content="noindex">'}
<meta property="og:type" content="website"><meta property="og:locale" content="ko_KR"><meta property="og:site_name" content="${NAME}"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:url" content="${canon}">
<meta property="og:image" content="${SITE + BASE}og/${img}.png"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#93d2fb"><link rel="icon" href="${BASE}icon.svg" type="image/svg+xml"><link rel="stylesheet" href="${BASE}assets/style.css">${ld}</head>
<body>${top}<main>${body}</main>${foot}${data ? `${json(data)}<script type="module" src="${BASE}assets/${js}"></script>` : ''}</body></html>`);
}

// 같은 기종인데 좌석 수가 달라 간격도 다른 예
const ke = AIRLINES.find(a => a.id === 'koreanair').planes.filter(p => p.type === 'B787-9').sort((x, y) => x.seats - y.seats), twin = `대한항공 B787-9도 ${ke.map(p => `${p.seats}석은 ${range(p.a, p.b)}cm`).join(', ')} 간격입니다.`;
// 자바스크립트가 돌기 전에도 같은 내용이 보이도록 같은 함수로 미리 채워 둔다.
function app(q, { h1, sub, air, height, tabs = true, extra = '' }) {
  const a = q.airlines.find(x => x.id === air) ?? V.order(q, 'ai')[0], people = PEOPLE.map((p, i) => i || !height ? p : { ...p, h: height });
  const s = { by: 'ai', open: air ?? null, people, main: 0, air: a, plane: tightest(a.planes) }, me = people[0];
  return `<div class="lede"><div class="wrap"><h1>${h1}</h1><p>${sub}</p></div></div>
<div class="see"><section class="stage" id="stage" aria-label="좌석 그림"><svg id="cabin" viewBox="0 -34 156 160" role="img" aria-label="선택한 비행기 좌석에 앉은 옆모습">${cabin({ plane: s.plane, people, main: 0, c: LIVE })}</svg><div class="wrap cap" aria-live="polite"><p id="verdict" data-level="${V.levelOf(s)}">${V.headline(s)}</p><p id="where">${V.where(s)}</p></div></section>
<div class="wrap two"><section aria-labelledby="hp"><h2 id="hp">누가 타나요</h2><div class="chips" id="people">${V.people(s)}</div><p id="together">${V.together(s)}</p>
<div id="me" style="--c:${color(0)}"><div class="nm1"><label for="name">이름</label><input id="name" maxlength="8" value="${esc(me.n)}" autocomplete="off"><button type="button" class="txt" id="del">빼기</button></div>
<div class="f"><label for="h">키</label><output id="hOut" for="h">${me.h}cm</output><input type="range" id="h" min="${H[0]}" max="${H[1]}" value="${me.h}"></div>
<details><summary>다리 길이를 직접 넣기</summary><div class="f"><label for="l">엉덩이 끝에서 무릎 앞까지</label><output id="lOut" for="l">${legOf(me.h)}cm</output><input type="range" id="l" min="${LEG[0]}" max="${LEG[1]}" value="${legOf(me.h)}"></div><p class="note" id="lNote" hidden>직접 넣은 길이로 계산하고 있습니다. 키를 움직이면 다시 어림합니다.</p><p class="note">벽에 엉덩이를 붙이고 앉아 벽에서 무릎 앞까지 재면 됩니다.</p></details></div>
<details class="ownbox"><summary>목록에 없는 비행기 넣기</summary><p class="note">항공사가 알려 준 좌석 간격을 넣으세요. 1인치는 2.54cm입니다.</p><div class="f"><label for="own">좌석 앞뒤 간격</label><output id="ownOut" for="own">78cm</output><input type="range" id="own" min="68" max="96" value="78"></div></details>
<p class="note" style="margin-top:12px">키로 다리 길이를 어림한 값입니다. 같은 키라도 몇 cm씩 다르고, 엉덩이를 앞으로 빼고 앉으면 그만큼 줄어듭니다. 이름과 키는 이 기기에만 저장합니다.</p></section>
<section class="rank" id="rank" aria-labelledby="finding">${tabs ? `<nav class="qs" aria-label="AI에게 물은 질문">${qs.map(x => `<a href="${BASE}${x === qs[0] ? '' : `q/${x.path}/`}#rank" data-q="${x.path}"${x === q ? ' aria-current="true"' : ''}>${x.short}</a>`).join('')}</nav>` : ''}
<h2 id="finding">${V.finding(q)}</h2><div class="by"><button type="button" data-by="ai" aria-pressed="true">AI 답에 많이 나온 순</button><button type="button" data-by="knee" aria-pressed="false">무릎 공간 넓은 순</button></div>
<p class="key"><u></u>빨간 선이 앞좌석, 막대는 기종마다 남는 자리</p><ol id="list">${V.ranking(q, s)}</ol>
<p class="note" id="count" style="margin-top:14px">${V.counted(q)}</p><p class="note" id="others">${V.others(q)}</p></section></div></div>
${extra}
<section class="part wrap"><h2>예약하기 전에</h2><div class="cols"><div><h3>더 넓은 자리</h3><div id="better">${V.better(q, s)}</div></div>
<div><h3>내가 탈 비행기 알아보기</h3><p>예약 화면의 항공편 상세에 기종 이름이나 세 글자 코드가 있습니다. 같은 기종도 총좌석 수가 많으면 대개 더 좁습니다. ${twin}</p><p class="codes">${Object.entries(CODE).map(([t, c]) => `<span><b>${c}</b> ${t}</span>`).join('')}</p></div>
<div><h3>항공사에 이렇게 물어보세요</h3><textarea id="msg" readonly aria-label="항공사에 물어볼 글">${esc(V.ask(s))}</textarea><button type="button" class="act" id="copy">물어볼 글 복사</button><button type="button" class="act plain" id="share">일행에게 보내기</button></div>
<div><h3>출발 사흘 전에 다시 보기</h3><p>예약한 뒤에 비행기가 바뀌기도 합니다. 출발 날짜를 넣으면 기종을 다시 확인하라는 알림을 달력에 넣을 수 있습니다.</p><div class="cal"><label for="fly">출발 날짜</label><input type="date" id="fly"><button type="button" class="act" id="cal">달력 파일 받기</button></div><p class="note" id="calNote" aria-live="polite">지금 고른 비행기와 일행의 키가 담긴 주소도 함께 들어갑니다.</p></div>
<div><h3>그래도 좁다면 비상구석</h3><p>앞이 넓은 대신 추가 요금이 붙고, 15세 미만이나 임산부는 앉을 수 없습니다. 비상 때 승객을 도울 수 있어야 합니다. 수속은 공항 카운터에서만 하고, 현장에서 거절되면 요금을 돌려받지 못할 수 있습니다.</p><p class="note">항공사마다 다릅니다. <a href="https://www.hankyung.com/article/202511205077g">한국경제 2025년 11월 기사</a></p></div></div></section>
<section class="part wrap"><h2>AI는 <span id="saysName">${a.name}</span> 좌석을 이렇게 말했습니다</h2><ul class="says" id="says">${V.says(q, s)}</ul></section>
<section class="part wrap"><h2>의자 하나로 미리 앉아 보기</h2><p id="paper">${V.paper(s.plane)}</p></section>`;
}
const links = `<section class="part wrap"><h2>항공사별, 키별로 보기</h2><div class="links">${AIRLINES.map(a => `<a href="${BASE}air/${a.id}/">${a.name}</a>`).join('')}</div><div class="links">${HEIGHTS.map(h => `<a href="${BASE}height/${h}/">키 ${h}cm</a>`).join('')}</div></section>`;
const payload = (q, more) => ({ name: NAME, people: PEOPLE, qs: [q], ...more });
const jobs = [], og = (name, o) => jobs.push(card(o).then(b => writeFile(new URL(`og/${name}.png`, out), b)));

const H1 = 'AI가 말한 항공사, 내 무릎은 들어갈까', SUB = '항공권을 결제하기 전에 키를 맞춰 보세요. 앞좌석까지 몇 cm 남는지 비행기마다 보여 줍니다.', budget = qs[0];
for (const q of qs) {
  const home = q === budget, t = V.order(q, 'ai')[0], w = V.order(q, 'knee')[0], img = home ? 'home' : `q-${q.path}`;
  await page(home ? '' : `q/${q.path}/`, { title: home ? `${NAME} | AI가 말한 항공사, 이코노미석 무릎 공간 비교` : `${q.short} 좋은 항공사, 이코노미석 무릎 공간은? | ${NAME}`, desc: `“${q.question}”에 AI가 답한 항공사 ${q.airlines.length}곳을 이코노미석 앞뒤 간격으로 다시 세웠습니다. 답에 가장 많이 나온 곳은 ${t.name}, 무릎 공간이 가장 넓은 곳은 ${w.name}입니다.`, img, data: payload(q), body: app(q, { h1: H1, sub: SUB, extra: '' }) + links });
  og(img, { plane: tightest(t.planes), people: PEOPLE, title: home ? H1 : `${q.short} 좋은 항공사, 무릎 공간은?`, line: `키 172cm가 ${t.name}에 앉으면` });
}
for (const a of AIRLINES) {
  const n = tightest(a.planes), w = [...a.planes].sort((x, y) => y.a - x.a)[0], rows = a.planes.map(p => `<tr><th>${V.planeName(p)}</th><td>${p.type ? CODE[p.type] : ''}</td><td>${range(p.a, p.b)}cm</td><td>${p.width ? `${p.width}cm` : '모름'}</td><td><a href="${p.from.url}">${p.from.name}</a></td></tr>`).join(''),
    notes = a.planes.filter(p => p.note).map(p => `<p class="note">${V.planeName(p)}: ${p.note}</p>`).join('') + (a.soon ? `<p class="note">${a.soon} <a href="${(a.id === 'koreanair' ? MERGED : MERGING).url}">${(a.id === 'koreanair' ? MERGED : MERGING).name}</a></p>` : ''), skip = rare(a.planes) ? `${rare(a.planes).rare} ` : '';
  await page(`air/${a.id}/`, { title: `${a.name} 이코노미석 좌석 간격과 키별 무릎 공간 | ${NAME}`, desc: `${a.name} 일반석 앞뒤 간격은 ${range(Math.min(...a.planes.map(p => p.a)), Math.max(...a.planes.map(p => p.b)))}cm입니다. 키 170cm라면 ${V.planeName(n)}에서 ${verdict(slack(n, legOf(170)))}.`, img: `air-${a.id}`, data: payload(budget, { start: a.id }),
    body: app(budget, { h1: `${a.name} 이코노미석`, sub: `${skip}가장 좁은 ${V.planeName(n)}의 간격은 ${range(n.a, n.b)}cm${w !== n && w.a > n.a ? `, 가장 넓은 ${V.planeName(w)}은 ${range(w.a, w.b)}cm` : ''}입니다.`, air: a.id, tabs: false, extra: `<section class="part wrap"><h2>${a.name} 키별 무릎 공간</h2>${V.heightTable(a)}<div class="scroll"><table><thead><tr><th>비행기</th><th>코드</th><th>앞뒤 간격</th><th>좌석 폭</th><th>출처</th></tr></thead><tbody>${rows}</tbody></table></div>${notes}</section>` }) + links });
  og(`air-${a.id}`, { plane: n, people: PEOPLE, title: `${a.name} 이코노미석`, line: '키 172cm가 앉으면' });
}
for (const h of HEIGHTS) {
  const all = AIRLINES.flatMap(a => a.planes.map(p => ({ a, p, g: slack(p, legOf(h)) }))).sort((x, y) => x.g[0] - y.g[0] || x.g[1] - y.g[1]), bad = all.filter(x => ['no', 'maybe'].includes(level(x.g))), slim = all.filter(x => level(x.g) === 'tight');
  const sum = bad.length ? `국적 항공사 비행기 ${all.length}종 가운데 ${bad.length}종에서 무릎이 닿을 수 있습니다.` : `국적 항공사 비행기 ${all.length}종 모두 닿지 않습니다. 가장 좁은 곳에서 ${range(...all[0].g)}cm 남습니다.`;
  const tr = l => l.map(x => `<tr><th>${x.a.name}</th><td>${V.planeName(x.p)}</td><td>${range(x.p.a, x.p.b)}cm</td><td class="${level(x.g)}">${verdict(x.g)}</td></tr>`).join('');
  await page(`height/${h}/`, { title: `키 ${h}cm 이코노미석, 무릎이 닿는 비행기는? | ${NAME}`, desc: `키 ${h}cm로 ${sum}`, img: `height-${h}`, data: payload(budget, { height: h }), body: app(budget, { h1: `키 ${h}cm의 이코노미석`, sub: sum, height: h, tabs: false, extra: `<section class="part wrap"><h2>좁은 순서로 본 비행기 ${all.length}종</h2><p>엉덩이 끝에서 무릎 앞까지 ${legOf(h)}cm로 어림했습니다.${slim.length ? ` 6cm도 안 남을 수 있는 비행기가 ${slim.length}종입니다.` : ''}</p><div class="scroll"><table><thead><tr><th>항공사</th><th>비행기</th><th>간격</th><th>무릎 앞</th></tr></thead><tbody>${tr(all)}</tbody></table></div></section>` }) + links });
  og(`height-${h}`, { plane: tightest(AIRLINES.flatMap(a => a.planes)), people: [{ n: '나', h }], title: `키 ${h}cm의 이코노미석`, line: '가장 좁은 비행기에 앉으면' });
}

const total = everything.length, talk = full.reduce((s, q) => s + q.seatTalk, 0);
await page('about/', { title: `자료와 계산 방법 | ${NAME}`, desc: `AI 답 ${total}개와 국적 항공사 ${AIRLINES.length}곳의 이코노미석 간격을 어떻게 모으고 계산했는지 적었습니다.`, body: `<div class="lede"><div class="wrap"><h1>자료와 계산 방법</h1></div></div><div class="wrap">
<section class="part prose" style="border:0"><h2>AI 답</h2><p><a href="https://www.genrank.com/">GenRank.com</a>이 매주 여러 AI에게 같은 질문을 던져 모은 답을 API로 받았습니다. 답 하나에 항공사 이름이 몇 번 나와도 한 번으로 셉니다. 나쁘게 말한 답도 함께 세므로 추천 횟수가 아닙니다. 답 ${total}개 중 ${talk}개가 좌석 넓이를 언급했습니다.</p><div class="scroll"><table><thead><tr><th>질문</th><th>기간</th><th>답</th></tr></thead><tbody>${qs.map(q => `<tr><td class="wide"><a href="https://www.genrank.com/ko-kr/q/${q.slug}">${esc(q.question)}</a></td><td>${kdate(q.weeks[0])}~${kdate(q.latest)}</td><td>${q.total}개</td></tr>`).join('')}</tbody></table></div></section>
<section class="part prose"><h2>좌석 간격</h2><ul><li><a href="${TABLE.url}">${TABLE.name}</a>에서 옮겼습니다. 항공사 공식 안내를 ${TABLE.checked}에 확인했다고 적힌 글이고, 원본과 한 줄씩 대조하지는 못했습니다. 다른 자료로 다시 확인한 값은 아래 출처로 바꿔 적었습니다.</li><li>트리니티항공(옛 티웨이) B737-800은 <a href="${SRC.molit.url}">국토교통부 자료를 전한 2025년 9월 기사</a>의 값입니다.</li><li>에어프레미아는 <a href="${SRC.premia.url}">2026년 11월 정리 글</a>에 따라 네 가지 배치를 넣었습니다. 9대 중 1대만 남은 344석은 2027년 상반기에 바뀔 예정이라 항공사 순서에서는 뺐습니다. 넣으면 에어프레미아의 순서가 내려갑니다.</li><li>대한항공 B787-9 278석과 B787-10은 <a href="${SRC.ke787.url}">정리 글</a>, 파라타항공 A330-200 260석은 <a href="${SRC.parata.url}">도입 보도</a>의 값입니다.</li><li>이스타항공은 다른 자료로 확인하지 못했습니다.</li><li>에어로케이는 15~31열 기준입니다. 비상구 자리와 맨 앞줄은 빼고 비교했습니다.</li><li>제주항공 B737-8은 자료마다 총좌석 수가 174석과 189석으로 엇갈립니다. 간격은 모두 73cm입니다.</li><li>비상구 자리 조건은 항공사마다 다릅니다.</li><li>외국 항공사는 같은 기준의 표를 구하지 못해 넣지 않았습니다. 이름과 나온 횟수만 목록 아래에 적습니다.</li></ul></section>
<section class="part prose"><h2>합쳐진 항공사</h2><ul><li>2026년 12월 17일부터 아시아나항공 편은 대한항공 편명으로 납니다(<a href="${MERGED.url}">${MERGED.name}</a>). 기내는 차례로 바뀌므로, 옛 아시아나 비행기를 대한항공 아래에 따로 적었습니다. 아시아나항공이 나온 AI 답도 대한항공으로 셉니다.</li><li>에어부산과 에어서울은 2027년 3월 17일에 진에어로 합쳐질 예정입니다(<a href="${MERGING.url}">${MERGING.name}</a>). 그날까지는 따로 셉니다.</li></ul></section>
<section class="part prose"><h2>무릎 앞 자리</h2><p>좌석 간격에서 등받이 두께와 엉덩이 끝~무릎 앞 길이를 뺍니다.</p><ul><li>간격에서 등받이가 차지하는 몫은 ${BACK[0]}~${BACK[1]}cm로 잡았습니다. <a href="https://rosap.ntl.bts.gov/view/dot/64721/dot_64721_DS1.pdf">미국 연방항공청(FAA) 2021년 연구</a>의 실험 좌석은 간격보다 앞 공간이 3인치 짧았고, 같은 연구가 실제 운항 비행기에서 잰 값은 그보다 1~1.5인치 넓었습니다. 여기서 1.5~3인치를 얻었습니다. 좌석 모양에 따라 이 범위를 벗어날 수 있습니다. 그래서 결과가 한 숫자가 아니라 범위로 나옵니다.</li><li>다리 길이는 키의 ${Math.round(RATIO * 100)}%로 어림합니다. <a href="https://koreascience.kr/article/JAKO201111436238095.pdf">서울의 20대 초반 여성 150명을 잰 2011년 연구</a>에서 평균 키는 159.8cm, 엉덩이에서 무릎까지는 54.4cm였습니다. 남성은 원자료를 확인하지 못해 같은 비율을 씁니다. 같은 키라도 사람마다 다릅니다.</li><li>남는 자리가 6cm보다 적을 수 있으면 빠듯하다고 표시합니다. 이 사이트가 정한 기준입니다.</li><li>무릎 공간 순서는 어느 비행기가 올지 모른다고 보고, 항공사마다 가장 좁은 기종끼리 견줍니다.</li><li>두꺼운 외투, 앞사람이 젖힌 등받이, 좌석 주머니에 넣은 물건은 계산에 없습니다.</li></ul></section></div>` });
await page('404', { index: false, title: `없는 페이지 | ${NAME}`, desc: '찾는 페이지가 없습니다.', body: `<div class="lede"><div class="wrap"><h1>이 좌석은 없습니다</h1><p>주소가 바뀌었거나 잘못 적혔습니다.</p><a class="act" href="${BASE}">처음으로</a></div></div>` });
await Promise.all(jobs);

// 파일 하나로 보는 미리보기. 네 질문을 한 화면에서 바꾼다.
const code = (await readFile(new URL(`assets/${js}`, out), 'utf8')).replaceAll('</script', '<\\/script');
await writeFile(new URL('index.html', one), `<!doctype html><html lang="ko"><head><meta charset="utf-8"><title>${NAME}</title><meta name="claude:search" content="국적 항공사 ${AIRLINES.length}곳의 이코노미석 무릎 공간을 키에 맞춰 그림으로 견주는 도구. AI 답에 많이 나온 항공사 순서를 무릎 공간 순서로 다시 세운다."><meta name="viewport" content="width=device-width, initial-scale=1">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Do+Hyeon&family=IBM+Plex+Sans+KR:wght@400;600&display=swap"><style>${await min(style)}</style></head><body>${top.replace(/<a href="[^"]*about\/">.*?<\/a>/, '').replace(/ href="[^"]*"/, '')}<main>${app(budget, { h1: H1, sub: SUB })}</main>${foot}${json(payload(budget, { qs }))}<script type="module">${code}</script></body></html>`);

await writeFile(new URL('sitemap.xml', out), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map(u => `<url><loc>${u}</loc></url>`).join('\n')}\n</urlset>\n`);
await writeFile(new URL('robots.txt', out), `User-agent: *\nAllow: /\nSitemap: ${SITE + BASE}sitemap.xml\n`);
await writeFile(new URL('.nojekyll', out), '');
await writeFile(new URL('icon.svg', out), '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><path fill="#93d2fb" d="M0 0h32v32H0z"/><path fill="#1f479f" d="M6 4h5l3 15h12v5H9zM11 24h3v5h-3zM21 24h3v5h-3z"/><path fill="#d9232e" d="M28 3h2v26h-2z"/></svg>');
console.log(`페이지 ${urls.length + 1}개, 답 ${total}개(좌석 언급 ${talk}개), 최신 주 ${budget.latest}`);
