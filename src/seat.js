// 객실 옆모습. 1 단위가 1cm다. 비행기를 바꾸면 모든 줄의 간격이 실제 비율로 바뀐다.
import { leg, slack, gapText } from './fit.js';

// 화면에서는 CSS 변수, 공유 그림에서는 아래 색을 그대로 쓴다.
export const DAY = { wall: '#f3f8fb', rail: '#d3e2ec', shade: '#c3d5e2', sky: '#3f97dd', sky2: '#a9d8f7', cloud: '#fff', floor: '#53607a', seat: '#1f479f', seat2: '#17367c', trim: '#dfe7f5', metal: '#7d889c', red: '#d9232e' };
export const LIVE = Object.fromEntries(Object.keys(DAY).map(k => [k, `var(--${k})`]));
const WHO = [ // 옷, 옷 그늘, 바지, 머리, 피부
  ['#ff7a3d', '#d85a22', '#2b3040', '#26221f', '#f0c09a'], ['#ffd23e', '#d9a714', '#4b3b34', '#57392a', '#e9b48c'],
  ['#2fa58a', '#1d7f69', '#31394f', '#1d1c22', '#f3cba9'], ['#f4f1ea', '#cfc9bb', '#3a4a6b', '#3a2a22', '#d99f77'],
  ['#e85a7a', '#bb3b59', '#33333d', '#26221f', '#f0c09a'], ['#7ab6e8', '#4f8dc2', '#403a36', '#6a4a33', '#e9b48c'],
];
const FL = 118, X0 = 34;
export const color = i => WHO[i % WHO.length][0];

const windowAt = (x, c, i) => `<g transform="translate(${x} 4)"><rect x="-4" y="-4" width="31" height="43" rx="14" fill="${c.shade}"/><rect x="-2" y="-3" width="28" height="41" rx="13" fill="${c.wall}"/><rect width="23" height="35" rx="11" fill="url(#sky)"/><path d="M${i % 2 ? 1 : 0} 27q4-6 9-3 4-6 8-1 3-1 5 2 0 9-11 10Q2 34 ${i % 2 ? 1 : 0} 27Z" fill="${c.cloud}" opacity=".92"/><path d="M0 11Q0 0 11.500 0T23 11V${6 + i * 5 % 7}H0Z" fill="${c.trim}"/></g>`;

const chair = (x, c) => `<g transform="translate(${x} 0)">
<path d="M6 ${FL - 34}L2 ${FL}M34 ${FL - 34}L39 ${FL}" stroke="${c.metal}" stroke-width="3.500" stroke-linecap="round"/><path d="M-1 ${FL - 1}H43" stroke="${c.metal}" stroke-width="2.500"/>
<path d="M-6 ${FL - 36}Q-7 ${FL - 48} 2 ${FL - 48}H40Q46 ${FL - 48} 46 ${FL - 42}T40 ${FL - 35}Z" fill="${c.seat}"/><path d="M-6 ${FL - 36}Q18 ${FL - 41} 45 ${FL - 39}Q44 ${FL - 35} 40 ${FL - 35}Z" fill="${c.seat2}"/>
<path d="M-6 ${FL - 37}V${FL - 60}L-15 ${FL - 112}Q-16 ${FL - 121} -9 ${FL - 121}T-1 ${FL - 114}L0 ${FL - 96}Q4 ${FL - 76} 1 ${FL - 62}L2 ${FL - 40}Q-1 ${FL - 35} -6 ${FL - 37}Z" fill="${c.seat}"/>
<path d="M-6 ${FL - 37}V${FL - 60}L-15 ${FL - 112}Q-16 ${FL - 121} -9 ${FL - 121}Q-12 ${FL - 116} -10 ${FL - 108}L-2.500 ${FL - 62}V${FL - 36}Z" fill="${c.seat2}"/>
<path d="M-11 ${FL - 120}Q-2 ${FL - 122} -1 ${FL - 113}L-.3 ${FL - 100}Q-5 ${FL - 98} -8.500 ${FL - 101}Z" fill="${c.trim}"/>
<path d="M-9 ${FL - 74}L-17 ${FL - 73}M-8 ${FL - 76}L-14 ${FL - 101}" stroke="${c.metal}" stroke-width="1.800" stroke-linecap="round"/></g>`;
const arm = (x, c) => `<g transform="translate(${x} 0)"><path d="M1 ${FL - 65}H29Q32 ${FL - 65} 32 ${FL - 62.5}T29 ${FL - 60}H1Z" fill="${c.metal}"/><path d="M5 ${FL - 60}L9 ${FL - 47}" stroke="${c.metal}" stroke-width="3"/></g>`;

