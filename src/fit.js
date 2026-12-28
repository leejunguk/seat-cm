// 무릎 앞에 몇 cm 남는지 계산한다. 화면, 정적 페이지, 공유 그림, 시험이 모두 이 파일 하나를 쓴다.
export const BACK = [3.8, 7.6]; // 간격에서 등받이가 차지하는 몫(cm). FAA 연구 좌석은 3인치, 실제 운항 비행기는 1~1.5인치 덜 찼다
export const RATIO = 0.34;       // 엉덩이 끝~무릎 앞 길이 ÷ 키
export const H = [145, 200], LEG = [45, 72];
export const legOf = h => Math.round(h * RATIO);
export const leg = who => who.l ?? legOf(who.h);
// 간격이 a~b, 등받이가 얇을 때와 두꺼울 때 → [가장 좁을 때, 가장 넓을 때]
export const slack = (plane, l) => [Math.round(plane.a - BACK[1] - l), Math.round(plane.b - BACK[0] - l)];
export const level = ([lo, hi]) => hi <= 0 ? 'no' : lo <= 0 ? 'maybe' : lo < 6 ? 'tight' : 'ok';
export const range = (a, b) => a === b ? `${a}` : `${a}~${b}`;
export const gapText = ([lo, hi]) => hi <= 0 ? '닿아요' : lo <= 0 ? `닿거나 ${hi}cm` : `${range(lo, hi)}cm`;
export const verdict = ([lo, hi]) => hi <= 0 ? '무릎이 앞좌석에 닿아요' : lo <= 0 ? `닿거나, 많아야 ${hi}cm 남아요` : `무릎 앞에 ${range(lo, hi)}cm 남아요`;
// 어느 비행기가 걸릴지 모르니 그 항공사에서 가장 좁은 기종을 먼저 견준다. 곧 없어질 한 대(rare)는 뺀다.
export const rare = planes => planes.length > 1 && planes.find(p => p.rare);
export const tightest = planes => planes.filter(p => !p.rare || planes.length === 1).sort((x, y) => x.a - y.a || x.b - y.b)[0];
export const byKnee = (x, y) => { const p = tightest(x.planes), q = tightest(y.planes); return q.a - p.a || q.b - p.b || y.count - x.count; };
export const byAi = (x, y) => y.count - x.count || byKnee(x, y);
// 앞좌석 등받이까지의 거리를 A4 긴 쪽(29.7cm)으로 재는 법
export const a4 = plane => { const d = Math.round((plane.a + plane.b) / 2 - (BACK[0] + BACK[1]) / 2), n = Math.floor(d / 29.7); return { d, n, rest: Math.round(d - n * 29.7) }; };
