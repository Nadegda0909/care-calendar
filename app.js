import { PLAN, todayKey, dayPlan, formatDay, phaseLabel, nextTreatment, monthGrid } from './plan.js?v=20261222';

const $ = id => document.getElementById(id);
const sheet = $('day-sheet');
const STORAGE_KEY = 'care-calendar-2026-v1';
let completed = {};
try { const data = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}'); if (data && typeof data === 'object' && !Array.isArray(data)) completed = data; } catch {}
let today = todayKey();
let viewed = clampMonth(today.slice(0, 7));
let selected = null;
let lastOpener = null;

function clampMonth(month) { return month < PLAN.start.slice(0,7) ? PLAN.start.slice(0,7) : month > PLAN.end.slice(0,7) ? PLAN.end.slice(0,7) : month; }
function monthShift(month, offset) { const [y,m] = month.split('-').map(Number); const d = new Date(Date.UTC(y,m-1+offset,1)); return d.toISOString().slice(0,7); }
function make(tag, className, content) { const el = document.createElement(tag); if (className) el.className = className; if (content !== undefined) el.textContent = content; return el; }

function renderCalendar() {
  const [year, month] = viewed.split('-').map(Number);
  $('month-title').textContent = new Intl.DateTimeFormat('ru-RU', { month: 'long', timeZone:'UTC' }).format(new Date(Date.UTC(year,month-1,1)));
  $('calendar-year').value = String(year);
  const monthNotes = {
    '2026-12': '14–21 декабря — увлажнение. С 22 декабря — две недели постепенного введения.',
    '2027-01': 'До 4 января — постепенное введение. С 5 января можно расширить площадь, с 12 января перейти на режим через вечер при переносимости.',
  };
  $('month-phase').textContent = monthNotes[viewed]
    ?? 'Через вечер при переносимости. Около 1 горошины на все лицо. На отдельные участки — меньше.';
  $('prev-month').disabled = viewed <= PLAN.start.slice(0,7);
  $('next-month').disabled = viewed >= PLAN.end.slice(0,7);
  const grid = $('calendar-grid');
  grid.replaceChildren();
  for (const key of monthGrid(year, month-1)) {
    const plan = dayPlan(key);
    const inMonth = key.slice(0,7) === viewed;
    const active = plan.active && inMonth;
    const btn = make('button', 'day');
    btn.type = 'button'; btn.dataset.date = key;
    if (!active) btn.classList.add('is-outside');
    if (active && plan.treatment) btn.classList.add('is-treatment');
    if (key === today && inMonth) { btn.classList.add('is-today'); btn.setAttribute('aria-current','date'); }
    btn.disabled = !active;
    btn.setAttribute('aria-label', `${formatDay(key, {weekday:'long',year:'numeric'})}. ${active ? `${plan.title}${completed[key] ? ', выполнено' : ''}. Нажми для подробностей` : 'Вне отображаемого периода'}`);
    btn.append(make('span','day-number',Number(key.slice(-2))));
    if (active) {
      const copy = make('span','day-copy');
      copy.append(make('span','', 'У: увлажнение'));
      copy.append(make(plan.treatment ? 'strong' : 'span','',plan.trial ? 'В: проба + крем' : plan.treatment ? 'В: celimax + крем' : 'В: увлажнение'));
      btn.append(copy);
      if (plan.treatment) btn.append(make('span','day-volume',plan.shortDose));
      if (completed[key]) btn.append(make('span','done-mark','✓'));
      btn.addEventListener('click',()=>openDay(key,btn));
    }
    grid.append(btn);
  }
}

function renderToday() {
  const plan = dayPlan(today);
  $('today-date').textContent = formatDay(today);
  $('today-title').textContent = plan.title;
  const next = nextTreatment(today);
  $('today-description').textContent = !plan.active
    ? today < PLAN.start ? 'План начнется 6 декабря 2026 года.' : 'Трехлетний план завершен. Продолжение ухода можно пересмотреть.'
    : plan.treatment ? `${plan.shortDose}. Затем увлажняющий крем.`
      : 'Утром и вечером — увлажнение. Сегодня без ретинола.';
  $('open-today').disabled = !plan.active;
  $('next-date').textContent = next ? next === today ? 'Сегодня вечером' : formatDay(next, {weekday:'long'}) : 'План завершен';
  $('next-description').textContent = next ? `${dayPlan(next).shortDose}. ${next === today ? 'Открой день, чтобы посмотреть порядок нанесения.' : 'А пока — спокойный базовый уход.'}` : 'В календаре нет следующих запланированных нанесений.';
  $('open-next').hidden = !next;
  $('open-next').onclick = () => { if (next) openDay(next,$('open-next')); };
}

