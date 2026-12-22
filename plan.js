const DAY = 86400000;
export const parseDay = key => new Date(`${key}T12:00:00Z`);
export const dayKey = date => date.toISOString().slice(0, 10);
export const addDays = (key, count) => dayKey(new Date(parseDay(key).getTime() + count * DAY));
export const daysBetween = (a, b) => Math.round((parseDay(b) - parseDay(a)) / DAY);

const RESTART = '2026-12-22';

export const PLAN = Object.freeze({
  start: '2026-12-06', end: '2029-12-05',
  pauseFrom: '2026-12-14', restart: RESTART,
  areaFrom: addDays(RESTART, 14), alternateFrom: addDays(RESTART, 21),
  timezone: 'Europe/Moscow',
});

export function todayKey(now = new Date()) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: PLAN.timezone, year: 'numeric', month: '2-digit', day: '2-digit',
  }).formatToParts(now);
  const get = type => parts.find(part => part.type === type).value;
  return `${get('year')}-${get('month')}-${get('day')}`;
}
export function dayPlan(key) {
  const active = key >= PLAN.start && key <= PLAN.end;
  let phase = 'intro';
  let treatment = false;
  if (key < PLAN.pauseFrom) {
    treatment = [0, 3, 7].includes(daysBetween(PLAN.start, key));
  } else if (key < PLAN.restart) {
    phase = 'pause';
  } else if (key < PLAN.areaFrom) {
    treatment = [0, 3, 7, 10].includes(daysBetween(PLAN.restart, key));
  } else if (key < PLAN.alternateFrom) {
    phase = 'area';
    treatment = [0, 3].includes(daysBetween(PLAN.areaFrom, key));
  } else {
    phase = 'alternate';
    treatment = daysBetween(PLAN.alternateFrom, key) % 2 === 0;
  }
  treatment = active && treatment;
  const trial = treatment && key === PLAN.start;
  const dose = !treatment ? null : trial ? 'Тонкий след на одном небольшом участке'
    : phase === 'intro' ? 'Меньше одной горошины на выбранные участки суммарно'
      : 'Около одной горошины на все лицо суммарно';
  return { key, active, phase, treatment, trial, dose,
    shortDose: !treatment ? '' : trial ? 'Проба на одном участке' : phase === 'intro' ? 'Меньше горошины' : 'Около 1 горошины',
    title: !active ? 'Вне периода плана' : trial ? 'Проба celimax' : treatment ? 'Вечер с celimax' : 'День увлажнения',
  };
}
export function nextTreatment(from) {
  for (let key = from < PLAN.start ? PLAN.start : from; key <= PLAN.end; key = addDays(key, 1)) {
    if (dayPlan(key).treatment) return key;
  }
  return null;
}
export function monthGrid(year, month) {
  const first = `${year}-${String(month + 1).padStart(2, '0')}-01`;
  const last = dayKey(new Date(Date.UTC(year, month + 1, 0, 12)));
  const mondayOffset = (parseDay(first).getUTCDay() + 6) % 7;
  const count = Math.ceil((mondayOffset + Number(last.slice(-2))) / 7) * 7;
  return Array.from({ length: count }, (_, i) => addDays(first, i - mondayOffset));
}
export const formatDay = (key, options = {}) => new Intl.DateTimeFormat('ru-RU', {
  timeZone: 'UTC', day: 'numeric', month: 'long', ...options,
}).format(parseDay(key)).replaceAll('ё', 'е');
export function phaseLabel(key) {
  if (key >= PLAN.pauseFrom && key < PLAN.restart) return 'Пауза · увлажнение';
  if (key < PLAN.areaFrom) return 'Первые две недели · знакомство';
  if (key < PLAN.alternateFrom) return 'Третья неделя · больше площадь';
  return 'С четвертой недели · через вечер';
}
