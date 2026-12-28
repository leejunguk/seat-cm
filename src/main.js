import { H, LEG, legOf, leg, tightest } from './fit.js';
import { cabin, LIVE, color } from './seat.js';
import * as V from './view.js';
import { ics, day } from './ics.js';

const D = JSON.parse(document.getElementById('data').textContent), $ = id => document.getElementById(id);
const calm = matchMedia('(prefers-reduced-motion: reduce)'), KEY = 'seat-people';
let q = D.qs[0];
const s = { by: 'ai', open: null, people: D.people, main: 0, air: null, plane: null };

const clampP = p => ({ n: String(p.n || '일행').slice(0, 8), h: Math.min(H[1], Math.max(H[0], Math.round(+p.h) || 170)), ...(p.l ? { l: Math.min(LEG[1], Math.max(LEG[0], Math.round(+p.l) || 57)) } : {}) });
const find = id => { for (const a of q.airlines) { const p = a.planes.find(x => x.id === id); if (p) return [a, p]; } };
const pick = (a, p) => { s.air = a; s.plane = p; s.open = a.id; };
const first = () => { const a = q.airlines.find(x => x.id === D.start) ?? V.order(q, 'ai')[0]; pick(a, tightest(a.planes)); if (!D.start) s.open = null; };

// 보낸 사람이 고른 일행과 비행기는 주소의 # 뒤에만 들어 있어서 서버로 가지 않는다.
function readHash() {
  const h = new URLSearchParams(location.hash.slice(1)); if (!h.get('p')) return false;
  s.people = h.get('p').split(',').slice(0, 6).map(x => { const [n, height, l] = x.split('.'); return clampP({ n, h: height, l }); }); s.main = 0;
  const f = find(h.get('a')); if (f) pick(...f);
  const c = +h.get('c'); if (c >= 68 && c <= 96) s.plane = { id: 'own', a: c, b: c };
  return true;
}
const link = () => { const h = new URLSearchParams({ p: s.people.map(p => [p.n.replace(/[.,]/g, ' '), p.h, ...(p.l ? [p.l] : [])].join('.')).join(',') }); h.set(...(s.plane.type ? ['a', s.plane.id] : ['c', s.plane.a])); return `${location.href.split('#')[0]}#${h}`; };
const save = () => { try { localStorage.setItem(KEY, JSON.stringify({ people: s.people, main: s.main })); } catch {} };

first();
const sent = readHash();
if (!sent) try { const v = JSON.parse(localStorage.getItem(KEY)); if (v?.people?.length) { s.people = v.people.slice(0, 6).map(clampP); s.main = Math.min(v.main || 0, s.people.length - 1); } } catch {}
if (D.height && !sent) s.people[s.main] = { ...s.people[s.main], h: D.height, l: undefined };

// 비행기를 바꾸면 좌석 줄이 새 간격까지 미끄러진다.
let shown = null, raf = 0;
function draw(slide) {
  cancelAnimationFrame(raf);
  const to = s.plane, from = shown, put = p => { shown = p; $('cabin').innerHTML = cabin({ plane: p, people: s.people, main: s.main, c: LIVE }); };
  if (!slide || !from || calm.matches || (from.a === to.a && from.b === to.b)) return put(to);
  const t0 = performance.now(), step = t => { const k = Math.min(1, (t - t0) / 380), e = 1 - (1 - k) ** 3; if (k === 1) return put(to); put({ a: from.a + (to.a - from.a) * e, b: from.b + (to.b - from.b) * e }); raf = requestAnimationFrame(step); };
  raf = requestAnimationFrame(step);
}
function list(move) {
  const ol = $('list'), old = move && !calm.matches ? new Map([...ol.children].map(li => [li.dataset.air, li.getBoundingClientRect().top])) : null, keep = document.activeElement?.id;
  ol.innerHTML = V.ranking(q, s);
  if (keep && ol.querySelector(`#${CSS.escape(keep)}`)) $(keep).focus({ preventScroll: true });
  if (old) for (const li of ol.children) { const d = old.get(li.dataset.air) - li.getBoundingClientRect().top; if (d) li.animate([{ transform: `translateY(${d}px)` }, { transform: 'none' }], { duration: 520, easing: 'cubic-bezier(.2,.8,.2,1)' }); }
}
const html = (id, v) => { const e = $(id); if (e && e.innerHTML !== v) e.innerHTML = v; };
function render({ slide = false, move = false } = {}) {
  const me = s.people[s.main], keep = document.activeElement?.id;
  draw(slide); list(move);
  $('where').textContent = V.where(s); $('verdict').textContent = V.headline(s); $('verdict').dataset.level = V.levelOf(s);
  html('people', V.people(s)); if (/^(who-|add$)/.test(keep ?? '')) $(keep)?.focus({ preventScroll: true });
  html('together', V.together(s));
  if (document.activeElement !== $('name')) $('name').value = me.n;
  $('h').value = me.h; $('hOut').textContent = `${me.h}cm`; $('l').value = leg(me); $('lOut').textContent = `${leg(me)}cm`; $('lNote').hidden = !me.l;
  $('del').hidden = s.people.length < 2; $('me').style.setProperty('--c', color(s.main));
  html('better', V.better(q, s)); $('msg').value = V.ask(s); html('paper', V.paper(s.plane)); html('says', V.says(q, s)); html('saysName', s.air.name);
  const own = !s.plane.type; if (own) $('own').value = s.plane.a; $('ownOut').textContent = `${$('own').value}cm`;
  for (const b of document.querySelectorAll('[data-by]')) b.setAttribute('aria-pressed', b.dataset.by === s.by);
}
const change = o => { render(o); save(); };