function routine(symbol, title, description) {
  const row = make('section','routine-step');
  const icon = make('span','step-symbol',symbol); icon.setAttribute('aria-hidden','true');
  const body = make('div'); body.append(make('h3','',title),make('p','',description)); row.append(icon,body); return row;
}
function renderSheet(key) {
  const plan = dayPlan(key);
  $('sheet-date').textContent = `${formatDay(key,{weekday:'long',year:'numeric'})}${key === today ? ' · сегодня' : ''}`;
  $('sheet-title').textContent = plan.title;
  $('sheet-phase').textContent = phaseLabel(key);
  const content = $('sheet-content'); content.replaceChildren();
  content.append(routine('☼','Утром','Увлажнение по ощущениям. Затем солнцезащита SPF 30+ последним шагом ухода.'));
  content.append(routine('☾','Вечером',plan.treatment
    ? 'Мягкое очищение → дай коже высохнуть → celimax тонким слоем → увлажняющий крем.'
    : 'Мягкое очищение и привычный увлажняющий крем. Сегодня celimax не наносим.'));
  if (plan.treatment) {
    const box = make('div','dose-box');
    box.append(make('p','eyebrow','КОЛИЧЕСТВО НА ОДИН ВЕЧЕР'),make('strong','',plan.dose));
    box.append(make('p','',plan.trial ? 'Проба на одном участке целой, спокойной кожи. Не наноси на поврежденную кожу.'
      : plan.phase === 'intro' ? 'Порция суммарно на все выбранные участки, не на каждый из них. Тонкий слой.'
        : 'Если наносишь только на отдельные участки, бери меньше. Веки, губы, поврежденную и раздраженную кожу обходи.'));
    content.append(box);
    content.append(make('p','sheet-note','Нанесение — только при хорошей переносимости предыдущего этапа. При стойком жжении, красноте или выраженном шелушении сделай паузу до восстановления. В этот вечер без кислот, пилинг-пэдов и энзимки.'));
  } else content.append(make('p','sheet-note','День отдыха от ретинола — часть плана. Не нужно компенсировать пропущенное нанесение двойной порцией.'));
  if (key <= today) {
    const done = make('button','button button-dark completion-button',completed[key] ? '✓ Выполнено · отменить отметку' : 'Отметить вечерний уход');
    done.type = 'button'; done.setAttribute('aria-pressed',String(Boolean(completed[key])));
    done.addEventListener('click',()=>{
      if (completed[key]) delete completed[key]; else completed[key] = true;
      let saved = true;
      try { localStorage.setItem(STORAGE_KEY,JSON.stringify(completed)); } catch { saved = false; }
      renderCalendar(); renderSheet(key);
      content.querySelector('.completion-button')?.focus();
      if (!saved) content.querySelector('.completion-note').textContent = 'Браузер не разрешил сохранение. Отметка останется только до закрытия страницы.';
    });
    content.append(done,make('p','completion-note','Отметки сохраняются только в этом браузере и не отправляются на сервер.'));
  }
}
function openDay(key, opener) {
  if (!dayPlan(key).active) return;
  selected = key; lastOpener = opener || document.activeElement;
  renderSheet(key); sheet.showModal(); document.body.style.overflow = 'hidden';
  sheet.querySelector('.sheet-scroll').scrollTop = 0;
  sheet.querySelector('.sheet-close').focus({preventScroll:true});
}
function closeSheet() { if (sheet.open) sheet.close(); }
sheet.querySelector('.sheet-close').addEventListener('click',closeSheet);
sheet.addEventListener('click',event=>{ if (event.target === sheet) {const r=sheet.getBoundingClientRect(); if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom) closeSheet();} });
sheet.addEventListener('close',()=>{document.body.style.overflow='';selected=null;if(lastOpener?.isConnected)lastOpener.focus({preventScroll:true});else $('jump-today').focus({preventScroll:true});});
let swipeY = null;
sheet.querySelector('.sheet-handle').addEventListener('touchstart',event=>{swipeY=event.touches[0].clientY;},{passive:true});
sheet.querySelector('.sheet-handle').addEventListener('touchend',event=>{if(swipeY!==null && event.changedTouches[0].clientY-swipeY>45)closeSheet();swipeY=null;},{passive:true});
$('prev-month').addEventListener('click',()=>{viewed=clampMonth(monthShift(viewed,-1));renderCalendar();});
$('next-month').addEventListener('click',()=>{viewed=clampMonth(monthShift(viewed,1));renderCalendar();});
$('calendar-year').addEventListener('change',()=>{viewed=clampMonth(`${$('calendar-year').value}-${viewed.slice(5)}`);renderCalendar();});
$('jump-today').addEventListener('click',()=>{viewed=clampMonth(today.slice(0,7));renderCalendar();});
$('open-today').addEventListener('click',()=>openDay(today,$('open-today')));
function refreshClock() { const fresh=todayKey();if(fresh!==today){today=fresh;renderCalendar();renderToday();if(selected)renderSheet(selected);} }
setInterval(refreshClock,30000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)refreshClock();});
renderCalendar(); renderToday();
