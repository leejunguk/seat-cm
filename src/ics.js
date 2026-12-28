// 출발 사흘 전에 기종을 다시 보라고 알려 주는 달력 파일. 브라우저 안에서만 만든다.
const pad = n => String(n).padStart(2, '0');
export const day = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const shift = (iso, n) => { const [y, m, d] = iso.split('-').map(Number); return day(new Date(y, m - 1, d + n)); };
export const remindOn = (fly, today) => { const d = shift(fly, -3); return d < today ? today : d; };
// 한 줄은 75바이트까지. 한글이 중간에서 잘리지 않게 글자 단위로 접는다.
const fold = line => { let out = '', n = 0; for (const c of line) { const b = new TextEncoder().encode(c).length; if (n + b > 73) { out += '\r\n '; n = 1; } out += c; n += b; } return out; };
const text = s => s.replace(/\\/g, '\\\\').replace(/[,;]/g, '\\$&').replace(/\n/g, '\\n');
export function ics({ fly, today, where, url, now = new Date() }) {
  const on = remindOn(fly, today), flat = s => s.replaceAll('-', '');
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//seat-cm//KO', 'BEGIN:VEVENT', `UID:${flat(fly)}-${now.getTime()}@seat-cm`, `DTSTAMP:${now.toISOString().replace(/[-:]|\.\d+/g, '')}`,
    `DTSTART;VALUE=DATE:${flat(on)}`, `DTEND;VALUE=DATE:${flat(shift(on, 1))}`, `SUMMARY:${text('탈 비행기 기종 다시 확인')}`,
    `DESCRIPTION:${text(`${+fly.slice(5, 7)}월 ${+fly.slice(8)}일에 탑니다. 예약 화면의 기종과 총좌석 수가 그대로인지 보세요.\n담아 둔 비행기: ${where}\n${url}`)}`, `URL:${url}`,
    'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:탈 비행기 기종 다시 확인', 'TRIGGER:PT10H', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'].map(fold).join('\r\n') + '\r\n';
}