document.addEventListener('click', e => {
  const t = e.target.closest('button, a[data-q]'); if (!t) return;
  if (t.dataset.q && D.qs.length > 1) { e.preventDefault(); q = D.qs.find(x => x.path === t.dataset.q); D.start = null; first(); for (const a of document.querySelectorAll('[data-q]')) a.toggleAttribute('aria-current', a === t); html('finding', V.finding(q)); html('count', V.counted(q)); html('others', V.others(q)); return render({ slide: true }); }
  if (t.dataset.by) { s.by = t.dataset.by; return change({ move: true }); }
  if (t.dataset.plane) { const f = find(t.dataset.plane); if (f) { pick(...f); change({ slide: true }); if (t.classList.contains('go')) $('stage').scrollIntoView({ behavior: calm.matches ? 'auto' : 'smooth' }); } return; }
  if (t.classList.contains('air')) { const a = q.airlines.find(x => `air-${x.id}` === t.id); if (s.open === a.id) { s.open = null; return render(); } pick(a, tightest(a.planes)); return change({ slide: true }); }
  if (t.dataset.who) { s.main = +t.dataset.who; return change(); }
  if (t.id === 'add') { s.people.push({ n: `일행${s.people.length > 1 ? s.people.length : ''}`, h: 165 }); s.main = s.people.length - 1; change(); $('name').focus(); $('name').select(); return; }
  if (t.id === 'del') { s.people.splice(s.main, 1); s.main = 0; return change(); }
  if (t.id === 'cal') return calendar(t);
  if (t.id === 'copy') return copy($('msg').value, t);
  if (t.id === 'share') { const url = link(), text = `${V.where(s)}. ${s.people[s.main].n} ${s.people[s.main].h}cm: ${V.headline(s)}`; if (navigator.share && matchMedia('(pointer: coarse)').matches) return void navigator.share({ title: D.name, text, url }).catch(() => {}); return copy(`${text}\n${url}`, t); }
});
function calendar(b) {
  const i = $('fly'), today = day(new Date()), say = v => { $('calNote').textContent = v; };
  if (!i.value || i.value < today) { say('오늘이나 그 뒤의 출발 날짜를 먼저 골라 주세요.'); return i.focus(); }
  const a = document.createElement('a'), url = URL.createObjectURL(new Blob([ics({ fly: i.value, today, where: V.where(s), url: link() })], { type: 'text/calendar;charset=utf-8' }));
  a.href = url; a.download = 'seat-check.ics'; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 5000);
  say('달력 파일을 만들었습니다. 받은 파일을 열면 알림이 추가됩니다.');
}
async function copy(text, b) {
  let ok = true; try { await navigator.clipboard.writeText(text); } catch { const a = $('msg'), v = a.value; a.value = text; a.select(); ok = document.execCommand('copy'); a.value = v; }
  const was = b.dataset.t ??= b.textContent; b.textContent = ok ? '복사했습니다' : '복사하지 못했습니다'; setTimeout(() => { b.textContent = was; }, 1800);
}
$('name').addEventListener('input', e => { s.people[s.main].n = e.target.value.trim().slice(0, 8) || '일행'; change(); });
$('h').addEventListener('input', e => { const p = s.people[s.main]; p.h = +e.target.value; delete p.l; change(); });
$('l').addEventListener('input', e => { const p = s.people[s.main], v = +e.target.value; if (v === legOf(p.h)) delete p.l; else p.l = v; change(); });
$('own').addEventListener('input', e => { const v = +e.target.value; s.plane = { id: 'own', a: v, b: v }; change(); });
$('fly').min = day(new Date());
addEventListener('hashchange', () => { if (readHash()) render({ slide: true }); });
render();