function person(x, who, i) {
  const [top, dark, pants, hair, skin] = WHO[i % WHO.length], l = leg(who), k = who.h * .27, sit = who.h * .52, sy = FL - 47, kx = x + l, kn = Math.min(sy, FL - k + 5), hy = sy - sit + 15, sh = hy + 21, tx = x + 12;
  return `<g stroke-linecap="round" stroke-linejoin="round"><path d="M${kx - 7} ${kn}L${kx - 9} ${FL - 7}" stroke="${pants}" stroke-width="12" fill="none"/><path d="M${kx - 15} ${FL}V${FL - 6}Q${kx - 8} ${FL - 10} ${kx - 2} ${FL - 6}Q${kx + 7} ${FL - 5} ${kx + 8} ${FL}Z" fill="#fff"/><path d="M${kx - 15} ${FL}H${kx + 8}" stroke="${dark}" stroke-width="1.800"/>
<path d="M${x + 8} ${sy}L${kx - 7.5} ${kn}" stroke="${pants}" stroke-width="15" fill="none"/>
<path d="M${tx - 1} ${hy + 6}L${tx - 2} ${sh}" stroke="${skin}" stroke-width="8"/>
<path d="M${tx - 9} ${sh + 4}Q${tx - 8} ${sh - 4} ${tx} ${sh - 4}Q${tx + 9} ${sh - 3} ${tx + 10} ${sh + 8}L${tx + 12} ${sy + 4}Q${tx} ${sy + 9} ${tx - 11} ${sy + 5}Q${tx - 12} ${sh + 20} ${tx - 9} ${sh + 4}Z" fill="${top}"/>
<path d="M${tx + 1} ${sh + 5}L${tx + 4} ${sy - 16}L${tx + 27} ${sy - 14}" stroke="${dark}" stroke-width="7.500" fill="none"/><circle cx="${tx + 31}" cy="${sy - 14.5}" r="4" fill="${skin}"/><rect x="${tx + 30}" y="${sy - 26}" width="3" height="13" rx="1.200" transform="rotate(16 ${tx + 31} ${sy - 18})" fill="#20242e"/>
<path d="M${tx - 8} ${hy - 2}Q${tx - 8} ${hy - 12} ${tx + 2} ${hy - 12}Q${tx + 11} ${hy - 11} ${tx + 10.5} ${hy - 2}L${tx + 13} ${hy + 2}L${tx + 10.5} ${hy + 3.5}Q${tx + 11} ${hy + 10} ${tx + 4} ${hy + 10}Q${tx - 7} ${hy + 9} ${tx - 8} ${hy - 2}Z" fill="${skin}"/>
<path d="M${tx - 7} ${hy + 7}Q${tx - 13} ${hy - 1} ${tx - 9} ${hy - 9}Q${tx - 3} ${hy - 16} ${tx + 6} ${hy - 13}Q${tx + 12} ${hy - 11} ${tx + 11} ${hy - 5}Q${tx + 4} ${hy - 7} ${tx + 1} ${hy - 4}Q${tx + 1} ${hy + 1} ${tx - 2} ${hy + 1}Q${tx - 3} ${hy + 6} ${tx - 7} ${hy + 7}Z" fill="${hair}"/><circle cx="${tx + 6.5}" cy="${hy - 1}" r="1" fill="#26221f"/></g>`;
}

// rows: 앞뒤로 몇 줄까지 그릴지. main 사람은 가운데 줄, 나머지는 바로 앞줄부터 번갈아 앉는다.
export function cabin({ plane, people, main = 0, rows = 8, c = DAY, label = true }) {
  const pitch = (plane.a + plane.b) / 2, at = i => X0 + pitch * i, seatOf = new Map([[0, main]]);
  people.map((_, i) => i).filter(i => i !== main).forEach((p, n) => seatOf.set((n % 2 ? -1 : 1) * (Math.floor(n / 2) + 1), p));
  const L = at(-rows) - 40, W = pitch * rows * 2 + 160, me = people[main], l = leg(me), g = slack(plane, l), fx = at(1) - 6, kx = X0 + l, y = FL - 50, hit = kx >= fx - .5;
  let s = `<defs><linearGradient id="sky" x2="0" y2="1"><stop stop-color="${c.sky}"/><stop offset="1" stop-color="${c.sky2}"/></linearGradient></defs><rect x="${L}" y="-60" width="${W}" height="${FL + 60}" fill="${c.wall}"/><path d="M${L} -60h${W}v28H${L}z" fill="${c.rail}"/><path d="M${L} -33h${W}" stroke="${c.shade}" stroke-width="2"/><rect x="${L}" y="${FL - 42}" width="${W}" height="42" fill="${c.rail}"/><path d="M${L} ${FL - 42}h${W}" stroke="${c.shade}" stroke-width="1.500"/><rect x="${L}" y="${FL}" width="${W}" height="60" fill="${c.floor}"/>`;
  for (let i = Math.floor(L / 54); i * 54 < L + W; i++) s += windowAt(i * 54 + 16, c, Math.abs(i));
  for (let i = -rows; i <= rows; i++) { s += chair(at(i), c); if (seatOf.has(i)) s += person(at(i), people[seatOf.get(i)], seatOf.get(i)); s += arm(at(i), c); }
  if (!label) return s;
  const mid = (Math.min(kx, fx) + fx) / 2, text = gapText(g), w = [...text].reduce((n, ch) => n + (/[가-힣]/.test(ch) ? 10.5 : 6.4), 13);
  return s + (hit ? `<g stroke="${c.red}" stroke-width="2.200" stroke-linecap="round"><circle cx="${fx}" cy="${y}" r="7" fill="${c.red}" stroke="none"/><path d="M${fx + 9} ${y - 9}l5-5M${fx + 12} ${y}h7M${fx + 9} ${y + 9}l5 5"/></g>`
    : `<rect x="${kx}" y="${y - 9}" width="${fx - kx}" height="17" fill="${c.red}" opacity=".25"/><path d="M${kx} ${y - 9}v17M${fx} ${y - 9}v17M${kx} ${y}H${fx}" stroke="${c.red}" stroke-width="2"/>`)
    + `<path d="M${mid} ${y - 9}V${y - 27}" stroke="${c.red}" stroke-width="2"/><rect x="${mid - w / 2}" y="${y - 45}" width="${w}" height="20" rx="4" fill="${c.red}"/><text x="${mid}" y="${y - 30.6}" font-size="12.500" text-anchor="middle" fill="#fff" class="lab">${text}</text>`;
}
