// 저장된 AI 답에서 항공사가 몇 개 답에 나왔는지, 이코노미 좌석을 두고 뭐라고 했는지 뽑는다.
import { readFile, readdir } from 'node:fs/promises';
import { AIRLINES, NOTABLE } from '../data/planes.mjs';

const WIDE = /^(A330|A350|B777|B787)/;
const root = new URL('../data/', import.meta.url);
const SEAT = /좌석\s?간격|피치(?!\s?항공|\()|레그룸|무릎|앞뒤\s?간격|좌석이? ?(?:더 |조금 |비교적 )?(?:넓|좁|넉넉)|넓은 (?:이코노미 )?좌석/;
const OTHER_CLASS = /비즈니스|퍼스트|프리미엄|프레스티지|스위트|침대/;
const BORROWED = /계열|자회사|이관|쓰던|사용하던/; // "대한항공 계열인 진에어"처럼 남의 이야기인 문장
const clean = s => s.replace(/\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/https?:\/\/\S+/g, '').replace(/\[[\d,\s]+\]/g, '').replace(/^\s*[-*•#\d.)]+\s+/, '').replace(/^\s*\|\s*|\s*\|\s*$/g, '').replace(/\s*\|\s*/g, ', ').replace(/[*_`#>]+/g, '').replace(/^\s*(?:[①-⑳]|\d+\.)\s*/, '').replace(/\\([()])/g, '$1').replace(/\s+\d+(?=\s*\.?\s*$|\s\.)/g, '').replace(/\s+/g, ' ').replace(/\s+\./g, '.').trim();

const foreign = new RegExp(Object.values(NOTABLE).join('|'));
export function seatLines(answers, airline) {
  const me = new RegExp(airline.re), others = AIRLINES.filter(a => a.id !== airline.id).map(a => new RegExp(a.re)), out = [];
  for (const a of answers) for (const raw of a.text.split(/\n+/)) for (const part of raw.includes('|') ? [raw] : raw.split(/(?<=[다요]\.)\s+/)) {
    const text = clean(part);
    if (!me.test(text) || !SEAT.test(text) || OTHER_CLASS.test(text) || (BORROWED.test(text) && /^koreanair$/.test(airline.id)) || others.some(o => o.test(text)) || foreign.test(text) || text.length < 14 || text.length > 150) continue;
    out.push({ ai: a.ai, week: a.week, text, num: /\d\s?(?:cm|센티|인치)/.test(text) });
  }
  // 숫자를 말한 답과 최근 답을 앞에, 같은 AI 말은 한 번만
  const seen = new Set();
  return out.sort((x, y) => y.num - x.num || y.week.localeCompare(x.week)).filter(l => !seen.has(l.ai) && seen.add(l.ai)).slice(0, 3);
}

export function derive(q, weeks) {
  const answers = weeks.flatMap(w => w.answers.map(a => ({ ...a, week: w.week }))), last = weeks.at(-1);
  const airlines = AIRLINES.map(a => {
    const re = new RegExp(a.re), hit = l => l.filter(x => re.test(x.text)).length;
    // 장거리 질문에서는 통로가 두 개인 큰 비행기만 견준다.
    return { id: a.id, name: a.name, was: a.was, soon: a.soon, planes: q.wide ? a.planes.filter(p => WIDE.test(p.type)) : a.planes, count: hit(answers), weekly: weeks.map(w => hit(w.answers)) };
  }).filter(a => a.count);
  const others = Object.entries(NOTABLE).map(([name, re]) => ({ name, count: answers.filter(a => new RegExp(re).test(a.text)).length })).filter(o => o.count > 1).sort((a, b) => b.count - a.count);
  return { ...q, question: last.question, weeks: weeks.map(w => w.week), latest: last.week, asked: weeks.map(w => w.answers.length), total: answers.length, seatTalk: answers.filter(a => SEAT.test(a.text)).length, airlines: airlines.filter(a => a.planes.length), small: airlines.filter(a => !a.planes.length).map(a => a.name), others, answers };
}

export async function load() {
  const questions = JSON.parse(await readFile(new URL('questions.json', root)));
  return Promise.all(questions.map(async q => {
    const dir = new URL(`answers/${q.path}/`, root), files = (await readdir(dir)).filter(f => f.endsWith('.json')).sort().slice(-9);
    return derive(q, await Promise.all(files.map(async f => JSON.parse(await readFile(new URL(f, dir))))));
  }));
}
