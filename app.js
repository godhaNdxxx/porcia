/* Порция — интерфейс. Данные хранятся в localStorage этого телефона. */
(function () {
  'use strict';
  const C = window.PorciaCore;
  const IS_DEMO = location.search.indexOf('demo=1') >= 0;
  const KEY = IS_DEMO ? 'porcia.vision.demo.v1' : 'porcia.v1';
  const THEME_KEY = IS_DEMO ? 'porcia.vision.demo.theme' : 'porcia.theme';
  const MEALS = [['b', 'Завтрак'], ['l', 'Обед'], ['d', 'Ужин'], ['s', 'Перекус']];
  const MEAL_NAME = { b: 'Завтрак', l: 'Обед', d: 'Ужин', s: 'Перекус' };
  const MEAL_TO = { b: 'в завтрак', l: 'в обед', d: 'в ужин', s: 'в перекус' };

  const $ = s => document.querySelector(s);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const nf = n => Math.round(n).toLocaleString('ru-RU');
  const g1 = n => (Math.round(n * 10) / 10).toLocaleString('ru-RU');
  const num = s => { const v = parseFloat(String(s == null ? '' : s).replace(',', '.').replace(/[^\d.]/g, '')); return isFinite(v) ? v : null; };
  function readFiber(value) {
    const text = value.trim().replace(',', '.');
    if (!text) return null;
    const grams = Number(text);
    return /^(?:\d+(?:\.\d*)?|\.\d+)$/.test(text) && Number.isFinite(grams * 10) ? Math.round(grams * 10) / 10 : NaN;
  }
  const fiberInput = grams => Number.isFinite(grams) ? String(grams).replace('.', ',') : '';
  const r10 = n => Math.round(n / 10) * 10;
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

  // ---------- Даты ----------
  const z = n => String(n).padStart(2, '0');
  const iso = d => d.getFullYear() + '-' + z(d.getMonth() + 1) + '-' + z(d.getDate());
  const today = () => iso(new Date());
  const toDate = s => new Date(s + 'T12:00:00');
  const addDays = (s, n) => { const d = toDate(s); d.setDate(d.getDate() + n); return iso(d); };
  const daysBetween = (a, b) => Math.round((toDate(b) - toDate(a)) / 864e5);
  const fmtLong = s => toDate(s).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' });
  const fmtShort = s => toDate(s).toLocaleDateString('ru-RU', { day: 'numeric', month: 'short' }).replace('.', '');
  function fmtDay(s) {
    const t = today();
    if (s === t) return 'Сегодня';
    if (s === addDays(t, -1)) return 'Вчера';
    const w = toDate(s).toLocaleDateString('ru-RU', { weekday: 'short' });
    return w.charAt(0).toUpperCase() + w.slice(1) + ', ' + fmtLong(s);
  }
  const plural = (n, a, b, c) => { const m10 = n % 10, m100 = n % 100; return m10 === 1 && m100 !== 11 ? a : m10 >= 2 && m10 <= 4 && (m100 < 10 || m100 >= 20) ? b : c; };

  // ---------- Хранилище ----------
  function blank() {
    return {
      v: 1, created: today(),
      settings: { limits: [], protein: null, fat: null, fiberGoal: null, stepGoal: null, onboarded: false, stallDismissed: null, baselineDismissed: false, weighSnooze: null, lastBackup: null, water: null },
      log: {}, custom: [], body: [], favs: [], act: {}, water: {}, waterLog: {},
    };
  }
  function load() {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) {
        const d = JSON.parse(raw);
        const b = blank();
        return Object.assign(b, d, { settings: Object.assign(b.settings, d.settings || {}) });
      }
    } catch (e) { /* пустое хранилище */ }
    return blank();
  }
  let S = load();
  let storageOk = true;
  // Roll back staged form changes on failure. Keep any earlier unsaved-state warning.
  function saveForm(rollback) {
    const prior = storageOk;
    if (save()) return true;
    rollback();
    storageOk = prior;
    $('#storageNotice').hidden = prior;
    toast('Не удалось сохранить. Проверь свободное место и попробуй ещё раз.');
    return false;
  }
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(S)); storageOk = true; }
    catch (e) { storageOk = false; }
    $('#storageNotice').hidden = storageOk;
    return storageOk;
  }

  // ---------- Расчёты ----------
  const dayItems = d => S.log[d] || [];
  const totals = items => items.reduce((a, i) => ({ kcal: a.kcal + (i.k || 0), p: a.p + (i.p || 0), f: a.f + (i.f || 0), c: a.c + (i.c || 0) }), { kcal: 0, p: 0, f: 0, c: 0 });
  function limitFor(day) { let L = null; for (const l of S.settings.limits) if (l.d <= day) L = l.k; return L; }
  function currentLimitEntry() { const t = today(); let e = null; for (const l of S.settings.limits) if (l.d <= t) e = l; return e && e.k ? e : null; }
  function setLimit(k) {
    const d = today();
    S.settings.limits = S.settings.limits.filter(l => l.d !== d);
    S.settings.limits.push({ d, k: k ? Math.round(k) : null });
    S.settings.limits.sort((a, b) => a.d < b.d ? -1 : a.d > b.d ? 1 : 0);
    save();
  }
  // Inclusive calendar dates, null end means "until resumed".
  const validDate = d => typeof d === 'string' && /^\d{4}-\d\d-\d\d$/.test(d) && iso(toDate(d)) === d;
  const holidays = () => Array.isArray(S.settings.holidays) ? S.settings.holidays.filter(h => validDate(h?.start) && (h.end === null || validDate(h.end) && h.end >= h.start)) : [];
  const holidayOn = d => holidays().find(h => h.start <= d && (!h.end || d <= h.end));
  const holidayTitle = h => esc(h.title || 'Праздник');
  const holidayDates = h => h.end === h.start ? fmtLong(h.start) : 'С ' + fmtLong(h.start) + (h.end ? ' по ' + fmtLong(h.end) : ' до выключения');
  const partyIcon = '<svg class="party-icon" viewBox="0 0 32 32" width="28" height="28" aria-hidden="true" fill="none" stroke-linecap="round" stroke-linejoin="round" stroke-width="2"><path fill="#ffa8cb" stroke="#ffbdd9" d="M4 28 10 11 21 22Z"/><path d="m8 18 6 6m-8-1 3 3" stroke="#9b538b"/><path stroke="#9cebd9" d="M15 11q5-2 3-8M22 17q3-4 7-1"/><path fill="#ffdc94" stroke="#ffdc94" d="m25 3 1 3 3 1-3 1-1 3-1-3-3-1 3-1Z"/><path d="m7 6-2-2m22 18 1 2" stroke="#b698ff"/></svg>';
  function resumeDate(end,periods=holidays()){
    if(!end)return null;
    let next=addDays(end,1);
    for(const h of periods){
      if(h.start>next)break;
      if(!h.end)return null;
      if(h.end>=next)next=addDays(h.end,1)
    }
    return next
  }
  function renderHolidaySettings(){
    const d=today(), h=holidayOn(d), next=holidays().find(r=>r.start>d);
    const resume=h?.end&&resumeDate(h.end);
    const status=h?'Пауза включена':next?'С '+fmtShort(next.start):'Пауза в подсчёте';
    $('#holiday').innerHTML=`<button class="party-link" data-act="holiday">${partyIcon}<span>Праздники</span><small>${status}</small><span aria-hidden="true">›</span></button>
      ${h?`<div class="party-status"><b>${holidayTitle(h)}</b><p>${holidayDates(h)}. ${resume?'Подсчёт вернётся '+fmtLong(resume)+'.':''}</p>
        <button class="btn block" data-act="party-resume">Возобновить сегодня</button></div>`:''}`;
  }
  function saveHolidays(list){
    const prev=S.settings.holidays;
    S.settings.holidays=list.sort((a,b)=>a.start.localeCompare(b.start));
    if(!saveForm(()=>{S.settings.holidays=prev}))return;
    closeSheet();render();
  }
  function resumeHoliday(){
    const d=today(),h=holidayOn(d);
    if(!h)return;
    const list=holidays().filter(r=>r!==h);
    if(h.start<d)list.push({...h,end:addDays(d,-1)});
    saveHolidays(list)
  }
  function holidaySheet(day=today(), current=holidayOn(day)){
    const start=current?.start||day;
    let mode=!current||current.end===start?'day':current.end?'range':'open';
    const others=holidays().filter(r=>r!==current);
    openSheet(`<div class="party-form">
     <div class="party-banner">${partyIcon}<h2>Праздники</h2><button aria-label="Закрыть" class="party-edit" id="partyClose">×</button></div>
     <p>Калории считать не нужно. Эти дни не войдут в средние значения. Вода, привычки и активность останутся доступны.</p>
     <div class="party-tabs">${[['day','Один день'],['range','Период'],['open','До отмены']].map(([key,title])=>`<button data-mode="${key}">${title}</button>`).join('')}</div>
     <div class="party-dates"><label><span id="partyFrom">Дата</span><input type="date" id="partyStart" value="${start}"></label>
      <label id="partyTo">По включительно<input type="date" id="partyEnd" value="${current?.end&&current.end!==start?current.end:addDays(start,1)}"></label></div>
     <label>Название по желанию<input id="partyName" maxlength="36" placeholder="Например, день рождения" value="${esc(current?.title)}"></label>
     <div id="partyNote" aria-live="polite"></div>
     <button id="partySave" class="btn block">${current?'Сохранить изменения':'Включить паузу'}</button>
     ${current?`<button id="partyRemove" class="btn plain block">${current.end===current.start?'Отменить праздник':'Отменить весь период'}</button>`:''}
     ${others.length?'<details><summary>Другие праздники ('+others.length+')</summary>'+others.map((h,i)=>`<button class="party-event" data-event="${i}">${holidayTitle(h)}<small>${holidayDates(h)} ${h.start.slice(0,4)}</small></button>`).join('')+'</details>':''}
     ${current?'<button id="partyNew" class="btn plain block">Запланировать ещё</button>':''}</div>`);
    const from=$('#partyStart'),to=$('#partyEnd'),submit=$('#partySave');
    function update(){
      document.querySelectorAll('.party-tabs button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.mode===mode));
      $('#partyFrom').textContent=mode==='day'?'Дата':'Начало';
      $('#partyTo').hidden=mode!=='range';
      const a=from.value,b=mode==='day'?a:mode==='range'?to.value:null;
      const conflict=others.find(h=>(!b||b>=h.start)&&(!h.end||a<=h.end));
      const error=!validDate(a)||b!==null&&!validDate(b)?'Выбери даты.':b&&a>b?'Конец периода раньше начала.':conflict?'Уже есть праздник. '+holidayDates(conflict)+'. Измени даты или открой его ниже.':'';
      submit.disabled=!!error;
      submit.textContent=current?'Сохранить изменения':a>today()?'Запланировать':b&&b<today()?'Отметить праздник':'Включить паузу';
      $('#partyNote').textContent=error||(b?(daysBetween(a,b)+1)+' '+plural(daysBetween(a,b)+1,'день','дня','дней')+' без подсчёта. '+(b>=today()&&resumeDate(b,others)?'Подсчёт вернётся '+fmtLong(resumeDate(b,others))+'.':''):'Вернуть подсчёт можно в настройках праздников.');
      if(!error)return {start:a,end:b,title:$('#partyName').value.trim()}
    }
    document.querySelectorAll('.party-tabs button').forEach(b=>b.onclick=()=>{mode=b.dataset.mode;update()});
    document.querySelectorAll('.party-event').forEach(b=>b.onclick=()=>holidaySheet(others[b.dataset.event].start));
    from.onchange=()=>{if(from.value&&to.value<from.value)to.value=addDays(from.value,1);update()};
    to.onchange=update;
    $('#partyClose').onclick=()=>closeSheet();
    submit.onclick=()=>{const h=update();if(h)saveHolidays([...others,h])};
    if(current){
      $('#partyNew').onclick=()=>holidaySheet(addDays(current.end||today(),1),null);
      $('#partyRemove').onclick=()=>saveHolidays(others)
    }
    update()
  }


  function loggedDaysBefore(day) { return Object.keys(S.log).filter(d => d < day && !holidayOn(d) && S.log[d].length).sort(); }
  function baseline() {
    const days = loggedDaysBefore(today());
    const last5 = days.slice(-5);
    const avg = last5.length ? last5.reduce((s, d) => s + totals(S.log[d]).kcal, 0) / last5.length : 0;
    return { count: days.length, last5, avg, limit: r10(avg * 0.9) };
  }
  function weights() { return S.body.filter(b => b.w).slice().sort((a, b) => a.d < b.d ? -1 : 1); }
  function stall() {
    const L = currentLimitEntry(); if (!L) return null;
    const w = weights(); if (w.length < 2) return null;
    const last = w[w.length - 1];
    if (daysBetween(L.d, last.d) < 14) return null;
    const prev = w.slice().reverse().find(x => daysBetween(x.d, last.d) >= 12);
    if (!prev || holidays().some(h=>h.start<=last.d&&(!h.end||h.end>=prev.d)) || prev.w - last.w >= 0.3) return null;
    if (S.settings.stallDismissed === last.d) return null;
    return { from: prev, to: last, limit: L.k, next: r10(L.k * 0.9) };
  }
  // ---------- Вода ----------
  // Объём стакана можно задать самой (S.settings.glass), иначе цель делится на 4–10 стаканов примерно по 250 мл.
  // В S.water хранятся выпитые мл по дням — поэтому смена объёма стакана не меняет уже выпитое.
  const GLASS_MIN = 50, GLASS_MAX = 1000, GLASS_PRESETS = [150, 200, 250, 300, 330, 500];
  function waterPlan(goal, glass) {
    const g = goal === undefined ? S.settings.water : goal;
    if (!g) return null;
    const gs = glass === undefined ? S.settings.glass : glass;
    // В большой цели ограничиваем число рисунков, а не число настоящих порций.
    const n = gs ? Math.ceil(g / gs) : Math.min(10, Math.max(4, Math.round(g / 250)));
    const group = Math.ceil(n / 25);
    return { goal: g, n, size: gs || g / n, custom: !!gs, group, cells: Math.ceil(n / group) };
  }
  function waterInput(raw) {
    const s = String(raw ?? '').trim();
    if (!/^(?:\d+|\d{1,3}(?:[ \u00a0\u202f]\d{3})+)(?:[.,]\d+)?$/.test(s)) return null;
    return Number(s.replace(/\s/g, '').replace(',', '.'));
  }
  // Считаем порции по округлённым отметкам. Семь автостаканов при цели 1800 мл дают точно 1800 мл.
  const waterMark = (plan, n) => Math.round(n * plan.size);
  function fullGlasses(plan, ml) {
    const n = Math.floor(ml / plan.size);
    return n + Number(ml >= waterMark(plan, n + 1));
  }
  function waterCell(plan, i, ml) {
    const first = i * plan.group, last = Math.min(plan.n, first + plan.group);
    const lo = waterMark(plan, first), hi = waterMark(plan, last);
    const f = Math.max(0, Math.min(1, (ml - lo) / (hi - lo)));
    const full = fullGlasses(plan, ml);
    const started = full + Number(ml > waterMark(plan, full));
    // Не меняем уже выпитый объём. Смешанные порции остаются в журнале по отдельности.
    const count = ml >= hi ? 0 : Math.max(1, last - started);
    const add = waterMark(plan, full + count) - waterMark(plan, full);
    return { first, last, f, count, add };
  }
  function waterStore() { if (!S.water || typeof S.water !== 'object' || Array.isArray(S.water)) S.water = {}; return S.water; }
  function waterMl(day) { return Math.max(0, +waterStore()[day] || 0); }
  function waterCount(day, plan) { return Math.min(plan.n, fullGlasses(plan, waterMl(day))); }
  function setWaterMl(day, ml) {
    const W = waterStore();
    ml = Math.max(0, Math.min(20000, Math.round(ml)));
    if (ml) W[day] = ml; else delete W[day];
    save();
  }
  // Из чего сложилось выпитое: S.waterLog[день] — каждое добавление отдельно (кружка 350, стакан 400…),
  // чтобы объёмы можно было мешать, а «−» убирал ровно последнее. base — выпитое до этой версии или без записи.
  function waterLogStore() { if (!S.waterLog || typeof S.waterLog !== 'object' || Array.isArray(S.waterLog)) S.waterLog = {}; return S.waterLog; }
  function waterParts(day) {
    const total = waterMl(day);
    let adds = (Array.isArray(waterLogStore()[day]) ? waterLogStore()[day] : []).map(Number).filter(v => v > 0).map(Math.round);
    let sum = adds.reduce((a, b) => a + b, 0);
    if (sum > total) { adds = []; sum = 0; }
    return { base: total - sum, adds };
  }
  function waterSave(day, base, adds) {
    const L = waterLogStore();
    if (adds.length) L[day] = adds; else delete L[day];
    setWaterMl(day, Math.max(0, base) + adds.reduce((a, b) => a + b, 0));
  }
  // Объёмы, которые она добавляла недавно (кроме стакана по умолчанию) — для быстрых кнопок
  function waterRecent(skip, max) {
    const out = [], L = waterLogStore();
    // В «Авто» один и тот же стакан может отличаться на 1 мл из-за округления.
    const newSize = v => v !== Math.floor(skip) && v !== Math.ceil(skip) && !out.includes(v);
    for (const d of Object.keys(L).sort().reverse()) {
      const a = Array.isArray(L[d]) ? L[d] : [];
      for (let i = a.length - 1; i >= 0; i--) { const v = Math.round(+a[i]); if (v >= 10 && v <= 3000 && newSize(v)) out.push(v); }
      if (out.length >= max) break;
    }
    for (const v of glassMine()) if (out.length < max && newSize(v)) out.push(v);
    return out.slice(0, max);
  }
  function waterPlanText(plan) {
    const n = plan.n;
    const label = n + ' ' + plural(n, 'стакан', 'стакана', 'стаканов');
    if (!Number.isInteger(plan.size)) return label + ' по ' + Math.floor(plan.size) + '–' + Math.ceil(plan.size) + ' мл';
    return label + ' по ' + nf(plan.size) + ' мл';
  }
  function autoMeal() { const h = new Date().getHours() + new Date().getMinutes() / 60; return h < 11 ? 'b' : h < 16 ? 'l' : h < 21.5 ? 'd' : 's'; }
  function foodOf(fid) { return fid ? C.findFood(fid, S.custom) : null; }
  function phFood(ph, drink) { return { kcal: ph.k, p: ph.p, f: ph.f, c: ph.c, fiber: ph.fiber ?? null, units: {}, drink: !!drink }; }
  function itemFood(it) { return it.fid ? foodOf(it.fid) : it.ph ? phFood(it.ph, it.drink || it.dr) : null; }
  const displayQty = label => String(label ?? '').replace(/ [\u00b7\u2022] (?=\d+(?:[.,]\d+)? (?:г|мл)$)/, '  ');

  function labelFor(food, g) {
    const u = food.units && food.units.pc;
    const gl = g + (food.drink ? ' мл' : ' г');
    if (u && !food.drink && Math.abs(g / u - Math.round(g / u)) < 0.01 && g / u <= 20) return Math.round(g / u) + ' шт  ' + gl;
    return gl;
  }

  // ---------- Состояние интерфейса ----------
  const ui = { view: 'today', day: today(), meal: autoMeal(), mealTouched: false, draft: [], delArm: null, followToday: true, photo: null, photoItems: [], dismissed: new Set() };

  // ---------- Иконки ----------
  const IC = {
    x: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>',
    star: '<svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor" aria-hidden="true"><path d="M12 3.5l2.6 5.3 5.9.9-4.2 4.1 1 5.8L12 16.9l-5.3 2.7 1-5.8-4.2-4.1 5.9-.9z"/></svg>',
    plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" aria-hidden="true"><path d="M12 5.5v13M5.5 12h13"/></svg>',
    minus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" aria-hidden="true"><path d="M5.5 12h13"/></svg>',
    pen: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16z"/></svg>',
  };
  const GLASS = 'M3.5 2.5h21a1.5 1.5 0 0 1 1.5 1.7l-2.5 26a3.6 3.6 0 0 1-3.6 3.3H8.1a3.6 3.6 0 0 1-3.6-3.3L2 4.2a1.5 1.5 0 0 1 1.5-1.7z';

  // ---------- Оформление 1.8: лента недели, плитки макросов, карточки приёмов, цель по весу ----------
  const ND = () => true;
  const DZ = () => true;
  const APP_VER = 'Vision 1.0.8';
  const svgI = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const MEAL_IC = {
    b: svgI('<path d="M5 9h11v5a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5z"/><path d="M16 10h1.5a2.5 2.5 0 0 1 0 5H16"/><path d="M8.5 3.5c0 1 1 1.5 1 2.6M12.5 3.5c0 1 1 1.5 1 2.6"/>'),
    l: svgI('<path d="M3.5 11h17a8.5 8.5 0 0 1-17 0z"/><path d="M8 20.5h8"/><path d="M14 7.5l4.5-4"/>'),
    d: svgI('<path d="M19 14.5A7.5 7.5 0 1 1 9.5 5a6 6 0 0 0 9.5 9.5z"/>'),
    s: svgI('<path d="M12 7.2c-1.5-1-5-1.2-6.4 1.6C4 12 6 18 8.6 19.6c1.2.7 2.2.2 3.4.2s2.2.5 3.4-.2C18 18 20 12 18.4 8.8 17 6 13.5 6.2 12 7.2z"/><path d="M12 7.2c0-2 1-3.5 2.6-4.2"/>'),
  };
  function renderWeekStrip() {
    const el = $('#weekStrip');
    if (!ND()) { el.hidden = true; el.innerHTML = ''; return; }
    el.hidden = false;
    const t = today(), ws = weekStart(ui.day), WD = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'];
    const R = 13, CI = 2 * Math.PI * R;
    el.innerHTML = [0, 1, 2, 3, 4, 5, 6].map(i => {
      const d = addDays(ws, i), paused=holidayOn(d), k = paused?0:totals(dayItems(d)).kcal, L = limitFor(d);
      const frac = k ? (L ? Math.min(1, k / L) : 1) : 0, over = !!(L && k > L);
      return `<button aria-pressed="${d === ui.day}" class="wsd${paused ? ' party-day' : ''}${d === ui.day ? ' sel' : ''}${d === t ? ' now' : ''}${over ? ' over' : ''}" data-act="strip-day" data-day="${d}" ${d > t ? 'disabled' : ''} aria-label="${fmtDay(d)}${paused?", праздник":""}${k ? ', ' + nf(k) + ' ккал' : ''}"><span class="wd">${WD[i]}</span><span class="wr"><svg viewBox="0 0 32 32" aria-hidden="true"><circle class="trk" cx="16" cy="16" r="${R}"/><circle class="val" cx="16" cy="16" r="${R}" stroke-dasharray="${CI.toFixed(1)}" stroke-dashoffset="${(CI * (1 - frac)).toFixed(1)}" ${frac ? '' : 'opacity="0"'}/></svg><b class="num">${toDate(d).getDate()}</b></span></button>`;
    }).join('');
  }
  function macroTiles(t) {
    const P = S.settings.protein, F = S.settings.fat, Cg = S.settings.carb, K = t.kcal || 0;
    const tile = (name, v, goal, kpg, c, act) => {
      const pct = goal ? v / goal * 100 : (K ? v * kpg / K * 100 : 0);
      const frac = Math.min(1, pct / 100);
      const inner = `<span class="nm">${name}</span>
        <span class="v num">${g1(v)} г</span>
        <span class="bar" aria-hidden="true"><i style="width:${(frac * 100).toFixed(1)}%"></i></span>
        <span class="macro-caption">${goal ? '<span>из ' + nf(goal) + ' г</span>' : '<span>от ккал</span>'}
        <span class="pc num">${Math.round(pct)}%</span></span>
        ${goal ? '' : '<span class="s">Задать цель</span>'}`;
      return act && !goal ? `<button class="mtile" style="--c:var(--${c})" data-act="${act}">${inner}</button>` : `<div class="mtile" style="--c:var(--${c})">${inner}</div>`;
    };
    return `<div class="mtiles">${tile('Белок', t.p, P, 4, 'protein', 'goto-protein')}${tile('Жиры', t.f, F, 9, 'fat', 'goto-macros')}${tile('Углеводы', t.c, Cg, 4, 'carb', 'goto-macros')}</div>`;
  }
  function fiberTile(items) {
    const goal = S.settings.fiberGoal;
    if (!Number.isFinite(goal) || goal <= 0) return '';
    const known = items.map(e => {
      if (e.fiber != null || e.fiberManual || e.ph || !e.fid || !(e.g > 0)) return e;
      const food = foodOf(e.fid);
      if (!food || food.custom || food.fiber == null) return e;
      return {...e, fiber:C.nutrientsFor(food,e.g).fiber};
    }).filter(item => Number.isFinite(item.fiber) && item.fiber >= 0);
    const approx = known.some(e => !e.fiberManual && foodOf(e.fid)?.approximate);
    const grams = Math.round(known.reduce((sum, item) => sum + item.fiber, 0) * 10) / 10;
    const incomplete = known.length < items.length;
    const amount = incomplete && !known.length ? `Цель ${g1(goal)} г` : `${g1(grams)} из ${g1(goal)} г`;
    const note = incomplete ? (known.length ? 'Часть записей без данных о клетчатке' : 'Клетчатка в записях не указана') : '';
    return `<button type="button" class="fiber-tile" data-act="goto-fiber">
      <span class="fiber-name">Клетчатка</span><strong class="num">${approx ? "≈ " : ""}${amount}</strong>
      <span class="fiber-track" aria-hidden="true"><i style="width:${Math.min(1, grams / goal) * 100}%"></i></span>
      ${note ? `<small>${note}</small>` : ''}
    </button>`;
  }
  const entryBtn = e => `<button class="entry" data-act="entry" data-id="${e.id}"><div style="min-width:0"><div class="nm">${esc(e.n)}</div><div class="sub">${esc(displayQty(e.l) || (e.g ? e.g + ' г' : ''))}</div></div><div class="kc">${nf(e.k)}<small>${g1(e.p)} г белка</small></div></button>`;
  function renderMealCards(items, el) {
    el.className = 'mealcards';
    el.innerHTML = MEALS.map(([k, n]) => {
      const arr = items.filter(i => i.m === k), t = totals(arr);
      const meta = arr.length
        ? `<span class="v-meal-meta num"><b class="v-mm-kcal">${nf(t.kcal)} ккал</b><span class="v-mm-p">Б ${g1(t.p)}</span><span class="v-mm-f">Ж ${g1(t.f)}</span><span class="v-mm-c">У ${g1(t.c)}</span></span>`
        : '<span class="small muted">пока пусто</span>';
      return `<div class="card mcard${arr.length ? '' : ' mempty'}" data-meal="${k}"><div class="mchead"><span class="wic">${MEAL_IC[k]}</span><div class="mct"><h3>${n}</h3>${meta}</div><button class="madd" data-act="meal-add" data-m="${k}" aria-label="Добавить: ${n.toLowerCase()}">${IC.plus}</button></div>${arr.map(entryBtn).join('')}</div>`;
    }).join('');
  }
  function bodyTrio(w, dueTxt) {
    const first = w[0], last = w[w.length - 1], G = S.settings.goalWeight;
    const dw = last.w - first.w;
    let bar = '';
    if (G && first.w !== G) {
      const frac = Math.max(0, Math.min(1, (first.w - last.w) / (first.w - G)));
      bar = `<div class="bar" style="margin-top:14px"><i style="width:${(frac * 100).toFixed(0)}%"></i></div><div class="mrow tiny muted" style="margin:6px 0 0"><span>пройдено ${Math.round(frac * 100)}% пути</span><span>${frac < 1 ? 'осталось ' + g1(Math.abs(last.w - G)) + ' кг' : 'цель достигнута'}</span></div>`;
    }
    return `<h2>Прогресс</h2><div class="wtrio">
      <div><span class="l">Старт</span><b>${g1(first.w)}</b><span class="s">${fmtShort(first.d)}</span></div>
      <div class="now"><span class="l">Сейчас</span><b>${g1(last.w)}</b><span class="s">${w.length > 1 ? (dw > 0 ? '+' : dw < 0 ? '−' : '') + g1(Math.abs(dw)) + ' кг' : fmtShort(last.d)}</span></div>
      <button class="goal" data-act="goal-weight"><span class="l">Цель</span><b>${G ? g1(G) : '—'}</b><span class="s">${G ? 'изменить' : 'задать'}</span></button>
    </div>${bar}<p class="small" style="margin:12px 0 0">${dueTxt}</p>`;
  }

  // ---------- Мишка ----------
  const BEAR_PAL = [
    ['lilac', 'Сиреневый', null, '#E9D3F3', '#F4A9C8'],
    ['pink', 'Розовый', ['#F7C6DA', '#FDEDF4', '#EBA3C2', '#F28DB5'], '#F7C6DA', '#F28DB5'],
    ['honey', 'Медовый', ['#EDCFA4', '#F9EEDC', '#D9AE74', '#F2A39A'], '#EDCFA4', '#F2A39A'],
    ['mint', 'Мятный', ['#C3E8D9', '#ECF9F3', '#96D0BA', '#F4A9C8'], '#C3E8D9', '#F4A9C8'],
    ['sky', 'Голубой', ['#C6DCF6', '#EDF4FD', '#9EBEE8', '#F4A9C8'], '#C6DCF6', '#F4A9C8'],
    ['cream', 'Молочный', ['#F7EFE4', '#FFFFFF', '#E3D3BE', '#F4B3C2'], '#F7EFE4', '#F4B3C2'],
    ['choco', 'Шоколадный', ['#BE9175', '#EBD6C5', '#9A6D52', '#F2A0B0'], '#BE9175', '#F2A0B0'],
  ];
  const BEAR_HATS = [['none', 'Без шапки'], ['panama', 'Панама'], ['muffs', 'Меховые наушники'], ['nightcap', 'Ночной колпак'], ['beanie', 'Шапка с помпоном'], ['beret', 'Беретик'], ['sunhat', 'Шляпка'], ['santa', 'Новогодний колпак'], ['antlers', 'Оленьи рожки'], ['crown', 'Корона']];
  const BEAR_COATS = [['none', 'Без одежды'], ['puffer', 'Пуховичок']];
  const BEAR_EYES = [['none', 'Без очков'], ['round', 'Круглые'], ['heart', 'Сердечки'], ['star', 'Звёздочки'], ['classic', 'Классика'], ['cat', 'Лисички']];
  const BEAR_NECK = [['none', 'Без украшений'], ['gold', 'Золотая цепь'], ['silver', 'Серебряная цепь'], ['rose', 'Цепь с бриллиантом'], ['pearl', 'Жемчуг'], ['lights', 'Гирлянда']];
  const BEAR_ITEMS = [['none', 'Ничего'], ['umbrella', 'Зонтик'], ['skis', 'Лыжи'], ['snowboard', 'Сноуборд'], ['suitcase', 'Чемодан'], ['balloon', 'Шарик'], ['cocoa', 'Кружка какао'], ['mandarin', 'Мандаринки'], ['candycane', 'Леденец'], ['book', 'Книжка']];
  // Расцветки вещей: [ключ, название, [цвет1, цвет2, цвет3], узор]
  const WARD_COL = {"coat": [["pink", "Розовый", ["#F7B8D2", "#EFA0C1", "#DD86AD"], ""], ["lilac", "Сиреневый", ["#CDB8F6", "#B9A0EF", "#9E80E2"], ""], ["mint", "Мятный", ["#AEE0CE", "#95D3BE", "#73BCA3"], ""], ["milk", "Молочный", ["#F8F1E8", "#ECE1D3", "#D6C5B0"], ""], ["black", "Чёрный", ["#433A50", "#352D41", "#5E5370"], ""], ["sky", "Голубой", ["#BFD8F7", "#A6C6F0", "#86ABE3"], ""]], "santa": [["red", "Красный", ["#EC8394", "#FFFFFF", ""], ""], ["pink", "Розовый", ["#F6A9C8", "#FFFFFF", ""], ""], ["lilac", "Сиреневый", ["#BFA6F5", "#FFF6FB", ""], ""], ["mint", "Мятный", ["#9ED9C4", "#FFFFFF", ""], ""]], "cocoa": [["pink", "Розовая", ["#F7B0CC", "#E58EB2", ""], ""], ["mint", "Мятная", ["#9ED9C4", "#7CC4AB", ""], ""], ["lilac", "Сиреневая", ["#C3ACF4", "#A48AE8", ""], ""], ["milk", "Молочная", ["#FBF6EF", "#E2D3C0", ""], ""]],"panama": [["white", "Белая", ["#FBF8F3", "#EFE8DD", "#F4A9C8"], ""], ["pink", "Розовая", ["#F8C2D8", "#F0ABC8", "#FFFFFF"], ""], ["denim", "Джинсовая", ["#9DB9E4", "#86A6D8", "#F6CC62"], ""], ["lemon", "Лимонная", ["#FBE59A", "#F3D774", "#9BD7C2"], ""]], "muffs": [["pink", "Розовые", ["#F9C6DC", "#E996BB", ""], ""], ["white", "Белые", ["#FFFFFF", "#C9B7EC", ""], ""], ["lilac", "Сиреневые", ["#D7C6F7", "#9E80E2", ""], ""]], "umbrella": [["red", "Красный в горошек", ["#F26D7D", "#F26D7D", "#B9475A"], "dots"], ["yellow", "Жёлтый", ["#F8CE5E", "#F8CE5E", "#C9952A"], ""], ["lilac", "Сиреневый в полоску", ["#C6AEF8", "#A88AEF", "#7C5BCB"], "stripes"], ["clear", "Прозрачный с сердечками", ["rgba(230,240,255,.78)", "#fff", "#9AA6C2"], "hearts"]], "skis": [["pink", "Розовые", ["#F48DB8", "#FFFFFF", "#5C536D"], ""], ["mint", "Мятные", ["#7FD1B6", "#FFFFFF", "#5C536D"], ""], ["lilac", "Сиреневые", ["#A88AEF", "#F6CC62", "#3E3650"], ""]], "snowboard": [["stars", "Сиреневый со звёздами", ["#A88AEF", "#8E6FE0", "#3E3650"], "stars"], ["hearts", "Розовый с сердечками", ["#F48DB8", "#E2709F", "#3E3650"], "hearts"], ["wave", "Мятный с волнами", ["#7FD1B6", "#5DBB9C", "#3E3650"], "wave"]], "suitcase": [["pink", "Розовый", ["#F7B0CC", "#E58EB2", ""], ""], ["mint", "Мятный", ["#9ED9C4", "#7CC4AB", ""], ""], ["lilac", "Сиреневый", ["#C3ACF4", "#A48AE8", ""], ""], ["lemon", "Лимонный", ["#F8DC82", "#E8C35A", ""], ""]], "balloon": [["pink", "Розовый", ["#F7A1C4", "#E2709F", ""], ""], ["red", "Красный", ["#F2647A", "#C9465B", ""], ""], ["lilac", "Сиреневый", ["#B89BF4", "#9070E2", ""], ""]]};
  const wardPal = (key, ck) => { const L = WARD_COL[key] || []; return L.find(p => p[0] === ck) || L[0] || null; };
  const LOOKS = [
    { k: 'base', n: 'Как обычно', set: { hat: 'none', scarf: 'none', coat: 'none', eyes: 'none', neck: 'none', item: 'none' } },
    { k: 'autumn', n: 'Осенний', s: 'autumn', set: { hat: 'beret', scarf: 'plaid', coat: 'none', eyes: 'none', neck: 'none', item: 'umbrella' }, col: { umbrella: 'red' } },
    { k: 'winter', n: 'Зимний', s: 'winter', set: { hat: 'muffs', scarf: 'long', coat: 'puffer', eyes: 'none', neck: 'none', item: 'skis' }, col: { muffs: 'white', coat: 'pink', skis: 'pink' } },
    { k: 'board', n: 'Сноубордист', s: 'winter', set: { hat: 'beanie', scarf: 'knit', coat: 'puffer', eyes: 'classic', neck: 'none', item: 'snowboard' }, col: { coat: 'lilac', snowboard: 'stars' } },
    { k: 'cozy', n: 'Уютный', s: 'winter', set: { hat: 'none', scarf: 'snood', coat: 'none', eyes: 'round', neck: 'none', item: 'cocoa' }, col: { cocoa: 'pink' } },
    { k: 'newyear', n: 'Новогодний', s: 'winter', set: { hat: 'santa', scarf: 'none', coat: 'puffer', eyes: 'star', neck: 'none', item: 'cocoa' }, col: { santa: 'red', coat: 'milk', cocoa: 'mint' } },
    { k: 'deer', n: 'Олень', s: 'winter', set: { hat: 'antlers', scarf: 'knit', coat: 'none', eyes: 'none', neck: 'lights', item: 'candycane' } },
    { k: 'tangerine', n: 'Мандариновый', s: 'winter', set: { hat: 'santa', scarf: 'snood', coat: 'none', eyes: 'round', neck: 'none', item: 'mandarin' }, col: { santa: 'red' } },
    { k: 'spring', n: 'Весенний', s: 'spring', set: { hat: 'none', scarf: 'bandana', coat: 'none', eyes: 'cat', neck: 'pearl', item: 'balloon' }, col: { balloon: 'pink' } },
    { k: 'summer', n: 'Летний', s: 'summer', set: { hat: 'panama', scarf: 'none', coat: 'none', eyes: 'heart', neck: 'none', item: 'balloon' }, col: { panama: 'lemon', balloon: 'red' } },
    { k: 'travel', n: 'В путешествие', set: { hat: 'panama', scarf: 'none', coat: 'none', eyes: 'star', neck: 'none', item: 'suitcase' }, col: { panama: 'white', suitcase: 'pink' } },
    { k: 'rap', n: 'Звезда рэпа', set: { hat: 'beanie', scarf: 'none', coat: 'puffer', eyes: 'classic', neck: 'gold', item: 'none' }, col: { coat: 'black' } },
  ];
  const BEAR_SCARVES = [['none', 'Без шарфа'], ['mint', 'Мятный в полоску'], ['polka', 'Розовый в горошек'], ['plaid', 'Сиреневый клетчатый'], ['knit', 'Голубой вязаный'], ['long', 'Длинный полосатый'], ['snood', 'Тёплый снуд'], ['bandana', 'Бандана']];
  const BEAR_ACC = [['bow', 'Бантик'], ['heart', 'Сердечко'], ['flower', 'Цветочек']];
  const BEAR_DEF = { c: 'lilac', hat: 'none', scarf: 'none', coat: 'none', eyes: 'none', neck: 'none', item: 'none', a: { bow: 1, heart: 1 }, talk: true, stars: true, season: true };
  function bearCfg() {
    const b = S.settings.bear && typeof S.settings.bear === 'object' ? S.settings.bear : {};
    const ok = (list, v) => list.some(x => x[0] === v) ? v : 'none';
    const col = Object.assign({}, b.col && typeof b.col === 'object' ? b.col : {});
    // старые «Очки» из «Ещё» превращаются в круглые очки
    const eyes = b.eyes ? ok(BEAR_EYES, b.eyes) : (b.a && b.a.glasses ? 'round' : 'none');
    return { c: b.c || BEAR_DEF.c, hat: ok(BEAR_HATS, b.hat), scarf: ok(BEAR_SCARVES, b.scarf), coat: ok(BEAR_COATS, b.coat), eyes, neck: ok(BEAR_NECK, b.neck), item: ok(BEAR_ITEMS, b.item), col,
      a: Object.assign({}, BEAR_DEF.a, b.a || {}), talk: b.talk !== false, ask: b.ask !== false, stars: b.stars !== false, season: b.season !== false };
  }
  function bearSet(patch) { S.settings.bear = Object.assign(bearCfg(), patch); save(); bearApply(); }
  function bearApply() {
    const B = bearCfg(), r = document.documentElement.style;
    const pal = (BEAR_PAL.find(p => p[0] === B.c) || BEAR_PAL[0])[2];
    ['--plush', '--plush-2', '--plush-3', '--blush'].forEach((k, i) => { if (pal) r.setProperty(k, pal[i]); else r.removeProperty(k); });
    Object.entries(bearVars(B)).forEach(([k, v]) => r.setProperty(k, v));
    window.PorciaStory?.dress(B);
  }
  // Все переменные наряда: какие вещи видны и каких они цветов
  function bearVars(B) {
    const v = {};
    BEAR_ACC.forEach(([k]) => { v['--b-' + k] = B.a[k] ? '1' : '0'; });
    BEAR_HATS.forEach(([k]) => { if (k !== 'none') v['--b-hat-' + k] = B.hat === k ? '1' : '0'; });
    BEAR_SCARVES.forEach(([k]) => { if (k !== 'none') v['--b-scarf-' + k] = B.scarf === k ? '1' : '0'; });
    v['--b-hatany'] = B.hat !== 'none' ? '1' : '0';
    v['--b-coat'] = B.coat !== 'none' ? '1' : '0';
    v['--b-glasses'] = B.eyes === 'round' ? '1' : '0';
    BEAR_EYES.forEach(([k]) => { if (k !== 'none' && k !== 'round') v['--b-eyes-' + k] = B.eyes === k ? '1' : '0'; });
    BEAR_NECK.forEach(([k]) => { if (k !== 'none') v['--b-neck-' + k] = B.neck === k ? '1' : '0'; });
    BEAR_ITEMS.forEach(([k]) => { if (k !== 'none') v['--b-item-' + k] = B.item === k ? '1' : '0'; });
    const put = (pref, key) => { const pal = wardPal(key, B.col[key]); if (pal) pal[2].forEach((c, i) => { if (c) v[`--${pref}${i + 1}`] = c; }); return pal; };
    if (WARD_COL[B.hat]) put('bh', B.hat);
    if (B.coat !== 'none') put('bc', 'coat');
    ['dots', 'stripes', 'hearts', 'stars', 'wave'].forEach(k => { v['--bi-pat-' + k] = '0'; });
    if (B.item !== 'none') { const pal = put('bi', B.item); if (pal && pal[3]) v['--bi-pat-' + pal[3]] = '1'; }
    return v;
  }
  const varsStyle = B => Object.entries(bearVars(B)).map(([k, v]) => `${k}:${v}`).join(';');
  const bearClock = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Moscow', hour: '2-digit', hourCycle: 'h23' });
  const bearHour = () => window.PorciaDemo && Number.isInteger(window.PorciaDemoHour) ? window.PorciaDemoHour : Number(bearClock.format(new Date()));
  const isBearAsleep = () => { const hour = bearHour(); return hour >= 23 || hour < 6; };
  const partOf = hr => hr >= 6 && hr < 11 ? 'morning' : hr >= 11 && hr < 17 ? 'day' : hr >= 17 && hr < 21 ? 'evening' : hr >= 21 && hr < 23 ? 'bed' : null;

  const BEAR_SAY = {
    morning: [
      'Доброе утро! Сегодня всё получится', 'С добрым утром! Я в тебя верю', 'Новый день — новые маленькие победы',
      'Доброе утро, солнышко! Начнём день нежно', 'Проснулась? А я уже соскучился', 'Утро — лучшее время, чтобы себя похвалить',
      'Доброе утро! Начнём со стаканчика воды?', 'Сегодня будет хороший день, я чувствую', 'Улыбнись — день начинается с тебя',
      'Доброе утро! Ты уже молодец, что здесь', 'Потянись, улыбнись — и вперёд', 'Утро доброе, а с тобой — ещё добрее',
    ],
    day: [
      'Ты молодец, что не бросаешь', 'Маленькие шаги — тоже шаги', 'Горжусь тобой, правда', 'Ты справляешься лучше, чем думаешь',
      'Не забывай отдыхать — это тоже важно', 'Ты сильнее, чем кажется', 'Каждая запись — маленькая победа',
      'Сделай глубокий вдох — ты всё успеваешь', 'Я рядом и болею за тебя', 'Не нужно идеально — нужно просто продолжать',
      'Держи обнимашку на середину дня', 'Полдня позади — так держать', 'Ты у меня такая упорная', 'Помни: ты делаешь это для себя',
    ],
    evening: [
      'Какой хороший день получился', 'Ты сегодня большая молодец', 'Пора немного отдохнуть — ты заслужила',
      'Вечер — время для чего-то приятного', 'Ты сегодня старалась, я видел', 'Укутайся в плед и выдохни',
      'Чем бы ни закончился день — ты умница', 'Вечерние обнимашки уже в пути', 'Сегодня ты снова сделала шаг к цели',
    ],
    bed: [
      'Спокойной ночи! Ты сегодня молодец', 'Сладких снов — завтра будет хороший день', 'Пора в кроватку, а я посторожу твои записи',
      'Ложись отдыхать — ты сегодня всё сделала', 'Спокойной ночи, обнимаю', 'Хороший сон — тоже забота о себе. Спать пора',
      'Завтра продолжим вместе. Сладких снов', 'Откладывай телефон — и баиньки', 'Ты сегодня была прекрасна. Доброй ночи',
      'Пусть приснится что-нибудь волшебное',
    ],
    any: [
      'У тебя всё получится', 'Обнимаю крепко-крепко', 'Ты сегодня прекрасна', 'Мишка в тебя верит', 'Не забывай себя хвалить',
      'Ты — моя любимая хозяйка', 'Ты заслуживаешь заботы, особенно своей', 'Я так рад тебя видеть', 'Ты — самая лучшая',
      'Будь к себе добрее, ладно?', 'Без тебя мне было скучно', 'Ты сияешь, как стразик',
    ],
  };
  const BEAR_SEASON = {
    autumn: ['Осень — время пледа, какао и заботы о себе', 'Дождик за окном, а у нас уютно', 'Листья падают, а ты — сияешь', 'Осенью особенно важно себя баловать'],
    winter: ['Укутывайся теплее, снежинка', 'Зима — чтобы пить тёплый чай и мечтать', 'Снег идёт, а мишка тебя греет', 'Ты моя самая тёплая зимняя радость',
      'Ух, ну и холодок на улице! Утепляйся', 'Я так рад зиме — обожаю снежок', 'Шарфик надела? Я проверю', 'У меня лапки замёрзли — согреешь?',
      'Медведи зимой спят, а я не могу — скучаю по тебе', 'Если увидишь снеговика — передай привет от меня', 'Снежинки сегодня почти такие же красивые, как ты',
      'Какао с зефирками — тоже забота о себе', 'Варежки, шапка, улыбка — всё на месте?', 'Скользко! Иди аккуратно, как пингвинчик',
      'Зимой воду пить тоже надо — тёплую можно', 'Я слепил бы тебе снеговика, но он бы растаял от твоей улыбки',
      'Носик не замёрз? Мой вот розовый', 'Под пледом и с тобой — никакой мороз не страшен', 'Зима — время для уютных вечеров и тёплых носочков',
      'Снег хрустит, как свежий огурчик', 'Я сегодня в шубке, а ты?'],
    spring: ['Весна! Всё расцветает — и ты тоже', 'Пахнет весной и новыми победами', 'Весеннее солнышко тебе к лицу', 'Весной всё получается легче'],
    summer: ['Лето! Не забывай пить воду — жарко', 'Солнышко светит, а ты — ярче', 'Летом прогулки — лучшая тренировка', 'Пусть лето будет лёгким и вкусным'],
  };
  // Зимой к утренним и вечерним фразам добавляются свои; с середины декабря до Рождества — новогодние
  const BEAR_WINTER_PART = {
    morning: ['Доброе утро! За окном холодно — оденься потеплее', 'С добрым зимним утром! Начнём с тёплого чая?', 'Утро, снежинка! Не забудь шапку',
      'Вылезать из-под одеяла зимой — уже подвиг. Ты молодец', 'Доброе утро! Пусть сегодня будет тёпленько'],
    bed: ['Спокойной ночи! Укройся потеплее', 'Пусть снятся снежинки и какао', 'За окном метель, а у тебя — тёплое одеяло. Сладких снов',
      'Носочки тёплые надела? Тогда баиньки', 'Доброй ночи! Я посторожу, чтобы мороз не пробрался'],
  };
  const BEAR_NY = ['Скоро Новый год! Что попросишь у Деда Мороза?', 'Я уже нарядил ёлочку — стразиками, конечно', 'Мандаринки — самый новогодний перекус',
    'Новогоднее настроение уже включилось?', 'В этом году ты была очень хорошей — я Деду Морозу так и напишу', 'Пахнет ёлкой и мандаринами'];
  function nyTime() { const d = new Date(), m = d.getMonth(), dd = d.getDate(); return (m === 11 && dd >= 15) || (m === 0 && dd <= 8); }
  function seasonLines(part) {
    const sn = seasonNow();
    let L = part === 'morning' || part === 'bed' ? (sn === 'winter' ? BEAR_WINTER_PART[part] : []) : BEAR_SEASON[sn];
    if (nyTime() && part !== 'bed') L = L.concat(BEAR_NY);
    return L;
  }
  function bearLines(part) {
    if(holidayOn(today()))return ["Сегодня отдыхаем от подсчётов. Хорошего праздника, Сонечка!"];
    const hr = new Date().getHours(), t = today(), items = dayItems(t), tot = totals(items), L = limitFor(t);
    const out = [];
    const plan = waterPlan();
    if (plan && hr >= 13 && part !== 'bed') { const c = waterCount(t, plan); if (c < plan.n / 2) out.push(`Стаканчик воды? Пока ${c} из ${plan.n}`); }
    const P = S.settings.protein;
    if (P && hr >= 16 && part !== 'bed' && items.length && tot.p < P * 0.7) out.push(`Белка пока ${g1(tot.p)} из ${nf(P)} г — творог или яйца выручат`);
    if (actDay(t).w.length) out.push(part === 'bed' ? 'Сегодня была тренировка — мышцы скажут спасибо за сон' : 'Тренировка есть — я тобой горжусь!');
    if (L && hr >= 18 && items.length && tot.kcal <= L) out.push(part === 'bed' ? 'День в лимите — спи сладко, умница' : 'Сегодня в лимите — умница!');
    if (L && tot.kcal > L) out.push('Чуть выше лимита — ничего страшного. Завтра просто продолжаем');
    if (!items.length && hr >= 12 && part !== 'bed') out.push('Не забудь записать, что ела, — я подожду');
    return out;
  }
  // reason: 'morning' | 'day' | 'evening' | 'bed' — фраза к этому времени; без reason — по нажатию или «между делом»
  const BEAR_NIGHT_SAY = [
    'Ззз… я тут, под пледом. Подвинусь, если захочешь',
    'Тсс. Котик во сне поймал хвост. Кажется, даже свой',
    'У луны сегодня ночная смена. А мы можем выдохнуть',
    'Я тебе оставил тёплый уголочек под пледом',
    'Наше окошко ещё светится. Я рядом',
    'Кажется, котик мурлычет даже во сне. Передаёт привет',
    'Соня, держи тихую обнимашку. Самую мягкую',
    'Ночь такая тихая, что слышно, как остывает какао'
  ];
  function bearPick(reason) {
    if (bdayToday()) {
      const B = ['С днём рождения! Сегодня можно всё 🎂', 'Сегодня твой день, королева 👑', '26 — красивое число, прямо как ты', 'Я бы испёк тебе торт, но у меня лапки 🧁', 'Загадала желание? Оно сбудется ✨', 'Сегодня никаких лимитов в голове — только праздник', 'Ты самая лучшая, и сегодня особенно 💜'];
      return B[Math.floor(Math.random() * B.length)];
    }
    const sleeping = !reason && isBearAsleep();
    const part = reason || partOf(bearHour()) || 'day';
    const ctx = part === 'morning' ? [] : bearLines(part);
    const base = part === 'morning' || part === 'bed' ? BEAR_SAY[part].concat(seasonLines(part)) : BEAR_SAY[part].concat(BEAR_SAY.any, seasonLines(part));
    const useCtx = ctx.length && Math.random() < (part === 'bed' ? 0.3 : 0.5);
    const pool = sleeping ? BEAR_NIGHT_SAY : useCtx ? ctx : base;
    const st = bearState(), recent = Array.isArray(st.recent) ? st.recent : [];
    const fresh = pool.filter(x => !recent.includes(x));
    const from = fresh.length ? fresh : pool.length > 1 ? pool.filter(x => x !== recent.at(-1)) : pool;
    const txt = from[Math.floor(Math.random() * from.length)];
    st.recent = recent.concat(txt).slice(-12); bearStateSave(st);
    const g = G(), name = g && String(g.prefs().name || '').trim();
    return name && Math.random() < 0.3 && !/[?]$/.test(txt) ? `${name}, ${txt.charAt(0).toLowerCase()}${txt.slice(1)}` : txt;
  }
  const BEAR_STORE = 'porcia.bearsay'; // когда мишка говорил — не в резервной копии
  function bearState() { try { return JSON.parse(localStorage.getItem(BEAR_STORE)) || {}; } catch (e) { return {}; } }
  function bearStateSave(s) { try { localStorage.setItem(BEAR_STORE, JSON.stringify(s)); } catch (e) { /* без памяти */ } }
  let bubbleTimer = null;
  function bearHop(el) { if (!el || calm() || el.classList.contains('nod')) return; el.classList.remove('hop'); void el.offsetWidth; el.classList.add('hop'); }
  function bearSay(txt) {
    const b = $('#bearBubble'); if (!b || ui.view !== 'today') return;
    clearTimeout(bubbleTimer);
    askNow = null; b.classList.remove('out', 'ask'); b.textContent = txt || bearPick(); b.hidden = false;
    b.classList.remove('story-long');
    if(b.closest('.story-scene') && b.offsetHeight>62)b.classList.add('story-long');
    b.style.animation = 'none'; void b.offsetWidth; b.style.animation = '';
    bearHop($('.peek'));
    bubbleTimer = setTimeout(bearHush, 6500);
  }
  function bearHush() {
    const b = $('#bearBubble'); if (!b || b.hidden) return;
    clearTimeout(bubbleTimer);
    if (calm()) { b.hidden = true; return; }
    b.classList.add('out'); bubbleTimer = setTimeout(() => { b.hidden = true; b.classList.remove('out'); }, 260);
  }
  // Сам по себе: утром при первом заходе, днём, вечером и перед сном — по разу,
  // и иногда «между делом» — на третий заход после прошлой фразы. Между фразами не меньше полутора часов, всего до 5 в день.
  const BEAR_GAP = 90 * 60e3, BEAR_MAX = 5, BEAR_EVERY = 3;
  function bearMaybe(isOpen) {
    if($('#nyCard'))return;
    const B = bearCfg();
    if (!B.talk || isBearAsleep() || wnWaiting) return;
    const st = bearState(), t = today(), now = Date.now();
    if (st.d !== t) { st.d = t; st.n = 0; st.slots = {}; st.since = 0; }
    if (!st.slots) st.slots = {};
    if (isOpen) st.since = (st.since || 0) + 1;
    try { if (localStorage.getItem(WN_KEY) !== APP_VER) return; } catch (_) {} 
    const ready = !document.hidden && !document.body.classList.contains('kb') && $('#bearBubble').hidden && ui.view === 'today' && ui.day === t && $('#backdrop').hidden && st.n < BEAR_MAX && (!st.n || now - (st.last || 0) >= BEAR_GAP);
    const part = partOf(bearHour());
    let reason = null;
    if (ready && part && !st.slots[part]) reason = part;
    else if (ready && isOpen && st.since >= BEAR_EVERY) reason = 'cheer';
    if (reason) {
      if (reason !== 'cheer') st.slots[reason] = 1;
      st.n++; st.last = now; st.since = 0;
    }
    bearStateSave(st);
    // вместо фразы иногда — вопрос или предложение (не чаще раза в день)
    if (reason && B.ask && !wnWaiting && offerPause(st,t)) return;
    if (reason && !(B.ask && Math.random() < 0.6 && askAuto())) bearSay(bearPick(reason === 'cheer' ? null : reason));
  }
  function bearWhenFree(fn, extra) {
    // ждём, пока закончится приветствие
    const tick = () => { if (document.querySelector('.pg') || document.documentElement.classList.contains('pg-hold')) setTimeout(tick, 400); else setTimeout(fn, extra || 0); };
    tick();
  }

  // ---------- 1.19: мишка спрашивает ----------
  // Облачко с кнопками: вопрос или маленькое предложение. Сам — не чаще раза в день и не тот же, что вчера.
  // Мишка никогда не говорит о съеденном и весе — только забота.
  const pick = a => a[Math.floor(Math.random() * a.length)];
  let askNow = null;
  const later = () => pick(['Хорошо, я тут, если что', 'Ладно! Позови, когда захочешь', 'Договорились']);
  // «надень мне…»: три случайные вещи из гардероба, кроме той, что уже на мишке
  const wearAsk = (t, list, key) => ({ t, o: list.filter(x => x[0] !== 'none' && x[0] !== bearCfg()[key]).sort(() => Math.random() - 0.5).slice(0, 3).map(([k, n]) => [n, () => {
    bearSet({ [key]: k }); setTimeout(() => bearHop($('.peek')), 50);
    return pick(['Ну как я тебе?', 'Красиво! Спасибо, что выбрала', 'Похож на модника?', 'У тебя отличный вкус']);
  }]) });
  // два варианта и по ответу на каждый
  const duo = (t, a, ra, b, rb) => ({ t, o: [[a, () => ra], [b, () => rb]] });
  const CHOICES = () => [
    duo('Сегодня какао или чай?', 'Какао', 'Я так и знал! С зефирками, да?', 'Чай', 'С лимоном или с мятой? Я бы с мятой'),
    duo('Плед или одеяло?', 'Плед', 'Мягкий-мягкий, в клеточку. Одобряю', 'Одеяло', 'И чтобы с головой! Я тоже так люблю'),
    duo('Котики или собачки?', 'Котики', 'Мур! Я немножко ревную, но понимаю', 'Собачки', 'Гав! Ой, то есть р-р. Мишки тоже ничего'),
    duo('Фильм или сериал сегодня?', 'Фильм', 'Тогда я за попкорн. Ну, за воображаемый', 'Сериал', 'Ещё одну серию… и ещё одну. Знаю-знаю'),
    duo('Пионы или тюльпаны?', 'Пионы', 'Пышные, как облачка. Прямо как ты', 'Тюльпаны', 'Весенние! Запомню и подарю'),
    duo('Закат или звёзды?', 'Закат', 'Розовое небо — моё любимое', 'Звёзды', 'Я тоже. Я там одну назвал в твою честь'),
    duo('Розовый или сиреневый?', 'Розовый', 'Нежно! Как мои щёчки', 'Сиреневый', 'Как я! Значит, я тебе нравлюсь?'),
    duo('Утро или вечер — какое время твоё?', 'Утро', 'Жаворонок! Будешь будить меня?', 'Вечер', 'Совушка! Тогда я с тобой посижу'),
    duo('Обнимашки или щекотка?', 'Обнимашки', 'Правильный выбор. Обнимаю!', 'Щекотка', 'Ой-ой, только не пятки! Хи-хи'),
    wearAsk('Выбери мне шапку на сегодня', BEAR_HATS, 'hat'),
    wearAsk('Какие очки мне надеть?', BEAR_EYES, 'eyes'),
    wearAsk('Что мне взять в лапки?', BEAR_ITEMS, 'item'),
    seasonNow() === 'winter' ? duo('Снежки или санки?', 'Снежки', 'Держи снежок! Только не в меня', 'Санки', 'Ух, с горки! Я сзади, держусь крепко')
      : duo('Море или горы?', 'Море', 'Ракушки, песочек и ты — мечта', 'Горы', 'Я понесу рюкзак. Ну, попробую'),
    seasonNow() === 'winter' ? duo('Варежки или перчатки?', 'Варежки', 'С помпончиками! Самые тёплые', 'Перчатки', 'Чтобы удобно писать мне сообщения, да?')
      : duo('Мороженое или лимонад?', 'Мороженое', 'Пломбир! Или клубничное?', 'Лимонад', 'С мятой и льдом. Освежает'),
  ];
// Варианты коротких пауз. Используем общие часы, настройки и память вопросов мишки.
const pauseLines = {
  breath:['Сделаем перерыв и подышим?','Соня, подышим вместе пару минут?','Давай на минутку отложим дела и подышим?'],
  quiet:['Посидим в тишине одну минутку?','Соня, устроим минуту тишины?','Хочешь короткую медитацию со мной?'],
  stretch:['Разомнёмся вместе?','Соня, потянемся полминутки?','Устроим маленькие потягушки?']
};
const pauseNames={breath:'Подышим',quiet:'Давай',stretch:'Давай'};
function pauseQuestion(id){
  const st=bearState(), lines=pauseLines[id];
  const t=pick(lines.filter(s=>s!==st['line'+id]));
  st['line'+id]=t;bearStateSave(st);
  return {t,o:[[pauseNames[id],()=>({breath:breathOpen,quiet:quietOpen,stretch:stretchOpen})[id]()],['Потом',later]]};
}
function quietOpen(){
  let timer=0;
  const stop=()=>clearInterval(timer);
  openSheet(`<div class="hush"><div class="hush-sky">${wardrobePortrait({...bearCfg(),item:'none',eyes:'none'},true)}</div>
  <h2>Минута тишины</h2><p aria-live="polite">Побудь со мной. Можно просто послушать, что происходит вокруг.</p><div class="hush-time">1:00</div></div>
  <button class="btn block" id="quietStart">Начать</button><button class="btn block ghost" data-act="sheet-close">Закрыть</button>`,stop);
  const el=$('.hush'), start=$('#quietStart'), txt=$('.hush p'), clock=$('.hush-time'),title=$('.hush h2');
  start.onclick=()=>{
    stop();start.hidden=true;el.classList.add('still');
    const end=Date.now()+60000;
    title.textContent='Минута тишины';
    function tick(){
      const left=Math.max(0,Math.ceil((end-Date.now())/1000));
      clock.textContent=left===60?'1:00':'0:'+String(left).padStart(2,'0');
      const line=left>40?'Заметь, как ладони касаются друг друга или лежат на коленях.':left>20?'Прислушайся к самому тихому звуку рядом.':left?'Можно просто побыть здесь. Я рядом.':'Спасибо, что провела эту минутку со мной, Соня.';
      if(txt.textContent!==line)txt.textContent=line;
      if(!left){stop();el.classList.remove('still');title.textContent='Молодец, ты нашла время для себя';start.textContent='Повторим?';start.hidden=false}
    }
    tick();timer=setInterval(tick,250);
  }
}
function offerPause(st,t){
  const h=bearHour();
  if(h<11||h>=21||isBearAsleep()||st.ad===t||Date.now()-(st.pauseAt||0)<48*3600000||!$('#bearBubble').hidden||!$('#backdrop').hidden||document.hidden||document.body.classList.contains('kb'))return false;
  const ids=h<16?['breath','quiet']:['quiet','stretch','breath'];
  const id=pick(ids.filter(x=>x!==st.lastPause));
  st.lastPause=id;st.pauseAt=Date.now();st.ad=t;st.al=id;bearStateSave(st);
  return bearAsk(id);
}

  const ASKS = {
    mood: { auto: 1, ok: h => h >= 10 && h < 21, q: () => ({ t: 'Как ты сегодня?', o: [
      ['Отлично', () => pick(['Ура! Ты сегодня сияешь, как стразик', 'Я так рад! Пусть весь день будет таким', 'Вот это настроение! Делись со мной почаще'])],
      ['Нормально', () => pick(['Нормально — это тоже хорошо. Я рядом', 'Тогда пусть дальше будет только лучше', 'Хочешь, расскажу секрет? Ты умничка'])],
      ['Устала', () => pick(['Ты много сделала. Вечером обязательно побалуй себя чем-нибудь приятным', 'Тогда сегодня можно помедленнее. Ты заслужила отдых', 'Ванна, плед и сериал — мишка одобряет'])],
      ['Грустненько', () => { bearHug(true); setTimeout(() => bearAsk('sad'), 3200); return 'Иди сюда, обниму'; }]] }) },
    sad: { q: () => ({ t: 'Хочешь, подышим вместе? Обычно становится легче', o: [['Давай', () => breathOpen()], ['Просто посиди со мной', () => 'Сижу. Я рядом, всегда']] }) },
    water: { auto: 1, pri: 1, ok: h => { const p = waterPlan(); return h >= 13 && h < 21 && !!p && waterCount(today(), p) < p.n / 2; }, q: () => {
      const p = waterPlan(), c = p ? waterCount(today(), p) : 0;
      return { t: `Я налил тебе стаканчик, выпьешь со мной?${p ? ` Пока ${c} из ${p.n}` : ''}`, o: [['Выпила', () => { if (p) waterAddGlass(p); return pick(['Чин-чин! Ты умница', 'Буль-буль! Спасибо, что пьёшь со мной']); }], ['Чуть позже', () => 'Хорошо, стаканчик подождёт']] };
    } },
    choice: { auto: 1, ok: h => h >= 9 && h < 21, q: () => pick(CHOICES()) },
    candy: { auto: 1, ok: h => h >= 11 && h < 21, q: () => ({ t: 'Угадай, в какой лапке конфетка?', o: [['В левой', () => candyTry()], ['В правой', () => candyTry()]] }) },
    late: { auto: 1, pri: 1, ok: h => h >= 23 || h < 1, q: () => ({ t: 'Уже поздно… пойдём спать?', o: [['Иду', () => 'Сладких снов! Завтра будет хороший день'], ['Ещё чуть-чуть', () => 'Ладно, посижу с тобой. Только недолго']] }) },
    // после обновления 1.19 — один раз
    hugnew: { q: () => ({ t: pick(['Я соскучился! Обнимемся?', 'Привет! Я теперь умею обниматься. Попробуем?']), o: [['Обнимемся', () => { bearHug(true); return 'Обнимаю крепко-крепко. Захочешь ещё — подержи палец на мне'; }], ['Потом', () => 'Хорошо! Захочешь — подержи палец на мне']] }) },
  };
  {
   for(const id of Object.keys(pauseLines)) ASKS[id]={q:()=>pauseQuestion(id)};
  }
  function bearAsk(id) {
    const A = ASKS[id], b = $('#bearBubble'); if (!A || !b || ui.view !== 'today') return false;
    const q = A.q(); askNow = q;
    b.classList.remove('story-long');
    {
      b.dataset.n=q.o.length;
      const small=innerWidth<365;
      if(q.o.length===3){
        q.t=q.t.includes('шапк')?'Какую шапку?':q.t.includes('очки')?'Какие очки?':'Что взять?';
      }
      if(id==='water'&&small)q.t='Выпьешь со мной стакан воды?';
      if(id==='sad')q.t='Подышим вместе?';
      if(id==='hugnew'&&small)q.t='Я соскучился! Обнимемся?';
      if(id==='mood'&&small)['Супер','Хорошо','Устала','Грустно'].forEach((v,i)=>q.o[i][0]=v);
      if(id==='mood')q.o[3][0]='Грустно';
      if(id==='sad')q.o[1][0]='Посиди рядом';
    }
    clearTimeout(bubbleTimer);
    b.classList.remove('out'); b.classList.add('ask');
    b.innerHTML = `<span>${esc(q.t)}</span><span class="askb">${q.o.map((o, i) => `<button type="button" data-act="ask" data-i="${i}">${esc(o[0])}</button>`).join('')}</span>`;
    b.hidden = false;
    {
      b.classList.remove('wide-answers');
      if(q.o.length===2 && [...b.querySelectorAll('button')].some(x=>x.scrollWidth>x.clientWidth+1))b.classList.add('wide-answers')
    }
    b.style.animation = 'none'; void b.offsetWidth; b.style.animation = '';
    bearHop($('.peek'));
    bubbleTimer = setTimeout(bearHush, 45e3);
    return true;
  }
  // сам: один вопрос в день, важные (вода, поздно) — первыми
  function askAuto() {
    if (ui.view !== 'today' || ui.day !== today() || document.body.classList.contains('kb')) return false;
    const st = bearState(), t = today(), h = new Date().getHours();
    if (st.ad === t) return false;
    const ok = Object.keys(ASKS).filter(k => ASKS[k].auto && k !== st.al && ASKS[k].ok(h));
    if (!ok.length) return false;
    const pri = ok.filter(k => ASKS[k].pri), id = pick(pri.length ? pri : ok);
    st.ad = t; st.al = id; bearStateSave(st);
    return bearAsk(id);
  }
  // конфетка: угадала — стразик в шкатулку (один в день)
  function candyTry() {
    if (Math.random() < 0.5) return pick(['Мимо! Она была в другой. Завтра сыграем ещё', 'Ой, не угадала! Но конфетку всё равно держи']);
    const t = today(); S.bgem = S.bgem && typeof S.bgem === 'object' ? S.bgem : {};
    if (S.bgem[t]) return 'Угадала! Стразик сегодня уже в шкатулке';
    S.bgem[t] = 1; save(); bearHug(true);
    setTimeout(() => toast(`+1 стразик  всего ${gemsTotal()}`, null, { c: '-candy' }), 300);
    return 'Угадала! Держи стразик в шкатулку';
  }
  // обнимашки: подержать палец на мишке. Сердечки разлетаются из мишки во все стороны
  function heartsFly() {
    const p = $('.peek'); if (!p || calm()) return;
    const n = 10, a0 = Math.random() * Math.PI;
    for (let i = 0; i < n; i++) {
      const s = document.createElement('span'); s.className = 'bh fly'; s.style.color = 'var(--blush)'; s.innerHTML = HEART;
      const ang = a0 + i * 2 * Math.PI / n + (Math.random() - 0.5) * 0.4, d = 38 + Math.random() * 26;
      s.style.cssText += `--s:${(11 + Math.random() * 7).toFixed(0)}px;--dx:${(Math.cos(ang) * d).toFixed(0)}px;--dy:${(Math.sin(ang) * d).toFixed(0)}px;--r:${(Math.random() * 50 - 25).toFixed(0)}deg;animation-delay:${180 + i * 25}ms`;
      p.appendChild(s); setTimeout(() => s.remove(), 1700);
    }
  }
  function bearHug(quiet) {
    const p = $('.peek'); if (!p) return;
    if (!calm()) { p.classList.remove('hug'); void p.offsetWidth; p.classList.add('hug'); setTimeout(() => p.classList.remove('hug'), 1300); }
    heartsFly();
    window.PorciaStory?.hug();
    if (!quiet) bearSay(pick(['Обнимашки!', 'Тёплые обнимашки для тебя', 'Обнял крепко-крепко', 'Р-р-р… это я так мурлычу']));
  }
  // дыхание «4-7-8» для спокойствия: 6 кругов — около двух минут
  const BREATH = { reps: 6, ph: [['Вдох носом', 4, 'in'], ['Задержка', 7, 'hold'], ['Выдох ртом', 8, 'out']] };
  const BREATH_PRAISE = ['Ты умничка! Так спокойно дышала', 'Молодец! Чувствуешь, как стало легче?', 'Какая ты умница. Плечи опустились?', 'Вот это спокойствие! Я тобой горжусь', 'Ты здорово справилась. Теперь всё по плечу'];
  let breathT = null;
  function breathStop() { clearTimeout(breathT); breathT = null; }
  function breathOpen() {
    breathStop();
    openSheet(`<div class="breath"><div class="brw"><i class="brc"></i><svg class="bear" viewBox="0 0 120 120" aria-hidden="true"><use href="#bear"/></svg></div>
      <b class="brt" aria-live="polite">Подышим вместе</b><span class="brn">Дыхание «4-7-8» для спокойствия. Около двух минут</span></div>
      <button class="btn block" data-act="breath-go">Начать</button>`, breathStop);
  }
  function breathRun() {
    breathStop(); const B = BREATH, w = $('.brw'), tt = $('.brt'), nn = $('.brn'); if (!w) return;
    document.querySelectorAll('.breath ~ .btn, .breath ~ .btn-col').forEach(x => x.remove());
    nn.classList.add('cnt');
    let rep = 0, i = 0;
    const step = () => {
      if (!$('.brw')) return breathStop();
      if (i >= B.ph.length) { i = 0; rep++; }
      if (rep >= B.reps) {
        w.className = 'brw'; tt.textContent = pick(BREATH_PRAISE); nn.textContent = '';
        $('.breath').insertAdjacentHTML('afterend', '<div class="btn-col"><button class="btn block" data-act="breath-go">Повторим?</button><button class="btn ghost block" data-act="breath-done">Спасибо, мишка</button></div>');
        if (!calm()) { w.classList.add('yay'); }
        return;
      }
      const [name, sec, cls] = B.ph[i++];
      w.style.setProperty('--d', sec + 's'); w.className = 'brw ' + cls; tt.textContent = name;
      let left = sec; nn.textContent = left;
      const tick = () => { left--; if (left > 0) { nn.textContent = left; breathT = setTimeout(tick, 1000); } else step(); };
      breathT = setTimeout(tick, 1000);
    };
    step();
  }
  // потягушки: три движения по 10 секунд
  const STRETCH = [['Потянись вверх — высоко-высоко', 'up'], ['Наклон вправо… и влево', 'sway'], ['Покрути плечами туда-сюда', 'roll']];
  function stretchOpen() {
    breathStop();
    openSheet(`<div class="breath"><div class="brw st"><svg class="bear" viewBox="0 0 120 120" aria-hidden="true"><use href="#bear"/></svg></div>
      <b class="brt" aria-live="polite">Потянемся вместе</b><span class="brn">3 движения  30 секунд</span></div>
      <button class="btn block" data-act="stretch-go">Начать</button>`, breathStop);
  }
  function stretchRun() {
    const w = $('.brw'), tt = $('.brt'), nn = $('.brn'), go = $('[data-act="stretch-go"]'); if (!w) return;
    if (go) go.hidden = true;
    nn.classList.add('cnt');
    let i = 0;
    const step = () => {
      if (!$('.brw')) return breathStop();
      if (i >= STRETCH.length) {
        w.className = 'brw st'; tt.textContent = 'Готово! Ты как новенькая'; nn.textContent = '';
        const done = document.createElement('button'); done.className = 'btn block'; done.dataset.act = 'breath-done'; done.textContent = 'Спасибо, мишка';
        $('.breath').after(done); return;
      }
      const [name, cls] = STRETCH[i++]; w.className = 'brw st ' + cls; tt.textContent = name;
      let left = 10; nn.textContent = left;
      const tick = () => { left--; if (left > 0) { nn.textContent = left; breathT = setTimeout(tick, 1000); } else step(); };
      breathT = setTimeout(tick, 1000);
    };
    step();
  }
  // после обновления до 1.19 — один раз, когда закроются приветствие и «Что нового», мишка предлагает обняться
  const HUGNEW_KEY = 'porcia.hugnew';
  function hugNewMaybe(tries) {
    if($('#nyCard'))return;
    let seen = ''; try { seen = localStorage.getItem(HUGNEW_KEY) || ''; } catch (e) { return; }
    if (seen || !S.settings.onboarded) return;
    const busy = document.querySelector('.pg,#present') || document.documentElement.classList.contains('pg-hold') || !$('#backdrop').hidden || ui.view !== 'today' || document.body.classList.contains('kb');
    if (busy) { if ((tries || 0) < 200) setTimeout(() => hugNewMaybe((tries || 0) + 1), 1500); return; }
    try { localStorage.setItem(HUGNEW_KEY, APP_VER); } catch (e) { return; }
    const st = bearState(); st.ad = today(); st.al = 'hugnew'; bearStateSave(st);
    setTimeout(() => bearAsk('hugnew'), 700);
  }
  window.PorciaBear = { ask: bearAsk, hug: () => bearHug(), breath: breathOpen, stretch: stretchOpen };

  // ---------- 1.19: новогоднее настроение ----------
  // S.settings.xmas: { on, gar: палитра гирлянды или 'off', mode: как светится, tree: ёлочка у мишки }.
  // Пока on не задан — включено само с 1 декабря по 14 января.
  const XG_PAL = { multi: ['#FF8FB8', '#FFD36E', '#7FE0C0', '#8EC5FF', '#C9A6FF', '#FF9E7A'], warm: ['#FFD98E', '#FFE9BA', '#FFC66B', '#FFF1D2'], pink: ['#FF9FC8', '#F7B8E2', '#D8B2FF', '#FFC7DE'], ice: ['#BFE3FF', '#EAF5FF', '#A9C9FF', '#D7E5FF'] };
  const XG_PALS = [['multi', 'Разноцветная'], ['warm', 'Тёплая'], ['pink', 'Розовая'], ['ice', 'Ледяная'], ['off', 'Без гирлянды']];
  const XG_MODES = [['twinkle', 'Мерцает'], ['slow', 'Медленно'], ['fade', 'Затухает'], ['chase', 'Бегущие огни'], ['static', 'Статично']];
  const xmasSeason = () => { const d = new Date(), m = d.getMonth(); return m === 11 || (m === 0 && d.getDate() <= 14); };
  function xmasCfg() {
    const x = S.settings.xmas && typeof S.settings.xmas === 'object' ? S.settings.xmas : {};
    return { on: typeof x.on === 'boolean' ? x.on : xmasSeason(), gar: XG_PAL[x.gar] || x.gar === 'off' ? x.gar : 'multi', mode: XG_MODES.some(m => m[0] === x.mode) ? x.mode : 'twinkle', tree: x.tree !== false };
  }
  function xmasSet(patch) { S.settings.xmas = Object.assign(xmasCfg(), patch); save(); xmasApply(); const c = $('#setXmas'); if (c) { c.innerHTML = xmasCard(); setFolds(); } }
  let xgW = 0;
  function xmasApply(force) {
    const x = xmasCfg(), root = document.documentElement;
    syncStoryWindow(x.on);
    // гирлянда по верху экрана: провод волнами, на стыках — леденцы-крючки
    let el = document.querySelector('body > .xgar');
    const garOn = x.on && x.gar !== 'off';
    root.classList.toggle('xg', garOn);
    if (!garOn) { if (el) el.remove(); xgW = 0; }
    else {
      const W = root.clientWidth;
      if (!el) { el = document.createElement('div'); el.className = 'xgar'; el.setAttribute('aria-hidden', 'true'); document.body.prepend(el); force = true; }
      el.className = 'xgar m-' + (calm() ? 'static' : x.mode);
      if (force || W !== xgW || el.dataset.p !== x.gar) {
        xgW = W; el.dataset.p = x.gar;
        const pal = XG_PAL[x.gar], n = Math.max(3, Math.round(W / 88)), s = W / n, top = 4, sag = 13;
        let d = `M-2 ${top}`, bulbs = '', canes = '', k = 0;
        for (let i = 0; i < n; i++) {
          d += ` Q${((i + 0.5) * s).toFixed(1)} ${top + 2 * sag} ${((i + 1) * s).toFixed(1)} ${top}`;
          [0.2, 0.5, 0.8].forEach(t => {
            const bx = i * s + t * s, by = top + 4 * sag * t * (1 - t), ang = Math.atan(4 * sag * (1 - 2 * t) / s) * 180 / Math.PI;
            bulbs += `<i style="left:${bx.toFixed(1)}px;top:${by.toFixed(1)}px;--a:${ang.toFixed(1)}deg;--c:${pal[k % pal.length]};--i:${k};--g:${k % 3};--dur:${(1 + Math.random() * 1.6).toFixed(2)}s;--del:${(-Math.random() * 2.4).toFixed(2)}s"></i>`;
            k++;
          });
          if (i > 0) canes += `<svg class="cane" style="left:${(i * s - 6).toFixed(1)}px;top:${top - 3}px" viewBox="0 0 12 22"><path d="M6 21V7.4a3 3 0 0 0-6 0" transform="translate(3 0)" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/><path d="M6 21V7.4a3 3 0 0 0-6 0" transform="translate(3 0)" fill="none" stroke="#EC5A70" stroke-width="2.6" stroke-dasharray="1.7 1.9"/></svg>`;
        }
        el.innerHTML = `<svg class="wire" width="${W}" height="${top + 2 * sag}" viewBox="0 0 ${W} ${top + 2 * sag}"><path d="${d}" fill="none"/></svg>${canes}${bulbs}`;
      }
    }
    // ёлочка рядом с мишкой на «Сегодня»
    const vh = $('#v-today > .vhead');
    let tr = vh && vh.querySelector('.xtree');
    if (!(x.on && x.tree)) { if (tr) tr.remove(); }
    else if (vh) {
      if (!tr) {
        tr = document.createElement('span'); tr.className = 'xtree'; tr.setAttribute('aria-hidden', 'true');
        const L = [[15, 12.6, '#FF8FB8'], [10.4, 19.8, '#FFD36E'], [19.6, 21.6, '#8EC5FF'], [8, 28.6, '#C9A6FF'], [15.6, 27.4, '#FF8FB8'], [22.4, 29.4, '#7FE0C0'], [12, 35, '#FFD36E'], [19.4, 35.4, '#C9A6FF']];
        tr.innerHTML = `<svg viewBox="0 0 30 44"><rect x="12.6" y="37" width="4.8" height="5" rx="1.2" fill="#C9A27E"/><path d="M15 4L6 16h4.2L4 25h4.6L1.6 36h26.8L21.4 25H26l-6.2-9H24z" fill="#7FCFAF"/><path d="M15 4L6 16h4.2L4 25h4.6L1.6 36H15z" fill="#fff" fill-opacity=".12"/><path d="M9 17.4q6 2.6 12-.2M6.4 26.6q8.6 3.2 17.2-.2" fill="none" stroke="#fff" stroke-opacity=".7" stroke-width=".9" stroke-dasharray="1.2 1.6" stroke-linecap="round"/>${L.map(([cx, cy, c], i) => `<circle class="tl" cx="${cx}" cy="${cy}" r="1.7" fill="${c}" style="--i:${i};--g:${i % 3};--dur:${(1 + Math.random() * 1.4).toFixed(2)}s;--del:${(-Math.random() * 2).toFixed(2)}s"/>`).join('')}<path d="M15 .4l1.2 2.5 2.7.3-2 1.8.6 2.6L15 6.3l-2.5 1.3.6-2.6-2-1.8 2.7-.3z" fill="#FFD36E" stroke="#fff" stroke-width=".5"/></svg>`;
        vh.appendChild(tr);
      }
      tr.className = 'xtree m-' + (calm() ? 'static' : x.mode);
    }
  }
  function syncStoryWindow(enabled) {
    const story = window.PorciaStory, root = document.documentElement;
    if (!story || window.PorciaDemo) return;
    const active = root.classList.contains('story-live');
    if (enabled === active) return;
    root.classList.toggle('design-story',enabled);
    root.classList.toggle('story-live',enabled);
    if (enabled) story.mount($('#v-today > .vhead'),
      () => story.openMail(openSheet,closeSheet,null,bearHug));
    else story.unmount();
  }
  window.addEventListener('resize', () => { if (document.querySelector('body > .xgar')) xmasApply(); });
  window.PorciaXmas = { set: xmasSet, dress: patch => bearSet(patch) };
  function xmasCard() {
    const x = xmasCfg();
    const chips = (list, cur, act) => `<div class="chips">${list.map(([k, n]) => `<button class="seg" data-act="${act}" data-k="${k}" aria-pressed="${cur === k}">${n}</button>`).join('')}</div>`;
    return `<h2>Новогоднее настроение</h2>
      ${swRow('xmas', 'Зимнее оформление', x.on, 'Гирлянда, окошко мишки и ёлка из стразиков')}
      ${x.on ? `<div class="field" style="margin-top:12px"><span>Гирлянда</span>${chips(XG_PALS, x.gar, 'xg-pal')}</div>
      ${x.gar !== 'off' ? `<div class="field" style="margin-top:12px"><span>Как светится</span>${chips(XG_MODES, x.mode, 'xg-mode')}</div>` : ''}
      <div style="margin-top:8px">${swRow('xtree', 'Ёлка из стразиков в «Активности»', x.tree)}</div>` : ''}
      <p class="hint">${!(S.settings.xmas && typeof S.settings.xmas.on === 'boolean') ? (xmasSeason() ? 'Само выключится после 14 января. ' : 'Само включится 1 декабря. ') : ''}А в гардеробе мишки есть оленьи рожки, гирлянда на шею, мандаринки и леденец.</p>`;
  }

  function renderPeek() {
    const sleep = isBearAsleep();
    document.documentElement.toggleAttribute('data-bear-asleep', sleep);
    const p = $('.peek'); if (!p) return;
    p.classList.toggle('sleep', sleep);
    p.style.setProperty('--b-sleep', sleep ? '1' : '0');
  }
  let bearSleepTimer;
  function syncBearSleep() {
    renderPeek();
    clearTimeout(bearSleepTimer);
    // В Москве час начинается одновременно с часом UTC.
    const hourMs = 60 * 60e3;
    bearSleepTimer = setTimeout(syncBearSleep, hourMs - (Date.now() % hourMs));
  }
  function wardrobePortrait(B, night = false) {
    const style = varsStyle(B);
    return window.PorciaStory?.portrait(B, style, night) ??
      `<svg class="bear" viewBox="0 0 120 120" style="${style};--b-sleep:${night ? 1 : 0}" aria-hidden="true"><use href="#bear"/></svg>`;
  }
  function bearCard() {
    const B = bearCfg(), night = ui.bearNight;
    return `<h2>Мишка</h2>
      <div class="wardrobe"><div class="bearset"><button class="bearprev" data-act="bear-prev" aria-label="Поиграть с мишкой">${wardrobePortrait(B, night)}</button>
        <div class="field"><span>Примерка</span><div class="chips"><button class="seg" data-act="bear-night" data-n="0" aria-pressed="${!night}">Днём</button><button class="seg" data-act="bear-night" data-n="1" aria-pressed="${!!night}">Ночью</button></div></div></div>
      <div class="field"><span>Цвет</span><div class="swatches" role="group" aria-label="Цвет мишки">${BEAR_PAL.map(([k, n, , sw, swb]) => `<button class="swatch" data-act="bear-color" data-c="${k}" style="--sw:${sw};--swb:${swb}" aria-pressed="${B.c === k}" aria-label="${n}" title="${n}"><i></i></button>`).join('')}</div></div>
      ${wardrobeHTML(B)}</div>
      <div class="field" style="margin-top:14px"><span>Фразы мишки</span><div class="chips">${[['morning', 'Утром'], ['day', 'Днём'], ['evening', 'Вечером'], ['bed', 'Перед сном']].map(([k, n]) => `<button class="seg" data-act="bear-sample" data-p="${k}">${n}</button>`).join('')}</div>${ui.bearSample ? `<div class="saybox">${esc(ui.bearSample)}</div>` : ''}</div>
      <div class="field" style="margin-top:14px"><span>Побыть с мишкой</span><div class="chips"><button class="seg" data-act="bear-call" data-k="breath">Подышать</button><button class="seg" data-act="bear-call" data-k="stretch">Потянуться</button><button class="seg" data-act="bear-call" data-k="quiet">Медитация</button></div></div>
      ${DZ() ? `<div style="margin-top:8px">${swRow('talk', 'Облачко со словами', B.talk, 'Мишка говорит на экране «Сегодня»')}${swRow('ask', 'Вопросы и предложения', B.ask, 'Не чаще раза в день, когда включено облачко')}</div>` : `<div class="field" style="margin-top:14px"><span>Облачко со словами на «Сегодня»</span><div class="chips"><button class="seg" data-act="bear-talk" data-on="1" aria-pressed="${B.talk}">Показывать</button><button class="seg" data-act="bear-talk" data-on="0" aria-pressed="${!B.talk}">Выключить</button></div></div>`}
      <p class="hint">На экране «Сегодня» коснись мишки, чтобы он заговорил, или подержи палец для объятий. Сам он говорит до пяти раз в день с перерывами от полутора часов. С 23:00 до 06:00 по Москве он спит.</p>`;
  }

  // ---------- Гардероб ----------
  const WARD_TABS = [['looks', 'Образы'], ['hat', 'Шапка'], ['coat', 'Одежда'], ['scarf', 'Шарф'], ['eyes', 'Очки'], ['neck', 'На шее'], ['item', 'В лапках'], ['more', 'Ещё']];
  const chipsOf = (list, cur, act) => `<div class="chips">${list.map(([k, n]) => `<button class="seg" data-act="${act}" data-k="${k}" aria-pressed="${cur === k}">${n}</button>`).join('')}</div>`;
  function swatchesOf(key, B) {
    const L = WARD_COL[key]; if (!L) return '';
    const cur = wardPal(key, B.col[key]);
    return `<div><div class="lbl">Расцветка  <b>${cur[1]}</b></div><div class="swatches" role="group" aria-label="Расцветка">${L.map(([k, n, c]) => `<button class="swatch" data-act="bear-col" data-k="${key}" data-v="${k}" style="--sw:${c[0]};--swb:${c[1] && c[1] !== c[0] ? c[1] : 'transparent'}" aria-pressed="${cur[0] === k}" aria-label="${n}" title="${n}"><i></i></button>`).join('')}</div></div>`;
  }
  function wardrobeHTML(B) {
    const t = ui.wardTab || 'looks';
    let body = '';
    if (t === 'looks') {
      body = `<div class="looks">${LOOKS.map(L => {
        const cfg = Object.assign({}, B, L.set, { col: Object.assign({}, B.col, L.col || {}) });
        return `<button class="look" data-match="${Object.entries(L.set).every(([k,v])=>B[k]===v)&&Object.entries(L.col||{}).every(([k,v])=>B.col[k]===v)}" data-act="bear-look" data-k="${L.k}">${wardrobePortrait(cfg)}<span class="look-name">${L.n}</span></button>`;
      }).join('')}</div><p class="hint" style="margin:0">Коснись образа, чтобы переодеть мишку. Любую вещь можно заменить отдельно.</p>`;
    } else if (t === 'hat') body = chipsOf(BEAR_HATS, B.hat, 'bear-hat') + swatchesOf(B.hat, B);
    else if (t === 'coat') body = chipsOf(BEAR_COATS, B.coat, 'bear-coat') + (B.coat !== 'none' ? swatchesOf('coat', B) : '');
    else if (t === 'scarf') body = chipsOf(BEAR_SCARVES, B.scarf, 'bear-scarf');
    else if (t === 'eyes') body = chipsOf(BEAR_EYES, B.eyes, 'bear-eyes');
    else if (t === 'neck') body = chipsOf(BEAR_NECK, B.neck, 'bear-neck');
    else if (t === 'item') body = chipsOf(BEAR_ITEMS, B.item, 'bear-item') + (B.item !== 'none' ? swatchesOf(B.item, B) : '');
    else {
      const notes = [];
      if (B.hat !== 'none') notes.push('Под головным убором бантик и цветочек не видны.');
      if (['cocoa', 'book', 'mandarin'].includes(B.item)) {
        notes.push('Предмет в лапках закрывает сердечко на груди.');
        if (B.item !== 'mandarin') notes.push('Рисунок на ' + (B.item === 'book' ? 'книжке' : 'кружке') + ' остаётся.');
      } else if (B.scarf === 'bandana') notes.push('Под банданой сердечко не видно.');
      else if (B.coat !== 'none') notes.push('На пуховичке сердечко становится нашивкой.');
      body = `<div class="chips" role="group" aria-label="Аксессуары">${BEAR_ACC.map(([k, n]) => `<button class="seg" data-act="bear-acc" data-a="${k}" aria-pressed="${!!B.a[k]}">${n}</button>`).join('')}</div>${notes.length ? `<p class="hint" style="margin:0">${notes.join(' ')}</p>` : ''}`;
    }
    return `<div class="field" style="margin-top:14px"><span>Гардероб</span><div class="wtabs" role="tablist" aria-label="Гардероб">${WARD_TABS.map(([k, n]) => `<button class="seg" role="tab" id="ward-${k}" aria-controls="wardPanel" tabindex="${t === k ? 0 : -1}" data-act="ward-tab" data-t="${k}" aria-pressed="${t === k}" aria-selected="${t === k}">${n}</button>`).join('')}</div></div>
      <div class="wpanel" id="wardPanel" role="tabpanel" aria-labelledby="ward-${t}">${body}</div>`;
  }
  // При примерке возвращаем фокус на ту же кнопку, даже если изменился выбор.
  function bearRerender(initial = false) {
    const el = $('#setBear'); if (!el) return;
    const prev = document.activeElement;
    const focused = !initial && el.contains(prev) && prev.matches(':focus-visible');
    const key = btn => [btn.dataset.act,btn.dataset.t,btn.dataset.k,btn.dataset.n,btn.dataset.c,btn.dataset.v,btn.dataset.a,btn.dataset.p].join('|');
    const target = focused && key(prev);
    el.innerHTML = bearCard();
    if (!initial) setFolds();
    if (focused) [...el.querySelectorAll('button')].find(btn => key(btn) === target)?.focus({preventScroll:true});
  }
  $('#setBear').addEventListener('keydown', ev => {
    const current = ev.target.closest('[data-act="ward-tab"]');
    if (!current || !['ArrowLeft','ArrowRight','Home','End'].includes(ev.key)) return;
    ev.preventDefault();
    const tabs = [...current.parentNode.children];
    const index = tabs.indexOf(current);
    const i = ev.key === 'Home' ? 0 : ev.key === 'End' ? tabs.length - 1
      : (index + (ev.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length;
    tabs[i].focus({preventScroll:true});
    tabs[i].click();
  });

  // ---------- 1.10: детали ----------
  const HEART = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21c-5.6-3.7-9-7-9-10.6C3 7.6 5.1 5.5 7.8 5.5c1.8 0 3.2.9 4.2 2.4 1-1.5 2.4-2.4 4.2-2.4 2.7 0 4.8 2.1 4.8 4.9 0 3.6-3.4 6.9-9 10.6z" fill="currentColor"/></svg>';
  function bearHeart() {
    const p = $('.peek'); if (!p || calm() || ui.view !== 'today') return;
    const s = document.createElement('span'); s.className = 'bh'; s.style.color = 'var(--blush)'; s.innerHTML = HEART;
    p.appendChild(s); setTimeout(() => s.remove(), 1600);
  }
  function bearNod() {
    const p = $('.peek'); if (!p || calm() || !DZ() || p.classList.contains('sleep')) return;
    p.classList.remove('nod'); void p.offsetWidth; p.classList.add('nod');
    setTimeout(() => p.classList.remove('nod'), 950);
  }
  function bearAte() { if (!DZ()) return; setTimeout(() => { bearNod(); setTimeout(bearHeart, 250); }, 380); }
  // взгляд вниз, пока пишешь в поле «Что съела?»
  function bearLook(on) {
    const p = $('.peek'); if (!p) return;
    on = on && DZ() && !p.classList.contains('sleep');
    p.classList.toggle('lean', on);
    p.style.setProperty('--b-look-x', on ? '-1.8px' : '0px');
    p.style.setProperty('--b-look-y', on ? '2.4px' : '0px');
  }
  // моргает раз в несколько секунд
  (function blinkLoop() {
    setTimeout(() => {
      const p = $('.peek');
      if (p && DZ() && !calm() && !p.classList.contains('sleep') && document.visibilityState === 'visible') {
        p.style.setProperty('--b-blink', '1'); setTimeout(() => p.style.setProperty('--b-blink', '0'), 130);
        if (Math.random() < 0.3) setTimeout(() => { p.style.setProperty('--b-blink', '1'); setTimeout(() => p.style.setProperty('--b-blink', '0'), 120); }, 300);
      }
      blinkLoop();
    }, 3200 + Math.random() * 3800);
  })();
  // сердечко вечером, если день в лимите — раз в день
  function eveningHeart() {
    if(holidayOn(today()))return;
    if (!DZ() || ui.view !== 'today' || ui.day !== today()) return;
    const hr = new Date().getHours(), t = totals(dayItems(today())), L = limitFor(today());
    if (hr < 18 || !L || !t.kcal || t.kcal > L) return;
    const st = bearState(); if (st.eh === today()) return;
    st.eh = today(); bearStateSave(st); setTimeout(bearHeart, 1200);
  }
  function proteinHearts() {
    const tile = $('#summary .mtile'); if (!tile || calm()) return;
    const r = tile.getBoundingClientRect(), cx = r.width / 2, cy = 28;
    for (let i = 0; i < 9; i++) {
      const s = document.createElement('span'); s.className = 'hb'; s.innerHTML = HEART;
      const ang = Math.PI * (1.1 + Math.random() * 0.8), d = 36 + Math.random() * 34, sz = 10 + Math.random() * 8;
      s.style.cssText = `left:${(cx - sz / 2).toFixed(0)}px;top:${(cy - sz / 2).toFixed(0)}px;--s:${sz.toFixed(0)}px;--dx:${(Math.cos(ang) * d).toFixed(0)}px;--dy:${(Math.sin(ang) * d).toFixed(0)}px;--r:${(Math.random() * 50 - 25).toFixed(0)}deg;animation-delay:${i * 35}ms`;
      tile.appendChild(s); setTimeout(() => s.remove(), 1400);
    }
    bearHeart();
  }
  // небо по времени суток
  function skyPhase() { const hr = new Date().getHours(); return hr >= 5 && hr < 10 ? 'morning' : hr >= 10 && hr < 17 ? 'day' : hr >= 17 && hr < 21 ? 'sunset' : 'night'; }
  let skyLock = null;
  function skyApply(phase) {
    const r = document.documentElement, ph = phase || skyLock || skyPhase();
    r.dataset.sky = ph;
    window.PorciaStory?.refreshMail();
    const el = $('#skyTint'); if (!el) return;
    if (!el.childElementCount) {
      el.innerHTML = Array.from({ length: 14 }, () => `<i style="left:${(5 + Math.random() * 90).toFixed(1)}%;--sky-star-line:${(.08 + Math.random() * .46).toFixed(3)};animation-delay:${(-Math.random() * 4).toFixed(1)}s;animation-duration:${(3 + Math.random() * 3).toFixed(1)}s"></i>`).join('');
    }
    el.hidden = ui.view !== 'today';
    statusTint();
  }
  setInterval(() => { if (!skyLock) skyApply(); }, 5 * 60e3);
  // Верх экрана с часами iPhone красит сам, в цвет theme-color. Подкрашиваем его в цвет неба,
  // а градиент неба начинается ровно с этого цвета — шва нет.
  const SKY_TOP = { light: { morning: '#FFDCCB', day: '#CBE2FA', sunset: '#F8C4D6', night: '#CFC8F2' }, dark: { morning: '#4A2F3D', day: '#2A5182', sunset: '#4E2742', night: '#1C2350' } };
  const BG_TOP = { light: '#F5F3F8', dark: '#100E14' };
  const FROST_TOP = { light: '#F4EEF9', dark: '#1A1328' };
  function statusTint() {
    const r = document.documentElement, th = r.getAttribute('data-theme');
    const sky = DZ() && !r.classList.contains('dz-nosky') && ui.view === 'today' && r.dataset.sky;
    // Пока на экране заставка-приветствие, полосу с часами красит она (greet.js)
    if (r.style.getPropertyValue('--pg-bar')) return;
    // Открыта шторка — страница затемнена, и полоса с часами затемняется так же, иначе сверху светлый шов
    const bd = $('#backdrop'), dim = !!(bd && !bd.hidden && !bd.classList.contains('closing'));
    const palette = r.classList.contains('design-frost') ? FROST_TOP : BG_TOP;
    const barOf = dark => { const c = sky ? SKY_TOP[dark ? 'dark' : 'light'][sky] : palette[dark ? 'dark' : 'light']; return dim ? dimHex(c) : c; };
    document.querySelectorAll('meta[name="theme-color"]').forEach(m => {
      const dark = th === 'dark' || (!th && (m.getAttribute('media') || '').includes('dark'));
      const c = barOf(dark);
      if (m.getAttribute('content') !== c) m.setAttribute('content', c);
    });
    // iOS 26: цвет берётся у краёв страницы — невидимая полоска сверху и фон страницы начинаются цветом неба
    const darkNow = th === 'dark' || (!th && !!(window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches));
    const top = sky ? SKY_TOP[darkNow ? 'dark' : 'light'][sky] : '';
    if (sky || dim) r.style.setProperty('--top-tint', barOf(darkNow)); else r.style.removeProperty('--top-tint');
    if (top) {
      r.style.backgroundColor = top;
      r.style.setProperty('--sky-head', top);
    } else {
      r.style.backgroundColor = '';
      r.style.removeProperty('--sky-head');
    }
  }
  // цвет под затемнением шторки: rgba(10, 6, 18, .42) поверх цвета
  function dimHex(hex) {
    const n = parseInt(hex.slice(1), 16), a = 0.42, o = [10, 6, 18];
    return '#' + [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v, i) => Math.round(v * (1 - a) + o[i] * a).toString(16).padStart(2, '0')).join('').toUpperCase();
  }
  if (window.matchMedia) { const mq = window.matchMedia('(prefers-color-scheme: dark)'); (mq.addEventListener ? mq.addEventListener('change', statusTint) : mq.addListener && mq.addListener(statusTint)); }
  window.addEventListener('porcia:greet-done', statusTint);
  // iPhone держит приложение в памяти и замораживает таймеры: открыла днём после ночи — небо сразу переключается
  const skyWake = () => {
    if (document.visibilityState !== 'visible') return;
    syncBearSleep();
    if (!skyLock) skyApply();
  };
  document.addEventListener('visibilitychange', skyWake);
  window.addEventListener('pageshow', skyWake);
  window.addEventListener('focus', skyWake);
  // иконка вкладки оживает при переходе
  function tabPop(tab) {
    if (!DZ() || calm() || !tab) return;
    tab.classList.remove('pop'); void tab.offsetWidth; tab.classList.add('pop');
    clearTimeout(tab.popTimer);
    tab.popTimer = setTimeout(() => tab.classList.remove('pop'), 360);
  }
  // шторку можно смахнуть вниз
  (function sheetDrag() {
    const sh = $('#sheet'); let y0 = null, dy = 0, t0 = 0, active = false;
    const start = (y, target, touch) => {
      if (!DZ() || calm() || $('#backdrop').hidden || sheetClosing()) return;
      if (target.closest('input, textarea, select')) return;
      if (!touch && !target.closest('.grab')) return;
      if (sh.scrollTop > 0) return;
      y0 = y; dy = 0; t0 = Date.now(); active = false;
    };
    const move = (y, ev) => {
      if (y0 == null) return;
      dy = Math.max(0, y - y0);
      if (!active && dy > 8) { active = true; sh.classList.add('drag'); sh.classList.remove('snap'); }
      if (active) { if (ev.cancelable) ev.preventDefault(); sh.style.transform = `translateY(${dy}px)`; $('#backdrop').style.backgroundColor = `rgba(10, 6, 18, ${(0.42 * Math.max(0.2, 1 - dy / 400)).toFixed(3)})`; }
    };
    const end = () => {
      if (y0 == null) return; y0 = null;
      if (!active) return;
      sh.classList.remove('drag');
      const fast = dy / Math.max(1, Date.now() - t0) > 0.6;
      if (dy > 110 || (fast && dy > 40)) {
        sh.style.setProperty('--swipe-y', dy + 'px');
        sh.style.transform = ''; $('#backdrop').style.backgroundColor = '';
        closeSheet();
      } else {
        sh.classList.add('snap'); sh.style.transform = ''; $('#backdrop').style.backgroundColor = '';
        setTimeout(() => sh.classList.remove('snap'), 300);
      }
      sh._dragged = Date.now();
    };
    sh.addEventListener('touchstart', ev => start(ev.touches[0].clientY, ev.target, true), { passive: true });
    sh.addEventListener('touchmove', ev => move(ev.touches[0].clientY, ev), { passive: false });
    sh.addEventListener('touchend', end); sh.addEventListener('touchcancel', end);
    sh.addEventListener('mousedown', ev => start(ev.clientY, ev.target, false));
    window.addEventListener('mousemove', ev => move(ev.clientY, ev));
    window.addEventListener('mouseup', end);
  })();
  // переключатели: родной switch в Safari, нарисованный — в остальных браузерах
  if (!('switch' in HTMLInputElement.prototype)) document.documentElement.classList.add('sw-fb');
  const swRow = (key, label, on, note) => `<label class="swrow"><span>${label}${note ? `<small>${note}</small>` : ''}</span><input type="checkbox" switch data-sw="${key}" ${on ? 'checked' : ''} aria-label="${label}"></label>`;
  function swChange(key, on) {
    if (key === 'stars') bearSet({ stars: on });
    else if (key === 'season') { bearSet({ season: on }); if (!on) { const w = document.querySelector('body > .wx'); if (w) w.remove(); } }
    else if (key === 'talk') { bearSet({ talk: on }); if (!on) bearHush(); }
    else if (key === 'xmas') xmasSet({ on: on });
    else if (key === 'xtree') xmasSet({ tree: on });
    else if (key === 'ask') { bearSet({ ask: on }); if (!on && askNow) bearHush(); }
    else if (key === 'greet') { const g = G(); if (g) { const p = g.prefs(); p.on = on; g.setPrefs(p); } }
    else if (key === 'sky') { S.settings.sky = on; save(); document.documentElement.classList.toggle('dz-nosky', !on); statusTint(); }
  }
  // «Что нового» — один раз после обновления
  const WN_KEY = 'porcia.whatsnew';
  let wnWaiting = false;
  // Новые записи добавляем сверху. На открытку попадает только запись APP_VER.
  function cardJewel(id){return '<svg viewBox="0 0 24 24" width="28" height="28"><use href="#'+id+'"/></svg>'}
  const WHATS_NEW_BY = [
    ['Vision 1.0.8', [
      [cardJewel('love-ruby'), 'Праздники', 'Сонечка, отдыхай от подсчёта калорий один день или целые каникулы. Эти дни не повлияют на средние значения.'],
      [cardJewel('love-ruby'), 'Фото еды', 'Сонечка, теперь можно сразу открыть камеру или выбрать готовый снимок.'],
      [cardJewel('cut-aqua'), 'Поиск без фото', 'Найди продукт по названию или введи цифры под штрихкодом.'],
      [cardJewel('moon-lilac'), 'Сверка с упаковкой', 'Если цифры отличаются, нажми «Исправить» и сфотографируй таблицу на обороте.']
    ]],
    ['Vision 1.0.7', [
      [cardJewel('love-ruby'), 'Одна кнопка «Фото»', 'Сонечка, покажи мне упаковку, этикетку или штрихкод. Способ поиска выбирать не нужно.'],
      [cardJewel('cut-aqua'), 'Точнее по названию', 'Сверяю марку и вкус со справочником. Если не хватает данных, можно поискать продукт в интернете.'],
      [cardJewel('moon-lilac'), 'Проверим порцию', 'Сверь вес и цифры перед записью. Если на упаковке не видно веса, его можно вписать вручную.']
    ]],
    ['Vision 1.0.6', [
      [cardJewel('love-ruby'), 'Что у тебя вкусного?', 'Сонечка, нажми «Фото». Выбери блюдо, упаковку, штрихкод или этикетку.'],
      [cardJewel('cut-aqua'), 'Любимые продукты', 'Сохрани продукт со штрихкодом. В следующий раз я узнаю его даже без интернета.'],
      [cardJewel('moon-lilac'), 'Твоя порция', 'Сверь цифры на упаковке и выбери, сколько ты съела. Можно взять половину или указать свой вес.']
    ]],
    ['Vision 1.0.5', [
      [cardJewel('love-ruby'), 'Записи под присмотром', 'Сонечка, если не хватит памяти, я оставлю еду в черновике. А обновление подождёт, пока ты вводишь замеры.'],
      [cardJewel('cut-aqua'), 'Каждая порция на месте', 'Овощи с разным весом можно перечислить через «и». Если стереть ручную клетчатку, вернётся расчёт по продукту.'],
      [cardJewel('moon-lilac'), 'Твой дневник', 'Дни с одним только самочувствием тоже видны. Длинные серии продолжаются, а удалённые привычки больше не приносят новых стразиков.'],
      [cardJewel('love-ruby'), 'Минутка тишины', 'Если звук для дыхания не загрузится, я попробую ещё раз и подскажу, что случилось.']
    ]],
    ['Vision 1.0.4', [
      [cardJewel('love-ruby'), 'Все 14 оттенков', 'Сонечка, выбирай цвет для каждой привычки. В шкатулку попадёт стразик именно этого оттенка.'],
      [cardJewel('cut-aqua'), 'Заметный плюсик', 'В «Привычках» стало легче найти кнопку добавления.']
    ]],
    ['Vision 1.0.3', [
      [cardJewel('love-ruby'), 'Клетчатка в продуктах', 'Сонечка, теперь я учитываю клетчатку в сладком перце и других продуктах. Для готовых блюд цифры примерные, их можно уточнить.'],
      [cardJewel('moon-lilac'), 'Спокойнее листать дни', 'Стрелки и окошко остаются на месте, пока ты выбираешь дату.'],
      [cardJewel('cut-aqua'), 'Свободнее на «Сегодня»', 'Привычки и тренировки ждут тебя в своих вкладках. Все отметки на месте.']
    ]],
    ['Vision 1.0.2', [
      [cardJewel('love-ruby'), 'Самочувствие в «Активности»', 'Сонечка, загляни под шкатулку. Все твои отметки сохранились. А на «Сегодня» мы убрали полоску баланса энергии.'],
      [cardJewel('cut-aqua'), 'Мандарин нашёлся', 'Напиши «мандарин» для фрукта или «йогурт мандарин» для своего йогурта.'],
      [cardJewel('moon-lilac'), 'Звуки в кольце', 'Обновили звук капель, пузырьков и дыхания. Его можно включить в настройках оформления.'],
      [cardJewel('wing-lilac'), 'Меню под рукой', 'Теперь ползунок самочувствия не прячет нижнее меню.']
    ]],
    ['Vision 1.0.1', [
      [cardJewel('love-ruby'), 'Самочувствие', 'Сонечка, теперь можно выбрать до трёх состояний подряд. Чтобы снять отметку, коснись её ещё раз.'],
      [cardJewel('cut-aqua'), 'Меньше лишней работы', 'Я перестал обновлять подписи, когда твоё самочувствие не меняется.']
    ]],
    ['Vision 1.0', [
      [cardJewel('moon-lilac'), 'Секрет на обратной стороне кольца', 'Нажми на кольцо калорий — оно перевернётся. Внутри тебя ждут капли воды с мягким эхом, пузырьки и 2-минутный дыхательный цветок с тихой музыкой.'],
      [cardJewel('love-ruby'), 'Самочувствие дня', 'Новый блок с плавным ползунком на 7 состояний и понятными тегами, куда можно добавлять и свои. История за 7 дней видна прямо в «Дневнике».'],
      [cardJewel('cut-aqua'), 'Полные БЖУ и баланс дня', 'В сводке появилась чистая полоска баланса БЖУ, а в заголовке каждого приёма пищи теперь сразу видны белки, жиры и углеводы.'],
      [cardJewel('wing-lilac'), 'Обновлённый дизайн и плавные анимации', 'Более глубокие цвета, аккуратные скругления, цветные иконки в приёмах пищи и настройках, а в «Привычках» — нежный салют и плавный полёт сердечка по дуге.'],
    ]],
    ['1.28.1', [
      [cardJewel('love-ruby'), 'Только свежие новости', 'Теперь и при входе, и в настройках я показываю только изменения этой версии.'],
    ]],
    ['1.28.0', [
      [cardJewel('love-ruby'), 'Девять маленьких историй', 'Мы с котиком сняли для тебя мультики! На каждый хватит трёх секунд. А если спешишь, просто коснись экрана.'],
      [cardJewel('moon-lilac'), 'От утра до ночи', 'Утром мы греем какао, а ночью качаемся на облаке. Время сверяем по Москве. Выбрать заставки можно в настройках оформления.'],
      [cardJewel('love-ruby'), 'Ёлочки в шкатулке', 'Убрали светлый прямоугольник вокруг ёлочек. Пусть сияют только стразики!'],
    ]],
    ['1.27.0', [
      [cardJewel('love-ruby'), 'День одним взглядом', 'В сводке видны и граммы, и цели. А рядом со стаканчиками видно, сколько воды осталось выпить.'],
      [cardJewel('moon-lilac'), 'Записать стало проще', 'Все четыре приёма пищи под рукой. Если передумаешь, «Отменить» помнит, за какой день была запись.'],
      [cardJewel('love-ruby'), 'Уют в деталях', 'Попробуй переключить вкладки и загляни в настройки. Мы с котом там всё разложили по местам.'],
    ]],
    ['1.26.0', [
      [cardJewel('moon-lilac'), 'Шесть ёлочек', 'Загляни в «Активность» и нажми на ёлочку. Можно выбрать любимую, поменять сердечки и добавить снежок.'],
      [cardJewel('love-ruby'), 'Все цвета в шкатулке', 'В настройках открой «Стразики». Попробуй разные оттенки и выбери сердечки, кружочки или микс форм.'],
      [cardJewel('moon-lilac'), 'Пять вкладок', 'Я убрал судоку и лишние блики со значков. Теперь внизу чуть просторнее.'],
    ]],
    ['1.25.0', [
      [cardJewel('moon-lilac'), 'Минутка для тебя', 'Иногда я предложу подышать, потянуться или посидеть вместе в тишине.'],
      [cardJewel('love-ruby'), 'Маленькие победы', 'Лишнее нажатие больше не сбросит счётчик привычки. За успехи мы с котом порадуемся вместе с тобой!'],
      [cardJewel('moon-lilac'), 'Уют у окошка', 'На стекле появился иней. Я поправил облачко для фраз и навёл порядок в гардеробе.'],
      [cardJewel('love-ruby'), 'Всё под лапкой', 'Сводка и тренировки стали компактнее.'],
    ]],
    ['1.24.5', [
      [cardJewel('love-ruby'), 'Две пушистые лапки', 'Теперь лапки с леденцом одинаковые. А сам леденец я берегу для тебя!'],
    ]],
    ['1.24.4', [
      [cardJewel('love-ruby'), 'Леденец поближе', 'Теперь держу леденец у груди, а зонтик по-прежнему вытягиваю в сторону. Под ним и тебе хватит места!'],
      [cardJewel('moon-lilac'), 'Тёплый пуховичок', 'Я поправил курточку по бокам и готов гулять. Ты тоже одевайся потеплее!'],
    ]],
    ['1.24.3', [
      [cardJewel('love-blue'), 'Новый колпак для сладких снов', 'Теперь он мне впору. А шарик и леденец я держу в поднятой лапке.'],
      [cardJewel('cut-lilac'), 'Украшения у окошка', 'Поправил цепочки, чтобы кулоны дружили с книжкой и кружкой какао.'],
    ]],
    ['1.24.2', [
      [cardJewel('love-lilac'), 'Мишка на примерке', 'Поправил очки, наушники и шапочки. Теперь мне лучше видно, кто у нас самый милый. Конечно, ты!'],
      [cardJewel('wing-blue'), 'Маленькие детали', 'В гардеробе я примерил украшения с шарфами и проверил, удобно ли держать кружку в лапках.'],
    ]],
    ['1.24.1', [
      [cardJewel('love-blue'), 'Бандана снова на месте', 'Я нашёл свою голубую бандану и поправил тёплый снуд. Какой образ примерим сегодня?'],
      [cardJewel('wing-lilac'), 'Привычки в твоём темпе', 'Теперь можно быстро отмечать несколько повторов подряд без приближения экрана.'],
    ]],
    ['1.24.0', [
      [cardJewel('love-ruby'), 'Стразики на твой вкус', 'В настройках выбирай сердечки, кружочки или микс. Я спрятал там даже месяц!'],
      [cardJewel('cut-aqua'), 'Записать еду стало проще', 'Нажми «Записать» рядом с датой. А для одного блюда на фото теперь одна карточка.'],
      [cardJewel('wing-lilac'), 'Маленькие радости', 'Закладка в книжке движется с каждой страницей, а дни недели заполняются по мере прогулки.'],
      [cardJewel('moon-gold'), 'Дневник стал понятнее', 'Если ты записала только шаги, я покажу их без лишних нулей в питании.'],
    ]],
    ['1.23.0', [
      ['📷', 'Еда по фото', 'Соня, теперь я помогу разобрать тарелку! Один раз введи код в настройках распознавания, а затем выбери фото.'],
      ['🌿', 'Всё о порции', 'покажу калории, белки, жиры, углеводы и клетчатку. Проверь вес, а пересчёт оставь мне.'],
    ]],
    ['1.22.0', [
      ['🌿', 'Цель по клетчатке', 'в настройках можно задать дневную цель, а на «Сегодня» посмотреть, сколько уже набралось'],
      ['✏️', 'Клетчатка в записях', 'для продуктов с данными в базе порция считается сама. Граммы можно добавить или поправить вручную'],
    ]],
    ['1.21.2', [
      ['🌙', 'У мишки свои часы', 'небо темнеет вечером, а мишка закрывает глаза в 23:00 по Москве'],
    ]],
    ['1.21.1', [
      ['✨', 'Мягкий свет', 'утро, день, закат и ночь по-своему освещают окошко, а фон плавно переходит в цвет страницы'],
      ['🧸', 'Гардероб у мишки', 'в настройках теперь тот же мишка, что и у окошка. Лыжи и сноуборд стоят рядом, а зонтик удобнее держать в лапке'],
      ['🕯️', 'Тёплый ночник', 'когда письмо прочитано, на подоконнике тихонько мерцает огонёк'],
    ]],
    ['1.21.0', [
      ['❄️', 'Сиреневый иней', 'новые цвета карточек и рисованные значки вкладок'],
      ['💧', 'Стеклянные стаканы', 'видно даже неполный стакан, а выбранный объём сохраняется'],
      ['🎄', 'Ёлка из стразиков', 'в «Активности» зимнюю ёлку украшают стразики из твоей шкатулки'],
      ['💜', 'Обнимашки у окна', 'удерживай мишку, чтобы выпустить сердечки. Облачко больше не сдвигает экран'],
    ]],
    ['1.20.3', [
      ['💌', 'Открытка от мишки', 'после обновления дождётся, пока закроется приветствие или другая карточка'],
    ]],
    ['1.20.2', [
      ['💬', 'Реплики у окошка', 'облачко теперь над мишкой. Ночью он говорит разные тихие фразы и тоже умеет обниматься'],
      ['🧣', 'Посадка гардероба', 'поправили зонтик, чемодан и карточки образов'],
    ]],
    ['1.20.1', [
      ['🧣', 'Один гардероб', 'мишку у окошка можно одевать в настройках. В лапки теперь можно дать книжку'],
      ['🕯️', 'Свет на подоконнике', 'когда письмо прочитано, его место занимает маленький фонарь'],
    ]],
    ['1.20.0', [
      ['❄️', 'Зимнее окошко', 'у мишки появился рыжий котик. Погладь котика или нажми на мишку, чтобы он что-нибудь сказал'],
      ['💌', 'Письма на подоконнике', 'первое письмо уже ждёт. После прочтения следующее появится через два или три дня'],
    ]],
    ['1.19.0', [
      ['🎄', 'Новогоднее настроение', 'разноцветная гирлянда с леденцами и ёлочка у мишки. Цвет и мерцание — в настройках'],
      ['🦌', 'Мишка к Новому году', 'оленьи рожки, гирлянда на шею, мандаринки и леденец, а ещё образы «Олень» и «Мандариновый»'],
      ['💬', 'Мишка спрашивает', 'иногда, не чаще раза в день: как дела, какао или чай, котики или собачки — и отвечает по-своему'],
      ['🫧', 'Подышать с мишкой', 'две минуты спокойного дыхания «4-7-8», а вечером — потягушки. Позвать можно в настройках мишки'],
      ['🫂', 'Обнимашки', 'подержи палец на мишке — и он обнимет'],
      ['🍬', 'Конфетка', 'угадаешь, в какой лапке — стразик в шкатулку'],
    ]],
    ['1.18.1', [
      ['⛄', 'Зимние заставки', 'при входе теперь встречают снеговик и мишка с какао, а с 15 декабря — ёлочка в стразиках'],
    ]],
    ['1.18.0', [
      ['✍️', 'Записать еду — сразу', 'на «Сегодня» стало компактнее: поле «Что съела?» видно без прокрутки, а привычки и шаги переехали ниже'],
      ['❄️', 'Мишка встречает зиму', 'много новых зимних фраз, а ближе к Новому году — праздничные'],
      ['🧣', 'Зимний гардероб', 'новогодний колпак, кружка какао в лапках, голубой пуховичок и образы «Уютный» и «Новогодний»'],
      ['⚙️', 'Аккуратные настройки', 'разделы теперь сворачиваются — открывай только нужный'],
    ]],
    ['1.17.0', [
      ['✅', 'Новая вкладка «Привычки»', 'добавляй свои: витамины, растяжку, книгу — и отмечай каждый день. Каждая отметка — стразик в шкатулку'],
      ['🎛', 'Как тебе удобно', 'каждый день, по дням недели, N раз в неделю или раз в N дней. Галочкой, счётчиком, таймером или «держалась»'],
      ['📊', 'Неделя и год', 'отчёт за неделю, год в квадратиках и карточка каждой привычки с сериями и календарём'],
      ['🌙', 'Пауза без вины', 'заболела или в отпуске — поставь паузу, серия не сгорит'],
    ]],
    ['1.16.0', [
      ['🎂', 'Праздник!', 'сегодня всё приложение празднует твой день рождения: каждый вход — новая праздничная заставка'],
    ]],
    ['1.15.1', [
      ['🌈', 'Стразики переливаются', 'соседние стразики больше не бывают одного цвета — неделя всегда разноцветная'],
    ]],
    ['1.15.0', [
      ['💎', '14 расцветок стразиков', 'к шести прежним добавились персик, барвинок, аква, опал, сахарная вата, шампань, орхидея и коралл'],
    ]],
    ['1.14.0', [
      ['🥤', 'Вода — точно до миллилитра', 'кружка 350, стакан 400 — добавляй вперемешку, всё сложится ровно. «−» убирает именно последнее'],
      ['⚡', 'Частые объёмы — одной кнопкой', 'под стаканами появляются те, что ты уже добавляла. А в «стакане» видно, из чего сложился день'],
      ['🌸', 'Спокойнее про лимит', 'если съела чуть больше — никакого красного, просто мягкий розовый хвостик на кольце'],
      ['✨', 'Небо до самых часов', 'убрал шов сверху: и днём, и при открытии, и когда открыта шторка'],
      ['🎀', 'Всё аккуратнее', 'кнопки, цвета и отступы стали ровнее на любом экране'],
    ]],
  ];
  const WN_NOTE = 'Соня, а у окошка всё по-прежнему. Котик греет тебе место, а я жду обнимашек! 💜';
  // ---------- День рождения Сони: только 20 ноября 2026 (дата и возраст — BDAY в greet.js) ----------
  const BDAY_SEEN = 'porcia.bdaycard';
  const bdayToday = () => { const g = G(); return !!(g && g.bdayToday && g.bdayToday()); };
  const bdayIsDay = d => { const g = G(); return !!(g && g.BDAY && d === g.BDAY.key); };
  function bdayCardSeen() { try { return localStorage.getItem(BDAY_SEEN) === G().BDAY.key; } catch (e) { return true; } }
  function bdayCard() {
    const g = G(); if (!g || !g.BDAY) return;
    try { localStorage.setItem(BDAY_SEEN, g.BDAY.key); } catch (e) { /* покажется ещё раз — не страшно */ }
    const name = String(g.prefs().name || '').trim() || 'Сонечка';
    // мишка в короне и с шариком — только на открытке, её гардероб не меняется
    const B0 = bearCfg(), col = Object.assign({}, B0.col); delete col.balloon; delete col.crown;
    const dress = varsStyle(Object.assign({}, B0, { hat: 'crown', item: 'balloon', col }));
    openSheet(`<div class="wn bd">
      <svg class="bear" viewBox="0 0 120 120" aria-hidden="true" style="${dress}"><use href="#bear"/></svg>
      <span class="ver">20 ноября  ${g.BDAY.age} лет</span>
      <div class="bd-age" aria-hidden="true"><svg viewBox="0 0 24 24"><use href="#gem-candy"/></svg><span>${g.BDAY.age}</span><svg viewBox="0 0 24 24"><use href="#gem-opal"/></svg></div>
      <h2>С днём рождения, ${esc(name)}!</h2>
      <p>Сегодня тебе ${g.BDAY.age}, и я хочу сказать главное: ты самая нежная, заботливая и сильная. Каждый день ты бережёшь себя, а сегодня позволь побаловать тебя.</p>
      <p>Сегодня можно торт, вкусняшки и никаких мыслей о лимитах — это праздник. Пусть этот год будет тёплым, лёгким и полным поводов улыбаться.</p>
      <div class="sign">Твой мишка 🧸</div>
      <div class="ps">и кое-кто, кто очень тебя любит 💜</div>
      <button class="btn block" style="margin-top:12px" data-act="sheet-close">Спасибо, мишка! 💜</button></div>`, () => setTimeout(() => whatsNew(false), 900));
    setTimeout(() => { if (g.confetti && !calm()) g.confetti(110, true); }, 250);
  }
  function bdayCardMaybe() { if (bdayToday() && !bdayCardSeen() && $('#backdrop').hidden) bdayCard(); }
  function whatsNew(force) {
    if(!force&&(nyOffered||nyAvailable()&&!S.ny2027))return;
    let seen = null; try { seen = localStorage.getItem(WN_KEY); } catch (e) { /* нет памяти */ }
    if (!force && !S.settings.onboarded) {
      wnWaiting = false;
      try { localStorage.setItem(WN_KEY, APP_VER); } catch (e) { /* нет памяти */ }
      return;
    }
    if (!force && seen === APP_VER) { wnWaiting = false; if(!S.gift124) gift(); return; }
    if (!force && (document.querySelector('.pg') || document.documentElement.classList.contains('pg-hold'))) {
      bearWhenFree(() => whatsNew(false),300);
      return;
    }
    // Если другая карточка открыта, продолжим сразу после её закрытия.
    if (!force && ((bdayToday() && !bdayCardSeen()) || !$('#backdrop').hidden)) {
      wnWaiting = true;
      return;
    }
    // В обоих случаях список должен соответствовать номеру на открытке.
    const WHATS_NEW = WHATS_NEW_BY.find(([version]) => version === APP_VER)?.[1];
    if (!WHATS_NEW?.length) { wnWaiting = false; return; }
    const g = G(), name = g && String(g.prefs().name || '').trim();
    openSheet(`<div class="wn"><svg class="bear" viewBox="0 0 120 120" aria-hidden="true"><use href="#bear"/></svg><span class="ver">версия ${APP_VER}</span>
      <h2>${name ? esc(name) + ', смотри' : 'Соня, смотри'}, что нового!</h2>
      <ul>${WHATS_NEW.map(([e, t, d], i) => `<li style="--i:${i}"><span class="e" aria-hidden="true">${e}</span><span><b>${t}</b><span class="small muted">${d}</span></span></li>`).join('')}</ul>
      <p class="note">${WN_NOTE}</p>
      <div class="sign">Твой мишка 🧸</div>
      <button class="btn block" style="margin-top:12px" data-act="sheet-close">Ура, спасибо!</button></div>`,()=>{if(!S.gift124)setTimeout(gift,260)});
    wnWaiting = false;
    try { localStorage.setItem(WN_KEY, APP_VER); } catch (e) { /* нет памяти */ }
  }
  // настройки «Детали»
  function detailCard() {
    return `<h2>Небо и обновления</h2>${swRow('sky', 'Небо по времени суток', S.settings.sky !== false, 'Цвет шапки «Сегодня» меняется утром, днём, на закате и ночью')}
      ${bdayToday() ? '<button class="btn ghost block" style="margin-top:10px" data-act="bday-card">Открытка от мишки 🎂</button>' : ''}
      <button class="btn plain block" style="margin-top:10px" data-act="whatsnew">Что нового в версии ${APP_VER}</button>`;
  }

  // ---------- Падающие звёзды ----------
  function skyInit() {
    if (calm()) return;
    const sky = document.createElement('div'); sky.className = 'sky'; sky.setAttribute('aria-hidden', 'true');
    $('#skyTint').after(sky);
    const free = () => !calm() && document.visibilityState === 'visible' && bearCfg().stars && !document.querySelector('.pg') && $('#backdrop').hidden && !document.body.classList.contains('kb');
    function star() {
      const W = innerWidth, Hh = innerHeight, s = document.createElement('i');
      // старт у правого верхнего угла, финиш у левого нижнего
      const x0 = W * (0.72 + Math.random() * 0.23), y0 = -19;
      const x1 = W * (-0.12 + Math.random() * 0.3), y1 = Hh * (0.8 + Math.random() * 0.3);
      const dx = x1 - x0, dy = y1 - y0;
      s.className = 'shoot';
      s.style.cssText = `left:${x0.toFixed(0)}px;top:${y0.toFixed(0)}px;--ang:${(Math.atan2(dy, dx) * 180 / Math.PI).toFixed(1)}deg;--len:${Math.hypot(dx, dy).toFixed(0)}px;--dur:${(2.8 + Math.random() * 1.2).toFixed(2)}s`;
      sky.appendChild(s); setTimeout(() => s.remove(), 4200);
    }
    // одна звезда раз в 15–35 секунд, иногда парой
    const later = () => setTimeout(spawn, 15e3 + Math.random() * 20e3);
    function spawn() {
      if (free()) { star(); if (Math.random() < 0.25) setTimeout(() => { if (free()) star(); }, 500 + Math.random() * 900); }
      later();
    }
    setTimeout(spawn, 10e3);
  }

  // ---------- Сезонная погода ----------
  // Иногда, примерно раз в 3–6 минут, на фоне за карточками секунд 20 идёт погода по сезону.
  const SEASONS = [['autumn', 'Осень'], ['winter', 'Зима'], ['spring', 'Весна'], ['summer', 'Лето']];
  const SEASON_IN = { autumn: 'осень', winter: 'зима', spring: 'весна', summer: 'лето' };
  // зима — с 20 ноября: в это время уже холодно и идёт снег
  function seasonNow() { const d = new Date(), m = d.getMonth(); return m === 11 || m < 2 || (m === 10 && d.getDate() >= 20) ? 'winter' : m < 5 ? 'spring' : m < 8 ? 'summer' : 'autumn'; }
  const LEAF = ['#EFA04C', '#E2794E', '#D9B04A', '#C9693A'];
  function wxPlay(season, opt) {
    opt = opt || {};
    if (calm()) return null;
    const host = opt.host || document.body;
    const prev = host.querySelector(':scope > .wx'); if (prev) prev.remove();
    const kind = season === 'winter' ? 's' : season === 'spring' ? 'p' : season === 'summer' ? 'g' : 'l'; // осенью только листья — дождик убран по просьбе
    const k = opt.host ? 0.6 : 1;
    const n = Math.round(({ s: 46, p: 18, l: 14, g: 22 })[kind] * k);
    const lay = document.createElement('div'); lay.className = 'wx' + (opt.host ? ' wx-pg' : ''); lay.setAttribute('aria-hidden', 'true');
    let html = '';
    const R = (a, b) => a + Math.random() * (b - a);
    for (let i = 0; i < n; i++) {
      const snow = kind === 's', sparkle = kind === 'g';
      const size = snow ? R(4,8) : kind === 'l' ? R(10,14) : R(8,12);
      const sway = snow ? 20 : sparkle ? 30 : 40;
      const duration = snow ? R(8,14) : sparkle ? R(10,16) : R(9,14);
      let st = `left:${R(1,99).toFixed(1)}%;--z:${size.toFixed(1)}px;--sx:${R(-sway,sway).toFixed(0)}px;animation-duration:${duration.toFixed(1)}s;animation-delay:${R(0,opt.host ? 1.8 : 4.5).toFixed(1)}s;`;
      if (snow) st += `opacity:${R(.55,1).toFixed(2)};`;
      if (kind === 'l') st += `--c:${LEAF[i % 4]};`;
      html += `<i class="${kind}" style="${st}"></i>`;
    }
    lay.innerHTML = html;
    // У слоёв одинаковый z-index. Частицы должны рисоваться поверх заливки неба.
    host.appendChild(lay);
    const dur = opt.dur || 22e3;
    if (!opt.host) setTimeout(() => { lay.classList.add('wx-out'); setTimeout(() => lay.remove(), 1900); }, dur);
    return lay;
  }
  function wxInit() {
    if (calm()) return;
    const free = () => document.visibilityState === 'visible' && bearCfg().season && !document.body.classList.contains('kb') && !document.querySelector('body > .wx');
    const later = () => setTimeout(tick, 180e3 + Math.random() * 180e3);
    function tick(first) { if (free() && (!first || Math.random() < 0.5)) wxPlay(seasonNow()); later(); }
    setTimeout(() => tick(true), 8e3 + Math.random() * 6e3);
    // Заставка при входе — тоже с погодой по сезону
    const dress = el => { if (bearCfg().season && el && el.classList && el.classList.contains('pg') && !el.classList.contains('pg-bday') && !el.classList.contains('duo') && !el.querySelector('.wx')) wxPlay(seasonNow(), { host: el }); };
    document.querySelectorAll('.pg').forEach(dress);
    new MutationObserver(ms => ms.forEach(m => m.addedNodes.forEach(dress))).observe(document.body, { childList: true });
  }

  // ---------- Брызги, когда выпита вся вода ----------
  function waterBurst() {
    const card = $('#water'), last = card && card.querySelector('.glasses .glass:last-child');
    if (!card || !last || calm()) return;
    const cr = card.getBoundingClientRect(), gr = last.getBoundingClientRect();
    const cx = gr.left - cr.left + gr.width / 2, cy = gr.top - cr.top + gr.height / 2;
    for (let i = 0; i < 10; i++) {
      const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('class', 'wsp'); s.setAttribute('aria-hidden', 'true');
      s.innerHTML = `<use href="#${i % 3 ? 'sparkle' : 'gem-blue'}"/>`;
      const ang = Math.PI * (1.05 + Math.random() * 0.9), r = 34 + Math.random() * 40, sz = 10 + Math.random() * 9;
      s.style.cssText = `left:${(cx - sz / 2).toFixed(0)}px;top:${(cy - sz / 2).toFixed(0)}px;--s:${sz.toFixed(0)}px;--dx:${(Math.cos(ang) * r).toFixed(0)}px;--dy:${(Math.sin(ang) * r).toFixed(0)}px;animation-delay:${(i * 25)}ms`;
      card.appendChild(s); setTimeout(() => s.remove(), 1200);
    }
  }

  // ---------- Анимация переходов ----------
  const TAB_ORDER = ['today', 'act', 'body', 'habits', 'diary', 'more'];
  // «Вес и замеры» открывается из «Активности», поэтому подсвечивается её вкладка
  const TAB_OF = { body: 'act' };
  const ANIM = ['from-r', 'from-l'];
  const calm = () => !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const prevScreen = { view: null, day: null };
  let animTimer = null;
  function playEnter(el, cls) {
    if (!el || calm()) return;
    document.querySelectorAll('.view[id^="v-"]').forEach(v => v.classList.remove(...ANIM));
    void el.offsetWidth;
    el.classList.add(cls);
    clearTimeout(animTimer);
    animTimer = setTimeout(() => el.classList.remove(...ANIM), 300);
  }

  // ---------- Рендер ----------
  function render() {
    if (ui.view !== 'today') { const bb = $('#bearBubble'); if (bb && !bb.hidden) { clearTimeout(bubbleTimer); bb.hidden = true; } }
    const viewChanged = prevScreen.view !== null && prevScreen.view !== ui.view;
    document.querySelectorAll('.view[id^="v-"]').forEach(v => v.hidden = v.id !== 'v-' + ui.view);
    const curTab = TAB_OF[ui.view] || ui.view;
    document.querySelectorAll('.tab').forEach(t => { if (t.dataset.tab === curTab) t.setAttribute('aria-current', 'page'); else t.removeAttribute('aria-current'); });
    $('.tabbar .in').style.setProperty('--tab-index', [...document.querySelectorAll('.tab')].findIndex(tab => tab.dataset.tab === curTab));
    if (ui.view === 'today') renderToday();
    else if (ui.view === 'diary') renderDiary();
    else if (ui.view === 'act') renderAct();
    else if (ui.view === 'body') renderBody();
    else if (ui.view === 'habits') renderHabits();
    else renderMore();
    if (viewChanged) playEnter($('#v-' + ui.view), TAB_ORDER.indexOf(ui.view) > TAB_ORDER.indexOf(prevScreen.view) ? 'from-r' : 'from-l');
    if (viewChanged) requestAnimationFrame(() => { syncKeyboard(); syncMotion(); });
    if (viewChanged) tabPop(document.querySelector(`.tab[data-tab="${TAB_OF[ui.view] || ui.view}"]`));
    prevScreen.view = ui.view; prevScreen.day = ui.day;
    skyApply();
    if (ui.view === 'today') eveningHeart();
  }

  function renderToday() {
    const t = today();
    const date = toDate(ui.day);
    const month = ['янв','фев','мар','апр','мая','июн','июл','авг','сен','окт','ноя','дек'][date.getMonth()];
    $('#dayTitle').textContent = ui.day >= addDays(t, -1) ? fmtDay(ui.day) : date.getDate() + ' ' + month;
    $('#dayTitle').title = fmtDay(ui.day);
    $('#dayTitle').setAttribute('aria-label', fmtDay(ui.day) + '. Вернуться к сегодняшнему дню');

    $('#dayNext').disabled = ui.day >= t;
    renderWeekStrip();
    $('#v-today').classList.toggle('holiday-on',!!holidayOn(ui.day));
    window.PorciaStory?.refreshMail();
    $('#foodLbl').textContent = ui.day === t ? 'Что съела?' : ui.day === addDays(t, -1) ? 'Что съела вчера?' : 'Что съела ' + fmtLong(ui.day) + '?';
    renderSummary();
    renderWater();
    renderTips();
    renderMeals();
    renderPreview();
    renderQuick();
    renderEntries();
    renderFoodTools();
  }
  function renderFoodTools() {
    const n = S.custom.length;
    $('#foodTools').innerHTML = `<button class="ftbtn" data-act="add-food">${IC.plus}Свой продукт</button>${n ? `<button class="ftbtn" data-act="my-foods">Мои продукты <span class="num muted">${n}</span></button>` : ''}`;
  }
  function myFoodsSheet() {
    openSheet(`<h2>Мои продукты</h2>
      <p class="muted small" style="margin:0">Они находятся по названию, когда пишешь, что съела.</p>
      <div class="list" style="margin-top:8px">${S.custom.map(c => `<div class="li"><div style="min-width:0"><div style="font-weight:600;overflow-wrap:anywhere">${esc(c.name)}</div><div class="tiny muted num">${nf(c.kcal)} ккал  Б ${g1(c.p)}  Ж ${g1(c.f)}  У ${g1(c.c)} на 100 г${c.portion ? '  порция ' + c.portion + ' г' : ''}</div></div><button class="btn plain" style="min-height:36px;padding:6px 12px" data-act="edit-food" data-id="${c.id}">Изменить</button></div>`).join('')}</div>
      <div class="stack"><button class="btn ghost block" data-act="add-food">Добавить продукт</button><button class="btn plain block" data-act="sheet-close">Закрыть</button></div>`);
  }

  function proteinBlock(t) {
    const P = S.settings.protein;
    if (P) {
      const w = Math.min(100, t.p / P * 100);
      return `<div><div class="mrow"><span>Белок</span><span class="k num">${g1(t.p)} / ${nf(P)} г</span></div><div class="bar"><i style="width:${w}%"></i></div></div>`;
    }
    return `<div><div class="mrow"><span>Белок</span><span class="k num">${g1(t.p)} г</span></div><button class="linkbtn tiny" data-act="goto-protein" style="padding:0">Задать цель по белку</button></div>`;
  }
  function macrosLine(t) {
    const F = S.settings.fat, Cg = S.settings.carb;
    return `<div class="macros"><span><i class="dot" style="background:var(--fat)"></i>Жиры <span class="num">${g1(t.f)}${F ? ' / ' + nf(F) : ''}</span> г</span><span><i class="dot" style="background:var(--carb)"></i>Углеводы <span class="num">${g1(t.c)}${Cg ? ' / ' + nf(Cg) : ''}</span> г</span></div>`;
  }

  // Одометр: каждая цифра — колонка 0–9, которая прокручивается к новому значению
  function odoHTML(str) {
    return '<span class="odo" aria-hidden="true">' + [...str].map(ch => /\d/.test(ch)
      ? `<span class="dg"><span class="col" style="transform:translateY(calc(-${ch} * var(--lh)))">${'0123456789'.split('').map(d => `<span>${d}</span>`).join('')}</span></span>`
      : `<span class="sp"></span>`).join('') + '</span>';
  }
  function odoRoll(el, from, to) {
    if (!el) return;
    const fs = nf(from), ts = nf(to);
    el.setAttribute('aria-label', ts);
    if (!DZ() || calm() || from === to) { el.innerHTML = ts; return; }
    const w = Math.max(fs.length, ts.length), F = fs.padStart(w, ' '), T = ts.padStart(w, ' ');
    el.innerHTML = odoHTML(T.replace(/ /g, '\u00a0'));
    const cols = el.querySelectorAll('.dg .col'); let k = 0;
    const tchars = [...T];
    tchars.forEach((ch, i) => {
      if (!/\d/.test(ch)) return;
      const col = cols[k++]; const f = /\d/.test(F[i]) ? F[i] : '0';
      col.style.transition = 'none'; col.style.transform = `translateY(calc(-${f} * var(--lh)))`;
      col.style.setProperty('--od', ((tchars.length - i) * 22) + 'ms');
    });
    void el.offsetWidth;
    cols.forEach(c => { c.style.transition = ''; });
    k = 0;
    tchars.forEach(ch => { if (/\d/.test(ch)) cols[k++].style.transform = `translateY(calc(-${ch} * var(--lh)))`; });
    clearTimeout(el._odoT); el._odoT = setTimeout(() => { el.textContent = ts; }, 730);
  }
  const prevSum = { day: null, kcal: 0, p: 0 };
  function renderSummary() {
    const was = prevSum.day === ui.day ? { kcal: prevSum.kcal, p: prevSum.p } : null;
    renderSummaryInner();
    const t = totals(dayItems(ui.day)), L = limitFor(ui.day);
    prevSum.day = ui.day; prevSum.kcal = t.kcal; prevSum.p = t.p;
    if (!was || was.kcal === t.kcal || !DZ() || calm()) return;
    // кольцо и бусина плавно едут со старого места
    const val = $('#summary .ring .val'), bead = $('#summary .ring .bead');
    if (L && val) {
      const R = 54, CI = 2 * Math.PI * R, f0 = Math.min(1, was.kcal / L), f1 = Math.min(1, t.kcal / L);
      val.style.transition = 'none'; val.setAttribute('stroke-dashoffset', (CI * (1 - f0)).toFixed(1)); if (t.kcal) val.removeAttribute('opacity');
      if (bead) { bead.style.transition = 'none'; bead.style.transform = `rotate(${(f0 * 360).toFixed(1)}deg)`; }
      void val.getBoundingClientRect();
      val.style.transition = ''; val.setAttribute('stroke-dashoffset', (CI * (1 - f1)).toFixed(1));
      if (bead) { bead.style.transition = ''; bead.style.transform = `rotate(${(f1 * 360).toFixed(1)}deg)`; }
    }
    const big = $('#summary .ring .big'), top = $('#summary .stat-top b');
    // сверх лимита число показывается со знаком «+» — его одометр не крутит
    if (L && big && was.kcal <= L && t.kcal <= L) { odoRoll(big, L - was.kcal, L - t.kcal); }
    if (top) odoRoll(top, was.kcal, t.kcal);
    // сердечки, когда набран белок
    const P = S.settings.protein;
    if (P && was.p < P && t.p >= P && ui.day === today()) setTimeout(proteinHearts, 450);
  }
  function renderSummaryInner() {
    const items = dayItems(ui.day);
    const t = totals(items);
    const L = limitFor(ui.day);
    const el = $('#summary');
    if (L) {
      const over = t.kcal > L, extra = t.kcal - L;
      const frac = Math.min(1, t.kcal / L);
      const R = 54, CIRC = 2 * Math.PI * R;
      // Сверх лимита — без красного: кольцо остаётся своим цветом, а лишнее показано мягким «хвостиком» второго круга
      const ofrac = over ? Math.min(1, extra / L) : 0;
      const overArc = over ? `<circle class="ovr" cx="64" cy="64" r="${R}" fill="none" stroke-width="12" stroke-linecap="round" stroke-dasharray="${CIRC.toFixed(1)}" stroke-dashoffset="${(CIRC * (1 - Math.max(ofrac, 0.015))).toFixed(1)}"/>` : '';
      const overText = bdayIsDay(ui.day) ? 'сегодня праздник 🎂' : extra <= L * 0.1 ? 'чуть больше лимита' : 'больше лимита';
      el.innerHTML = `<div class="summary">
        <div class="ring ${over ? 'over' : ''}" role="img" aria-label="Съедено ${nf(t.kcal)} из ${nf(L)} ккал${over ? `, на ${nf(extra)} больше лимита` : ''}">
          <svg viewBox="0 0 128 128"><circle class="trk" cx="64" cy="64" r="${R}" fill="none" stroke-width="12"/>
          <circle class="val" cx="64" cy="64" r="${R}" fill="none" stroke-width="12" stroke-linecap="round" stroke-dasharray="${CIRC.toFixed(1)}" stroke-dashoffset="${(CIRC * (1 - frac)).toFixed(1)}" ${t.kcal === 0 ? 'opacity="0"' : ''}/>${overArc}${t.kcal > 0 && !over ? `<g class="bead" style="transform:rotate(${(frac * 360).toFixed(1)}deg)"><circle cx="${64 + R}" cy="64" r="7.5" fill="url(#beadFill)" stroke="var(--surface)" stroke-width="2.5"/><circle cx="${66 + R}" cy="62" r="1.8" fill="#fff"/></g>` : ''}</svg>
          <div class="mid">${over ? `<div class="big">+${nf(extra)}</div><div class="cap">сверх лимита</div>` : `<div class="big">${nf(L - t.kcal)}</div><div class="cap">ккал осталось</div>`}</div>
        </div>
        <div class="stats">
          <div class="stat-top">
            <span class="muted">Съедено</span>
            <div class="energy"><b>${nf(t.kcal)}</b> <span>ккал</span></div>
            <span class="muted">из ${nf(L)} за день</span>
          </div>
          ${ND() ? `<div><span class="chip-state${over ? ' soft' : ''}">${over ? overText : Math.round(frac * 100) + '% лимита'}</span></div>` : proteinBlock(t) + macrosLine(t)}
        </div></div>${ND() ? macroTiles(t) : ''}${fiberTile(items)}`;
      return;
    }
    const isToday = ui.day === today();
    const b = baseline();
    let head = '';
    if (isToday && b.count < 5) {
      const dayN = Math.min(5, b.count + 1);
      const steps = [0, 1, 2, 3, 4].map(i => `<i class="${i < b.count || (i === b.count && items.length) ? 'on' : ''}"></i>`).join('');
      head = `<div class="chip-state">Неделя наблюдения  день ${dayN} из 5</div><div class="steps5" aria-hidden="true">${steps}</div>`;
    }
    el.innerHTML = `<div style="display:grid;gap:12px">
      ${head}
      <div><span class="baseline-big">${nf(t.kcal)}</span> <span class="muted">ккал за день</span></div>
      ${ND() ? macroTiles(t) : proteinBlock(t) + macrosLine(t)}${fiberTile(items)}
      ${isToday && b.count < 5 ? '<p class="small muted" style="margin:0">Ешь как обычно и записывай всё, даже чай с сахаром. Через 5 дней посчитаю твою обычную калорийность и предложу лимит.</p>' : ''}
      ${isToday && b.count >= 5 && S.settings.baselineDismissed ? '<p class="small muted" style="margin:0">Лимит не задан. Его можно поставить в настройках.</p>' : ''}
    </div>`;
  }

  // Карточка воды: разметка строится один раз на день, дальше меняются только классы — чтобы работала анимация
  function renderWater(popFrom) {
    refreshDetails();
    const el = $('#water');
    const plan = waterPlan();
    if (!plan) { el.hidden = true; el.innerHTML = ''; el.dataset.sig = ''; return; }
    el.hidden = false;
    const ml = waterMl(ui.day);
    const sig = ui.day + '|' + plan.n + '|' + plan.size + '|' + plan.goal + '|' + plan.custom;
    if (el.dataset.sig !== sig) {
      el.dataset.sig = sig;
      popFrom = null;
      let cups = '';
      for (let i = 0; i < plan.cells; i++) {
        const art = !window.PorciaDemo && window.PorciaVisual
          ? window.PorciaVisual.glassArt(i)
          : `<clipPath id="glassClip${i}"><path d="${GLASS}"/></clipPath><path class="gl" d="${GLASS}"/><g clip-path="url(#glassClip${i})"><rect class="wt" width="28" height="36"/></g>`;
        cups += `<button type="button" class="glass" data-act="water-glass" data-i="${i}"><svg viewBox="0 0 28 36" aria-hidden="true">${art}</svg></button>`;
      }
      const many = plan.cells > 10, cols = Math.ceil(plan.cells / Math.ceil(plan.cells / 10));
      const sizeLabel = (plan.custom ? '' : 'Авто ') + (Number.isInteger(plan.size) ? '' : '≈') + nf(plan.size) + ' мл';
      el.innerHTML = `<div class="whead"><h2>Вода</h2><div class="wctl"><button class="wsize" data-act="water-size" aria-label="Объём стакана: ${sizeLabel}. Изменить"><span class="num">${sizeLabel}</span>${IC.pen}</button><button class="wbtn" data-act="water-minus" aria-label="Убрать последнее">${IC.minus}</button><button class="wbtn" data-act="water-plus" aria-label="Добавить стакан ${nf(plan.size)} мл">${IC.plus}</button></div></div>
        <div class="wstat" role="status" aria-atomic="true"><span><b class="num" id="wMl"></b> <span class="muted">из ${nf(plan.goal)} мл</span></span><span class="small" id="wLeft"></span></div>
        <div class="glasses${many ? ' many' : ''}" style="--cols:${cols}" role="group" aria-label="Стаканы воды">${cups}</div>
        ${plan.group > 1 ? `<p class="tiny muted" style="margin:6px 0 0">Один значок — до ${plan.group} стаканов. Коснись пустого, чтобы заполнить ряд до него. «+» добавляет один стакан.</p>` : ''}
        <div class="wquick" id="wQuick"></div>`;
    }
    // Быстрые кнопки: объёмы, которые она добавляла раньше (кружка 350 и т. п.), и «другой объём»
    const quick = waterRecent(plan.size, 3).map(v => `<button class="wq" data-act="water-add" data-v="${v}">+${nf(v)} мл</button>`).join('') + '<button class="wq other" data-act="water-size">другой объём</button>';
    const wq = $('#wQuick'); if (wq.dataset.h !== quick) { wq.dataset.h = quick; wq.innerHTML = quick; }
    el.querySelectorAll('.glass').forEach((g, i) => {
      const { f, count, add, first, last } = waterCell(plan, i, ml);
      const on = count === 0;
      g.style.setProperty('--f', f.toFixed(3));
      const pop = popFrom != null && f > 0 && i >= popFrom;
      g.classList.remove('pop');
      g.style.setProperty('--gd', pop ? (i - popFrom) * 70 + 'ms' : '0ms');
      g.classList.toggle('on', on);
      g.setAttribute('aria-pressed', on);
      const effect = on ? 'Убрать последнее добавление' : 'Добавить ' + nf(add) + ' мл';
      const label = last > first + 1 ? 'Стаканы ' + (first + 1) + '–' + last : 'Стакан ' + last;
      g.setAttribute('aria-label', label + ' из ' + plan.n + '. ' + effect);
      if (pop && !calm()) { void g.offsetWidth; g.classList.add('pop'); }
    });
    $('#wMl').textContent = nf(ml);
    const done = ml >= plan.goal - 0.5;
    const wl = $('#wLeft');
    wl.textContent = done ? (ml - plan.goal >= 1 ? `Цель выполнена  +${nf(ml - plan.goal)} мл` : 'Цель выполнена') : `Ещё ${nf(plan.goal - ml)} мл`;
    wl.classList.toggle('done', done);
    el.querySelector('[data-act="water-minus"]').disabled = ml <= 0;
    const full = fullGlasses(plan, ml), next = waterMark(plan, full + 1) - waterMark(plan, full);
    const plus = el.querySelector('[data-act="water-plus"]');
    plus.disabled = ml + next > 20000;
    plus.setAttribute('aria-label', 'Добавить стакан ' + nf(next) + ' мл');
  }
  function waterCommit(base, adds) {
    const plan = waterPlan(); if (!plan) return;
    const prev = waterMl(ui.day), prevC = Math.floor(waterCount(ui.day, plan) / plan.group);
    waterSave(ui.day, base, adds);
    const next = waterMl(ui.day);
    if (next === prev) return;
    renderWater(next > prev ? prevC : null);
    if (prev < plan.goal && next >= plan.goal) {
      const day = ui.day;
      const stillDone = () => ui.view === 'today' && ui.day === day && waterPlan()?.goal === plan.goal && waterMl(day) >= plan.goal;
      setTimeout(() => { if (stillDone()) waterBurst(); }, 260);
      if (bearCfg().talk && day === today() && !isBearAsleep()) setTimeout(() => { if (stillDone()) bearSay('Вся вода на сегодня выпита — умница!'); }, 500);
    }
  }
  function waterAddGlass(plan, count = 1) {
    const n = fullGlasses(plan, waterMl(ui.day));
    return waterAppend(Array.from({length: count}, (_, i) => waterMark(plan, n + i + 1) - waterMark(plan, n + i)));
  }
  function waterAdd(ml) { return waterAppend([Math.round(ml)]); }
  function waterAppend(portions) {
    const { base, adds } = waterParts(ui.day);
    if (waterMl(ui.day) + portions.reduce((a,b) => a+b, 0) > 20000) { toast('Больше 20 литров за день не записываю'); return false; }
    waterCommit(base, adds.concat(portions));
    return true;
  }
  // Убрать последнее добавление (ровно его объём); для выпитого до обновления — по стакану
  function waterUndo() {
    const plan = waterPlan(); if (!plan) return 0;
    let { base, adds } = waterParts(ui.day);
    let v = 0;
    if (adds.length) v = adds.pop();
    else if (base > 0) {
      const n = fullGlasses(plan, base);
      v = n && base === waterMark(plan, n) ? base - waterMark(plan, n - 1) : Math.min(base, Math.round(plan.size));
      base -= v;
    }
    if (v) waterCommit(base, adds);
    return v;
  }
  // Свои объёмы (не из списка) запоминаются и потом выбираются одним нажатием
  function glassMine() { return (Array.isArray(S.settings.glassMine) ? S.settings.glassMine : []).filter(v => v >= GLASS_MIN && v <= GLASS_MAX && !GLASS_PRESETS.includes(v)); }
  function glassList() { const cur = S.settings.glass; return [...new Set([...GLASS_PRESETS, ...glassMine(), ...(cur >= GLASS_MIN && cur <= GLASS_MAX ? [cur] : [])])].sort((a, b) => a - b); }
  function glassChips(cur, src) {
    return `<div class="gchips" role="group" aria-label="Объём стакана"><button class="seg" data-act="glass-pick" data-v="auto" data-src="${src}" aria-pressed="${!cur}">Авто</button>${glassList().map(v => `<button class="seg" data-act="glass-pick" data-v="${v}" data-src="${src}" aria-pressed="${cur === v}">${v} мл</button>`).join('')}</div>`;
  }
  // Шторка «Вода»: добавить любой объём, выбрать стакан для «+», посмотреть и поправить, из чего сложился день
  function glassSheet() {
    const cur = S.settings.glass || null, plan = waterPlan();
    const amounts = [...new Set([...glassList(), ...waterRecent(0, 4)])].sort((a, b) => a - b);
    const { base, adds } = waterParts(ui.day);
    const logRow = (v, i, label) => `<span class="wlog-i"><span class="num">${label || nf(v) + ' мл'}</span><button class="xbtn" data-act="water-del" data-i="${i}" aria-label="Убрать ${nf(v)} мл">${IC.x}</button></span>`;
    const log = (base > 0 ? logRow(base, -1, `раньше  ${nf(base)} мл`) : '') + adds.map((v, i) => logRow(v, i)).join('');
    openSheet(`<h2>Вода</h2>
      <h3 class="wsub">Выпила сейчас</h3>
      <div class="gchips" role="group" aria-label="Добавить воду">${amounts.map(v => `<button class="seg wadd" data-act="water-add" data-v="${v}" data-src="sheet">+${nf(v)}</button>`).join('')}</div>
      <div class="setrow" style="margin-top:12px"><label class="field"><span>Свой объём, мл</span><input id="wOnce" type="text" inputmode="numeric" placeholder="например, 750"></label><button class="btn" data-act="water-once">Добавить</button></div>
      <h3 class="wsub">Стакан для кнопки «+»</h3>
      ${glassChips(cur, 'sheet')}
      <div class="setrow" style="margin-top:12px"><label class="field"><span>Свой стакан, мл</span><input id="gsIn" type="text" inputmode="numeric" value="${cur && !glassList().includes(cur) ? cur : ''}" placeholder="например, 180"></label><button class="btn plain" data-act="glass-save" data-src="sheet">Сохранить</button></div>
      ${plan ? `<p class="hint">Сейчас: ${waterPlanText(plan)}. Выпитое при смене стакана не меняется.</p>` : ''}
      ${log ? `<h3 class="wsub">${ui.day === today() ? 'Сегодня' : 'За этот день'}  ${nf(waterMl(ui.day))} мл</h3><div class="wlog">${log}</div>` : ''}<button class="btn block plain water-close" data-act="sheet-close">Готово</button>`);
  }
  function glassApply(v, src) {
    const old = S.settings.glass;
    S.settings.glass = v;
    // запоминаем и новый свой объём, и тот, с которого переключилась (например, 400 мл, заданные раньше)
    const keep = [v, old].filter(x => x && !GLASS_PRESETS.includes(x));
    if (keep.length) S.settings.glassMine = [...new Set([...keep, ...glassMine()])].slice(0, 4);
    save();
    if (src === 'sheet') closeSheet();
    render();
    const plan = waterPlan();
    toast(v ? `Стакан: ${nf(v)} мл${plan ? ' — ' + waterPlanText(plan) : ''}` : `Объём стакана — авто${plan ? ': ' + waterPlanText(plan) : ''}`);
  }

  function renderTips() {
    const el = $('#tips');
    const out = [];
    if (ui.day === today()) {
      const L = currentLimitEntry();
      const b = baseline();
      if (!L && b.count >= 5 && !S.settings.baselineDismissed) {
        out.push(`<div class="card tip"><p>Пять дней записаны. В среднем ты ешь <b class="num">${nf(b.avg)} ккал</b> в день. Лимит на 10% меньше — <b class="num">${nf(b.limit)} ккал</b>.</p>
          <p class="small muted">Есть можно что угодно, главное — не выше лимита. Не хочется есть — не заставляй себя.</p>
          <div class="row-btns"><button class="btn" data-act="apply-baseline">Поставить ${nf(b.limit)}</button><button class="btn plain" data-act="goto-limit">Задать свой</button></div></div>`);
      }
      const st = stall();
      if (st) {
        out.push(`<div class="card tip warn"><p>Вес почти не меняется две недели: <span class="num">${g1(st.from.w)} → ${g1(st.to.w)} кг</span>. Можно срезать ещё 10%: <b class="num">${nf(st.limit)} → ${nf(st.next)} ккал</b>.</p>
          <div class="row-btns"><button class="btn" data-act="apply-stall" data-k="${st.next}">Срезать до ${nf(st.next)}</button><button class="btn plain" data-act="dismiss-stall" data-d="${st.to.d}">Пока нет</button></div></div>`);
      }
      const w = weights();
      const last = w[w.length - 1];
      const due = last ? daysBetween(last.d, today()) >= 14 : Object.keys(S.log).some(d => !holidayOn(d) && S.log[d].length);
      if (due && S.settings.weighSnooze !== today()) {
        out.push(`<div class="card tip"><p>${last ? 'Прошло две недели с последнего замера — пора взвеситься.' : 'Сделай первый замер веса и объёмов — от него будем считать прогресс.'} <span class="muted">Утром, натощак, после туалета.</span></p>
          <div class="row-btns"><button class="btn ghost" data-act="goto-body">Записать замер</button><button class="btn plain" data-act="snooze-weigh">Позже</button></div></div>`);
      }
    }
    el.innerHTML = out.join('');
    el.hidden = !out.length;
  }

  function renderMeals() {
    $('#meals').innerHTML = MEALS.map(([k, n]) => `<button class="seg" data-act="meal" data-m="${k}" aria-pressed="${ui.meal === k}">${n}</button>`).join('');
  }

  function previewTotals() {
    return totals(ui.draft.filter(i => !i.unknown).map(i => ({ k: i.kcal, p: i.p, f: i.f, c: i.c })));
  }
  function photoValues(items) {
    const t = previewTotals();
    const fibers = items.map(i => readFiber(i.fiberText || '') ?? i.fiber);
    t.fiber = fibers.every(Number.isFinite) ? fibers.reduce((a,b)=>a+b,0) : null;
    return t;
  }
  function photoGrid(t) {
    return [['Белки','p','protein'],['Жиры','f','fat'],['Углеводы','c','carb'],['Клетчатка','fiber','fiber']]
      .map(([name,key,color]) => `<span style="color:var(--${color})">${name}<b>${Number.isFinite(t[key]) ? g1(t[key])+' г' : '—'}</b></span>`).join('');
  }
  function refreshPhotoValues() {
    if (!$('#photoSum')) return;
    const t = photoValues(ui.draft.filter(i=>!i.unknown));
    $('#ptK').textContent = nf(t.kcal);
    $('#photoSum').innerHTML = photoGrid(t);
    document.querySelectorAll('[data-photo-grid]').forEach(grid=>{
      const i=ui.draft[+grid.dataset.photoGrid];
      if (i) grid.innerHTML = photoGrid({...i,fiber:readFiber(i.fiberText || '') ?? i.fiber});
    });
  }
  function renderPreview() {
    const el = $('#preview');
    const has = ui.draft.length > 0 || !!ui.photo;
    $('#foodHint').hidden = has || $('#food').value.trim().length > 0;
    if (!has) { el.innerHTML = ''; return; }
    const known = ui.draft.filter(i => !i.unknown);
    const rows = ui.draft.map((it, idx) => {
      if (it.unknown) {
        return `<div class="punk"><div><div class="nm">«${esc(it.src)}» — не нашла</div><div class="tiny muted">Добавь продукт с калорийностью, и я его запомню. Или напиши так: «${esc(it.name || 'блюдо')} 300 ккал».</div></div>
          <button class="btn ghost" style="min-height:38px;padding:8px 12px" data-act="add-food" data-name="${esc(it.name || it.src)}">Добавить</button></div>`;
      }
      const gram = it.fid || it.ph
        ? `<label class="gram"><input type="text" inputmode="numeric" value="${esc(it.gramText ?? it.grams)}" data-idx="${idx}" aria-label="Граммы: ${esc(it.name)}"><span>${it.drink ? 'мл' : 'г'}</span></label>`
        : `<span class="tiny muted">вручную</span>`;
      if (it.ai) return `<div class="pitem ph-item" data-idx="${idx}">
        <div style="min-width:0"><div class="nm">${esc(it.name)}</div><div class="sub" data-sub="${idx}">${nf(it.kcal)} ккал</div></div>
        ${gram}<button class="xbtn" data-act="draft-del" data-idx="${idx}" aria-label="Убрать ${esc(it.name)}">${IC.x}</button>
        <div class="ph-grid" data-photo-grid="${idx}"></div>
        <label class="fiber-draft"><span>Клетчатка, г на порцию</span><input type="text" inputmode="decimal" data-fiber-idx="${idx}" value="${esc(it.fiberText || '')}" placeholder="${foodOf(it.fid)?.approximate ? '≈ ' : ''}${fiberInput(it.fiber) || '—'}" aria-label="Клетчатка в граммах, ${esc(it.name)}"></label></div>`;
      return `<div class="pitem" data-idx="${idx}"><div style="min-width:0"><div class="nm">${esc(it.name)}</div><div class="sub" data-sub="${idx}"><span class="num">${nf(it.kcal)}</span> ккал  <span class="pr">белок ${g1(it.p)} г</span></div></div>${gram}<button class="xbtn" data-act="draft-del" data-idx="${idx}" aria-label="Убрать ${esc(it.name)}">${IC.x}</button>
        <label class="fiber-draft"><span>Клетчатка, г на порцию</span><input type="text" inputmode="decimal" data-fiber-idx="${idx}" value="${esc(it.fiberText || '')}" placeholder="${foodOf(it.fid)?.approximate ? '≈ ' : ''}${fiberInput(it.fiber) || '—'}" aria-label="Клетчатка, г на порцию  ${esc(it.name)}"></label></div>`;
    }).join('');
    const t = previewTotals();
    const note = known.length ? '<p class="tiny muted draft-note">Проверь порцию перед записью</p>' : '';
    if (ui.photoItems.length) {
      el.innerHTML = photoRow() + note + `<div class="ph-total" ${known.length===1 ? "hidden" : ""}><div>Итого <span><b id="ptK"></b> ккал</span></div>
        <div class="ph-grid" id="photoSum"></div></div>` + rows +
        `<button class="btn block" data-act="commit">Записать ${MEAL_TO[ui.meal]}</button>`;
      refreshPhotoValues();
      return;
    }
    el.innerHTML = photoRow() + note + rows + (known.length ? `<div class="ptotal"><span>Итого: <b class="num" id="ptK">${nf(t.kcal)}</b> ккал</span><span class="small" style="color:var(--protein)">белок <span class="num" id="ptP">${g1(t.p)}</span> г</span></div>
      <button class="btn block" data-act="commit">Записать ${MEAL_TO[ui.meal]}</button>` : '');
  }

  function quickList() {
    const favKeys = new Set(S.favs.map(f => f.key));
    const cut = addDays(today(), -45);
    const map = new Map();
    for (const [d, arr] of Object.entries(S.log)) {
      if (d < cut || holidayOn(d)) continue;
      for (const e of arr) {
        const key = (e.fid || 'n:' + e.n) + '|' + e.g;
        if (favKeys.has(key)) continue;
        const cur = map.get(key);
        if (cur) { cur.count++; if (e.t > cur.e.t) cur.e = e; } else map.set(key, { count: 1, e, key });
      }
    }
    const freq = [...map.values()].filter(x => x.count >= 2).sort((a, b) => b.count - a.count || b.e.t - a.e.t)
      .slice(0, Math.max(0, 10 - S.favs.length)).map(x => Object.assign(tpl(x.e), { key: x.key, fav: false }));
    return S.favs.map(f => Object.assign({}, f, { fav: true })).concat(freq);
  }
  function tpl(e) { return Object.assign({ fid: e.fid || null, n: e.n, g: e.g, k: e.k, p: e.p, f: e.f, c: e.c, fiber: e.fiber, fiberManual: e.fiberManual, l: e.l, dr: e.dr || 0 }, e.ph ? { ph: e.ph } : {}); }
  function renderQuick() {
    const list = quickList();
    const el = $('#quickWrap');
    if (!list.length) { el.innerHTML = ''; el.hidden = true; return; }
    el.hidden = false;
    el.innerHTML = `<div class="card"><h2>Часто ешь</h2><p class="tiny muted" style="margin:-4px 0 10px">Нажми — и добавлю ${MEAL_TO[ui.meal]}</p><div class="quick">${list.map((q, i) =>
      `<button class="qchip ${q.fav ? 'fav' : ''}" data-act="quick" data-i="${i}"><span class="nm">${q.fav ? IC.star + ' ' : ''}${esc(q.n)}</span><span class="sub num">${q.l && !/ккал$/.test(q.l) ? esc(displayQty(q.l)) + '  ' : ''}${nf(q.k)} ккал</span></button>`).join('')}</div></div>`;
    el._list = list;
  }

  function renderEntries() {
    const items = dayItems(ui.day);
    const el = $('#entries');
    if (ND()) { renderMealCards(items, el); return; }
    el.className = 'card';
    if (!items.length) { el.innerHTML = `<h2>Записи</h2>${emptyBear('Здесь появится всё, что ты съешь за день.')}`; return; }
    const groups = MEALS.map(([k, n]) => {
      const arr = items.filter(i => i.m === k);
      if (!arr.length) return '';
      const t = totals(arr);
      return `<div class="meal-group"><div class="mg-head"><h3>${n}</h3><span class="num">${nf(t.kcal)} ккал  белок ${g1(t.p)} г</span></div>
        ${arr.map(e => `<button class="entry" data-act="entry" data-id="${e.id}"><div style="min-width:0"><div class="nm">${esc(e.n)}</div><div class="sub">${esc(displayQty(e.l) || (e.g ? e.g + ' г' : ''))}</div></div><div class="kc">${nf(e.k)}<small>${g1(e.p)} г белка</small></div></button>`).join('')}</div>`;
    }).join('');
    el.innerHTML = `<h2>Записи</h2>${groups}`;
  }

  // ---------- Дневник ----------
  function renderDiary() {
    const t = today();
    const moodDays = new Set(Object.keys(S.visionMood || {}).filter(d => {
      const mood = S.visionMood[d];
      return /^\d{4}-\d{2}-\d{2}$/.test(d) && (Number.isFinite(mood) || Number.isFinite(mood?.level));
    }));
    const days = new Set([
      ...moodDays,
      ...holidays().flatMap(h=>{
        const last=h.end&&h.end<t?h.end:t;
        return Array.from({length:Math.min(90,Math.max(0,daysBetween(h.start,last)+1))},(_,i)=>addDays(last,-i))
      }),
      ...Object.keys(S.log).filter(d => S.log[d].length),
      ...Object.keys(S.act).filter(d => S.act[d].steps || (S.act[d].w || []).length),
      ...Object.keys(waterStore()).filter(d => waterMl(d) > 0),
    ]);
    const hasDays = days.size > 0;
    days.add(t);
    const list = [...days].sort().reverse().slice(0, 90);
    const last7 = [];
    for (let i = 0; i < 7; i++) { const d = addDays(t, -i); if (!holidayOn(d) && S.log[d] && S.log[d].length) last7.push(d); }
    let avgK = 0, avgP = 0, inL = 0, withL = 0;
    last7.forEach(d => { const tt = totals(S.log[d]); avgK += tt.kcal; avgP += tt.p; const L = limitFor(d); if (L) { withL++; if (tt.kcal <= L) inL++; } });
    if (last7.length) { avgK /= last7.length; avgP /= last7.length; }
    const skipped=Array.from({length:7},(_,i)=>addDays(t,-i)).filter(holidayOn).length;
    const record = holidayOn(t)?'':`<button type="button" class="btn block" data-act="diary-entry" data-day="${t}">Записать еду</button>`;
    $('#diarySum').innerHTML = last7.length
      ? `<h2>За последние 7 дней</h2><p class="small muted">В расчёте ${last7.length} ${plural(last7.length,'день','дня','дней')} с записями о еде</p>
        <div class="kpis">
          <div class="kpi"><div class="v">${nf(avgK)}</div><div class="l">ккал в день</div></div>
          <div class="kpi"><div class="v d-protein">${g1(avgP)}<small> г</small></div><div class="l">белка в день</div></div>
          <div class="kpi"><div class="v">${withL ? inL + ' из ' + withL : '—'}</div><div class="l">${withL ? 'в лимите' : 'без лимита'}</div></div>
        </div>`
      : `<h2>За последние 7 дней</h2>${emptyBear('Здесь появится сводка, когда запишешь еду.')}${record}`;
    if(skipped)$('#diarySum').insertAdjacentHTML('beforeend','<p class="hint">Праздничных дней вне расчёта — '+skipped+'</p>');
    const dayList = $('#diaryList');
    dayList.parentElement.hidden = !hasDays;
    if (!hasDays) { dayList.innerHTML = ''; return; }
    const maxK = Math.max(1, ...list.filter(d=>!holidayOn(d)).map(d => totals(dayItems(d)).kcal));
    dayList.innerHTML = list.map(d => {
      const party=holidayOn(d), items = party?[]:dayItems(d), tt = totals(items), L = limitFor(d);
      const w = Math.min(100, tt.kcal / (L || maxK) * 100);
      const over = L && tt.kcal > L;
      const ad = actDay(d), ml = waterMl(d);
      const good = L && tt.kcal > 0 && !over && d < t;
      const day = d.slice(0,4) === t.slice(0,4) ? fmtDay(d) : fmtShort(d) + ' ' + d.slice(0,4);
      const details = [
        items.length && `${items.length} ${plural(items.length,'запись','записи','записей')}`,
        ml && `${nf(ml)} мл воды`,
        ad.steps && `${nf(ad.steps)} ${plural(ad.steps, 'шаг', 'шага', 'шагов')}`,
        ...(ad.w || []).map(w => (ACT[w.type] || ACT.other).n),
      ].filter(Boolean);
      const onlyMood = !party && moodDays.has(d) && !details.length;
      return `<button type="button" class="drow${d === t ? ' d-current' : ''}" data-act="open-day" data-view="${onlyMood ? 'act' : 'today'}" data-day="${d}">
        <span class="dhead"><span class="d">${day}</span>${items.length ?
          `<span class="v">${good ? gemC('') : ''} ${nf(tt.kcal)} <small>${L ? '/ ' + nf(L) + ' ккал' : 'ккал'}</small></span>` : ''}${hbChev('M9 5l7 7-7 7')}</span>
        ${items.length ? `<span class="bar ${over ? 'over' : 'accent'}" aria-hidden="true"><i style="width:${w}%"></i></span>
          <span class="d-nutrients"><span>Белок <b>${g1(tt.p)} г</b></span><span>Жиры <b>${g1(tt.f)} г</b></span><span>Углеводы <b>${g1(tt.c)} г</b></span></span>`
          : party?`<span class="party-tag">${partyIcon}${holidayTitle(party)}. Без подсчёта</span>`:'<span class="small muted">Питание не записано</span>'}
        ${details.length ? `<span class="d-details">${details.map(x=>`<span>${x}</span>`).join('')}</span>` : ''}
      </button>`;
    }).join('');
  }

  // ---------- Вес ----------
  function renderBody() {
    const w = weights();
    const last = w[w.length - 1];
    const first = w[0];
    const nb = $('#bodyNext');
    if (!last) {
      nb.innerHTML = `<h2>Замеры</h2><p style="margin:0">Первый замер — точка отсчёта. Взвешивайся раз в 2 недели, утром натощак, после туалета.</p>`;
    } else {
      const since = daysBetween(last.d, today());
      const left = 14 - since;
      const dueTxt = left <= 0 ? '<span class="chip-state">Пора взвеситься</span>' : `Следующий замер — через ${left} ${plural(left, 'день', 'дня', 'дней')}, ${fmtLong(addDays(last.d, 14))}`;
      let prog = '';
      if (w.length > 1) {
        const dw = last.w - first.w;
        const withWaist = S.body.filter(b => b.waist).sort((a, b) => a.d < b.d ? -1 : 1);
        const dwaist = withWaist.length > 1 ? withWaist[withWaist.length - 1].waist - withWaist[0].waist : null;
        prog = `<p class="small" style="margin:8px 0 0">С ${fmtLong(first.d)}: <b class="num" style="color:${dw <= 0 ? 'var(--protein)' : 'var(--warn)'}">${dw > 0 ? '+' : dw < 0 ? '−' : ''}${g1(Math.abs(dw))} кг</b>${dwaist != null ? `  талия <b class="num">${dwaist > 0 ? '+' : dwaist < 0 ? '−' : ''}${g1(Math.abs(dwaist))} см</b>` : ''}</p>`;
      }
      if (ND()) nb.innerHTML = bodyTrio(w, dueTxt);
      else nb.innerHTML = `<h2>Последний замер  ${fmtLong(last.d)}</h2><div><span class="baseline-big">${g1(last.w)}</span> <span class="muted">кг</span></div><p class="small" style="margin:8px 0 0">${dueTxt}</p>${prog}`;
    }
    $('#bodyChart').innerHTML = `<h2>Вес</h2>` + (w.length >= 2 ? chartSvg(w) : emptyBear('График появится после второго замера.'));
    if (!$('#bDate').value) $('#bDate').value = today();
    $('#bDate').max = today();
    const all = S.body.slice().sort((a, b) => a.d < b.d ? 1 : -1);
    if (!all.length) { $('#bodyList').innerHTML = `<h2>История</h2>${emptyBear('Замеров пока нет.')}`; return; }
    const rows = all.map((b, i) => {
      const prev = all.slice(i + 1).find(x => x.w);
      const dw = b.w && prev ? b.w - prev.w : null;
      return `<tr data-act="body-entry" data-id="${esc(b.id || '')}" data-day="${b.d}"><td><button class="measure-date" aria-label="Замер за ${fmtLong(b.d)}">${fmtShort(b.d)}</button></td><td>${b.w ? g1(b.w) : '—'}</td><td class="${dw == null ? '' : dw < 0 ? 'dn' : dw > 0 ? 'up' : ''}">${dw == null ? '' : (dw > 0 ? '+' : dw < 0 ? '−' : '') + g1(Math.abs(dw))}</td><td>${b.waist ? g1(b.waist) : '—'}</td><td>${b.hips ? g1(b.hips) : '—'}</td></tr>`;
    }).join('');
    $('#bodyList').innerHTML = `<h2>История</h2><div class="tablewrap"><table class="wtable"><thead><tr><th>Дата</th><th>Вес, кг</th><th>Δ</th><th>Талия</th><th>Бёдра</th></tr></thead><tbody>${rows}</tbody></table></div>`;
  }

  function chartSvg(w) {
    const W = 330, H = 170, pl = 43, pr = 14, pt = 18, pb = 26;
    const ys = w.map(x => x.w);
    let lo = Math.min(...ys), hi = Math.max(...ys);
    const GW = ND() && S.settings.goalWeight;
    if (GW) { lo = Math.min(lo, GW); hi = Math.max(hi, GW); }
    const padY = Math.max(0.5, (hi - lo) * 0.15);
    lo = Math.floor((lo - padY) * 2) / 2; hi = Math.ceil((hi + padY) * 2) / 2;
    const t0 = toDate(w[0].d).getTime(), t1 = toDate(w[w.length - 1].d).getTime();
    const X = d => pl + (t1 === t0 ? (W - pl - pr) / 2 : (toDate(d).getTime() - t0) / (t1 - t0) * (W - pl - pr));
    const Y = v => pt + (hi - v) / (hi - lo) * (H - pt - pb);
    const pts = w.map(x => [X(x.d), Y(x.w)]);
    const line = pts.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' ');
    const area = line + ` L${pts[pts.length - 1][0].toFixed(1)} ${H - pb} L${pts[0][0].toFixed(1)} ${H - pb} Z`;
    const range = hi - lo;
    const step = [0.5, 1, 2, 5, 10, 20, 25, 50, 100].find(x => range <= x * 5) || range / 5;
    let grid = '';
    for (let v = Math.ceil(lo / step) * step; v <= hi + 1e-9; v += step) {
      const y = Y(v);
      grid += `<line class="grid" x1="${pl}" x2="${W - pr}" y1="${y.toFixed(1)}" y2="${y.toFixed(1)}"/><text x="${pl - 6}" y="${(y + 4).toFixed(1)}" text-anchor="end">${g1(v)}</text>`;
    }
    const lastP = pts[pts.length - 1];
    const dots = pts.map((p, i) => `<circle class="pt ${i === pts.length - 1 ? 'last' : ''}" cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="${i === pts.length - 1 ? 4.5 : 3.2}"/>`).join('');
    const lx = Math.min(W - pr - 2, lastP[0]);
    return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Вес с ${fmtLong(w[0].d)} по ${fmtLong(w.at(-1).d)}, с ${g1(w[0].w)} до ${g1(w.at(-1).w)} кг">
      ${grid}${GW ? `<line class="goal" x1="${pl}" x2="${W - pr}" y1="${Y(GW).toFixed(1)}" y2="${Y(GW).toFixed(1)}"/><text class="gl" x="${pl + 4}" y="${(Y(GW) - 5).toFixed(1)}">цель ${g1(GW)}</text>` : ''}<path class="ar" d="${area}"/><path class="ln" d="${line}"/>${dots}
      <text class="vl" x="${lx.toFixed(1)}" y="${(lastP[1] - 10).toFixed(1)}" text-anchor="end">${g1(w[w.length - 1].w)}</text>
      <text x="${pl}" y="${H - 6}">${fmtShort(w[0].d)}</text><text x="${W - pr}" y="${H - 6}" text-anchor="end">${fmtShort(w[w.length - 1].d)}</text></svg>`;
  }

  // ---------- Настройки ----------
  // Отрицательные и повреждённые строки не должны превращаться в положительные цели.
  const settingsView = $('#v-more');
  function validatePreference(input) {
    if (!input || input.inputMode !== 'numeric') return true;
    const text = input.value.trim().replace(/(\d)[\u00a0\u202f ](?=\d{3}(?:[\u00a0\u202f ]|$))/g,'$1');
    const ok = /^\d*$/.test(text) && Number.isSafeInteger(Number(text)) && (input.id !== 'sStepGoal' || Number(text) <= 100000);
    if (ok) return true;
    input.setAttribute('aria-invalid','true');
    const label = input.closest('.field');
    let note = document.getElementById(input.id+'Error');
    if (!note) {
      note = document.createElement('span');
      note.className = 'pref-error';
      note.id = input.id+'Error';
      note.setAttribute('role','alert');
      label.after(note);
      input.setAttribute('aria-describedby',note.id);
    }
    note.textContent = input.id === 'sStepGoal' ? 'Введи целое число от 0 до 100 000.' : 'Введи целое число без знака минус.';
    input.focus();
    return false;
  }
  settingsView.addEventListener('input', ({target}) => {
    if (!target.matches('input[aria-invalid="true"]')) return;
    document.getElementById(target.id+'Error')?.remove();
    target.removeAttribute('aria-invalid');
    target.removeAttribute('aria-describedby');
  });
  settingsView.addEventListener('keydown', ev => {
    if (ev.key !== 'Enter' || ev.isComposing || !ev.target.matches('.setrow input')) return;
    ev.preventDefault();
    ev.target.closest('.setrow').querySelector('button').click();
  });
  settingsView.addEventListener('click', ev => {
    const button = ev.target.closest('button[data-act]');
    if (!button) return;
    const input = button.closest('.setrow')?.querySelector('input');
    if (!validatePreference(input)) { ev.preventDefault(); ev.stopPropagation(); return; }
    // Сохранение одной цели перерисовывает экран. Возвращаем остальные черновики только в поля ввода.
    const action = button.dataset.act;
    if (!/^(save-|use-|clear-|glass-|apply-baseline)/.test(action)) return;
    const skip = {'use-protein':'sProtein','use-fat':'sFat','use-carb':'sCarb','clear-limit':'sLimit','clear-water':'sWater','glass-pick':'sGlass','apply-baseline':'sLimit'}[action];
    const drafts = [...settingsView.querySelectorAll('input[type="text"][id]')]
      .filter(el => el !== input && el.id !== skip && el.value !== el.defaultValue)
      .map(el => [el.id, el.value]);
    if (drafts.length) setTimeout(() => {
      for (const [id,value] of drafts) {
        const el = document.getElementById(id);
        if (el && el.value !== value) {
          el.value = value;
          el.dispatchEvent(new Event('input',{bubbles:true}));
        }
      }
    });
  });
  function renderMore() {
    renderHolidaySettings();
    gemPrefs();winterJewels?.updateJewelSettings();
    const L = currentLimitEntry();
    const b = baseline();
    $('#setLimit').innerHTML = `<h2>Лимит калорий</h2>
      <div class="setrow"><label class="field"><span>Ккал в день</span><input id="sLimit" type="text" inputmode="numeric" value="${L ? L.k : ''}" placeholder="не задан"></label><button class="btn" data-act="save-limit">Сохранить</button></div>
      <p class="hint">После пяти дней с записями появится расчёт. «Порция» возьмёт среднее за эти дни и вычтет 10%. Применять результат или нет, решаешь ты.</p>
      ${b.count >= 5 ? `<div class="helper"><div class="res">Среднее за последние 5 дней с записями: <b class="num" style="color:var(--ink)">${nf(b.avg)}</b> ккал → лимит <b class="num">${nf(b.limit)}</b></div><button class="btn ghost" data-act="apply-baseline">Поставить ${nf(b.limit)}</button></div>`
        : `<p class="hint">Прошло дней с записями — ${b.count} из 5.</p>`}
      ${L ? `<button class="linkbtn small" data-act="clear-limit" style="margin-top:6px">Убрать лимит</button>` : ''}`;

    const P = S.settings.protein, F = S.settings.fat;
    const lastW = weights().slice(-1)[0];
    $('#setProtein').innerHTML = `<h2>БЖУ и клетчатка</h2>
      <div class="setrow"><label class="field"><span>Белок, г в день</span><input id="sProtein" type="text" inputmode="numeric" value="${P || ''}" placeholder="не задан"></label><button class="btn" data-act="save-protein">Сохранить</button></div>
      <div class="helper">
        <div class="small">Формула: 2 г белка на 1 кг сухой массы тела — это вес без жира.</div>
        <div class="fgrid">
          <label class="field"><span>Вес, кг</span><input id="hW" type="text" inputmode="decimal" value="${lastW ? String(lastW.w).replace('.', ',') : ''}" placeholder="58"></label>
          <label class="field"><span>Жир, %</span><input id="hBf" type="text" inputmode="decimal" placeholder="28"></label>
        </div>
        <div class="res" id="hRes"></div>
        <div class="tiny muted">Если процент жира неизвестен, у девушек он обычно 25–32%. Белок лучше подтягивать постепенно, не за один день.</div>
      </div>
      <div class="setrow" style="margin-top:16px"><label class="field"><span>Жиры, г в день</span><input id="sFat" type="text" inputmode="numeric" value="${F || ''}" placeholder="не задано"></label><button class="btn" data-act="save-fat">Сохранить</button></div>
      <div class="hint" id="sFatHint"></div>
      <div class="setrow" style="margin-top:16px"><label class="field"><span>Углеводы, г в день</span><input id="sCarb" type="text" inputmode="numeric" value="${S.settings.carb || ''}" placeholder="не задано"></label><button class="btn" data-act="save-carb">Сохранить</button></div>
      <div class="hint" id="sCarbHint"></div>
      <p class="hint" style="margin-top:10px">Если цель по БЖУ не задана, плитка на «Сегодня» показывает долю от калорий.</p>
      <div class="setrow" id="setFiberRow"><label class="field"><span>Клетчатка, г в день</span><input id="sFiber" type="text" inputmode="decimal" value="${fiberInput(S.settings.fiberGoal)}" placeholder="не задана"></label><button class="btn" data-act="save-fiber">Сохранить</button></div>`;
    updateProteinHelper();
    updateMacroHints();

    const WG = S.settings.water;
    $('#setWater').innerHTML = `<h2>Вода</h2>
      <div class="setrow"><label class="field"><span>Цель, мл в день</span><input id="sWater" type="text" inputmode="numeric" value="${WG || ''}" placeholder="не задана"></label><button class="btn" data-act="save-water">Сохранить</button></div>
      <p class="hint" id="sWaterHint"></p>
      ${WG ? `<button class="linkbtn small" data-act="clear-water" style="margin-top:6px">Убрать цель</button>` : ''}
      <div class="field" style="margin-top:16px"><span>Объём стакана</span>${glassChips(S.settings.glass || null, 'set')}</div>
      <div class="setrow" style="margin-top:12px"><label class="field"><span>Свой объём, мл</span><input id="sGlass" type="text" inputmode="numeric" value="${S.settings.glass && !glassList().includes(S.settings.glass) ? S.settings.glass : ''}" placeholder="180"></label><button class="btn" data-act="glass-save" data-src="set">Сохранить</button></div>
      <p class="hint">«Авто» делит цель на 4–10 стаканов примерно по 250 мл. Объём можно быстро поменять и прямо в карточке воды на «Сегодня».</p>`;
    updateWaterHint();

    const sug = stepSuggest();
    $('#setAct').innerHTML = `<h2>Активность</h2>
      <div class="setrow"><label class="field"><span>Цель по шагам в день</span><input id="sStepGoal" type="text" inputmode="numeric" value="${S.settings.stepGoal || ''}" placeholder="не задана"></label><button class="btn" data-act="save-stepgoal">Сохранить</button></div>
      <p class="hint">${sug ? `В среднем за последнюю неделю — ${nf(sug.avg)} шагов. ` : ''}Шаги удобнее прибавлять по 500 в неделю, а не сразу до 10 000.</p>
      <p class="hint">Запиши шаги вручную на экране «Активность». «Порция» не получает их из «Здоровья».</p>`;
    $('#setLook').innerHTML = lookCard();
    const sx = $('#setXmas'); if (sx) sx.innerHTML = xmasCard();
    bearRerender(true);
    const sd = $('#setDetail'); if (sd) { sd.hidden = !DZ(); sd.innerHTML = DZ() ? detailCard() : ''; }
    $('#setAi').innerHTML = aiCard();
    $('#setFoods').innerHTML = `<h2>Мои продукты</h2>
      ${S.custom.length ? `<div class="list">${S.custom.map(c => `<div class="li"><div style="min-width:0"><div style="font-weight:600;overflow-wrap:anywhere">${esc(c.name)}</div><div class="tiny muted num">${nf(c.kcal)} ккал  Б ${g1(c.p)}  Ж ${g1(c.f)}  У ${g1(c.c)} на 100 г${c.portion ? '  порция ' + c.portion + ' г' : ''}</div></div><button class="btn plain" style="min-height:36px;padding:6px 12px" data-act="edit-food" data-id="${c.id}">Изменить</button></div>`).join('')}</div>`
        : `<p class="small muted" style="margin:0 0 10px">Сюда попадают продукты, которых нет в базе, — например, твой любимый йогурт с цифрами с этикетки.</p>`}
      <button class="btn ghost block" data-act="add-food" style="margin-top:10px">Добавить продукт</button>`;

    $('#setBackup').innerHTML = `<h2>Резервная копия</h2>
      <p class="small muted" style="margin:0 0 8px">Записи хранятся только на этом телефоне. Если удалить приложение с экрана «Домой», они пропадут. Иногда сохраняй копию в «Файлы».</p>
      <p class="tiny muted" style="margin:0 0 12px">${S.settings.lastBackup ? 'Последняя копия: ' + fmtLong(S.settings.lastBackup) : 'Копию ещё не сохраняли.'}</p>
      <div class="btn-col"><button class="btn block" data-act="export">Сохранить копию</button><button class="btn plain block" data-act="import">Восстановить</button></div>`;

    $('#setDanger').innerHTML = `<h2>Удаление данных</h2>${ui.delArm === 'all'
      ? `<p class="small" style="margin:0 0 10px">Удалить все записи, замеры и настройки? Это нельзя отменить.</p><div class="row-btns"><button class="btn danger" data-act="wipe-confirm">Да, удалить всё</button><button class="btn plain" data-act="wipe-cancel">Отмена</button></div>`
      : `<button class="btn danger block" data-act="wipe">Удалить все данные</button>`}`;
    setFolds();
  }
  // Выбор разделов доступен и в текущем сеансе без localStorage.
  const SET_OPEN_KEY = 'porcia.setopen';
  let sessionFolds;
  function setOpenList() {
    if (sessionFolds) return sessionFolds;
    try {
      const v = JSON.parse(localStorage.getItem(SET_OPEN_KEY));
      if (Array.isArray(v)) return v;
    } catch (e) { /* только в этой вкладке */ }
    return [];
  }
  function setFolds() {
    settingValues();
    const open = setOpenList();
    document.querySelectorAll('#v-more > .card').forEach(c => {
      const k = c.id || 'how', h = c.querySelector(':scope > h2:first-child'); if (!h) return;
      const on = open.includes(k);
      c.classList.toggle('fold', !on);
      h.setAttribute('role', 'button'); h.tabIndex = 0; h.setAttribute('aria-expanded', on);
    });
  }
  function setToggle(c, force) {
    const k = c.id || 'how', open = setOpenList().filter(x => x !== k), on = force != null ? force : c.classList.contains('fold');
    if (on) open.push(k);
    sessionFolds = open;
    if (!on && k === 'setDanger' && ui.delArm === 'all') {
      ui.delArm = null;
      c.querySelectorAll(':scope > :not(h2)').forEach(el => el.remove());
      c.insertAdjacentHTML('beforeend', '<button class="btn danger block" data-act="wipe">Удалить все данные</button>');
    }
    if (!on && k === 'setAi' && ui.delArm === 'ai') {
      ui.delArm = null;
      const btn = c.querySelector('[data-act="ai-clear"]');
      if (btn) btn.textContent = 'Удалить';
    }
    if (on && force == null && !calm()) {
      c.classList.add('pref-open');
      setTimeout(() => c.classList.remove('pref-open'), 200);
    }
    try { localStorage.setItem(SET_OPEN_KEY, JSON.stringify(open)); } catch (e) { /* */ }
    setFolds();
  }
  function setUnfold(id) { const c = $('#' + id); if (c && c.classList.contains('fold')) setToggle(c, true); }
  document.addEventListener('click', e => { const h = e.target.closest('#v-more > .card > h2:first-child'); if (h) setToggle(h.parentElement); });
  document.addEventListener('keydown', e => { if (e.key !== 'Enter' && e.key !== ' ') return; const h = e.target.closest && e.target.closest('#v-more > .card > h2:first-child'); if (h) { e.preventDefault(); setToggle(h.parentElement); } });
  // ---------- Оформление: тема и приветствие ----------
  const THEMES = [['auto', 'Авто'], ['light', 'Светлая'], ['dark', 'Тёмная']];
  function themeGet() { try { const t = localStorage.getItem(THEME_KEY); return t === 'light' || t === 'dark' ? t : 'auto'; } catch (e) { return 'auto'; } }
  function themeSet(t) {
    const r = document.documentElement;
    try { if (t === 'auto') localStorage.removeItem(THEME_KEY); else localStorage.setItem(THEME_KEY, t); } catch (e) { /* только до перезапуска */ }
    if (t === 'auto') r.removeAttribute('data-theme'); else r.setAttribute('data-theme', t);
    document.querySelectorAll('meta[name="theme-color"]').forEach(m => {
      const sysDark = (m.getAttribute('media') || '').includes('dark');
      m.setAttribute('content', t === 'auto' ? (sysDark ? '#100E14' : '#F5F3F8') : t === 'dark' ? '#100E14' : '#F5F3F8');
    });
    statusTint();
  }
  const G = () => window.PorciaGreet;
  const greetingModes = [
    ['films','Мультики','Мишка и котик встречают тебя в разное время суток по Москве.'],
    ['classic','Классика','Знакомые заставки, в том числе сезонные.'],
    ['mix','Вперемешку','Мультики и классические заставки сменяют друг друга.']
  ];
  function lookCard() {
    const th = themeGet(), g = G(), gp = g ? g.prefs() : {};
    const on = gp.on !== false;
    return `<h2>Тема и приветствие</h2>
      <div class="field"><span>Тема («Авто» следует за системой)</span><div class="chips" role="group" aria-label="Тема">${THEMES.map(([k, n]) => `<button class="seg" data-act="theme" data-t="${k}" aria-pressed="${th === k}">${n}</button>`).join('')}</div></div>
      ${DZ() ? `<div style="margin-top:12px">${swRow('stars', 'Падающие звёзды', bearCfg().stars, 'Иногда пролетают за карточками')}${swRow('season', 'Погода по сезону', bearCfg().season, 'Сейчас ' + SEASON_IN[seasonNow()])}</div>` : `<div class="field" style="margin-top:16px"><span>Падающие звёзды иногда пролетают по экрану</span><div class="chips"><button class="seg" data-act="stars" data-on="1" aria-pressed="${bearCfg().stars}">Показывать</button><button class="seg" data-act="stars" data-on="0" aria-pressed="${!bearCfg().stars}">Выключить</button></div></div>
      <div class="field" style="margin-top:16px"><span>Погода по сезону — сейчас ${SEASON_IN[seasonNow()]}</span><div class="chips"><button class="seg" data-act="season" data-on="1" aria-pressed="${bearCfg().season}">Показывать</button><button class="seg" data-act="season" data-on="0" aria-pressed="${!bearCfg().season}">Выключить</button></div></div>`}
      <div class="field" style="margin-top:12px"><span>Попробовать погоду</span><div class="chips">${SEASONS.map(([k, n]) => `<button class="seg" data-act="season-try" data-s="${k}">${n}</button>`).join('')}</div></div>
      <p class="hint">Сезонные эффекты появляются на фоне на 20 секунд раз в 3–6 минут.</p>
      ${g ? `${DZ() ? `<div style="margin-top:6px">${swRow('greet', 'Приветствие при открытии', on, 'Заставка, если не заходила 3 часа')}</div>` : `<div class="field" style="margin-top:16px"><span>Приветствие при открытии</span><div class="chips" role="group" aria-label="Приветствие">
        <button class="seg" data-act="greet-on" data-on="1" aria-pressed="${on}">Показывать</button><button class="seg" data-act="greet-on" data-on="0" aria-pressed="${!on}">Выключить</button></div></div>`}
      <div class="setrow" style="margin-top:12px"><label class="field"><span>Имя в приветствии</span><input id="sGName" type="text" value="${esc(gp.name || '')}" placeholder="Имя" autocomplete="off" maxlength="24"></label><button class="btn" data-act="save-gname">Сохранить</button></div>
      <div class="field" style="margin-top:14px"><span>Какие заставки показывать</span>
      <div class="chips" role="group" aria-label="Какие заставки показывать" style="grid-template-columns:1fr 1fr 1.28fr">
      ${greetingModes.map(([key,label])=>`<button type="button" class="seg" data-act="greet-mode" data-mode="${key}" aria-pressed="${g.mode(gp)===key}" style="font-size:clamp(11px,3.35vw,14px)">${label}</button>`).join('')}
      </div></div>
      <p class="hint" id="greetModeHint" aria-live="polite">${greetingModes.find(([key])=>key===g.mode(gp))[2]}</p>
      <button class="btn ghost block" data-act="greet-preview" style="margin-top:12px">Посмотреть заставки по очереди</button>` : ''}`;
  }

  function updateWaterHint() {
    const el = $('#sWaterHint'); if (!el) return;
    const raw = $('#sWater').value.trim();
    const v = waterInput(raw);
    if (!raw) { el.textContent = S.settings.glass ? `От 200 до 5000 мл. Стакан — ${nf(S.settings.glass)} мл.` : 'От 200 до 5000 мл. Цель сама делится на 4–10 стаканов примерно по 250 мл: например, 2000 мл — это 8 стаканов.'; return; }
    if (!v || v < 200 || v > 5000) { el.textContent = 'Введи число от 200 до 5000 мл.'; return; }
    el.textContent = `До цели — ${waterPlanText(waterPlan(Math.round(v)))}. Отмечай воду на экране «Сегодня».`;
  }
  // Подсказки: жиры — около 30% калорий (или ~0,9 г на кг веса), углеводы — то, что остаётся от лимита после белка и жиров
  const round5 = v => Math.round(v / 5) * 5;
  function fatSuggest() {
    const L = limitFor(today()), w = (weights().slice(-1)[0] || {}).w;
    if (L) return { g: round5(L * 0.3 / 9), why: `обычно это около 30% калорий: при лимите ${nf(L)} ккал` };
    if (w) return { g: round5(w * 0.9), why: `обычно около 0,9 г на кг веса: при ${g1(w)} кг` };
    return null;
  }
  function carbSuggest() {
    const L = limitFor(today()); if (!L) return null;
    const P = S.settings.protein, F = S.settings.fat || (fatSuggest() || {}).g;
    if (!P || !F) return { need: true };
    const g = round5((L - P * 4 - F * 9) / 4);
    return g > 0 ? { g, why: `что остаётся от ${nf(L)} ккал после белка ${nf(P)} г и жиров ${nf(F)} г` } : null;
  }
  function updateMacroHints() {
    const fh = $('#sFatHint'), ch = $('#sCarbHint'); if (!fh || !ch) return;
    const fs = fatSuggest(), cs = carbSuggest();
    fh.innerHTML = fs ? `<span class="small muted">Подсказка: ≈ <b class="num">${fs.g} г</b> — ${fs.why}.</span>${S.settings.fat === fs.g ? '' : ` <button class="linkbtn small" data-act="use-fat" data-g="${fs.g}">Поставить ${fs.g} г</button>`}` : '';
    ch.innerHTML = !cs ? (limitFor(today()) ? '' : '<span class="small muted">Подсказка появится, когда задан лимит калорий.</span>')
      : cs.need ? '<span class="small muted">Задай цель по белку — и подскажу, сколько остаётся на углеводы.</span>'
      : `<span class="small muted">Подсказка: ≈ <b class="num">${cs.g} г</b> — ${cs.why}.</span>${S.settings.carb === cs.g ? '' : ` <button class="linkbtn small" data-act="use-carb" data-g="${cs.g}">Поставить ${cs.g} г</button>`}`;
  }
  function updateProteinHelper() {
    const w = num($('#hW') && $('#hW').value), bf = num($('#hBf') && $('#hBf').value);
    const el = $('#hRes'); if (!el) return;
    if (!w) { el.innerHTML = '<span class="muted small">Введи вес и примерный % жира.</span>'; return; }
    const pct = bf == null ? 28 : Math.min(60, Math.max(5, bf));
    const lean = w * (1 - pct / 100);
    const goal = Math.round(lean * 2 / 5) * 5;
    el.innerHTML = `Сухая масса ≈ <span class="num">${g1(lean)}</span> кг → цель ≈ <b class="num">${goal} г</b> белка ${bf == null ? '<span class="tiny muted">(при 28% жира)</span>' : ''}
      <div style="margin-top:8px"><button class="btn ghost" data-act="use-protein" data-g="${goal}">Поставить ${goal} г</button></div>`;
  }

  // ---------- Шторка ----------
  let sheetReturn = null;
  document.addEventListener('keydown', ev => {
    const sheet = $('#sheet');
    if ($('#backdrop').hidden || sheetClosing() || document.querySelector('dialog[open],.pg') || ev.isComposing) return;
    if (ev.key === 'Escape') { ev.preventDefault(); closeSheet(); return; }
    if (ev.key !== 'Tab') return;
    const nodes = [...sheet.querySelectorAll('button, input, select, textarea, a[href], summary, [tabindex]')]
      .filter(el => el.tabIndex >= 0 && !el.disabled && el.getClientRects().length);
    const edge = ev.shiftKey ? nodes[0] : nodes.at(-1);
    if (!nodes.length || !sheet.contains(document.activeElement) || document.activeElement === edge ||
        (ev.shiftKey && document.activeElement === sheet)) {
      ev.preventDefault();
      ((ev.shiftKey ? nodes.at(-1) : nodes[0]) || sheet).focus();
    }
  });
  let sheetClose = null;
  let sheetTimer = null;
  const sheetClosing = () => $('#backdrop').classList.contains('closing');
  function openSheet(html, onClose) {
    const bd = $('#backdrop'), sh = $('#sheet');
    clearTimeout(sheetTimer);
    const wasClosing = sheetClosing();
    if (bd.hidden || wasClosing) sheetReturn = document.activeElement;
    $('#toast').hidden = true; $('#toast')._undo = null;
    ui.delArm = null;
    bd.classList.remove('closing');
    sh.style.removeProperty('--swipe-y');
    sh.innerHTML = '<div class="grab"></div>' + html;
    bd.hidden = false;
    sh.tabIndex = -1;
    sh.setAttribute('aria-label', sh.querySelector('h2')?.innerText.trim().replace(/\s+/g,' ') || 'Порция');
    sh.scrollTop = 0;
    sh.focus({preventScroll:true});
    $('#app').inert = $('.tabbar').inert = true;
    // Шторку открыли, пока прежняя ещё уезжала: запускаем появление заново
    if (wasClosing) { sh.scrollTop = 0; bd.style.animation = sh.style.animation = 'none'; void sh.offsetWidth; bd.style.animation = sh.style.animation = ''; }
    sheetClose = onClose || null;
    document.body.style.overflow = 'hidden';
    statusTint();
  }
  function closeSheet() {
    const bd = $('#backdrop');
    if (sheetClosing()) return;
    document.body.style.overflow = '';
    $('#app').inert = $('.tabbar').inert = false;
    if (sheetReturn && sheetReturn.isConnected && !bd.contains(sheetReturn)) sheetReturn.focus({preventScroll:true});
    sheetReturn = null;
    clearTimeout(sheetTimer);
    const finish = () => {
      bd.hidden = true;
      bd.classList.remove('closing');
      $('#sheet').innerHTML = '';
      statusTint();
      if (wnWaiting) bearWhenFree(() => whatsNew(false),300);
    };
    if (bd.hidden || calm()) finish();
    else { bd.classList.add('closing'); statusTint(); sheetTimer = setTimeout(finish, 210); }
    const f = sheetClose; sheetClose = null; if (f) f();
  }

  function howtoSheet(first) {
    if (first) {
      openSheet(`<div class="intro-prefs">
        <div class="hero">${bearSvg()}<h2>Привет!<br>Это «Порция»</h2></div>
        <ol class="howto">
          <li><span><b>Напиши, что съела.</b> Например, «яблоко 150 г».</span></li>
          <li><span><b>Проверь порцию.</b> Если нужно, поправь вес и добавь запись.</span></li>
          <li><span><b>Загляни в дневник.</b> После пяти дней с записями можно рассчитать лимит калорий.</span></li>
        </ol>
        <div class="stack">
          <button class="btn block" data-act="onb-start">Записать еду</button>
          <button class="btn plain block" data-act="onb-limit">У меня уже есть лимит</button>
        </div></div>`, () => { S.settings.onboarded = true; save(); });
      return;
    }
    openSheet(`<div class="hero">${bearSvg()}<h2>Как это работает</h2></div>
      <ol class="howto">
        <li><span><b>Сегодня.</b> Напиши «яблоко 150 г», проверь порцию и добавь запись. Здесь же можно отмечать воду.</span></li>
        <li><span><b>Дневник.</b> Открой нужный день, чтобы посмотреть записи или поправить их.</span></li>
        <li><span><b>Активность.</b> Здесь можно записать шаги, тренировки, вес и замеры. За тренировки мишка дарит стразики.</span></li>
        <li><span><b>Привычки.</b> Выбери дни и отмечай, что удалось сделать. У каждой привычки есть своя статистика.</span></li>
        <li><span><b>Настройки.</b> Задай цели по питанию, воде и шагам. Для расчёта лимита нужно пять прошедших дней с записями. За основу берётся среднее минус 10%. Применить или изменить лимит можно вручную.</span></li>
      </ol>
      <div class="stack">
        <button class="btn block" data-act="sheet-close">Понятно</button>
        <p class="tiny muted" style="margin:0">Чтобы открывать «Порцию» как приложение, в Safari нажми «Поделиться» и выбери «На экран Домой».</p>
      </div>`);
  }

  function entrySheet(id) {
    ui.delArm = null;
    const e = dayItems(ui.day).find(x => x.id === id); if (!e) return;
    const food = itemFood(e);
    const favKey = (e.fid || 'n:' + e.n) + '|' + e.g;
    const isFav = S.favs.some(f => f.key === favKey);
    const step = food && food.units && food.units.pc && !food.drink ? food.units.pc : 10;
    openSheet(`<h2>${esc(e.n)}</h2>
      <p class="muted small" style="margin:0" id="esInfo"></p>
      <div class="stack">
        ${food ? `<div class="field"><span>${food.drink ? 'Объём, мл' : 'Вес, г'}</span><div style="display:flex;gap:8px;align-items:center">
            <button class="btn plain" style="min-width:52px" data-act="es-step" data-d="${-step}" aria-label="Меньше">−</button>
            <input id="esG" aria-label="Размер порции" type="text" inputmode="numeric" value="${e.g}" style="text-align:center;font-size:20px">
            <button class="btn plain" style="min-width:52px" data-act="es-step" data-d="${step}" aria-label="Больше">+</button></div></div>`
        : `<label class="field"><span>Калории</span><input id="esK" type="text" inputmode="numeric" value="${e.k}"></label>`}
        <label class="field"><span>Клетчатка, г на порцию</span><input id="esFiber" type="text" inputmode="decimal" value="${e.fiberManual ? fiberInput(e.fiber) : ''}" placeholder="не указана"></label>
        <div class="meals" role="group" aria-label="Приём пищи">${MEALS.map(([k, n]) => `<button class="seg" data-act="es-meal" data-m="${k}" aria-pressed="${e.m === k}">${n}</button>`).join('')}</div>
        <button class="btn block" data-act="es-save" data-id="${e.id}">Сохранить</button>
        <button class="btn ghost block" data-act="es-fav" data-id="${e.id}">${isFav ? 'Убрать из частого' : 'Закрепить в «Часто ешь»'}</button>
        <button class="btn danger block" data-act="es-del" data-id="${e.id}" id="esDel">Удалить</button>
      </div>`);
    $('#sheet').dataset.meal = e.m;
    updateEntrySheetInfo(e, food);
  }
  function entryFiberEstimate(e, grams, computed) {
    if (e.fiberManual && e.g === grams) {
      const source = itemFood(e);
      return source ? C.nutrientsFor(source,grams).fiber ?? null : null;
    }
    if (e.g === grams && !e.fiberManual && e.fiber != null) return e.fiber;
    if (computed == null && e.fid && !e.ph) {
      const base = foodOf(e.fid);
      if (base && !base.custom) return C.nutrientsFor(base,grams).fiber;
    }
    return computed ?? null;
  }
  function updateEntrySheetInfo(e, food) {
    const info = $('#esInfo'); if (!info) return;
    if (food) {
      const g = Math.max(1, Math.round(num($('#esG').value) || 0));
      const n = g === e.g ? { ...e, kcal:e.k } : C.nutrientsFor(food, g);
      info.innerHTML = `<span class="num">${nf(n.kcal)}</span> ккал  <span style="color:var(--protein)">белок ${g1(n.p)} г</span>  жиры ${g1(n.f)} г  углеводы ${g1(n.c)} г`;
      $('#esFiber').placeholder = fiberInput(entryFiberEstimate(e, g, n.fiber)) || 'не указана';
    } else {
      info.textContent = 'Записано вручную';
      if (!e.fiberManual) $('#esFiber').placeholder = fiberInput(e.fiber) || 'не указана';
    }
  }

  function foodSheet(prefillName, id) {
    const cf = id ? S.custom.find(c => c.id === id) : null;
    openSheet(`<h2>${cf ? 'Изменить продукт' : 'Новый продукт'}</h2>
      <p class="muted small" style="margin:0">Цифры проще всего взять с этикетки. Потом этот продукт будет находиться по названию.</p>
      <form class="stack" id="foodForm" autocomplete="off">
        <label class="field"><span>Название</span><input id="ffName" type="text" value="${esc(cf ? cf.name : prefillName || '')}" placeholder="Йогурт Греческий 2%"></label>
        <div class="meals" role="group" aria-label="На что указаны цифры">
          <button type="button" class="seg" data-act="ff-mode" data-m="100" aria-pressed="true">На 100 г</button>
          <button type="button" class="seg" data-act="ff-mode" data-m="portion" aria-pressed="false">На порцию</button>
        </div>
        <div class="fgrid">
          <label class="field"><span>Ккал</span><input id="ffK" type="text" inputmode="decimal" value="${cf ? cf.kcal : ''}"></label>
          <label class="field"><span>Белки, г</span><input id="ffP" type="text" inputmode="decimal" value="${cf ? cf.p : ''}"></label>
          <label class="field"><span>Жиры, г</span><input id="ffF" type="text" inputmode="decimal" value="${cf ? cf.f : ''}"></label>
          <label class="field"><span>Углеводы, г</span><input id="ffC" type="text" inputmode="decimal" value="${cf ? cf.c : ''}"></label>
        </div>
        <label class="field"><span>Клетчатка, г</span><input id="ffFiber" type="text" inputmode="decimal" value="${fiberInput(cf?.fiber)}" placeholder="не указана"></label>
        <label class="field"><span>Вес порции, г <span class="tiny">(сколько записывать, если не указано)</span></span><input id="ffPortion" type="text" inputmode="numeric" value="${cf ? cf.portion || '' : ''}" placeholder="100"></label>
        <label class="field"><span>Вес 1 штуки, г <span class="tiny">(если считается штуками)</span></span><input id="ffUnit" type="text" inputmode="numeric" value="${cf && cf.unit ? cf.unit : ''}" placeholder="—"></label>
        <p class="tiny muted" id="ffNote" style="margin:0"></p>
        <button class="btn block" type="submit">Сохранить продукт</button>
        ${cf ? `<button class="btn danger block" type="button" data-act="ff-del" data-id="${cf.id}" id="ffDel">Удалить продукт</button>` : ''}
      </form>`);
    $('#sheet').dataset.ffMode = '100';
    $('#sheet').dataset.ffId = cf ? cf.id : '';
    $('#sheet').dataset.ffPrefill = cf ? '' : (prefillName || '');
  }

  function bodyEntrySheet(id,day) {
    const b = S.body.find(x => id ? x.id === id : x.d === day); if (!b) return;
    const parts = [['Вес', b.w, 'кг'], ['Талия', b.waist, 'см'], ['Бёдра', b.hips, 'см'], ['Грудь', b.chest, 'см'], ['Живот', b.belly, 'см']].filter(p => p[1]);
    openSheet(`<h2>Замер ${fmtLong(b.d)}</h2>
      <div class="list" style="margin-top:8px">${parts.map(p => `<div class="li"><span>${p[0]}</span><b class="num">${g1(p[1])} ${p[2]}</b></div>`).join('')}</div>
      <div class="stack"><button class="btn danger block" data-act="body-del" data-id="${esc(b.id || '')}" data-day="${b.d}" id="bdDel">Удалить замер</button><button class="btn plain block" data-act="sheet-close">Закрыть</button></div>`);
  }


  // ---------- Активность ----------
  const ACT_TYPES = [
    ['strength', 'Силовая', 5], ['volley', 'Волейбол', 4], ['walk', 'Прогулка', 3.5], ['run', 'Бег', 9], ['cardio', 'Кардио', 7],
    ['bike', 'Велосипед', 7], ['yoga', 'Йога', 2.5], ['dance', 'Танцы', 5.5], ['swim', 'Плавание', 6], ['other', 'Другое', 4],
  ];
  const ACT = {}; ACT_TYPES.forEach(([k, n, met]) => ACT[k] = { n, met });
  const INTS = [['l', 'Лёгкая'], ['m', 'Средняя'], ['h', 'Тяжёлая']];
  const INT_NAME = { l: 'лёгкая', m: 'средняя', h: 'тяжёлая' };
  const INT_K = { l: 0.8, m: 1, h: 1.25 };
  const ACT_IC = {
    strength: '<path d="M6.5 7.5v9M3.5 9.5v5M17.5 7.5v9M20.5 9.5v5M6.5 12h11"/>',
    volley: '<circle cx="12" cy="12" r="8.5"/><path d="M12 3.5c-2.2 3.2-2.2 6.3 0 8.5 2.2 2.2 5.6 2.6 8.3 1.3M4.1 9.4c3.3-1.1 6.2-.2 7.9 2.6M6.6 18.6c-.2-3.3 1.6-5.6 5.4-6.6"/>',
    walk: '<path d="M8.2 4.5c1.4 0 2.2 1.5 1.9 3.3-.3 1.8-1.2 2.9-2.3 2.9S5.7 9.4 6 7.6c.2-1.8.9-3.1 2.2-3.1zM6.3 13.4l3.8.6-.4 2.5c-.2 1.2-1.1 1.9-2.2 1.7s-1.7-1.1-1.5-2.3zM15.9 8.5c1.3 0 2 1.3 1.8 3s-1 2.7-2.1 2.7-1.8-1.2-1.6-2.8.7-2.9 1.9-2.9zM13.9 17.3l3.8-.6.4 2.3c.2 1.2-.6 2.1-1.6 2.3s-2-.5-2.2-1.6z"/>',
    run: '<circle cx="14.5" cy="4.6" r="1.9"/><path d="M7.5 20.5l3.2-5 3 2.2v3.8M9 10.6l3.6-2.1 2.6 3 3.3 1M12.6 8.5l-2 6.2M5.5 11.5l3.5-.9"/>',
    cardio: '<path d="M12 20s-7.5-4.6-7.5-10.2A4.2 4.2 0 0 1 12 7.2a4.2 4.2 0 0 1 7.5 2.6C19.5 15.4 12 20 12 20z"/><path d="M7.5 12.5h2.3l1.2-2.2 2 4 1.2-1.8h2.3"/>',
    bike: '<circle cx="6" cy="16" r="3.5"/><circle cx="18" cy="16" r="3.5"/><path d="M6 16l4-7.5h5.5L18 16M10 8.5l3.5 7.5M13.5 6h2.5"/>',
    yoga: '<path d="M12 18.5c-4.2 0-7.2-2-8.2-5.2 3.2 0 5.6 1.3 8.2 5.2zm0 0c4.2 0 7.2-2 8.2-5.2-3.2 0-5.6 1.3-8.2 5.2zm0 0c-2.2-3.2-2.2-7.4 0-11.5 2.2 4.1 2.2 8.3 0 11.5z"/>',
    dance: '<path d="M9 18V6.5l10-2.2v11.5"/><circle cx="6.8" cy="18" r="2.2"/><circle cx="16.8" cy="15.8" r="2.2"/>',
    swim: '<path d="M3 15.5c2-1.5 4-1.5 6 0s4 1.5 6 0 4-1.5 6 0M3 19.5c2-1.5 4-1.5 6 0s4 1.5 6 0 4-1.5 6 0"/><circle cx="16" cy="7" r="2"/><path d="M6 12l4-3.2 3.2 2.2"/>',
    other: '<path d="M12 3.5l2 5.5 5.5 2-5.5 2-2 5.5-2-5.5-5.5-2 5.5-2z"/>',
  };
  const actIcon = k => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ACT_IC[k] || ACT_IC.other}</svg>`;
  
  // Разноцветные стразики: у каждой тренировки свой цвет, он не меняется
  // С версии 1.15 расцветок 14 (добавились персик, барвинок, аква, опал, сахарная вата, шампань, орхидея, коралл).
  // Тренировки, записанные раньше, остаются со своими старыми цветами: для них — прежние 6.
  const GEM_OLD = ['', '-lilac', '-blue', '-mint', '-gold', '-ruby'];
  const GEM_COLORS = [...GEM_OLD, '-peach', '-peri', '-aqua', '-opal', '-candy', '-champ', '-orchid', '-coral'];
  function gemBase(id) {
    const s = String(id || ''); let h = 0; for (const ch of s) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
    const born = parseInt(s.slice(0, 8), 36), from = S.settings.gemV2;
    const pal = from && born >= from ? GEM_COLORS : GEM_OLD;
    return { pal, i: h % pal.length };
  }
  // Цвет выбирается по тренировке, но не повторяет два предыдущих стразика (по порядку тренировок):
  // иначе случайно выпадало три золотых подряд. Цвет уже записанной тренировки не меняется,
  // пока не добавить или не удалить тренировку раньше неё.
  let gemMap = {}, gemSig = null;
  function gemColors() {
    const all = [];
    for (const d of Object.keys(S.act || {})) for (const w of ((S.act[d] && S.act[d].w) || [])) all.push([d, +w.t || 0, w.id]);
    all.sort((x, y) => x[0] < y[0] ? -1 : x[0] > y[0] ? 1 : x[1] - y[1]);
    const sig = all.map(x => x[2]).join(',');
    if (sig === gemSig) return gemMap;
    const m = {}; let p1 = null, p2 = null;
    for (const [, , id] of all) {
      const { pal } = gemBase(id); let { i } = gemBase(id); let c = pal[i];
      for (let k = 0; k < pal.length && (c === p1 || c === p2); k++) { i = (i + 1) % pal.length; c = pal[i]; }
      m[id] = c; p2 = p1; p1 = c;
    }
    gemSig = sig; gemMap = m;
    return m;
  }
  function gemColor(id) {
    const m = gemColors();
    if (Object.prototype.hasOwnProperty.call(m, id)) return m[id];
    const { pal, i } = gemBase(id); return pal[i];
  }
  const gemOf = (id, style) => `<svg class="gem" viewBox="0 0 24 24" aria-hidden="true"${style ? ` style="${style}"` : ''}><use href="#${jewelId(gemColor(id))}"/></svg>`;
  const bearSvg = () => '<svg class="bear" viewBox="0 0 120 120" aria-hidden="true"><use href="#bear"/></svg>';
  const emptyBear = txt => `<div class="empty">${bearSvg()}<div>${txt}</div></div>`;
  const EX_NAMES = ['Приседания', 'Приседания со штангой', 'Гоблет-приседания', 'Жим ногами', 'Выпады', 'Болгарские выпады', 'Ягодичный мост', 'Ягодичный мост со штангой',
    'Румынская тяга', 'Становая тяга', 'Отведение ноги в кроссовере', 'Отведение бедра в тренажёре', 'Сведение бедра в тренажёре', 'Разгибание ног', 'Сгибание ног',
    'Гиперэкстензия', 'Тяга верхнего блока', 'Тяга горизонтального блока', 'Тяга гантели в наклоне', 'Подтягивания в гравитроне', 'Жим гантелей лёжа', 'Жим гантелей сидя',
    'Разведения гантелей в стороны', 'Сгибания на бицепс', 'Разгибания на трицепс', 'Отжимания', 'Планка', 'Скручивания', 'Подъём ног в висе', 'Подъём на носки'];

  const actDay = d => S.act[d] || { steps: null, w: [] };
  function actDayMut(d) { if (!S.act[d]) S.act[d] = { steps: null, w: [] }; if (!S.act[d].w) S.act[d].w = []; return S.act[d]; }
  function weightOn(d) { const w = weights(); let v = null; for (const x of w) if (x.d <= d) v = x.w; return v || (w.length ? w[w.length - 1].w : null); }
  function wkKcal(w, d) { const kg = weightOn(d); const min = num(w.min); if (!kg || !min) return null; const a = ACT[w.type] || ACT.other; return Math.round(a.met * (INT_K[w.int] || 1) * kg * min / 60); }
  function fmtMin(m) { if (!m) return ''; const h = Math.floor(m / 60), r = m % 60; return h ? h + ' ч' + (r ? ' ' + r + ' мин' : '') : r + ' мин'; }
  const stepsK = n => n >= 1000 ? (Math.round(n / 100) / 10).toLocaleString('ru-RU') + 'к' : String(n);
  function weekStart(d) { return addDays(d, -((toDate(d).getDay() + 6) % 7)); }
  function stepSuggest() {
    const t = today(); const arr = [];
    for (let i = 1; i <= 7; i++) { const a = S.act[addDays(t, -i)]; if (a && a.steps) arr.push(a.steps); }
    if (arr.length < 3) return null;
    const avg = arr.reduce((s, x) => s + x, 0) / arr.length;
    return { avg: Math.round(avg), goal: Math.round((avg + 500) / 100) * 100, n: arr.length };
  }
  function wkSummary(w, d) {
    const n = (w.ex || []).length; const k = wkKcal(w, d);
    return [fmtMin(w.min), w.int ? INT_NAME[w.int] : '', n ? n + ' ' + plural(n, 'упражнение', 'упражнения', 'упражнений') : '', k ? '≈ ' + k + ' ккал' : ''].filter(Boolean).join('  ') || 'Тренировка отмечена';
  }
  const setsTxt = sets => sets.map(s => (s.w != null && s.w !== '' ? g1(+s.w) + ' кг' : '') + ((s.w != null && s.w !== '') && s.r ? ' × ' : '') + (s.r ? s.r + (s.w != null && s.w !== '' ? '' : ' раз') : '')).filter(Boolean).join(', ');
  function lastSets(name, beforeDay, exceptId) {
    const key = String(name || '').trim().toLowerCase(); if (!key) return null;
    const days = Object.keys(S.act).filter(d => d <= beforeDay).sort().reverse();
    for (const d of days) for (const w of (S.act[d].w || []).slice().reverse()) {
      if (w.id === exceptId) continue;
      const e = (w.ex || []).find(x => x.n.trim().toLowerCase() === key);
      if (e && e.sets && e.sets.length) return { d, sets: e.sets };
    }
    return null;
  }
  function allExNames() { const set = new Set(EX_NAMES); Object.values(S.act).forEach(a => (a.w || []).forEach(w => (w.ex || []).forEach(e => set.add(e.n)))); return [...set]; }
  function wcard(w, d, withDate) {
    return `<button class="wcard" data-act="wk-open" data-acttype="${esc(w.type || 'other')}" data-day="${d}" data-id="${w.id}"><span class="wic">${actIcon(w.type)}</span><span style="min-width:0"><span class="nm">${esc((ACT[w.type] || ACT.other).n)}${withDate ? ` <span class="v-wdate">${fmtDay(d)}</span>` : ''}</span><span class="sub">${esc(wkSummary(w, d))}</span></span></button>`;
  }


  const SCALE_IC = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="3.5" y="4" width="17" height="16" rx="4"/><path d="M8.5 10a3.5 3.5 0 0 1 7 0"/><path d="M12 10l1.5-2"/></svg>';
  function renderActBody() {
    const w = weights(), last = w[w.length - 1];
    let sub;
    if (!last) sub = 'Сделай первый замер — от него считается прогресс';
    else {
      const left = 14 - daysBetween(last.d, today());
      sub = left <= 0 ? `<span class="due">Пора взвеситься</span>  последний ${g1(last.w)} кг`
        : `${g1(last.w)} кг, ${fmtLong(last.d)}  следующий через ${left} ${plural(left, 'день', 'дня', 'дней')}`;
    }
    $('#actBody').innerHTML = `<button class="actmini" data-act="goto-body"><span class="wic">${SCALE_IC}</span><span><b class="ttl">Вес и замеры</b><span class="sub">${sub}</span></span>${'<svg class="chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 5l7 7-7 7"/></svg>'}</button>`;
  }

  function renderAct() {
    renderGems();
    renderActBody();
    const t = today();
    $('#actTitle').innerHTML = 'Активность<small>' + esc(fmtDay(ui.day)) + '</small>';
    $('#actNext').disabled = ui.day >= t;
    const ws0 = weekStart(ui.day);
    const WD = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'];
    let nW = 0, mins = 0, stepSum = 0, stepN = 0;
    const cells = [0, 1, 2, 3, 4, 5, 6].map(i => {
      const d = addDays(ws0, i); const a = actDay(d); const n = (a.w || []).length;
      nW += n; mins += (a.w || []).reduce((s, w) => s + (num(w.min) || 0), 0);
      if (a.steps) { stepSum += a.steps; stepN++; }
      return `<button class="wday ${d === ui.day ? 'sel' : ''}" style="--steps:${Math.min(100,S.settings.stepGoal?(a.steps||0)*100/S.settings.stepGoal:0)}%" data-act="act-day" data-day="${d}" ${d > t ? 'disabled' : ''} aria-pressed="${d === ui.day}" aria-label="${d === t ? "Сегодня, " : ""}${fmtLong(d)}${a.steps ? ', ' + nf(a.steps) + ' ' + plural(a.steps,'шаг','шага','шагов') : ''}${n ? ', ' + n + ' ' + plural(n,'тренировка','тренировки','тренировок') : ''}"><span class="wd">${WD[i]}</span><span class="wg">${n ? gemOf(a.w[a.w.length - 1].id) + (n > 1 ? `<b class="gx">${n}</b>` : '') : '<i></i>'}</span><span class="ws num">${a.steps ? stepsK(a.steps) : ''}</span></button>`;
    }).join('');
    const isThis = ws0 === weekStart(t);
    $('#actWeek').innerHTML = `<div class="act-heading"><h2>${isThis ? 'Шаги за неделю' : 'Неделя с ' + fmtLong(ws0)}</h2>
      <span class="act-period">${isThis ? fmtShort(ws0)+' — '+fmtShort(addDays(ws0,6)) : ''}</span></div>
      <div class="week">${cells}</div>
      <div class="week-stats">
        <div><b>${stepN ? nf(stepSum/stepN) : '—'}</b><span>${stepN ? 'Шагов в среднем' : 'Пока нет шагов'}</span></div>
        <div><b>${nW}${mins ? ` <small class="v-wmins">${fmtMin(mins)}</small>` : ''}</b><span>Тренировки</span></div>
      </div>`;

    const a = actDay(ui.day); const G = S.settings.stepGoal; const st = a.steps || 0;
    const sug = stepSuggest();
    let goalBlock = '';
    if (!G && sug) goalBlock = `<div class="helper"><div class="small">В среднем за неделю — <b class="num">${nf(sug.avg)}</b> шагов. Удобно прибавлять по 500 в неделю.</div><button class="btn ghost" data-act="step-goal-apply" data-g="${sug.goal}">Цель: ${nf(sug.goal)} шагов</button></div>`;
    else if (G && sug && sug.avg >= G && ui.day === t) goalBlock = `<div class="helper"><div class="small">Ты стабильно проходишь цель — в среднем <b class="num">${nf(sug.avg)}</b>. Можно прибавить 500.</div><button class="btn ghost" data-act="step-goal-apply" data-g="${G + 500}">Новая цель: ${nf(G + 500)}</button></div>`;
    const previousBar = $('#actSteps .bar i');
    const before = previousBar?.style.width;
    const percent = G ? Math.min(100, st / G * 100) : 0;
    $('#actSteps').innerHTML = `<div class="act-heading"><h2>${ui.day === t ? 'Шаги сегодня' : 'Шаги за ' + fmtLong(ui.day)}</h2>
      ${G ? `<span class="act-percent">${st >= G ? 'Цель выполнена ' + gemC('') : Math.floor(percent) + '%'}</span>` : ''}</div>
      <div class="step-value"><span class="baseline-big">${a.steps ? nf(a.steps) : '—'}</span>${G ? ` <span class="muted">из ${nf(G)}</span>` : ''}</div>
      ${G ? `<div class="bar accent" aria-hidden="true"><i style="width:${percent}%"></i></div>` : ''}
      <div class="setrow field"><input id="stepsIn" type="text" inputmode="numeric" enterkeyhint="done" aria-label="Шагов за ${ui.day === t ? 'сегодня' : fmtLong(ui.day)}" value="${a.steps || ''}" placeholder="Шаги"><button class="btn" data-act="steps-save">Сохранить</button></div>
      ${a.steps ? '' : '<p class="hint">Впиши число шагов из «Здоровья» или с часов.</p>'}
      ${goalBlock}`;
    const progress = $('#actSteps .bar i');
    if (progress && before && before !== progress.style.width && !calm() && progress.animate) {
      progress.animate([{width:before},{width:progress.style.width}], {duration:350,easing:'cubic-bezier(.2,.8,.25,1)'});
    }
    $('#stepsIn').onkeydown = event => {
      if (event.key === 'Enter' && !event.isComposing) { event.preventDefault(); actions['steps-save'](); }
    };

    $('#actAdd').innerHTML = `<h2>Добавить тренировку</h2><div class="types">${ACT_TYPES.map(([k, n]) => `<button class="tchip" data-act="wk-new" data-type="${k}">${actIcon(k)}<span>${n}</span></button>`).join('')}</div>
      <p class="hint">Выбери занятие, чтобы получить стразик. Длительность и подходы можно пропустить.</p>`;

    const list = a.w || [];
    $('#actList').innerHTML = `<h2>Тренировки  ${ui.day === t ? 'сегодня' : fmtLong(ui.day)}</h2>` +
      (list.length ? `<div class="wlist">${list.map(w => wcard(w, ui.day)).join('')}</div>` : emptyBear('В этот день тренировок нет. Прогулка тоже считается!'));

    const recent = [];
    Object.keys(S.act).filter(d => d !== ui.day).sort().reverse().forEach(d => (S.act[d].w || []).slice().reverse().forEach(w => recent.push([d, w])));
    $('#actRecent').hidden = !recent.length;
    $('#actRecent').innerHTML = recent.length ? `<h2>Недавние</h2><div class="wlist">${recent.slice(0, 8).map(([d, w]) => wcard(w, d, true)).join('')}</div>` : '';
  }

  // Редактор тренировки
  let wk = null;
  function workoutCostHint(k) {
    if (k) return `Примерный расход — ${k} ккал. Лимит еды не меняется.`;
    return 'Для расчёта расхода укажи длительность и запиши вес в разделе «Вес и замеры».';
  }
  function wkSheet(focusSel) {
    const sheet = $('#sheet');
    const scroll = $('#wkNote') ? sheet.scrollTop : 0;
    const active = sheet.contains(document.activeElement) ? document.activeElement : null;
    const oldIndex = active ? [...sheet.querySelectorAll('button')].indexOf(active) : -1;
    const isStr = wk.type === 'strength';
    const k = wkKcal(wk, wk.d);
    const mins = [20, 30, 45, 60, 90];
    const exHtml = isStr ? `<div class="exs"><div class="exh"><b>Упражнения</b><span class="tiny muted">по желанию</span></div>
      ${wk.ex.map((e, i) => {
        const L = lastSets(e.n, wk.d, wk.id);
        return `<div class="ex">
          <div class="exrow"><input class="exname" aria-label="Упражнение ${i + 1}" list="exList" data-ex="${i}" value="${esc(e.n)}" placeholder="Например, приседания" autocapitalize="sentences"><button class="xbtn" data-act="wk-ex-del" data-ex="${i}" aria-label="Убрать упражнение">${IC.x}</button></div>
          <div class="lasthint" data-hint="${i}" data-key="${esc(String(e.n || '').trim().toLowerCase())}">${L ? `В прошлый раз, ${fmtLong(L.d)}: ${esc(setsTxt(L.sets))} <button class="linkbtn" data-act="wk-ex-copy" data-ex="${i}">Повторить</button>` : ''}</div>
          ${e.sets.map((s, j) => `<div class="set"><span class="sn">${j + 1}</span><input class="sw" data-ex="${i}" data-set="${j}" inputmode="decimal" value="${esc(s.w)}" placeholder="кг" aria-label="Вес, подход ${j + 1}"><span class="x">×</span><input class="sr" data-ex="${i}" data-set="${j}" inputmode="numeric" value="${esc(s.r)}" placeholder="раз" aria-label="Повторы, подход ${j + 1}"><button class="xbtn" data-act="wk-set-del" data-ex="${i}" data-set="${j}" aria-label="Убрать подход">${IC.x}</button></div>`).join('')}
          <div><button class="linkbtn small" data-act="wk-set-add" data-ex="${i}">+ подход</button></div></div>`;
      }).join('')}
      <button class="btn ghost block" data-act="wk-ex-add">+ упражнение</button>
      <datalist id="exList">${allExNames().map(n => `<option value="${esc(n)}">`).join('')}</datalist></div>` : '';
    openSheet(`<h2>${wk.id ? 'Изменить тренировку' : 'Новая тренировка'}</h2><p class="muted small" style="margin:0">${fmtDay(wk.d)}</p>
      <div class="stack">
        <div class="types sm" role="group" aria-label="Вид">${ACT_TYPES.map(([kk, n]) => `<button class="tchip" data-act="wk-type" data-type="${kk}" aria-pressed="${wk.type === kk}">${actIcon(kk)}<span>${n}</span></button>`).join('')}</div>
        <div class="field"><span>Длительность</span><div class="chips">${mins.map(m => `<button class="seg" data-act="wk-min" data-m="${m}" aria-pressed="${+wk.min === m}">${m} мин</button>`).join('')}<input id="wkMin" type="text" inputmode="numeric" value="${wk.min && !mins.includes(+wk.min) ? esc(wk.min) : ''}" placeholder="другое" aria-label="Минуты"></div></div>
        <div class="field"><span>Интенсивность</span><div class="chips">${INTS.map(([kk, n]) => `<button class="seg" data-act="wk-int" data-i="${kk}" aria-pressed="${wk.int === kk}">${n}</button>`).join('')}</div></div>
        ${exHtml}
        <label class="field"><span>Заметка</span><textarea id="wkNote" rows="2" style="min-height:56px" placeholder="Например: с тренером, ноги + ягодицы">${esc(wk.note)}</textarea></label>
        <p class="tiny muted" id="wkKcal" style="margin:0">${workoutCostHint(k)}</p>
        <button class="btn block" data-act="wk-save">${wk.id ? 'Сохранить' : 'Записать тренировку'}</button>
        <button class="btn plain block" data-act="sheet-close">Отмена</button>
      </div>`, () => { wk = null; });
    $('#sheet').scrollTop = scroll;
    if (focusSel) sheet.querySelector(focusSel)?.focus();
    else if (oldIndex >= 0) {
      const replacement = sheet.querySelectorAll('button')[oldIndex];
      if (replacement && replacement.dataset.act === active.dataset.act) replacement.focus({preventScroll:true});
    }
  }
  function wkFromRecord(w, d) {
    return { id: w.id, d, type: w.type, min: w.min ? String(w.min) : '', int: w.int || 'm', note: w.note || '',
      ex: (w.ex || []).map(e => ({ n: e.n, sets: (e.sets.length ? e.sets : [{}]).map(s => ({ w: s.w != null ? String(s.w).replace('.', ',') : '', r: s.r != null ? String(s.r) : '' })) })) };
  }
  function wkDetail(d, id) {
    const w = actDay(d).w.find(x => x.id === id); if (!w) return;
    openSheet(`<div class="hero"><span class="wic" style="width:52px;height:52px;border-radius:16px">${actIcon(w.type)}</span><div><h2>${esc((ACT[w.type] || ACT.other).n)}</h2><div class="muted small">${fmtDay(d)}</div></div></div>
      <p class="small" style="margin:8px 0 0">${esc(wkSummary(w, d))}</p>
      ${w.ex && w.ex.length ? `<div class="list" style="margin-top:10px">${w.ex.map(e => `<div class="exview"><b>${esc(e.n)}</b><span class="small muted">${esc(setsTxt(e.sets)) || 'без подходов'}</span></div>`).join('')}</div>` : ''}
      ${w.note ? `<p class="small" style="margin:10px 0 0">${esc(w.note)}</p>` : ''}
      <div class="stack">
        <button class="btn block" data-act="wk-edit" data-day="${d}" data-id="${w.id}">Изменить</button>
        ${d !== today() ? `<button class="btn ghost block" data-act="wk-repeat" data-day="${d}" data-id="${w.id}">Повторить сегодня</button>` : ''}
        <button class="btn danger block" data-act="wk-del" data-day="${d}" data-id="${w.id}">Удалить</button>
      </div>`);
  }


  // Фото. В публичной сборке есть только адрес, код устройства не входит в бэкап.
  const AI_STORE = 'porcia.ai';
  const AI_URL='https://porcia-vision-ai.maxoctave7.workers.dev/photo';
  const LEGACY_URL='https://porcia-photo-test.maxoctave7.workers.dev/photo';
  let OPENAI_ENABLED=false, catalogsReady=false;
  async function probeAI(){
    const ctl=new AbortController(), timer=setTimeout(()=>ctl.abort(),3500);
    try{
      const r=await fetch(AI_URL,{redirect:'error',credentials:'omit',cache:'no-store',signal:ctl.signal,referrerPolicy:'no-referrer'});
      if(r.ok){
       const info=await r.json();
       OPENAI_ENABLED=info.ready==='porcia-vision-ai';
       catalogsReady=info.catalogs===true;
      }
    }catch{}finally{clearTimeout(timer)}
  }
  const aiReady=probeAI();
  async function catalogSearch(value,isCode,signal){
    await aiReady;
    if(!catalogsReady||!photoKey()||signal.aborted)return [];
    const ctrl=new AbortController(), timer=setTimeout(()=>ctrl.abort(),6500);
    const stop=()=>ctrl.abort();
    signal.addEventListener('abort',stop,{once:true});
    try{
      const res=await fetch(new URL('/catalog',AI_URL),{method:'POST',credentials:'omit',redirect:'error',
        referrerPolicy:'no-referrer',signal:ctrl.signal,headers:{Authorization:'Bearer '+photoKey()},
        body:JSON.stringify({value,isCode})});
      if(!res.ok)throw Error('Справочники недоступны');
      return (await res.json()).rows;
    }finally{clearTimeout(timer);signal.removeEventListener('abort',stop)}
  }
  function photoKey() {
    try { return JSON.parse(localStorage.getItem(AI_STORE))?.photoCode || ''; }
    catch { return ''; }
  }
  async function photoRequest(code, jpeg, paid=false) {
    const ctl = new AbortController();
    const timer = setTimeout(() => ctl.abort(), paid&&jpeg?118000:60000);
    try {
      const res = await fetch(paid?(jpeg?AI_URL+"?web=1":AI_URL):LEGACY_URL, {method:'POST', redirect:'error', credentials:'omit',
        referrerPolicy:'no-referrer', signal:ctl.signal, headers:{Authorization:'Bearer ' + code},
        body:jpeg ? 'data:image/jpeg;base64,' + jpeg : ''});
      if (res.status === 401) throw Error('Код не подошёл. Проверь его в настройках распознавания.');
      if (res.status === 429) throw Error('Достигнут лимит запросов. Попробуй позже.');
      if (res.status === 413) throw Error('Фото слишком большое. Попробуй другой снимок.');
      const data = await res.json();
      // После проверки доступа Worker отклоняет пустое тело до вызова модели.
      if (!jpeg && res.status === 400 && data.error === 'Нужен JPEG') return;
      if (!res.ok && data?.code?.startsWith?.('openai_')) {
        if (['openai_http','openai_failed','openai_network','openai_timeout'].includes(data.code)) throw Error('Не удалось получить ответ от OpenAI. Попробуй бесплатный поиск на телефоне.');
        throw Error('Ответ OpenAI неполный. Попробуй снять таблицу КБЖУ или найти продукт по названию.');
      }
      if (!res.ok || !jpeg) throw Error([502,503,504].includes(res.status) && data.error ? String(data.error).slice(0,160) : 'Сервис временно недоступен. Попробуй позже.');
      return data;
    } catch (e) {
      if (ctl.signal.aborted) throw Error('Сервис не успел ответить. Попробуй ещё раз.');
      if (e instanceof TypeError || e instanceof SyntaxError) throw Error('Не удалось связаться с Cloudflare. Проверь интернет.');
      throw e;
    } finally { clearTimeout(timer); }
  }
  function clearPhoto() {
    if (ui.photo?.url) URL.revokeObjectURL(ui.photo.url);
    ui.photo = null; ui.photoItems = [];
    $('#photoFile').value = '';
  }
  function downscale(file, max, q) {
    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        const s = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
        const cv = document.createElement('canvas');
        cv.width = Math.max(1, Math.round(img.naturalWidth * s)); cv.height = Math.max(1, Math.round(img.naturalHeight * s));
        try {
          cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
          resolve(cv.toDataURL('image/jpeg', q).split(',')[1]);
        } catch { reject(Error('Не удалось уменьшить фото. Попробуй другое.')); }
        finally { URL.revokeObjectURL(url); }
      };
      img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('Не получилось открыть фото. Попробуй другое.')); };
      img.src = url;
    });
  }

  function parseAi(data) {
    const bad = () => { throw Error('Не удалось определить состав. Попробуй снять блюдо поближе.'); };
    if (!Array.isArray(data?.items)) bad();
    const amount = v => {
      if (typeof v === 'string' && /^\d+(?:[.,]\d+)?$/.test(v.trim())) v = Number(v.trim().replace(',', '.'));
      if (!Number.isFinite(v) || v < 0 || v > 100000) bad();
      return v;
    };
    const items = data.items.map(x => {
      if (typeof x?.name !== 'string' || !x.name.trim()) bad();
      const grams = Math.round(amount(x.grams));
      if (!grams || grams > 10000) bad();
      const per100 = v => amount(v) * 100 / grams;
      const ph = {k:per100(x.kcal), p:per100(x.protein), f:per100(x.fat), c:per100(x.carbs),
        fiber:x.fiber == null ? null : per100(x.fiber)};
      return {fid:null, ai:true, ph, name:x.name.trim().slice(0,80), grams,
        ...C.nutrientsFor(phFood(ph),grams), label:grams+' г (по фото)', src:'фото'};
    });
    return {items,note:String(data.note || '').trim().slice(0,220)};
  }

  async function analyzePhoto() {
    const ph = ui.photo; if (!ph) return;
    const key = photoKey();
    ph.state = 'loading'; ph.msg = ''; renderPreview();
    try {
      if (!ph.b64) ph.b64 = await downscale(ph.file, 1024, 0.82);
      if (ui.photo !== ph) return;
      if (!key) throw Error('Добавь код в настройках распознавания.');
      const res = await photoRequest(key, ph.b64);
      if (ui.photo !== ph) return; // фото уже убрали
      const r = parseAi(res);
      ph.state = 'done'; ph.note = r.note;
      ui.photoItems = r.items;
      if (!r.items.length) { ph.state = 'error'; ph.msg = 'Еды на фото не нашлось.'; }
    } catch (e) {
      if (ui.photo !== ph) return;
      ph.state = 'error'; ph.msg = e.message || 'Что-то пошло не так.'; 
    }
    reparse();
  }

  function photoRow() {
    const ph = ui.photo; if (!ph) return '';
    const body = ph.state === 'loading' ? '<span class="spin" aria-hidden="true"></span> Мишка изучает тарелку…'
      : ph.state === 'error' ? `<span style="color:var(--warn)">${esc(ph.msg)}</span> <button class="linkbtn small" data-act="photo-retry">Ещё раз</button>`
      : 'Оценка по фото. Проверь вес и состав.' + (ph.note ? ' ' + esc(ph.note) : '');
    return `<div class="phrow"><img src="${ph.url}" alt="Фото еды"><div class="small" style="min-width:0">${body}</div><button class="xbtn" data-act="photo-del" aria-label="Убрать фото">${IC.x}</button></div>`;
  }

  function aiCard() {
    const active = !!photoKey();
    return `<h2>Распознавание по фото</h2>
      <p class="small muted">${OPENAI_ENABLED ? 'Код доступа открывает платный анализ в OpenAI. Отправляется только выбранное фото после подтверждения. Оценка порции приблизительная. Ключ API сюда вводить не нужно.' : 'Код нужен только для оценки блюда. После подтверждения уменьшенная копия снимка блюда отправляется в Cloudflare Workers AI. Этикетки и штрихкоды читаются на устройстве. Вес и состав примерные. В дневник попадут только данные после подтверждения.'}</p>
      <label class="field"><span>${active ? 'Код сохранён на этом устройстве. Чтобы заменить, введи новый' : 'Код доступа к распознаванию'}</span><input id="aiKey" type="password" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Вставь код"></label>
      <div class="row-btns" style="margin-top:12px"><button class="btn" data-act="ai-save">Сохранить</button>${active ? '<button class="btn plain" data-act="ai-test">Проверить</button><button class="btn plain" data-act="ai-clear">Удалить</button>' : ''}</div>
      <p class="hint" id="aiRes" role="status"></p>`;
  }

  // ---------- Шкатулка со стразиками ----------
  // в шкатулке — стразики за тренировки и за привычки
  // и за угаданную конфетку мишки (S.bgem[день])
  const bearGems = (from, to) => Object.keys(S.bgem && typeof S.bgem === 'object' ? S.bgem : {}).filter(d => (!from || d >= from) && (!to || d <= to)).length;
  const midnightNY = Date.parse('2027-01-01T00:00:00+03:00');
  let nyOffered=false,nyTimer;
  const nyPreview=()=>IS_DEMO && new URLSearchParams(location.search).get('gift')==='2027';
  const nyAvailable=()=>nyPreview() || (!IS_DEMO && Date.now()>=midnightNY);
  function openNewYear(){
    if(!nyAvailable()||document.querySelector('#nyCard')||!window.showNYCard)return;
    nyOffered=true;
    const look=LOOKS.find(x=>x.k==='newyear');
    const style=varsStyle({...bearCfg(),...look.set,col:{...look.col},eyes:'none',item:'none'});
    window.showNYCard({
      bear:`<svg class="nyBear" viewBox="0 0 120 120" aria-hidden="true" style="${style}"><use href="#bear"/></svg>`,
      still:calm(),done:!!S.ny2027,
      claim(){
        if(S.ny2027)return true;
        S.ny2027=today();
        if(!saveForm(()=>delete S.ny2027))return false;
        render();return true
      },
      close(){if(ui.view==='act')renderGems()}
    })
  }
  function checkNewYear(){
    clearTimeout(nyTimer);
    if(nyOffered||document.hidden||IS_DEMO&&!nyPreview()||S.ny2027&&!nyPreview())return;
    if(!nyAvailable()){
      nyTimer=setTimeout(checkNewYear,Math.min(86400000,midnightNY-Date.now()+5));return
    }
    if(!$('#backdrop').hidden||document.querySelector('.pg,dialog[open]')||document.documentElement.classList.contains('pg-hold')||document.activeElement?.matches('input,textarea,[contenteditable]')){
      nyTimer=setTimeout(checkNewYear,650);return
    }
    openNewYear()
  }


  function gemsTotal() { return Object.values(S.act).reduce((s, a) => s + ((a && a.w) || []).length, 0) + habitGems() + bearGems() + Number(!!S.gift124) + Number(!!S.ny2027); }
  function gemsWeek(d) { const ws = weekStart(d); let n = 0; for (let i = 0; i < 7; i++) n += actDay(addDays(ws, i)).w.length; return n + Number(!!S.ny2027 && ws===weekStart(S.ny2027)) + Number(!!S.gift124 && ws===weekStart(S.gift124)) + habitGems(ws, addDays(ws, 6)) + bearGems(ws, addDays(ws, 6)); }
  const gemWord = n => plural(n, 'стразик', 'стразика', 'стразиков');
  let previousTreeTotal;
  function treeGemColors() {
    const records = [];
    for (const [day, activity] of Object.entries(S.act || {}))
      for (const workout of activity?.w || []) records.push([day,gemColor(workout.id)]);
    for (const day of Object.keys(S.bgem || {})) records.push([day,'-candy']);
    forEachHabitReward((day,color) => records.push([day,winterJewels?.ready ? {habit:color} : color]));
    if (S.ny2027) records.push([S.ny2027,'-ny2027']);
    if (S.gift124) records.push([S.gift124,'-present']);
    return records.sort((a,b) => a[0].localeCompare(b[0])).slice(-10).map(record => record[1]);
  }
  function renderGems() {
    const total = gemsTotal(); const wk = gemsWeek(today());
    const ws0 = weekStart(today()), gemsHtml = [];
    let slot = 0;
    const nextGem = fallback => winterJewels?.ready ? stone(winterJewels.paletteStone(slot++),'gem') : fallback();
    for (let i = 0; i < 7; i++) actDay(addDays(ws0, i)).w.forEach(w => gemsHtml.push(nextGem(() => gemOf(w.id))));
    forEachHabitReward((day,c) => gemsHtml.push(habitGem(c)),ws0,addDays(ws0,6));
    for (let i = bearGems(ws0, addDays(ws0, 6)); i > 0; i--) gemsHtml.push(nextGem(() => gemC('-candy')));
    if (S.gift124 && weekStart(S.gift124)===ws0) gemsHtml.unshift(gemC('-present'));
    if(S.ny2027 && weekStart(S.ny2027)===ws0)gemsHtml.unshift(stone('nyStar','gem'));
    const replay=$('#nyReplay');
    replay.hidden=!nyAvailable()&&!S.ny2027;
    replay.innerHTML=replay.hidden?'':`<button data-act="new-year">${stone('nyStar')}<span><b>${S.ny2027?'Полярная звезда':'Подарок от мишки'}</b><small>${S.ny2027?'Перечитать новогоднее письмо':'Открыть новогоднюю коробку'}</small></span></button>`;
    const shown = Math.min(gemsHtml.length, 6);
    const card = $('#actGems');
    card.innerHTML = `<div class="gembox"><svg class="gem gembig" viewBox="0 0 24 24" aria-hidden="true"><use href="#${jewelId()}"/></svg>
      <div><div><span class="baseline-big">${total}</span> <span class="muted">${gemWord(total)}</span></div>
      <div class="small muted">${wk ? `За неделю +${wk}` : 'В шкатулке'}</div></div></div>
      ${shown ? `<div class="gemrow" aria-hidden="true">${gemsHtml.slice(0, shown).join('')}${gemsHtml.length > shown ? `<span class="small muted">+${gemsHtml.length - shown}</span>` : ''}</div>` : ''}`;
    if (!window.PorciaDemo && window.PorciaVisual) {
      const winter = xmasCfg(), show = winter.on && winter.tree;
      card.classList.toggle('has-winter-tree',show);
      if (show) {
        const colors = treeGemColors();
        if(winterJewels?.ready)winterJewels.mountPine(card,colors);
        else window.PorciaVisual.updateTree(card,colors,previousTreeTotal != null && total > previousTreeTotal,
          () => window.PorciaVisual.showTree(colors,openSheet));
      }
      previousTreeTotal = total;
    }
  }
  function gemToast(id) { const n = gemsTotal(); toast(`+1 стразик  всего ${n}`, null, id || true); }

  // ---------- Привычки ----------
  // S.habits — список привычек; S.hlog[id][день] — отметка (true или число: раза / минуты); S.htime[id][день] — час отметки.
  // Вода и шаги не хранятся отдельно: привычка «отмечается сама», когда выполнена цель в карточке воды или шагов.
  // Удалённая привычка только прячется (archived), чтобы её стразики остались в шкатулке.
  const HB_TOD = [['morning', 'Утро'], ['day', 'День'], ['evening', 'Вечер'], ['any', 'В любое время']];
  const HB_COL = { '': '#F3A9D0', '-lilac': '#C6A6FF', '-blue': '#94C8F5', '-mint': '#86DDBE', '-gold': '#F6CC62', '-ruby': '#F38FA4', '-peach': '#FFC4A8', '-peri': '#B8C1FF', '-aqua': '#9EE6E0', '-opal': '#E6DCFF', '-candy': '#E8C6FF', '-champ': '#F2D7B6', '-orchid': '#DDB1F4', '-coral': '#FFB3A7' };
  const HB_COLOR_NAMES = { '': 'розовый', '-lilac':'сиреневый', '-blue':'голубой', '-mint':'мятный', '-gold':'золотой', '-ruby':'рубиновый', '-peach':'персиковый', '-peri':'барвинковый', '-aqua':'аквамарин', '-opal':'опал', '-candy':'леденец', '-champ':'шампань', '-orchid':'орхидея', '-coral':'коралл' };
  const HB_WD = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'], HB_WDs = ['пн', 'вт', 'ср', 'чт', 'пт', 'сб', 'вс'];
  const HB_WDL = ['понедельник', 'вторник', 'среду', 'четверг', 'пятницу', 'субботу', 'воскресенье'];
  const HB_MON = ['Янв', 'Фев', 'Мар', 'Апр', 'Май', 'Июн', 'Июл', 'Авг', 'Сен', 'Окт', 'Ноя', 'Дек'];
  const HB_MONL = ['январь', 'февраль', 'март', 'апрель', 'май', 'июнь', 'июль', 'август', 'сентябрь', 'октябрь', 'ноябрь', 'декабрь'];
  // Stronger tints retain the habit hue under the crystal's white highlights.
  const habitTints = {'':'#FF79B2','-lilac':'#AF73FF','-blue':'#46B8FF','-mint':'#38DA96','-gold':'#FFB51B','-ruby':'#E71C54','-peach':'#FF995B','-peri':'#778AFF','-aqua':'#25D8D9','-opal':'#D9D3FF','-candy':'#F487F9','-champ':'#F2D197','-orchid':'#BE4FE1','-coral':'#FF6452'};
  function habitStone(c) {
    if (!Object.hasOwn(HB_COL,c)) c='';
    if (!winterJewels?.ready) return jewelId(c);
    return winterJewels.habitStone(habitTints[c], Object.keys(HB_COL).indexOf(c));
  }
  const habitGem = (c,style) => gemC(c,style,habitStone(c));
  const gemC = (c, style, id) => `<svg class="gem" viewBox="0 0 24 24" aria-hidden="true"${style ? ` style="${style}"` : ''}><use href="#${id || jewelId(c || '')}"/></svg>`;
  const hbChev = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="${d}"/></svg>`;
  function hbStore() { if (!Array.isArray(S.habits)) S.habits = []; if (!S.hlog || typeof S.hlog !== 'object') S.hlog = {}; if (!S.htime || typeof S.htime !== 'object') S.htime = {}; }
  function hbList() { hbStore(); return S.habits.filter(h => !h.archived); }
  function hbFind(id) { hbStore(); return S.habits.find(h => h.id === id); }
  function hbLog(h) { hbStore(); return S.hlog[h.id] || (S.hlog[h.id] = {}); }
  const hbWd = d => (toDate(d).getDay() + 6) % 7;
  function hbFull(h) { return h.type === 'count' || h.type === 'timer' ? h.target : true; }
  function hbAutoGoal(h) { if (h.src === 'steps') return S.settings.stepGoal || 0; const p = waterPlan(); return p ? p.goal : 0; }
  function hbVal(h, d) { if (h.type === 'auto') return h.src === 'steps' ? (actDay(d).steps || 0) : waterMl(d); return (S.hlog[h.id] || {})[d]; }
  function hbDone(h, d) { const v = hbVal(h, d); if (h.type === 'auto') { const g = hbAutoGoal(h); return !!g && v >= g; } if (h.type === 'count' || h.type === 'timer') return (+v || 0) >= h.target; return !!v; }
  function hbFrac(h, d) { const v = +hbVal(h, d) || 0; if (h.type === 'auto') { const g = hbAutoGoal(h); return g ? Math.min(1, v / g) : 0; } if (h.type === 'count' || h.type === 'timer') return Math.min(1, v / h.target); return hbVal(h, d) ? 1 : 0; }
  function hbWeekCount(h, d) { const ws = weekStart(d); let n = 0; for (let i = 0; i < 7; i++) { const x = addDays(ws, i); if (x <= d && hbDone(h, x)) n++; } return n; }
  function hbPaused(h, d) {
    if (h.paused && h.paused <= d) return true;
    return Array.isArray(h.pauseHistory) && h.pauseHistory.some(p => p?.from <= d && d < p.until);
  }
  function hbSetPaused(h, on) {
    const d = today();
    if (on) {
      if (!h.paused) h.paused = d;
      return;
    }
    // В день возобновления привычка уже входит в план.
    if (h.paused && h.paused < d) {
      if (!Array.isArray(h.pauseHistory)) h.pauseHistory = [];
      h.pauseHistory.push({ from: h.paused, until: d });
    }
    h.paused = null;
  }
  function hbDue(h, d, past) {
    if (d < h.start || hbPaused(h, d)) return false;
    const s = h.sched;
    if (s.k === 'days') return (s.days || []).includes(hbWd(d));
    if (s.k === 'every') { const n = daysBetween(s.from || h.start, d); return n >= 0 && n % s.n === 0; }
    if (s.k === 'weekly') return past || hbWeekCount(h, d) < s.n || hbDone(h, d);
    return true;
  }
  // что показывать в выбранный день: для «N раз в неделю» сегодня прячем, если план недели уже выполнен
  function hbDueOn(d) { const t = today(); return hbList().filter(h => hbDue(h, d, d !== t)); }
  function hbSchedText(h) {
    const s = h.sched;
    if (s.k === 'days') return s.days.length === 7 ? 'каждый день' : s.days.map(i => HB_WDs[i]).join(', ');
    if (s.k === 'weekly') return `${s.n} ${plural(s.n, 'раз', 'раза', 'раз')} в неделю`;
    if (s.k === 'every') return s.n === 2 ? 'через день' : `раз в ${s.n} ${plural(s.n, 'день', 'дня', 'дней')}`;
    return 'каждый день';
  }
  function hbTypeText(h) {
    if (h.type === 'count') return `${h.target} ${h.unit || ''}`.trim();
    if (h.type === 'timer') return `${h.target} мин`;
    if (h.type === 'quit') return 'держаться';
    if (h.type === 'auto') return 'отмечается сама';
    return '';
  }
  // «Сила привычки», как в Loop: каждый плановый день немного сдвигает её к 100 % или к 0 — один пропуск не обнуляет
  function hbStrength(h) {
    const t = today();
    if (h.sched.k === 'weekly') { let s = 0; const ws = weekStart(t); for (let w = 12; w >= 1; w--) { const end = addDays(ws, -7 * w + 6); if (end < h.start) continue; s = s * .75 + .25 * Math.min(1, hbWeekCount(h, end) / h.sched.n); } s = s * .85 + .15 * Math.min(1, hbWeekCount(h, t) / h.sched.n); return Math.round(s * 100); }
    let s = 0;
    for (let i = 90; i >= 0; i--) { const d = addDays(t, -i); if (i === 0 && !hbDone(h, d)) continue; if (!hbDue(h, d, true)) continue; s = s * .9 + .1 * hbFrac(h, d); }
    return Math.round(s * 100);
  }
  // Идём от сегодня назад. Открытый день или неделя ещё не прерывают серию.
  function hbSeries(h, best) {
    const s = h.sched, weekly = s.k === 'weekly', t = today();
    // UTC только для арифметики календарных дат, без переходов на летнее время.
    const day = d => Date.parse(d) / 864e5;
    // Как в hbWeekCount, первую неделю считаем с понедельника.
    const first = day(weekly ? weekStart(h.start) : h.start), last = day(t), anchor = day(s.from || h.start);
    const goal = h.type === 'auto' ? hbAutoGoal(h) : null;
    const date = new Date();
    let run = 0, top = 0, count = 0, thisWeek = true, weekPaused = false;
    for (let i = last; i >= first; i--) {
      const wd = ((i + 3) % 7 + 7) % 7;
      if (s.k === 'days' && !(s.days || []).includes(wd)) continue;
      if (s.k === 'every' && (i < anchor || (i - anchor) % s.n !== 0)) continue;
      date.setTime(i * 864e5);
      const d = date.toISOString().slice(0, 10);
      const paused = hbPaused(h, d);
      let done = h.type === 'auto' ? !paused && !!goal && hbVal(h, d) >= goal : hbDone(h, d);
      // Сохраняем ручную отметку, сделанную до включения паузы.
      if (paused && !weekly && !done) continue;
      let open = i === last;
      if (weekly) {
        if (paused) weekPaused = true;
        if (done) count++;
        if (wd !== 0 && i !== first) continue;
        done = count >= s.n;
        count = 0;
        // Выполненный план засчитываем, неполная неделя с паузой не обрывает серию.
        open = thisWeek || weekPaused;
        weekPaused = false;
        thisWeek = false;
      }
      if (done) top = Math.max(top, ++run);
      else if (!open) {
        if (!best) break;
        run = 0;
      }
    }
    return best ? top : run;
  }
  function hbStreak(h) { return hbSeries(h, false); }
  function hbBest(h) { return hbSeries(h, true); }
  const hbUnit = h => h.sched.k === 'weekly' ? 'нед.' : 'дн.';
  function hbFreezeAuto(h) {
    if (h.type !== 'auto' || Array.isArray(h.archivedDays)) return false;
    const end = today();
    h.archivedDays = hbDoneDays(h).filter(d => d <= end);
    return true;
  }
  function hbMigrateArchives() {
    // Дата удаления неизвестна. Фиксируем уже видимые награды один раз.
    let changed = false;
    if (Array.isArray(S.habits)) {
      for (const h of S.habits) if (h?.archived && hbFreezeAuto(h)) changed = true;
    }
    return changed;
  }
  function hbDoneDays(h) {
    if (h.archived && Array.isArray(h.archivedDays)) return h.archivedDays.slice();
    if (h.type === 'auto') return Object.keys(h.src === 'steps' ? (S.act || {}) : (S.water || {})).filter(d => d >= h.start && hbDone(h, d));
    return Object.keys(S.hlog[h.id] || {}).filter(d => hbDone(h, d));
  }
  // стразики за привычки: по одному за каждое выполнение и бонус за выполненный план недели
  function forEachHabitReward(award,from,to) {
    hbStore();
    for (const h of S.habits) {
      const color = Object.hasOwn(HB_COL,h.c) ? h.c : '';
      const weeks = new Map();
      for (const day of hbDoneDays(h).sort()) {
        if ((from && day < from) || (to && day > to)) continue;
        award(day,color);
        if (h.sched?.k !== 'weekly') continue;
        const week = weekStart(day), count = (weeks.get(week) || 0) + 1;
        weeks.set(week,count);
        if (count === h.sched.n) award(day,'-gold');
      }
    }
  }
  function habitGems(from, to) {
    let n = 0;
    forEachHabitReward(() => n++,from,to);
    return n;
  }

  function hbFly(from, c) {
    const target = $('#habBox');
    if (!from || !from.isConnected || !target || calm() || document.documentElement.classList.contains('vision-reduced-motion')) return;
    const a = from.getBoundingClientRect(), b = target.getBoundingClientRect();
    const el = document.createElement('div');
    el.className = 'hab-fly v-arc-fly';
    el.innerHTML = habitGem(c, 'width:26px;height:26px');
    el.style.left = (a.left + a.width / 2 - 13) + 'px';
    el.style.top = (a.top + a.height / 2 - 13) + 'px';
    el.style.transition = 'none';
    document.body.appendChild(el);
    const dx = b.left + b.width / 2 - (a.left + a.width / 2);
    const dy = b.top + b.height / 2 - (a.top + a.height / 2);
    const liftX = dx * 0.36;
    const liftY = Math.min(dy * 0.35, -52) - 24;
    const anim = el.animate([
      { transform: 'translate(0, 0) scale(.65) rotate(-12deg)', opacity: 0.2 },
      { transform: `translate(${(liftX * 0.45).toFixed(1)}px, ${(liftY * 0.95).toFixed(1)}px) scale(1.28) rotate(8deg)`, opacity: 1, offset: 0.3 },
      { transform: `translate(${(dx * 0.78).toFixed(1)}px, ${(dy * 0.72 - 16).toFixed(1)}px) scale(1.02) rotate(-4deg)`, opacity: 0.96, offset: 0.74 },
      { transform: `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px) scale(.72) rotate(0deg)`, opacity: 0.25 }
    ], { duration: 1080, easing: 'cubic-bezier(.22, .85, .28, 1)' });
    anim.onfinish = () => {
      el.remove();
      target.classList.remove('pop');
      void target.offsetWidth;
      target.classList.add('pop');
    };
  }
  // отметка за день: стразик за выполнение, бонус за недельный план
  let happyDay = '', praiseTimer;
  function hbSet(h, d, v, from) {
    const was = hbDone(h, d), we = addDays(weekStart(d), 6), wasWeek = h.sched.k === 'weekly' && hbWeekCount(h, we) >= h.sched.n;
    const L = hbLog(h);
    if (v === 0 || v === false || v == null) { delete L[d]; if (S.htime[h.id]) delete S.htime[h.id][d]; }
    else { L[d] = v; if (!S.htime[h.id]) S.htime[h.id] = {}; if (S.htime[h.id][d] == null) S.htime[h.id][d] = d === today() ? new Date().getHours() : ({ morning: 9, day: 14, evening: 20, any: 13 })[h.tod] || 13; }
    save();
    const now = hbDone(h, d);
    if (d === today() && was !== now) {
      clearTimeout(praiseTimer);
      happyDay = '';
      const due = hbDueOn(d);
      if (now && due.length && due.includes(h) && due.every(x => hbDone(x,d))) {
        happyDay = d;
        praiseTimer = setTimeout(() => {
          if (ui.view === 'habits' && $('#backdrop').hidden) party('Умничка, Соня! Все привычки отмечены');
        },180);
      }
    }
    if (!was && now) { hbFly(from, h.c); if(calm() || !from) toast(`+1 стразик  ${h.name}`, null, { c: h.c }); }
    if (h.sched.k === 'weekly' && !wasWeek && hbWeekCount(h, we) >= h.sched.n) setTimeout(() => toast(`Бонус за план недели  ${h.name}`, null, { c: '-gold' }), 1100);
    render();
  }

  // ---------- Вкладка «Привычки» ----------
  function hbRingSvg(f, size, r, w, color) { const C = 2 * Math.PI * r; return `<svg viewBox="0 0 ${size} ${size}"><circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="var(--track)" stroke-width="${w}"/>${f > 0 ? `<circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="${color || 'var(--accent)'}" stroke-width="${w}" stroke-linecap="round" stroke-dasharray="${C.toFixed(1)}" stroke-dashoffset="${(C * (1 - Math.min(1, f))).toFixed(1)}"/>` : ''}</svg>`; }
  function hbDayFrac(d) { const due = hbDueOn(d); return due.length ? due.reduce((s, h) => s + hbFrac(h, d), 0) / due.length : 0; }
  function renderHabits() {
    hbStore();
    const t = today();
    if (ui.hbFollow !== false || !ui.hbDay || ui.hbDay > t) ui.hbDay = t;
    if (!ui.hbMode) ui.hbMode = 'day';
    const list = hbList();
    if (ui.hbRep == null) ui.hbRep = 0;
    const focused = document.activeElement;
    const restore = focused?.closest('#v-habits') && focused.matches(':focus-visible') && focused.dataset.act;
    const gems = gemsTotal();
    $('#habBox').setAttribute('aria-label', 'Стразиков в шкатулке — ' + gems);
    $('#habBox').innerHTML = `${gemC('')}<span>${gems}</span>`;
    const has = list.length > 0;
    $('#habTabs').hidden = !has;
    $('#habTabs').innerHTML = [['day', 'День'], ['week', 'Неделя'], ['year', 'Год']].map(([k, n]) => `<button data-act="hb-mode" data-m="${k}" aria-pressed="${ui.hbMode === k}">${n}</button>`).join('');
    const wk = $('#habWeek');
    if (wk.nextElementSibling === $('#habTabs')) wk.before($('#habTabs'));
    wk.hidden = !has || ui.hbMode !== 'day';
    if (!wk.hidden) {
      const ws = weekStart(ui.hbDay);
      wk.innerHTML = [0, 1, 2, 3, 4, 5, 6].map(i => { const d = addDays(ws, i), f = d > t ? 0 : hbDayFrac(d);
        return `<button class="wsd${d === ui.hbDay ? ' sel' : ''}${d === t ? ' now' : ''}" data-act="hb-day" data-day="${d}" aria-pressed="${d === ui.hbDay}" ${d > t ? 'disabled' : ''} aria-label="${fmtDay(d)}"><span class="wd">${HB_WD[i]}</span><span class="wr">${hbRingSvg(f, 32, 13, 3)}<b class="num">${toDate(d).getDate()}</b></span></button>`; }).join('');
    }
    const body = $('#habBody');
    const mode = has ? ui.hbMode : 'empty';
    const changed = body.dataset.mode && body.dataset.mode !== mode;
    body.dataset.mode = mode;
    body.innerHTML = !has ? hbEmpty() : mode === 'week' ? hbWeekHTML() : mode === 'year' ? hbYearHTML() : hbDayHTML();
    if (changed && !calm()) body.animate([{opacity:.55,transform:'translateY(4px)'},{opacity:1,transform:'none'}],{duration:190,easing:'ease-out'});
    if (restore) {
      const same = [...document.querySelectorAll('#v-habits button:not(:disabled)')].find(el =>
        ['act','id','m','day','d'].every(k => el.dataset[k] === focused.dataset[k]));
      (same || $('#habTabs [aria-pressed=true]'))?.focus({preventScroll:true});
    }
  }
  function hbTplList() {
    const L = HB_TPL.slice();
    if (waterPlan()) L.unshift({ name: 'Вода', emo: '💧', c: '-blue', type: 'auto', src: 'water', sched: { k: 'daily' }, tod: 'any' });
    if (S.settings.stepGoal) L.splice(1, 0, { name: 'Шаги', emo: '👟', c: '-aqua', type: 'auto', src: 'steps', sched: { k: 'daily' }, tod: 'any' });
    return L;
  }
  function hbEmpty() {
    return `<div class="card hab-empty">${bearSvg()}<h2>Первая привычка</h2>
      <p class="small muted" style="margin:0">Выбери готовую привычку или добавь свою. За каждое выполнение получишь стразик.</p>
      <div class="hab-tpls">${hbTplList().slice(0, 7).map((p, i) => `<button class="hab-tpl" data-act="hb-quick" data-v="${i}">${p.emo} ${esc(p.name)}</button>`).join('')}</div>
      <button class="btn block" style="margin-top:8px" data-act="hb-new">Своя привычка</button></div>`;
  }
  function hbRow(h, d) {
    const f = hbFrac(h, d), done = hbDone(h, d), v = +hbVal(h, d) || 0, t = today();
    let right = '';
    if (h.type === 'check' || h.type === 'quit') right = `<span class="chk">${done ? hbChev('M5 12.5l4.5 4.5L19 7.5') : ''}</span>`;
    else if (h.type === 'count') right = `<span class="v num">${v}/${h.target}${" "+esc(h.unit||"")+(done?" ✓":" ＋")}</span>`;
    else if (h.type === 'timer') right = `<span class="v num">${done ? '✓ ' + h.target : v ? v + '/' + h.target : (d === t ? '▶ ' : '') + h.target} мин</span>`;
    else if (h.type === 'auto') right = `<span class="v num">${done ? '✓' : h.src === 'steps' ? nf(v) : nf(v) + ' мл'}</span>`;
    const parts = [];
    if (h.type === 'quit') parts.push(done ? 'получилось' : d === t ? 'как сегодня?' : 'как прошёл день?');
    else if (h.type === 'auto') { const g = hbAutoGoal(h); parts.push(done ? 'цель выполнена' : g ? `цель ${nf(g)} ${h.src === 'steps' ? 'шагов' : 'мл'}` : 'задай цель в настройках'); }

    parts.push(h.sched.k === 'weekly' ? `${hbWeekCount(h, d)} из ${h.sched.n} на неделе` : hbSchedText(h));
    const streak = d === t ? hbStreak(h) : 0;
    const subHtml = `<span class="v-hsub">${parts.map(p => `<span>${esc(p)}</span>`).join('')}${streak >= 2 ? `<span class="v-hstreak">🔥 ${streak} ${hbUnit(h)}</span>` : ''}</span>`;
    const check = h.type === 'check' || h.type === 'quit';
    const action = h.type === 'auto' ? 'автоматическая отметка' : h.type === 'count' ? `${v} из ${h.target} ${h.unit || ''}` : h.type === 'timer' && !done && d === t ? 'открыть таймер' : done ? 'сделано' : 'отметить';
    return `<div class="hab-row${done ? ' done' : ''}" style="--hc:${HB_COL[h.c] || HB_COL['']};--f:${f.toFixed(3)}" data-kind="${esc(h.type)}" data-id="${esc(h.id)}" data-day="${d}">
      <button type="button" class="hab-main" data-act="hb-tap" data-id="${esc(h.id)}" ${check ? `aria-pressed="${done}"` : ''} aria-label="${esc(h.name)}, ${esc(action)}">
        <span class="ico" aria-hidden="true">${h.type==='count' && (/стр|страниц/i.test(h.unit||'') || h.emo==='📖') ? readingBook(f) : esc(h.emo)}</span>
        <span class="hab-copy"><span class="nm">${esc(h.name)}</span><span class="sub">${subHtml}</span></span>${right}
      </button>
      <button type="button" class="more" data-act="hb-detail" data-id="${esc(h.id)}" aria-label="Статистика, ${esc(h.name)}">${hbChev('M9 5l7 7-7 7')}</button>
    </div>`;
  }
  function hbDayHTML() {
    const d = ui.hbDay, t = today(), due = hbDueOn(d), done = due.filter(h => hbDone(h, d)).length;
    const title = !due.length ? (d === t ? 'Сегодня отдыхаем' : 'День без плана') : done === due.length ? 'Всё сделано!' : d === t ? `Осталось ${due.length - done}` : fmtDay(d);
    const hint = !due.length ? 'На этот день ничего не запланировано' : d !== t ? 'Можно отметить задним числом' : done === due.length ? 'Все стразики в шкатулке' : 'За каждую цель — стразик';
    const progress = due.length ? `<div class="hab-ring">${hbRingSvg(done/due.length, 48, 20, 5)}<b>${done}/${due.length}</b></div>` : bearSvg();
    let html = `<div class="card hab-sum">${progress}<div><div class="t">${title}</div><div class="s">${hint}</div></div></div>`;
    HB_TOD.forEach(([k, n]) => { const L = due.filter(h => (h.tod || 'any') === k); if (L.length) html += `<div class="hab-grp"><span>${n}</span>${L.map(h => hbRow(h, d)).join('')}</div>`; });
    const not = hbList().filter(h => !due.includes(h));
    if (not.length) html += `<div class="hab-not">${not.map(h =>
      `<button type="button" data-act="hb-detail" data-id="${esc(h.id)}"><span>${esc(h.emo)} ${esc(h.name)}</span><small>${hbPaused(h, d) ? 'На паузе' : h.sched.k === 'weekly' && d === t ? 'План выполнен' : 'В другой день'}</small>${hbChev('M9 5l7 7-7 7')}</button>`).join('')}</div>`;
    return html;
  }
  function hbWeekHTML() {
    const t = today(), ws = addDays(weekStart(t), 7 * ui.hbRep), we = addDays(ws, 6), fresh = ui.hbRep === 0, list = hbList();
    let cells = `${HB_WD.map((n,i) => `<span class="h">${n} <b>${toDate(addDays(ws,i)).getDate()}</b></span>`).join('')}`, due = 0, dn = 0; const per = [0, 0, 0, 0, 0, 0, 0];
    list.forEach(h => {
      const weekly = h.sched.k === 'weekly';
      let planned = 0, done = 0;
      const label = `<span class="n">${esc(h.emo)} <span>${esc(h.name)}</span>`;
      let marks = '';
      for (let i = 0; i < 7; i++) {
        const d = addDays(ws, i), fut = d > t, isD = hbDue(h, d, true), ok = !fut && d >= h.start && hbDone(h, d);
        if (isD) planned++;
        if (ok) { per[i]++; if (isD || weekly) done++; }
        const f = isD && !fut ? hbFrac(h, d) : 0;
        const cls = ok ? 'on' : !isD ? 'no' : fut ? 'fut' : f > 0 ? 'part' : !weekly && d < t ? 'miss' : '';
        const status = ({on:'выполнено',no:'нет в плане',fut:'впереди',part:'частично',miss:'пропущено'})[cls] || 'нет отметки';
        marks += `<i class="${cls}${d === t ? ' today' : ''}" style="--hc:${HB_COL[h.c] || HB_COL['']};--part:${Math.round(f*100)}%" role="img" aria-label="${HB_WD[i]}, ${status}"></i>`;
      }
      if (weekly && planned) planned = h.sched.n;
      due += planned;
      dn += Math.min(done, planned);
      cells += label + `<small>${planned ? done + ' из ' + planned : 'Вне плана'}</small></span>` + marks;
    });
    const pct = due ? Math.round(dn / due * 100) : 0, total = per.reduce((a, b) => a + b, 0), best = per.indexOf(Math.max(...per));
    const daily = list.filter(h => h.sched.k !== 'weekly'), scores = daily.map(hbBest), bs = scores.length ? Math.max(...scores) : 0, bsH = daily[scores.indexOf(bs)];
    const gw = habitGems(ws, we);
    const note = !due ? 'На эту неделю ничего не запланировано.' : fresh && hbWd(t) <= 3 ? `На этой неделе уже ${total} ${plural(total, 'отметка', 'отметки', 'отметок')}. Всё впереди, я рядом 💜`
      : fresh && pct < 80 ? `До плана недели ещё ${due-dn} ${plural(due-dn,'отметка','отметки','отметок')}. Я рядом 💜` : !total ? 'На этой неделе отметок нет — ничего страшного. Начнём с одной маленькой привычки 💜'
      : pct >= 80 ? `Неделя на ${pct}% — ты огонь! Лучше всего получилось в ${HB_WDL[best]}.` : pct >= 50 ? `Половина плана — это уже победа. В ${HB_WDL[best]} у тебя лучше всего получается 💜` : 'Неделя была непростой — ничего страшного. Начнём заново, я рядом 💜';
    const title = fresh ? 'Эта неделя' : ui.hbRep === -1 ? 'Прошлая неделя' : `${fmtShort(ws)} — ${fmtShort(we)}`;
    return `<div class="card"><div class="hab-nav"><button data-act="hb-wk" data-d="-1" ${ui.hbRep <= -52 ? 'disabled' : ''} aria-label="Прошлая неделя">${hbChev('M15 5l-7 7 7 7')}</button><b>${title}</b><button data-act="hb-wk" data-d="1" ${fresh ? 'disabled' : ''} aria-label="Следующая неделя">${hbChev('M9 5l7 7-7 7')}</button></div><div class="hab-rep">${cells}</div></div>
      <div class="hab-kpi">
        <div><span class="em">🎯</span><b class="num">${due ? pct + '<small>%</small>' : '—'}</b><span>от плана недели</span></div>
        <div><span class="em">💎</span><b class="num">${gw}</b><span>${plural(gw, 'стразик', 'стразика', 'стразиков')} за неделю</span></div>
        <div><span class="em">🌟</span><b>${total ? HB_WD[best] : '—'}</b><span>лучший день недели</span></div>
        <div><span class="em">🔥</span><b class="num">${bs}<small> дн.</small></b><span>рекорд серии${bs && bsH ? ': ' + esc(bsH.name).toLowerCase() : ''}</span></div>
      </div>
      <div class="card hab-note">${bearSvg()}<span>${note}</span></div>`;
  }
  // Один столбец на календарную неделю. Первый и последний могут быть неполными.
  function hbYearMap(h) {
    const t = today(), y = t.slice(0, 4), first = y + '-01-01', end = y + '-12-31';
    const start = weekStart(first), weeks = 1 + Math.floor(daysBetween(start, end) / 7);
    const col = HB_COL[h.c] || HB_COL[''];
    let cells = '';
    for (let i=0; i<weeks*7; i++) {
      const d = addDays(start, i);
      if (d < first || d > end) { cells += '<i class="e"></i>'; continue; }
      const f = d < h.start || d > t ? 0 : hbFrac(h, d);
      cells += `<i class="${d > t ? 'fut' : d === t ? 'today' : ''}"${f ? ` style="background:color-mix(in srgb, ${col} ${Math.round(35+f*65)}%, var(--track))"` : ''}></i>`;
    }
    const labels = HB_MON.filter((_,i) => i % 2 === 0).map(m => `<span>${m}</span>`).join('');
    return `<span class="hab-ml" aria-hidden="true">${labels}</span><span class="hab-hm" aria-hidden="true" style="grid-template-columns:repeat(${weeks},minmax(0,1fr))">${cells}</span>`;
  }
  function hbYearHTML() {
    const t = today(), y0 = t.slice(0, 4) + '-01-01', list = hbList();
    const counts = list.map(h => hbDoneDays(h).filter(d => d >= y0 && d <= t).length);
    const total = counts.reduce((a,b) => a+b, 0);
    return `<div class="card"><div class="hab-yhead"><b class="num">${t.slice(0, 4)}</b><span>${nf(total)} ${plural(total, 'отметка', 'отметки', 'отметок')}</span></div><div class="small muted" style="margin-top:8px">Каждый квадратик — один день. Чем ярче цвет, тем ближе цель.</div></div>
      ${list.map((h,i) => `<button type="button" class="card hab-yh" data-act="hb-detail" data-id="${esc(h.id)}"><span class="t">${esc(h.emo)} ${esc(h.name)}${hbChev('M9 5l7 7-7 7')}</span><span class="hab-yinfo v-yinfo"><span>${counts[i]} ${plural(counts[i],'отметка','отметки','отметок')}</span><span class="v-ystr">сила ${hbStrength(h)}%</span></span>${hbYearMap(h)}</button>`).join('')}`;
  }

  // ---------- Карточка привычки ----------
  function hbDetail(id, keep) {
    const h = hbFind(id); if (!h) return;
    const t = today(), col = HB_COL[h.c] || HB_COL[''];
    if (!keep || !ui.hbCal) ui.hbCal = t.slice(0, 8) + '01';
    const m0 = ui.hbCal, md = toDate(m0), y = md.getFullYear(), m = md.getMonth(), days = new Date(y, m + 1, 0).getDate();
    let cal = HB_WD.map(n => `<span class="h">${n}</span>`).join('') + '<span class="x"></span>'.repeat(hbWd(m0)); let mDone = 0;
    for (let i = 1; i <= days; i++) {
      const d = m0.slice(0, 8) + z(i), fut = d > t, pre = d < h.start, ok = !pre && !fut && hbDone(h, d); if (ok) mDone++;
      const cls = fut || pre ? '' : hbPaused(h, d) ? 'pause' : ok ? 'on' : hbFrac(h, d) > 0 ? 'part' : hbDue(h, d, true) && d < t && h.sched.k !== 'weekly' ? 'miss' : '';
      cal += `<button class="${cls}${d === t ? ' today' : ''}" data-act="hb-cal" data-id="${h.id}" data-day="${d}" ${fut || pre || h.type === 'auto' ? 'disabled' : ''} aria-pressed="${ok}" aria-label="${fmtLong(d)} ${y}${ok ? ', сделано' : ''}">${i}</button>`;
    }
    const months = []; for (let i = 11; i >= 0; i--) { const x = new Date(toDate(t).getFullYear(), toDate(t).getMonth() - i, 1, 12); months.push(iso(x).slice(0, 7)); }
    const doneDays = hbDoneDays(h), mc = months.map(mm => doneDays.filter(d => d.startsWith(mm)).length), mx = Math.max(1, ...mc);
    const tb = [0, 0, 0, 0]; Object.entries(S.htime[h.id] || {}).forEach(([d, hr]) => { if (hbDone(h, d)) tb[hr < 12 ? 0 : hr < 17 ? 1 : hr < 22 ? 2 : 3]++; });
    const tt = tb.reduce((a, b) => a + b, 0);
    const prevOk = m0 > h.start.slice(0, 8) + '01', nextOk = m0 < t.slice(0, 8) + '01';
    openSheet(`<div class="hab-d" style="--hc:${col}">
      <div class="hab-dh"><span class="ico">${h.type==='count' && (/стр|страниц/i.test(h.unit||'') || h.emo==='📖') ? readingBook(hbFrac(h,ui.hbDay||today())) : h.emo}</span><div><h2>${esc(h.name)}</h2><div class="sub v-hsub">${[hbTypeText(h), hbSchedText(h), ((HB_TOD.find(x => x[0] === h.tod) || [])[1] || '').toLowerCase()].filter(Boolean).map(p => `<span>${esc(p)}</span>`).join('')}${h.paused ? '<span class="v-hstreak">на паузе</span>' : ''}</div></div><button class="iconbtn" data-act="hb-edit" data-id="${h.id}" aria-label="Изменить привычку"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20h4L19 9l-4-4L4 16z"/></svg></button></div>
      <div class="hab-tiles">
        <div class="hab-tile"><div class="tt"><b class="num">${hbStrength(h)}<small>%</small></b><i>💪</i></div><span>сила привычки</span></div>
        <div class="hab-tile"><div class="tt"><b class="num">${doneDays.length}</b><i>✅</i></div><span>всего выполнений</span></div>
        <div class="hab-tile"><div class="tt"><b class="num">${hbStreak(h)}<small> ${hbUnit(h)}</small></b><i>🔥</i></div><span>текущая серия</span></div>
        <div class="hab-tile"><div class="tt"><b class="num">${hbBest(h)}<small> ${hbUnit(h)}</small></b><i>👑</i></div><span>лучшая серия</span></div>
      </div>
      <div class="hab-box2"><div class="hab-nav"><button data-act="hb-month" data-id="${h.id}" data-d="-1" ${prevOk ? '' : 'disabled'} aria-label="Предыдущий месяц">${hbChev('M15 5l-7 7 7 7')}</button><b>${HB_MONL[m].charAt(0).toUpperCase() + HB_MONL[m].slice(1)} ${y}<small>${mDone} ${plural(mDone, 'отметка', 'отметки', 'отметок')}</small></b><button data-act="hb-month" data-id="${h.id}" data-d="1" ${nextOk ? '' : 'disabled'} aria-label="Следующий месяц">${hbChev('M9 5l7 7-7 7')}</button></div><div class="hab-cal">${cal}</div>${h.type === 'auto' ? '' : '<p class="hint" style="margin-top:8px">Нажми на день, чтобы отметить или снять отметку.</p>'}</div>
      <div class="hab-box2"><h3>${t.slice(0,4)} год</h3><div style="margin-top:10px">${hbYearMap(h)}</div></div>
      <div class="hab-box2"><h3>За последние 12 месяцев</h3><div class="hab-bars">${mc.map((n, i) => `<div><b>${n || ''}</b><i style="height:${n ? Math.max(3, Math.round(n / mx * 74)) : 0}px" title="${n}"></i><span>${HB_MON[+months[i].slice(5, 7) - 1]}</span></div>`).join('')}</div></div>
      ${tt ? `<div class="hab-box2"><h3>Когда отмечаешь</h3><div class="hab-tod">${[['Утро', tb[0]], ['День', tb[1]], ['Вечер', tb[2]], ['Ночь', tb[3]]].map(([n, v]) => `<div><span>${n}</span><span class="b"><i style="width:${Math.round(v / tt * 100)}%"></i></span><b>${Math.round(v / tt * 100)}%</b></div>`).join('')}</div></div>` : ''}
      <label class="swrow" style="border:0;padding:4px 2px"><span>Пауза<small>Пока пауза включена, привычка не входит в план дня</small></span><input type="checkbox" switch data-hbpause="${h.id}" ${h.paused ? 'checked' : ''} aria-label="Пауза"></label>
    </div>`);
  }

  // ---------- Новая привычка и правка ----------
  const HB_TPL = [
    { name: 'Витамины', emo: '💊', c: '-peach', type: 'check', sched: { k: 'daily' }, tod: 'morning' },
    { name: 'Растяжка', emo: '🧘‍♀️', c: '-lilac', type: 'timer', target: 10, sched: { k: 'daily' }, tod: 'morning' },
    { name: 'Уход за кожей', emo: '🧴', c: '-candy', type: 'count', target: 2, unit: 'раза', sched: { k: 'daily' }, tod: 'any' },
    { name: 'Книга', emo: '📖', c: '-mint', type: 'count', target: 10, unit: 'стр.', sched: { k: 'weekly', n: 5 }, tod: 'evening' },
    { name: 'Сон до 23:00', emo: '🌙', c: '-peri', type: 'check', sched: { k: 'daily' }, tod: 'evening' },
    { name: 'Без сладкого после 20:00', emo: '🍫', c: '-coral', type: 'quit', sched: { k: 'daily' }, tod: 'evening' },
    { name: 'Без телефона перед сном', emo: '📵', c: '-orchid', type: 'quit', sched: { k: 'daily' }, tod: 'evening' },
    { name: 'Медитация', emo: '🌸', c: '', type: 'timer', target: 5, sched: { k: 'days', days: [0, 2, 4] }, tod: 'morning' },
    { name: 'Прогулка', emo: '🚶‍♀️', c: '-aqua', type: 'timer', target: 30, sched: { k: 'every', n: 2 }, tod: 'day' },
    { name: 'Дневник', emo: '✍️', c: '-champ', type: 'check', sched: { k: 'weekly', n: 3 }, tod: 'evening' },
  ];
  const HB_EMO = ['💊', '🧘‍♀️', '📖', '🧴', '🌙', '📵', '🚶‍♀️', '🌸', '🥗', '🍎', '🦷', '✍️', '🎧', '💤', '🏋️‍♀️', '🍫', '🎨', '🧹', '🪴', '💅', '🎹', '💧', '👟', '🫶'];
  const HB_TYPES = [['check', 'Сделала', 'да или нет'], ['count', 'Сколько', 'страницы, разы'], ['timer', 'По времени', 'с таймером'], ['quit', 'Отказ', 'держаться']];
  const HB_SCHED = [['daily', 'Каждый день'], ['days', 'Дни недели'], ['weekly', 'N раз в неделю'], ['every', 'Раз в N дней']];
  const HB_MINS = [5, 10, 15, 20, 30, 45, 60];
  let hbF = null, hbEditId = null;
  const hbBlank = () => ({ name: '', emo: '🌸', c: '-candy', type: 'check', target: 10, unit: 'стр.', src: null, sched: { k: 'daily', days: [0, 2, 4], n: 3 }, tod: 'any' });
  function hbForm(id) {
    hbEditId = id || null;
    const h = id && hbFind(id);
    hbF = h ? JSON.parse(JSON.stringify(Object.assign(hbBlank(), h, { sched: Object.assign(hbBlank().sched, h.sched) }))) : hbBlank();
    hbFormDraw(true);
  }
  function hbFormDraw(fresh) {
    const f = hbF, s = f.sched, sh = $('#sheet'), y = fresh ? 0 : sh.scrollTop;
    const segs = (list, cur, act) => list.map(([k, n, sub]) => `<button class="seg" data-act="${act}" data-v="${k}" aria-pressed="${cur === k}">${n}${sub ? `<small>${sub}</small>` : ''}</button>`).join('');
    const auto = f.type === 'auto';
    const typeExtra = f.type === 'count' ? `<span class="lbl2">Цель за день</span><div class="hab-step"><button data-act="hbf-tg" data-d="-1" aria-label="Меньше">−</button><b class="num">${f.target}</b><button data-act="hbf-tg" data-d="1" aria-label="Больше">+</button><input id="hbUnit" value="${esc(f.unit || '')}" placeholder="стр., раза" maxlength="12" aria-label="Единица"></div>`
      : f.type === 'timer' ? `<span class="lbl2">Время на привычку</span><div class="segs">${HB_MINS.map(m => `<button class="seg" data-act="hbf-min" data-v="${m}" aria-pressed="${f.target === m}">${m} мин</button>`).join('')}</div>`
      : f.type === 'quit' ? '<p class="hint">Отмечается вечером: «держалась». Без «нельзя» — просто бережное напоминание.</p>'
      : auto ? `<p class="hint">Отмечается сама, когда выполнена цель ${f.src === 'steps' ? 'по шагам' : 'по воде'} на «Сегодня».</p>` : '';
    const schedExtra = s.k === 'days' ? `<div class="hab-wd">${HB_WD.map((n, i) => `<button data-act="hbf-wd" data-v="${i}" aria-pressed="${s.days.includes(i)}">${n}</button>`).join('')}</div>`
      : s.k === 'weekly' ? `<div class="hab-step"><button data-act="hbf-sn" data-d="-1" aria-label="Меньше">−</button><b class="num">${s.n}</b><button data-act="hbf-sn" data-d="1" aria-label="Больше">+</button><span class="muted small">${plural(s.n, 'раз', 'раза', 'раз')} в неделю, в любые дни</span></div>`
      : s.k === 'every' ? `<div class="hab-step"><span class="muted small">раз в</span><button data-act="hbf-sn" data-d="-1" aria-label="Меньше">−</button><b class="num">${s.n}</b><button data-act="hbf-sn" data-d="1" aria-label="Больше">+</button><span class="muted small">${plural(s.n, 'день', 'дня', 'дней')}</span></div>` : '';
    openSheet(`<div class="hab-form"><h2>${hbEditId ? 'Изменить привычку' : 'Новая привычка'}</h2>
      ${hbEditId ? '' : `<span class="lbl2">Быстрый старт</span><div class="tplrow">${hbTplList().map((p, i) => `<button class="hab-tpl" data-act="hbf-tpl" data-v="${i}">${p.emo} ${esc(p.name)}</button>`).join('')}</div>`}
      <label for="hbName" class="lbl2">Название</label><div class="field"><input id="hbName" aria-describedby="hbErr" type="text" value="${esc(f.name)}" placeholder="например, растяжка" maxlength="40" autocomplete="off"></div><div class="hab-err" role="alert" id="hbErr"></div>
      <span class="lbl2">Значок</span><div class="emo">${HB_EMO.map(e => `<button data-act="hbf-emo" data-v="${e}" aria-pressed="${f.emo === e}">${e}</button>`).join('')}</div>
      <span class="lbl2">Цвет стразика — ${HB_COLOR_NAMES[f.c] || HB_COLOR_NAMES['']}</span><div class="gems">${Object.keys(HB_COL).map(c => `<button data-act="hbf-c" data-v="${c}" aria-pressed="${f.c === c}" aria-label="Цвет стразика, ${HB_COLOR_NAMES[c]}">${habitGem(c)}</button>`).join('')}</div>
      ${auto ? '' : `<span class="lbl2">Как отмечать</span><div class="segs two">${segs(HB_TYPES, f.type, 'hbf-type')}</div>`}${typeExtra}
      ${auto ? '' : `<span class="lbl2">Как часто</span><div class="segs">${segs(HB_SCHED, s.k, 'hbf-sk')}</div>${schedExtra}`}
      <span class="lbl2">Когда</span><div class="segs">${segs(HB_TOD, f.tod, 'hbf-tod')}</div>
      <div class="hab-reward">${habitGem(f.c)}<span>За каждое выполнение — стразик этого цвета.${s.k === 'weekly' ? ' За выполненный план недели — ещё бонусный.' : ''}</span></div>
      <div class="stack"><button class="btn block" data-act="hbf-save">${hbEditId ? 'Сохранить' : 'Добавить привычку'}</button>
      ${hbEditId ? `<button class="btn danger block" data-act="hbf-del" data-id="${hbEditId}">Удалить привычку</button>` : ''}</div></div>`);
    sh.scrollTop = y;
    const n = $('#hbName'); n.addEventListener('input', () => { hbF.name = n.value; $('#hbErr').textContent = ''; });
    const u = $('#hbUnit'); if (u) u.addEventListener('input', () => { hbF.unit = u.value; });
  }
  function hbFromTpl(p) { return Object.assign(hbBlank(), JSON.parse(JSON.stringify(p)), { sched: Object.assign(hbBlank().sched, p.sched) }); }
  function hbCreate(f) {
    const t = today(), sched = { k: f.sched.k };
    if (sched.k === 'days') sched.days = f.sched.days.slice().sort((a, b) => a - b);
    if (sched.k === 'weekly' || sched.k === 'every') sched.n = f.sched.n;
    if (sched.k === 'every') sched.from = t;
    const rec = { name: f.name.trim().slice(0, 40), emo: f.emo, c: f.c, type: f.type, target: f.type === 'count' || f.type === 'timer' ? f.target : null, unit: f.type === 'count' ? String(f.unit || '').trim().slice(0, 12) : '', src: f.type === 'auto' ? (f.src || 'water') : null, sched, tod: f.tod };
    hbStore();
    if (hbEditId) {
      const h = hbFind(hbEditId);
      if (sched.k === 'every' && h.sched.k === 'every' && h.sched.from) sched.from = h.sched.from;
      Object.assign(h, rec); save(); closeSheet(); render(); toast('Сохранено');
    } else {
      S.habits.push(Object.assign({ id: uid(), start: t, paused: null, archived: false }, rec)); save();
      closeSheet(); ui.hbMode = 'day'; ui.hbFollow = true; render();
      toast(`Новая привычка: ${rec.name}`, null, { c: rec.c });
    }
  }

  // ---------- Таймер с мишкой (идёт по часам — не сбивается, если телефон уснул) ----------
  let hbTm = null;
  function hbTimer(id, d) {
    const h = hbFind(id); if (!h) return;
    const total = h.target * 60, have = Math.min(total, (+hbVal(h, d) || 0) * 60), C = 2 * Math.PI * 98;
    const st = { run: false, from: 0, acc: have };
    const left = () => Math.max(0, total - st.acc - (st.run ? (Date.now() - st.from) / 1000 : 0));
    const draw = () => { const sh = $('#sheet'), r = sh.querySelector('.hab-timer .v'); if (!r) return; const l = left(); r.setAttribute('stroke-dashoffset', (C * (l / total)).toFixed(1)); sh.querySelector('.hab-timer b').textContent = `${Math.floor(Math.ceil(l) / 60)}:${z(Math.ceil(l) % 60)}`; sh.querySelector('[data-hbt="go"]').textContent = st.run ? 'Пауза' : st.acc > 0 ? 'Продолжить' : 'Старт'; if (st.run && l <= 0) finish(); };
    const stop = () => { if (st.run) { st.acc += (Date.now() - st.from) / 1000; st.run = false; } clearInterval(hbTm); hbTm = null; };
    let ended = false;
    const finish = () => { if (ended) return; ended = true; stop(); closeSheet(); hbSet(h, d, h.target, document.querySelector(`.hab-row[data-id="${h.id}"]`)); };
    openSheet(`<div style="text-align:center"><h2>${h.emo} ${esc(h.name)}</h2><div class="muted small">${h.target} минут — мишка считает вместе с тобой</div>
      <div class="hab-timer"><svg class="r" viewBox="0 0 220 220"><circle cx="110" cy="110" r="98" fill="none" stroke="var(--track)" stroke-width="14"/><circle class="v" cx="110" cy="110" r="98" fill="none" stroke="${HB_COL[h.c] || HB_COL['']}" stroke-width="14" stroke-linecap="round" stroke-dasharray="${C.toFixed(1)}" stroke-dashoffset="0"/></svg><div class="tm">${bearSvg()}<b class="num">${h.target}:00</b><span>осталось</span></div></div>
      <div class="stack"><button class="btn block" data-hbt="go">Старт</button><button class="btn plain block" data-hbt="done">Уже сделала</button></div></div>`, () => {
      // закрыла раньше — сохраняем пройденные минуты, если их больше, чем было
      if (ended) return; stop(); const mins = Math.floor(st.acc / 60);
      if (mins > (+hbVal(h, d) || 0) && mins < h.target) { hbLog(h)[d] = mins; save(); render(); toast(`Засчитано ${mins} мин из ${h.target}`); }
    });
    const sh = $('#sheet');
    sh.querySelector('[data-hbt="go"]').onclick = () => { if (st.run) stop(); else { st.run = true; st.from = Date.now(); clearInterval(hbTm); hbTm = setInterval(draw, 250); } draw(); };
    sh.querySelector('[data-hbt="done"]').onclick = finish;
    draw();
  }

  // ---------- Тост ----------
  let toastTimer = null;
  function toast(msg, undo, shiny) {
    const el = $('#toast');
    if (!storageOk && /^(Сохранено|Записано|Изменения сохранены)$/.test(msg)) return;
    el.innerHTML = `${shiny ? (typeof shiny === 'object' ? habitGem(shiny.c, 'width:22px;height:22px') : typeof shiny === 'string' ? gemOf(shiny, 'width:22px;height:22px') : '<svg class="gem" viewBox="0 0 24 24" aria-hidden="true" style="width:22px;height:22px"><use href="#gem"/></svg>') : ''}<span>${esc(msg)}</span>${undo ? '<button data-act="undo">Отменить</button>' : ''}`;
    el.hidden = false;
    el._undo = undo || null;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { el.hidden = true; el._undo = null; }, undo ? 5000 : 2600);
  }

  // ---------- Действия ----------
  const draftKey = i => i.fid || 'n:' + String(i.name || '').toLowerCase();
  function reparse() {
    clearTimeout(parseTimer);
    parseTimer = null;
    const text = $('#food').value;
    if (!text.trim()) { ui.dismissed.clear(); ui.draft = ui.photoItems.slice(); renderPreview(); return; }
    const previous = new Map();
    for (const item of ui.draft) {
      if (item.unknown || item.ai) continue;
      const key = `${draftKey(item)}\n${item.src}`;
      if (!previous.has(key)) previous.set(key, []);
      previous.get(key).push(item);
    }
    const r = C.parse(text, S.custom);
    // Убранное крестиком не возвращаем, пока не очищено поле или не нажато «Записать»
    const seen = new Map(), currentKeys = new Set();
    ui.draft = r.items.filter(item => {
      if (item.unknown) return true;
      const key = draftKey(item) + '\n' + item.src;
      const order = seen.get(key) || 0;
      seen.set(key, order + 1);
      item.rowKey = key + '\n' + order;
      currentKeys.add(item.rowKey);
      return !ui.dismissed.has(item.rowKey);
    }).concat(ui.photoItems);
    for (const key of ui.dismissed) if (!currentKeys.has(key)) ui.dismissed.delete(key);
    for (const item of ui.draft) {
      if (!item.unknown && !item.ai) {
        const prior = previous.get(draftKey(item) + '\n' + item.src)?.shift();
        if (prior) {
          item.fiberText = prior.fiberText;
          if (prior.gramText != null) Object.assign(item, prior);
        }
      }
    }
    if (r.meal && !ui.mealTouched && r.meal !== ui.meal) { ui.meal = r.meal; renderMeals(); renderQuick(); }
    renderPreview();
  }
  function addEntries(list, meal) {
    if(holidayOn(ui.day)){toast('На этот день включена пауза');return null}
    const day = ui.day, previous = S.log[day];
    const t = Date.now();
    const added = list.map(i => Object.assign({ id: uid(), t, m: meal, n: i.n, g: i.g, k: i.k, p: i.p, f: i.f, c: i.c,
      fiber: i.fiber ?? null, fiberManual: !!i.fiberManual, fid: i.fid || null, l: i.l, dr: i.dr || 0 }, i.ph ? { ph: i.ph } : {}));
    S.log[day] = (previous || []).concat(added);
    if (!saveForm(() => { if (previous) S.log[day] = previous; else delete S.log[day]; })) return null;
    return added;
  }
  function undoAdd(added, day) {
    const arr = S.log[day]; if (!arr) return;
    const ids = new Set(added.map(a => a.id));
    S.log[day] = arr.filter(e => !ids.has(e.id));
    if (saveForm(() => { S.log[day] = arr; })) render();
  }
  function validPortion(input) {
    const valid = /^\d+$/.test(input.value.trim()) && +input.value > 0 && +input.value <= 10000;
    input.setAttribute('aria-invalid', String(!valid));
    return valid;
  }
  function commitDraft() {
    if (parseTimer != null) reparse();
    const ok = ui.draft.filter(i => !i.unknown);
    if (!ok.length) return;
    if (ui.photo?.state === 'loading') { toast('Дождись результата или убери фото'); return; }
    for (const input of document.querySelectorAll('#preview .gram input')) {
      if (!validPortion(input)) {
        toast('Укажи размер порции от 1 до 10 000 г или мл'); input.focus(); return;
      }
    }
    const records = ok.map(i => {
      const manual = readFiber(i.fiberText || '');
      return { n: i.name, g: i.grams, k: i.kcal, p: i.p, f: i.f, c: i.c, fiber: manual ?? i.fiber,
        fiberManual: manual != null, fid: i.fid, l: i.label, dr: i.drink ? 1 : 0, ph: i.ph };
    });
    if (records.some(record => Number.isNaN(record.fiber))) { toast('Проверь клетчатку — укажи граммы или оставь поле пустым'); return; }
    const day = ui.day, added = addEntries(records, ui.meal);
    if (!added) return;
    const left = ui.draft.filter(i => i.unknown);
    clearPhoto(); ui.dismissed.clear();
    $('#food').value = left.map(u => u.src).join(', ');
    ui.draft = left; autoGrow();
    ui.mealTouched = false;
    const sum = added.reduce((s, a) => s + a.k, 0);
    render();
    if (!left.length) $('#food').blur();
    bearAte();
    toast(`Записано: ${nf(sum)} ккал`, () => undoAdd(added, day));
    if (document.body.matches(':focus-within') === false && !left.length)
      $('#toast button')?.focus({ preventScroll:true });
  }

  const actions = {
    'holiday'(){holidaySheet()},
    'party-resume'(){resumeHoliday()},
    'retry-save'() { if (save()) toast('Изменения сохранены'); },
    'day-prev'() { ui.day = addDays(ui.day, -1); ui.followToday = false; render(); },
    'day-next'() { if (ui.day < today()) { ui.day = addDays(ui.day, 1); ui.followToday = ui.day === today(); render(); } },
    'day-today'() { ui.day = today(); ui.followToday = true; render(); },
    meal(b) {
      ui.meal = b.dataset.m; ui.mealTouched = true;
      $('#meals').querySelectorAll('button').forEach(button => button.setAttribute('aria-pressed', button === b));
      renderPreview(); renderQuick();
    },
    'draft-del'(b) { const it = ui.draft[+b.dataset.idx]; if (it && !it.ai) ui.dismissed.add(it.rowKey); ui.photoItems = ui.photoItems.filter(x => x !== it); ui.draft.splice(+b.dataset.idx, 1); if (it?.ai && !ui.photoItems.length) clearPhoto(); else if (it?.ai && ui.photo) ui.photo.note = ''; if (!ui.draft.filter(x => !x.ai).length) { $('#food').value = ''; ui.dismissed.clear(); autoGrow(); } renderPreview(); },
    commit() { commitDraft(); },
    quick(b) {
      const list = $('#quickWrap')._list || [];
      const q = list[+b.dataset.i]; if (!q) return;
      const food = q.fiber == null && q.g > 0 ? itemFood(q) : null;
      const day = ui.day, added = addEntries([{ ...q, fiber: food ? C.nutrientsFor(food, q.g).fiber : q.fiber }], ui.meal);
      if (!added) return;
      render(); bearAte();
      toast(`${q.n}: ${nf(q.k)} ккал — ${MEAL_TO[ui.meal]}`, () => undoAdd(added, day));
    },
    entry(b) { entrySheet(b.dataset.id); },
    'es-step'(b) {
      const inp = $('#esG'); const v = Math.max(1, Math.round((num(inp.value) || 0) + +b.dataset.d)); inp.value = v;
      const e = dayItems(ui.day).find(x => x.id === $('#sheet').querySelector('[data-act="es-save"]').dataset.id);
      updateEntrySheetInfo(e, e && itemFood(e));
    },
    'es-meal'(b) { $('#sheet').dataset.meal = b.dataset.m; $('#sheet').querySelectorAll('[data-act="es-meal"]').forEach(x => x.setAttribute('aria-pressed', x === b)); },
    'es-save'(b) {
      const e = dayItems(ui.day).find(x => x.id === b.dataset.id); if (!e) return;
      if ($('#esG') && !validPortion($('#esG'))) { toast('Укажи размер порции от 1 до 10 000 г или мл'); $('#esG').focus(); return; }
      if ($('#esK') && !/^\d{1,6}$/.test($('#esK').value.trim())) { toast('Проверь количество калорий'); $('#esK').focus(); return; }
      const prior = {...e};
      const manual = readFiber($('#esFiber').value);
      if (Number.isNaN(manual)) { toast('Проверь клетчатку — укажи граммы или оставь поле пустым'); return; }
      const food = itemFood(e);
      let estimate = e.fiberManual ? null : e.fiber ?? (food ? C.nutrientsFor(food,e.g).fiber : null);
      if (food) {
        const g = Math.max(1, Math.round(num($('#esG').value) || e.g));
        const n = g === e.g ? { ...e, kcal:e.k } : C.nutrientsFor(food, g);
        estimate = entryFiberEstimate(e, g, n.fiber);
        Object.assign(e, { g, k: n.kcal, p: n.p, f: n.f, c: n.c, l: g === e.g ? e.l : labelFor(food, g) + (e.ph ? ' (по фото)' : '') });
      } else {
        const k = num($('#esK').value); if (k != null) { const r = e.k ? k / e.k : 0; e.k = Math.round(k); e.p = Math.round(e.p * r * 10) / 10; e.f = Math.round(e.f * r * 10) / 10; e.c = Math.round(e.c * r * 10) / 10; e.l = Math.round(k) + ' ккал'; }
      }
      e.fiber = manual ?? estimate;
      e.fiberManual = manual != null;
      e.m = $('#sheet').dataset.meal || e.m;
      if (!saveForm(() => Object.assign(e,prior))) return;
      closeSheet(); render(); toast('Сохранено');
      [...document.querySelectorAll('.entry')].find(x => x.dataset.id === e.id)?.focus({preventScroll:true});
    },
    'es-fav'(b) {
      const e = dayItems(ui.day).find(x => x.id === b.dataset.id); if (!e) return;
      const key = (e.fid || 'n:' + e.n) + '|' + e.g;
      if (S.favs.some(f => f.key === key)) { S.favs = S.favs.filter(f => f.key !== key); toast('Убрано из частого'); }
      else { S.favs.unshift(Object.assign(tpl(e), { key })); S.favs = S.favs.slice(0, 10); toast('Закреплено в «Часто ешь»'); }
      save(); closeSheet(); render();
    },
    'es-del'(b) {
      if (ui.delArm !== b.dataset.id) { ui.delArm = b.dataset.id; b.textContent = 'Точно удалить? Нажми ещё раз'; return; }
      const day = ui.day, arr = S.log[day] || [];
      const index = arr.findIndex(x => x.id === b.dataset.id), e = arr[index];
      S.log[ui.day] = arr.filter(x => x.id !== b.dataset.id);
      ui.delArm = null;
      if (!saveForm(() => { S.log[day] = arr; })) { b.textContent = 'Удалить'; return; }
      closeSheet(); render();
      if (e) toast('Удалено', () => {
        const current = S.log[day] || [];
        S.log[day] = current.slice();
        S.log[day].splice(index, 0, e);
        if (saveForm(() => { S.log[day] = current; })) render();
      });
    },
    'diary-entry'(b) { actions['open-day'](b); actions['quick-entry'](); },
    'open-day'(b) {
      ui.day = b.dataset.day; ui.followToday = ui.day === today();
      ui.view = b.dataset.view === 'act' ? 'act' : 'today';
      render(); window.scrollTo(0, 0);
      if (ui.view === 'act') requestAnimationFrame(() => $('#vMoodCard')?.scrollIntoView({block:'center'}));
    },
    'apply-baseline'() { const b = baseline(); setLimit(b.limit); toast(`Лимит: ${nf(b.limit)} ккал в день`); render(); },
    'goto-limit'() { S.settings.baselineDismissed = true; save(); ui.view = 'more'; render(); setUnfold('setLimit'); setTimeout(() => { const i = $('#sLimit'); i && i.focus(); }, 50); },
    'goto-protein'() { ui.view = 'more'; render(); setUnfold('setProtein'); setTimeout(() => { const i = $('#setProtein'); i && i.scrollIntoView({ block: 'start', behavior: calm() ? 'auto' : 'smooth' }); }, 50); },
    'goto-fiber'() { ui.view = 'more'; render(); setUnfold('setProtein'); requestAnimationFrame(() => $('#setFiberRow').scrollIntoView({ block: 'center' })); },
    'goto-body'() { ui.view = 'body'; render(); window.scrollTo(0, 0); },
    'snooze-weigh'() { S.settings.weighSnooze = today(); save(); renderTips(); },
    'apply-stall'(b) { setLimit(+b.dataset.k); toast(`Новый лимит: ${nf(+b.dataset.k)} ккал`); render(); },
    'dismiss-stall'(b) { S.settings.stallDismissed = b.dataset.d; save(); renderTips(); },
    'save-limit'() {
      const v = num($('#sLimit').value);
      if (!v || v < 800 || v > 6000) { toast('Введи число от 800 до 6000'); return; }
      setLimit(v); toast(`Лимит: ${nf(v)} ккал в день`); render();
    },
    'clear-limit'() { setLimit(null); toast('Лимит убран'); render(); },
    'save-protein'() { const v = num($('#sProtein').value); S.settings.protein = v ? Math.round(v) : null; save(); toast(v ? `Цель по белку: ${Math.round(v)} г` : 'Цель по белку убрана'); render(); },
    'save-fiber'() {
      const grams = readFiber($('#sFiber').value);
      if (Number.isNaN(grams)) { toast('Укажи цель по клетчатке в граммах'); return; }
      S.settings.fiberGoal = grams || null;
      save(); render();
      toast(grams ? `Цель по клетчатке — ${g1(grams)} г` : 'Цель по клетчатке убрана');
    },
    'use-protein'(b) { S.settings.protein = +b.dataset.g; save(); toast(`Цель по белку: ${b.dataset.g} г`); render(); },
    'water-glass'(b) {
      const plan = waterPlan(); if (!plan) return;
      const { count } = waterCell(plan, +b.dataset.i, waterMl(ui.day));
      if (!count) { const v = waterUndo(); if (v) toast('Убрала ' + nf(v) + ' мл'); return; }
      waterAddGlass(plan, count);
    },
    'water-plus'() { const plan = waterPlan(); if (plan) waterAddGlass(plan); },
    'water-minus'() { const v = waterUndo(); if (v) toast(`Убрала ${nf(v)} мл`); },
    'water-add'(b) {
      const v = +b.dataset.v; if (!v) return;
      if (b.dataset.src === 'sheet') closeSheet();
      if (waterAdd(v)) toast(`+${nf(v)} мл воды`);
    },
    'water-del'(b) {
      const i = +b.dataset.i;
      let { base, adds } = waterParts(ui.day);
      if (i < 0) base = 0; else adds.splice(i, 1);
      waterCommit(base, adds);
      glassSheet();
    },
    'water-size'() { glassSheet(); },
    'water-once'() {
      const v = waterInput($('#wOnce').value);
      if (!v || v < 10 || v > 3000) { toast('Сколько выпила — от 10 до 3000 мл'); return; }
      closeSheet();
      if (waterAdd(v)) toast(`+${nf(Math.round(v))} мл воды`);
    },
    'glass-pick'(b) { glassApply(b.dataset.v === 'auto' ? null : +b.dataset.v, b.dataset.src); },
    'glass-save'(b) {
      const inp = b.dataset.src === 'sheet' ? $('#gsIn') : $('#sGlass');
      const v = waterInput(inp && inp.value);
      if (!v || v < GLASS_MIN || v > GLASS_MAX) { toast(`Объём стакана — от ${GLASS_MIN} до ${GLASS_MAX} мл`); return; }
      glassApply(Math.round(v), b.dataset.src);
    },
    'save-water'() {
      const raw = $('#sWater').value.trim();
      if (!raw) {
        if (S.settings.water) { S.settings.water = null; save(); toast('Цель по воде убрана'); render(); }
        else toast('Введи число от 200 до 5000');
        return;
      }
      const v = waterInput(raw);
      if (!v || v < 200 || v > 5000) { toast('Введи число от 200 до 5000'); return; }
      S.settings.water = Math.round(v); save();
      toast(`Вода: ${nf(v)} мл в день`); render();
    },
    'clear-water'() { S.settings.water = null; save(); toast('Цель по воде убрана'); render(); },
    'save-carb'() { const v = num($('#sCarb').value); S.settings.carb = v ? Math.round(v) : null; save(); toast(v ? `Цель по углеводам: ${Math.round(v)} г` : 'Цель по углеводам убрана'); render(); },
    'use-fat'(b) { S.settings.fat = +b.dataset.g; save(); toast(`Цель по жирам: ${b.dataset.g} г`); render(); },
    'use-carb'(b) { S.settings.carb = +b.dataset.g; save(); toast(`Цель по углеводам: ${b.dataset.g} г`); render(); },
    'goto-macros'() { ui.view = 'more'; render(); setUnfold('setProtein'); setTimeout(() => { const i = $('#sFat'); i && i.scrollIntoView({ block: 'center', behavior: calm() ? 'auto' : 'smooth' }); }, 50); },
    'save-fat'() { const v = num($('#sFat').value); S.settings.fat = v ? Math.round(v) : null; save(); toast(v ? `Цель по жирам: ${Math.round(v)} г` : 'Цель по жирам убрана'); render(); },
    'add-food'(b) { foodSheet(b.dataset.name || ''); },
    'my-foods'() { if (S.custom.length) myFoodsSheet(); else foodSheet(''); },
    'edit-food'(b) { foodSheet('', b.dataset.id); },
    'ff-mode'(b) {
      $('#sheet').dataset.ffMode = b.dataset.m;
      $('#sheet').querySelectorAll('[data-act="ff-mode"]').forEach(x => x.setAttribute('aria-pressed', x === b));
      $('#ffNote').textContent = b.dataset.m === 'portion' ? 'Укажи вес порции ниже — пересчитаю на 100 г. Если вес неизвестен, порция будет считаться за 100 г.' : '';
    },
    'ff-del'(b) {
      if (ui.delArm !== 'ff' + b.dataset.id) { ui.delArm = 'ff' + b.dataset.id; b.textContent = 'Точно удалить? Нажми ещё раз'; return; }
      S.custom = S.custom.filter(c => c.id !== b.dataset.id); ui.delArm = null; save(); closeSheet(); render(); toast('Продукт удалён');
    },
    'body-entry'(b) { bodyEntrySheet(b.dataset.id,b.dataset.day); },
    'body-del'(b) {
      if (!b.dataset.armed) { b.dataset.armed = '1'; b.textContent = 'Точно удалить? Нажми ещё раз'; return; }
      S.body = S.body.filter(x => b.dataset.id ? x.id !== b.dataset.id : x.d !== b.dataset.day); ui.delArm = null; save(); closeSheet(); render(); toast('Замер удалён');
    },
    howto() { howtoSheet(false); },
    'onb-start'() { S.settings.onboarded = true; save(); closeSheet(); setTimeout(() => $('#food').focus(), 80); },
    'onb-limit'() { S.settings.onboarded = true; save(); closeSheet(); ui.view = 'more'; render(); setUnfold('setLimit'); setTimeout(() => { const i = $('#sLimit'); i && i.focus(); }, 80); },
    'sheet-close'() { closeSheet(); },
    // --- привычки ---
    'hb-open'() { ui.view = 'habits'; ui.hbFollow = true; ui.hbMode = 'day'; render(); window.scrollTo(0, 0); },
    'hb-mode'(b) { ui.hbMode = b.dataset.m; render(); },
    'hb-day'(b) { ui.hbDay = b.dataset.day; ui.hbFollow = ui.hbDay === today(); render(); },
    'hb-wk'(b) { ui.hbRep = Math.min(0, Math.max(-52, (ui.hbRep || 0) + +b.dataset.d)); render(); },
    'hb-tap'(b) {
      const h = hbFind(b.dataset.id); if (!h) return;
      const d = ui.hbDay || today();
      if (h.type === 'auto') { toast(h.src === 'steps' ? 'Шаги отметятся сами, когда наберётся цель' : 'Вода отметится сама, когда наберёшь цель на «Сегодня»'); return; }
      if (h.type === 'timer') { if (hbDone(h, d)) hbSet(h, d, 0); else if (d === today()) hbTimer(h.id, d); else hbSet(h, d, h.target, b); return; }
      if (h.type === 'count') { const v = +hbVal(h, d) || 0; 
        if (v >= h.target) return;
        hbSet(h, d, v+1, b);
        toast(v+1 === h.target ? 'Цель выполнена!' : (v+1)+' из '+h.target, () => {
          if (hbFind(h.id) === h && +hbVal(h,d) === v+1) hbSet(h,d,v);
        }); return; }
      hbSet(h, d, !hbDone(h, d), b);
    },
    'hb-detail'(b) { hbDetail(b.dataset.id); },
    'hb-month'(b) { const m = toDate(ui.hbCal); m.setMonth(m.getMonth() + +b.dataset.d, 1); ui.hbCal = iso(m); const y = $('#sheet').scrollTop; hbDetail(b.dataset.id, true); $('#sheet').scrollTop = y; },
    'hb-cal'(b) { const h = hbFind(b.dataset.id); if (!h) return; const d = b.dataset.day; hbSet(h, d, hbDone(h, d) ? 0 : hbFull(h)); const y = $('#sheet').scrollTop; hbDetail(h.id, true); $('#sheet').scrollTop = y; },
    'hb-edit'(b) { hbForm(b.dataset.id); },
    'hb-new'() { hbForm(); },
    'hb-quick'(b) { const p = hbTplList()[+b.dataset.v]; if (!p) return; hbEditId = null; hbCreate(hbFromTpl(p)); },
    'hbf-tpl'(b) { const p = hbTplList()[+b.dataset.v]; if (!p) return; hbF = hbFromTpl(p); hbFormDraw(); },
    'hbf-emo'(b) { hbF.emo = b.dataset.v; hbFormDraw(); },
    'hbf-c'(b) { hbF.c = b.dataset.v; hbFormDraw(); },
    'hbf-type'(b) { hbF.type = b.dataset.v; if (hbF.type === 'timer' && !HB_MINS.includes(hbF.target)) hbF.target = 10; if (hbF.type === 'count' && !(hbF.target >= 1 && hbF.target <= 99)) hbF.target = 10; hbFormDraw(); },
    'hbf-tg'(b) { hbF.target = Math.max(1, Math.min(99, (hbF.target || 1) + +b.dataset.d)); hbFormDraw(); },
    'hbf-min'(b) { hbF.target = +b.dataset.v; hbFormDraw(); },
    'hbf-sk'(b) { const s = hbF.sched; s.k = b.dataset.v; if (s.k === 'weekly') s.n = Math.min(6, Math.max(1, s.n || 3)); if (s.k === 'every') s.n = Math.max(2, Math.min(14, s.n || 2)); if (!Array.isArray(s.days) || !s.days.length) s.days = [0, 2, 4]; hbFormDraw(); },
    'hbf-wd'(b) { const i = +b.dataset.v, d = hbF.sched.days; hbF.sched.days = d.includes(i) ? (d.length > 1 ? d.filter(x => x !== i) : d) : d.concat(i); hbFormDraw(); },
    'hbf-sn'(b) { const s = hbF.sched, ev = s.k === 'every'; s.n = Math.max(ev ? 2 : 1, Math.min(ev ? 14 : 6, (s.n || 1) + +b.dataset.d)); hbFormDraw(); },
    'hbf-tod'(b) { hbF.tod = b.dataset.v; hbFormDraw(); },
    'hbf-save'() { if (!hbF.name.trim()) { $('#hbErr').textContent = 'Назови привычку — например, «Растяжка»'; $('#hbName').focus(); return; } hbCreate(hbF); },
    'hbf-del'(b) {
      if (!b.dataset.armed) { b.dataset.armed = '1'; b.textContent = 'Точно удалить? Стразики останутся'; return; }
      const h = hbFind(b.dataset.id); if (!h) return; hbFreezeAuto(h); h.archived = true; save(); closeSheet(); render(); toast(`Привычка «${h.name}» удалена`);
    },
    undo() { const el = $('#toast'); const f = el._undo; el.hidden = true; el._undo = null; if (f) f(); },
    export() { exportData(); },
    import() { $('#importFile').value = ''; $('#importFile').click(); },
    wipe() { ui.delArm = 'all'; renderMore(); },
    'wipe-cancel'() { ui.delArm = null; renderMore(); },
    'wipe-confirm'() { try { localStorage.removeItem(AI_STORE); } catch (e) { /* нет доступа */ } clearPhoto(); S = blank(); S.settings.onboarded = true; winterJewels?.restore(); ui.delArm = null; save(); ui.draft = []; $('#food').value = ''; bearApply(); render(); toast('Все данные удалены'); },
    'import-confirm'() { const d = $('#sheet')._import; if (!d) return; S = Object.assign(blank(), d, { settings: Object.assign(blank().settings, d.settings || {}) }); hbMigrateArchives(); winterJewels?.restore(); save(); closeSheet(); bearApply(); render(); toast('Данные восстановлены'); },
  };


  Object.assign(actions, {
    'goto-act'() { ui.view = 'act'; render(); window.scrollTo(0, 0); },
    'act-day'(b) { ui.day = b.dataset.day; ui.followToday = ui.day === today(); render(); },
    'steps-save'() {
      const input = $('#stepsIn');
      const raw = input.value.trim().replace(/[\s\u00a0\u202f]/g, '');
      const v = Number(raw);
      if (raw && (!/^\d+$/.test(raw) || v > 100000)) {
        toast('Укажи целое число от 0 до 100 000');
        input.focus();
        return;
      }
      const d = ui.day, prev = actDay(d).steps;
      if (!v && !prev) { toast('Введи число шагов'); input.focus(); return; }
      actDayMut(d).steps = v || null; save(); render();
      const G = S.settings.stepGoal;
      toast(v ? (G && v >= G ? 'Цель по шагам выполнена' : 'Шаги сохранены') : 'Шаги убраны',
        prev && prev !== v ? () => { actDayMut(d).steps = prev; save(); render(); } : null,
        !!(v && G && v >= G));
    },
    'step-goal-apply'(b) { S.settings.stepGoal = +b.dataset.g; save(); render(); toast(`Цель: ${nf(+b.dataset.g)} шагов`); },
    theme(b) {
      themeSet(b.dataset.t);
      document.querySelectorAll('#setLook [data-act="theme"]').forEach(el => el.setAttribute('aria-pressed', el === b));
      settingValues();
    },
    'greet-on'(b) { const g = G(); if (!g) return; const p = g.prefs(); p.on = b.dataset.on === '1'; g.setPrefs(p); $('#setLook').innerHTML = lookCard(); toast(p.on ? 'Приветствие включено' : 'Приветствие выключено'); },
    'save-gname'() { const g = G(); if (!g) return; const p = g.prefs(); p.name = $('#sGName').value.trim().slice(0, 24); g.setPrefs(p); $('#sGName').value = $('#sGName').defaultValue = p.name; toast(p.name ? 'Имя сохранено' : 'Приветствие будет без имени'); },
    'greet-mode'(b) {
      const g = G(), value = b.dataset.mode;
      const option = greetingModes.find(([key])=>key===value);
      if (!g || !option) return;
      if (!g.setPrefs({...g.prefs(), mode:value})) return toast('Не удалось сохранить выбор');
      b.parentElement.querySelectorAll('button').forEach(button=>button.setAttribute('aria-pressed',String(button===b)));
      $('#greetModeHint').textContent = option[2];
    },
    'greet-preview'() { const g = G(); if (!g) return; const p = g.prefs(), n = $('#sGName') && $('#sGName').value.trim(); if (n && n !== p.name) { p.name = n.slice(0, 24); g.setPrefs(p); } g.showNext(); },
    'save-stepgoal'() { const v = num($('#sStepGoal').value); S.settings.stepGoal = v ? Math.round(v) : null; save(); render(); toast(v ? `Цель: ${nf(v)} шагов` : 'Цель по шагам убрана'); },
    'wk-new'(b) { wk = { id: null, d: ui.day, type: b.dataset.type, min: '', int: 'm', note: '', ex: b.dataset.type === 'strength' ? [{ n: '', sets: [{ w: '', r: '' }] }] : [] }; wkSheet(); },
    'wk-type'(b) { wk.type = b.dataset.type; if (wk.type === 'strength' && !wk.ex.length) wk.ex.push({ n: '', sets: [{ w: '', r: '' }] }); wkSheet(); },
    'wk-min'(b) { wk.min = +wk.min === +b.dataset.m ? '' : b.dataset.m; wkSheet(); },
    'wk-int'(b) { wk.int = b.dataset.i; wkSheet(); },
    'wk-ex-add'() { wk.ex.push({ n: '', sets: [{ w: '', r: '' }] }); wkSheet(`.exname[data-ex="${wk.ex.length - 1}"]`); },
    'wk-ex-del'(b) { wk.ex.splice(+b.dataset.ex, 1); wkSheet(); },
    'wk-set-add'(b) { const e = wk.ex[+b.dataset.ex]; const l = e.sets[e.sets.length - 1] || { w: '', r: '' }; e.sets.push({ w: l.w, r: l.r }); wkSheet(`.sw[data-ex="${b.dataset.ex}"][data-set="${e.sets.length - 1}"]`); },
    'wk-set-del'(b) { const e = wk.ex[+b.dataset.ex]; e.sets.splice(+b.dataset.set, 1); if (!e.sets.length) e.sets.push({ w: '', r: '' }); wkSheet(); },
    'wk-ex-copy'(b) { const e = wk.ex[+b.dataset.ex]; const L = lastSets(e.n, wk.d, wk.id); if (!L) return; e.sets = L.sets.map(s => ({ w: s.w != null ? String(s.w).replace('.', ',') : '', r: s.r != null ? String(s.r) : '' })); wkSheet(); },
    'wk-save'() {
      if (!wk || sheetClosing()) return;
      const clean = value => String(value ?? '').trim();
      const whole = value => /^\d+$/.test(clean(value)) && Number.isSafeInteger(+value) && +value > 0;
      const invalid = (selector,message) => { $(selector)?.focus(); toast(message); };
      if (clean(wk.min) && !whole(wk.min)) return invalid('#wkMin','Укажи целое число минут');
      if (wk.type === 'strength') {
        for (const [i,exercise] of wk.ex.entries()) {
          for (const [j,set] of exercise.sets.entries()) {
            const field = `[data-ex="${i}"][data-set="${j}"]`;
            if ((clean(set.w) || clean(set.r)) && !exercise.n.trim())
              return invalid(`.exname[data-ex="${i}"]`,'Добавь название упражнения');
            if (clean(set.w) && (!/^\d+(?:[.,]\d+)?$/.test(clean(set.w)) || num(set.w) == null))
              return invalid('.sw'+field,'Проверь вес в подходе');
            if (clean(set.r) && !whole(set.r)) return invalid('.sr'+field,'Укажи целое число повторов');
          }
        }
      }
      const minV = num(wk.min);
      const rec = {
        id: wk.id || uid(), t: Date.now(), type: wk.type, min: minV ? Math.round(minV) : null, int: wk.int, note: String(wk.note || '').trim(),
        ex: wk.type === 'strength' ? wk.ex.filter(e => e.n.trim()).map(e => ({ n: e.n.trim(), sets: e.sets.map(s => ({ w: num(s.w), r: num(s.r) != null ? Math.round(num(s.r)) : null })).filter(s => s.w != null || s.r != null) })) : [],
      };
      const day = actDayMut(wk.d);
      const i = day.w.findIndex(x => x.id === rec.id);
      if (i >= 0) day.w[i] = rec; else day.w.push(rec);
      const isNew = i < 0;
      save(); closeSheet(); render();
      if (isNew) gemToast(rec.id); else toast('Сохранено');
    },
    'wk-open'(b) { wkDetail(b.dataset.day, b.dataset.id); },
    'wk-edit'(b) { const w = actDay(b.dataset.day).w.find(x => x.id === b.dataset.id); if (!w) return; wk = wkFromRecord(w, b.dataset.day); wkSheet(); },
    'wk-repeat'(b) {
      const w = actDay(b.dataset.day).w.find(x => x.id === b.dataset.id); if (!w) return;
      const copy = JSON.parse(JSON.stringify(w)); copy.id = uid(); copy.t = Date.now(); copy.note = '';
      actDayMut(today()).w.push(copy); save(); closeSheet(); render(); gemToast(copy.id);
    },
    'wk-del'(b) {
      if (!b.dataset.armed) { b.dataset.armed = '1'; b.textContent = 'Точно удалить? Нажми ещё раз'; return; }
      const day = actDayMut(b.dataset.day); day.w = day.w.filter(x => x.id !== b.dataset.id);
      ui.delArm = null; save(); closeSheet(); render(); toast('Тренировка удалена');
    },
  });


  Object.assign(actions, {
    photo() {
      if (window.foodScanner) return window.foodScanner({catalogSearch,paid:OPENAI_ENABLED,ready:async()=>{await aiReady;return OPENAI_ENABLED},openSheet,closeSheet,photoKey,downscale,photoRequest,parseAi,addEntries,uid,
        state:()=>S,ui,render,toast,undoAdd,settings:()=>actions['goto-ai'](),
        sendToDraft(items,note,file) {
          clearPhoto();
          ui.photo = {file,url:URL.createObjectURL(file),state:'done',note};
          ui.photoItems=items;
          closeSheet();reparse();
          setTimeout(()=>$('#preview')?.scrollIntoView({block:'center'}),250);
        }});

      if (!photoKey()) {
        openSheet(`<div class="hero">${bearSvg()}<h2>Фото еды</h2></div>
          <p class="small">Введи код доступа один раз в настройках. Выбранные снимки будут отправляться в Cloudflare Workers AI для оценки КБЖУ и клетчатки.</p>
          <div class="stack"><button class="btn block" data-act="goto-ai">Открыть настройки</button><button class="btn plain block" data-act="sheet-close">Позже</button></div>`);
        return;
      }
      const f = $('#photoFile'); f.value = ''; f.click();
    },
    'goto-ai'() { closeSheet(); ui.view = 'more'; render(); setUnfold('setAi'); setTimeout(() => { const c = $('#setAi'); c && c.scrollIntoView({ block: 'start', behavior: calm() ? 'auto' : 'smooth' }); }, 60); },
    'photo-retry'() { analyzePhoto(); },
    'photo-del'() { clearPhoto(); reparse(); },
    async 'ai-save'(b) {
      const input = $('#aiKey'), code = input.value.trim(), result = $('#aiRes');
      if (!/^[a-f0-9]{48}$/.test(code)) { result.textContent = 'Вставь код распознавания целиком.'; return; }
      b.disabled = true; result.textContent = 'Проверяю доступ…';
      try {
        await aiReady; await photoRequest(code,null,OPENAI_ENABLED);
        if (!input.isConnected || input.value.trim() !== code) return;
        try { localStorage.setItem(AI_STORE, JSON.stringify({photoCode:code})); }
        catch { result.textContent = 'Не получилось сохранить код.'; return; }
        $('#setAi').innerHTML = aiCard(); setFolds();
        $('#aiRes').textContent = 'Доступ подключён. Теперь можно выбрать фото на экране «Сегодня».';
      } catch(e) { result.textContent = e.message; }
      finally { b.disabled = false; }
    },
    async 'ai-test'() {
      const result = $('#aiRes'); result.textContent = 'Проверяю…';
      try { await aiReady; await photoRequest(photoKey(),null,OPENAI_ENABLED); result.textContent = OPENAI_ENABLED?'Доступ к серверу OpenAI подключён.':'Работает Cloudflare. Сервер OpenAI пока недоступен.'; }
      catch(e) { result.textContent = e.message; }
    },
    'ai-clear'(b) {
      if (ui.delArm !== 'ai') { ui.delArm = 'ai'; b.textContent = 'Точно удалить?'; return; }
      ui.delArm = null; localStorage.removeItem(AI_STORE); $('#setAi').innerHTML = aiCard(); setFolds(); toast('Код удалён');
    },
  });

  $('#photoFile').addEventListener('change', ev => {
    const file = ev.target.files && ev.target.files[0]; if (!file) return;
    clearPhoto();
    ui.photo = { file, url: URL.createObjectURL(file), state: 'loading' };
    ui.photoItems = [];
    if (ui.view !== 'today') { ui.view = 'today'; render(); }
    reparse();
    setTimeout(() => { const p = $('#preview'); p && p.scrollIntoView({ block: 'nearest', behavior: calm() ? 'auto' : 'smooth' }); }, 50);
    analyzePhoto();
  });


  async function exportData() {
    const json = JSON.stringify({ app: 'porcia', v: 1, exported: new Date().toISOString(), data: S });
    const name = 'porcia-' + today() + '.json';
    const done = () => { S.settings.lastBackup = today(); save(); if (ui.view === 'more') renderMore(); };
    try {
      const file = new File([json], name, { type: 'application/json' });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({ files: [file], title: 'Порция — копия данных' });
        done(); toast('Копия сохранена'); return;
      }
    } catch (e) { if (e && e.name === 'AbortError') return; }
    try {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([json], { type: 'application/json' }));
      a.download = name; document.body.appendChild(a); a.click();
      setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
      done(); toast('Файл копии скачан');
    } catch (e) { toast('Не получилось сохранить файл'); }
  }

  $('#importFile').addEventListener('change', ev => {
    const file = ev.target.files && ev.target.files[0]; if (!file) return;
    const rd = new FileReader();
    rd.onload = () => {
      try {
        const obj = JSON.parse(rd.result);
        const d = obj && obj.app === 'porcia' ? obj.data : null;
        if (!d || typeof d.log !== 'object') throw new Error('bad');
        const nDays = Object.keys(d.log).filter(k => d.log[k] && d.log[k].length).length;
        openSheet(`<h2>Восстановить копию?</h2><p class="small">Копия от ${obj.exported ? fmtLong(iso(new Date(obj.exported))) : 'неизвестной даты'}: ${nDays} ${plural(nDays, 'день', 'дня', 'дней')} записей, ${(d.body || []).length} замеров. Текущие данные на телефоне заменятся.</p>
          <div class="stack"><button class="btn block" data-act="import-confirm">Восстановить</button><button class="btn plain block" data-act="sheet-close">Отмена</button></div>`);
        $('#sheet')._import = d;
      } catch (e) { toast('Это не файл копии «Порции»'); }
    };
    rd.readAsText(file);
  });

  Object.assign(actions, {
    'strip-day'(b) {
      ui.day = b.dataset.day; ui.followToday = ui.day === today(); render();
      $('#weekStrip [aria-pressed=true]')?.focus({preventScroll:true});
    },
    'quick-entry'() {
      if(holidayOn(ui.day))return toast('Пауза включена в настройках праздников');
      $('#food').focus({preventScroll:true});
      $('#food').scrollIntoView({block:'center',behavior:calm()?'auto':'smooth'});
    },
    'meal-add'(b) {
      ui.meal = b.dataset.m; ui.mealTouched = true; renderMeals(); renderPreview(); renderQuick();
      $('#food').focus({ preventScroll: true });
      $('#food').scrollIntoView({ block: 'center', behavior: calm() ? 'auto' : 'smooth' });
    },
    'goal-weight'() {
      const G = S.settings.goalWeight;
      openSheet(`<h2>Целевой вес</h2><p class="muted small" style="margin:0">Появится на графике пунктиром, а над ним — сколько пути уже пройдено.</p>
        <div class="stack"><div class="setrow"><label class="field"><span>Вес, кг</span><input id="gwIn" type="text" inputmode="decimal" value="${G ? String(G).replace('.', ',') : ''}" placeholder="например, 55"></label><button class="btn" data-act="goal-weight-save">Сохранить</button></div>
        ${G ? '<button class="btn plain block" data-act="goal-weight-clear">Убрать цель</button>' : ''}</div>`);
    },
    'goal-weight-save'() {
      const v = num($('#gwIn').value);
      if (!v || v < 30 || v > 250) { toast('Проверь вес — похоже на опечатку'); return; }
      S.settings.goalWeight = Math.round(v * 10) / 10; save(); closeSheet(); render(); toast(`Цель: ${g1(S.settings.goalWeight)} кг`);
    },
    'goal-weight-clear'() { S.settings.goalWeight = null; save(); closeSheet(); render(); toast('Цель по весу убрана'); },
  });

  Object.assign(actions, {
    ask(b) {
      const o = askNow && askNow.o[+b.dataset.i]; if (!o) return;
      askNow = null; const r = o[1]();
      if (typeof r === 'string') bearSay(r); else bearHush();
    },
    'breath-go'() { breathRun(); },
    'stretch-go'() { stretchRun(); },
    'breath-done'() { breathStop(); closeSheet(); if (ui.view === 'today') setTimeout(() => { bearHeart(); bearSay(pick(['Мне тоже стало спокойнее','Повторим как-нибудь ещё?', 'Ты молодец, что нашла минутку для себя'])); }, 350); },
    'xg-pal'(b) { xmasSet({ gar: b.dataset.k }); },
    'xg-mode'(b) { xmasSet({ mode: b.dataset.k }); },
    'bear-call'(b) { if (b.dataset.k === 'quiet') quietOpen(); else if (b.dataset.k === 'stretch') stretchOpen(); else breathOpen(); },
    'bear-tap'() { if (hugFired) { hugFired = false; return; } if (ui.view === 'today') { const b = $('#bearBubble'); if (b && !b.hidden && !b.classList.contains('out')) bearHush(); else bearSay(); } },
    'bear-prev'(b) { bearHop(b); },
    'bear-night'(b) { ui.bearNight = b.dataset.n === '1'; bearRerender(); },
    'bear-color'(b) { bearSet({ c: b.dataset.c }); bearRerender(); bearHop($('.bearprev')); },
    'bear-acc'(b) { const B = bearCfg(); B.a[b.dataset.a] = B.a[b.dataset.a] ? 0 : 1; bearSet({ a: B.a }); bearRerender(); bearHop($('.bearprev')); },
    whatsnew() { closeSheet(); setTimeout(() => whatsNew(true), 230); },
    'new-year'(){openNewYear()},
    'bday-card'() { bdayCard(); },
    'ward-tab'(b) { ui.wardTab = b.dataset.t; bearRerender(); },
    'bear-coat'(b) { bearSet({ coat: b.dataset.k }); bearRerender(); bearHop($('.bearprev')); },
    'bear-eyes'(b) { bearSet({ eyes: b.dataset.k }); bearRerender(); bearHop($('.bearprev')); },
    'bear-neck'(b) { bearSet({ neck: b.dataset.k }); bearRerender(); bearHop($('.bearprev')); },
    'bear-item'(b) { bearSet({ item: b.dataset.k }); bearRerender(); bearHop($('.bearprev')); },
    'bear-col'(b) { const B = bearCfg(); bearSet({ col: Object.assign({}, B.col, { [b.dataset.k]: b.dataset.v }) }); bearRerender(); bearHop($('.bearprev')); },
    'bear-look'(b) {
      const L = LOOKS.find(x => x.k === b.dataset.k); if (!L) return;
      const B = bearCfg();
      bearSet(Object.assign({}, L.set, { col: Object.assign({}, B.col, L.col || {}) }));
      bearRerender(); bearHop($('.bearprev'));
      toast(L.k === 'base' ? 'Мишка переоделся в обычное' : `Образ «${L.n}»`);
    },
    'bear-hat'(b) { bearSet({ hat: b.dataset.k }); bearRerender(); bearHop($('.bearprev')); },
    'bear-scarf'(b) { bearSet({ scarf: b.dataset.k }); bearRerender(); bearHop($('.bearprev')); },
    'bear-sample'(b) {
      const all = BEAR_SAY[b.dataset.p], prev = ui.bearSample;
      let txt = all[Math.floor(Math.random() * all.length)];
      if (txt === prev && all.length > 1) txt = all[(all.indexOf(txt) + 1) % all.length];
      ui.bearSample = txt;
      bearRerender(); bearHop($('.bearprev'));
    },
    'bear-talk'(b) { bearSet({ talk: b.dataset.on === '1' }); bearRerender(); },
    stars(b) { bearSet({ stars: b.dataset.on === '1' }); $('#setLook').innerHTML = lookCard(); },
    season(b) { bearSet({ season: b.dataset.on === '1' }); $('#setLook').innerHTML = lookCard(); if (b.dataset.on !== '1') { const w = document.querySelector('body > .wx'); if (w) w.remove(); } },
    'season-try'(b) { if (!wxPlay(b.dataset.s, { dur: 14e3 })) { toast('Анимации отключены в настройках устройства'); return; } toast({ autumn: 'Летят листья — смотри по краям и между карточками', winter: 'Пошёл снег — смотри по краям', spring: 'Летят лепестки — смотри по краям', summer: 'Солнечные искорки — смотри по краям' }[b.dataset.s]); },
  });
  // кнопки в облачке-вопросе работают как обычные data-act; нажатие на текст — «потом»
  $('#bearBubble').addEventListener('click', ev => { if (ev.target.closest('button')) return; ev.stopPropagation(); askNow = null; bearHush(); });
  // обнимашки: подержать палец на мишке полсекунды
  let hugFired = false, hugTimer = null;
  (function () {
    const view = $('#v-today');
    let active = null;
    const stop = () => clearTimeout(hugTimer);
    view.addEventListener('pointerdown', ev => {
      if (!ev.target.closest('.peek,.story-hit-bear')) return;
      if (ev.button !== 0 || (active && active.pointerId !== ev.pointerId)) return;
      hugFired = false;
      stop();
      active = ev;
      hugTimer = setTimeout(() => { if (ui.view === 'today') { hugFired = true; bearHug(); } }, 550);
    });
    document.addEventListener('pointermove',ev => {
      if (active?.pointerId === ev.pointerId && Math.hypot(ev.clientX - active.clientX,ev.clientY - active.clientY) > 10) stop();
    });
    ['pointerup', 'pointercancel'].forEach(type => document.addEventListener(type,ev => {
      if (active?.pointerId !== ev.pointerId) return;
      stop();
      active = null;
    }));
    ['contextmenu','selectstart'].forEach(type => view.addEventListener(type,ev => {
      if (ev.target.closest?.('.peek,.story-art,.story-dialog-slot')) ev.preventDefault();
    }));
  })();

  // ---------- События ----------
  const KEEP_FOCUS = new Set(['photo', 'meal', 'draft-del', 'es-step', 'es-meal', 'ff-mode', 'wk-type', 'wk-int', 'wk-set-add', 'wk-ex-add', 'wk-set-del', 'wk-ex-del', 'wk-ex-copy']);
  document.addEventListener('click', ev => {
    const tab = ev.target.closest('.tab');
    if (tab && tab.dataset.tab === 'today' && ui.view !== 'today') setTimeout(() => bearMaybe(false), 450);
    if (tab) {
      if (document.activeElement?.matches('input, textarea')) document.activeElement.blur();
      document.body.classList.remove('kb');
      ui.view = tab.dataset.tab; ui.delArm = null; if ((ui.view === 'today' || ui.view === 'act') && ui.followToday) ui.day = today(); render(); window.scrollTo(0, 0); return; }
    if (sheetClosing() && ev.target.closest('#backdrop')) return;
    if (ev.target === $('#backdrop')) { closeSheet(); return; }
    const b = ev.target.closest('[data-act]');
    if (!b) return;
    const fn = actions[b.dataset.act];
    if (!fn) return;
    if (b.tagName === 'BUTTON' && b.type === 'submit') ev.preventDefault();
    // На iPhone нажатие кнопки не убирает клавиатуру — убираем сами
    const ae = document.activeElement;
    if (ae && ae.matches('input, textarea') && !KEEP_FOCUS.has(b.dataset.act)) { ae.blur(); document.body.classList.remove('kb'); }
    fn(b);
  });

  let parseTimer = null;
  $('#food').addEventListener('input', () => { clearTimeout(parseTimer); parseTimer = setTimeout(reparse, 160); autoGrow(); });
  $('#food').addEventListener('keydown', ev => {
    if (ev.key === 'Enter' && !ev.shiftKey && !ev.isComposing) { ev.preventDefault(); commitDraft(); }
  });
  function autoGrow() { const t = $('#food'); t.style.height = 'auto'; t.style.height = Math.min(200, Math.max(76, t.scrollHeight + 2)) + 'px'; }

  // Правка граммов в предпросмотре — без перерисовки, чтобы не терять фокус
  $('#preview').addEventListener('input', ev => {
    if (ev.target.matches('[data-fiber-idx]')) {
      const item = ui.draft[+ev.target.dataset.fiberIdx];
      if (item) item.fiberText = ev.target.value;
      refreshPhotoValues();
      ev.target.setAttribute('aria-invalid', String(Number.isNaN(readFiber(ev.target.value))));
      return;
    }
    const inp = ev.target.closest('.gram input'); if (!inp) return;
    const idx = +inp.dataset.idx; const it = ui.draft[idx]; if (!it || !(it.fid || it.ph)) return;
    it.gramText = inp.value;
    if (!validPortion(inp)) return;
    const food = itemFood(it); const g = Math.max(1, Math.round(num(inp.value) || 0));
    if (!food || !num(inp.value)) return;
    if (it.ai && ui.photo) {
      ui.photo.note = 'Пересчитано по указанному весу.';
      const note = $('#preview .phrow .small');
      if (note) note.textContent = 'Оценка по фото. Проверь вес и состав. ' + ui.photo.note;
    }
    const n = C.nutrientsFor(food, g);
    Object.assign(it, { grams: g, ...n, label: labelFor(food, g) + (it.ai ? ' (по фото)' : '') });
    const fiber = document.querySelector(`[data-fiber-idx="${idx}"]`);
    if (fiber) fiber.placeholder = (foodOf(it.fid)?.approximate ? '≈ ' : '') + (fiberInput(it.fiber) || '—');
    const sub = document.querySelector(`[data-sub="${idx}"]`);
    if (sub && it.ai) sub.textContent = nf(it.kcal)+' ккал';
    else if (sub) sub.innerHTML = `<span class="num">${nf(it.kcal)}</span> ккал  <span class="pr">белок ${g1(it.p)} г</span>`;
    const t = previewTotals();
    if ($('#ptK')) $('#ptK').textContent = nf(t.kcal);
    if ($('#ptP')) $('#ptP').textContent = g1(t.p);
    refreshPhotoValues();
  });

  document.addEventListener('input', ev => {
    const el = ev.target;
    if (wk && $('#sheet').contains(el)) {
      if (el.classList.contains('exname')) wk.ex[+el.dataset.ex].n = el.value;
      else if (el.classList.contains('sw')) wk.ex[+el.dataset.ex].sets[+el.dataset.set].w = el.value;
      else if (el.classList.contains('sr')) wk.ex[+el.dataset.ex].sets[+el.dataset.set].r = el.value;
      else if (el.id === 'wkNote') wk.note = el.value;
      else if (el.id === 'wkMin') {
        wk.min = el.value;
        $('#sheet').querySelectorAll('[data-act="wk-min"]').forEach(x => x.setAttribute('aria-pressed', 'false'));
        const k = wkKcal(wk, wk.d); const kc = $('#wkKcal');
        if (kc) kc.textContent = workoutCostHint(k);
      }
    }
    if (ev.target.id === 'hW' || ev.target.id === 'hBf') updateProteinHelper();
    if (ev.target.id === 'sWater') updateWaterHint();
    if (ev.target.id === 'esG') { validPortion(ev.target); const e = dayItems(ui.day).find(x => x.id === $('#sheet').querySelector('[data-act="es-save"]').dataset.id); updateEntrySheetInfo(e, e && itemFood(e)); }
  });

  document.addEventListener('change', ev => {
    const el = ev.target;
    if (wk && el.classList && el.classList.contains('exname')) {
      const i = +el.dataset.ex; const h = $('#sheet').querySelector(`[data-hint="${i}"]`);
      const key = el.value.trim().toLowerCase();
      if (!h || h.dataset.key === key) return; // не пересоздаём кнопку «Повторить», пока по ней нажимают
      h.dataset.key = key;
      const L = lastSets(el.value, wk.d, wk.id);
      h.innerHTML = L ? `В прошлый раз, ${fmtLong(L.d)}: ${esc(setsTxt(L.sets))} <button class="linkbtn" data-act="wk-ex-copy" data-ex="${i}">Повторить</button>` : '';
    }
  });

  document.addEventListener('submit', ev => {
    ev.preventDefault();
    if (ev.target.id === 'bodyForm') {
      const d = $('#bDate').value || today();
      const rec = { id: uid(), d, w: num($('#bW').value), waist: num($('#bWaist').value), hips: num($('#bHips').value), chest: num($('#bChest').value), belly: num($('#bBelly').value) };
      for (const field of $('#bodyForm').querySelectorAll('[inputmode="decimal"]')) {
        const raw = field.value.trim();
        if (raw && (!/^\d+(?:[.,]\d+)?$/.test(raw) || !num(raw))) {
          field.focus(); toast('Проверь число в поле «' + field.labels[0].innerText.trim() + '»'); return;
        }
      }
      if (!rec.w && !rec.waist && !rec.hips && !rec.chest && !rec.belly) { toast('Заполни хотя бы одно поле замера'); return; }
      if (rec.w && (rec.w < 25 || rec.w > 300)) { toast('Проверь вес — похоже на опечатку'); return; }
      const previous = S.body.find(x => x.d === d);
      if (previous) {
        for (const key of ['w','waist','hips','chest','belly']) rec[key] ??= previous[key] ?? null;
        rec.id = previous.id || rec.id;
      }
      const oldBody = S.body;
      S.body = S.body.filter(x => x.d !== d);
      S.body.push(rec);
      if (!saveForm(() => { S.body = oldBody; })) return;
      ['#bW', '#bWaist', '#bHips', '#bChest', '#bBelly'].forEach(s => $(s).value = '');
      $('#bDate').value = today();
      renderBody();
      toast(previous ? 'Замер обновлён' : 'Замер сохранён', previous ? () => {
        S.body = S.body.map(x => x.id === rec.id ? previous : x);
        save(); renderBody();
      } : null);
    }
    if (ev.target.id === 'foodForm' && !sheetClosing()) {
      const name = $('#ffName').value.trim();
      let k = num($('#ffK').value), p = num($('#ffP').value) || 0, f = num($('#ffF').value) || 0, c = num($('#ffC').value) || 0;
      let fiber = readFiber($('#ffFiber').value);
      const portion = Math.round(num($('#ffPortion').value) || 0) || null;
      const unit = Math.round(num($('#ffUnit').value) || 0) || null;
      if (!name) { toast('Напиши название'); return; }
      if (k == null) { toast('Укажи калории'); return; }
      if (Number.isNaN(fiber)) { toast('Проверь клетчатку — укажи граммы или оставь поле пустым'); return; }
      if ($('#sheet').dataset.ffMode === 'portion') {
        const base = portion || 100;
        const r = 100 / base; k *= r; p *= r; f *= r; c *= r;
        if (fiber != null) fiber *= r;
      }
      const id = $('#sheet').dataset.ffId || 'my:' + uid();
      const old = S.custom.find(x => x.id === id);
      const aliases = (old && old.aliases ? old.aliases.slice() : []);
      const pre = ($('#sheet').dataset.ffPrefill || '').trim();
      if (pre && pre.toLowerCase() !== name.toLowerCase() && !aliases.includes(pre)) aliases.push(pre);
      const rec = { id, name, aliases, ...(old?.barcode ? {barcode:old.barcode} : {}), kcal: Math.round(k * 10) / 10, p: Math.round(p * 10) / 10, f: Math.round(f * 10) / 10, c: Math.round(c * 10) / 10, fiber, portion: portion || (unit || 100), unit };
      const i = S.custom.findIndex(x => x.id === id);
      if (i >= 0) S.custom[i] = rec; else S.custom.unshift(rec);
      save(); closeSheet(); toast('Продукт сохранён');
      if (ui.view === 'today') { reparse(); renderFoodTools(); } else render();
    }
  });

  // Прячем нижнюю панель, пока открыта клавиатура
  function syncKeyboard() {
    const el = document.activeElement;
    const editing = el && !el.readOnly && !el.closest('[hidden], [inert]') &&
      (el.tagName === 'TEXTAREA' || (el.tagName === 'INPUT' &&
       ['text','number','email','tel','password','url','search'].includes(el.type)));
    const vv = window.visualViewport;
    const open = !vv || window.innerHeight - vv.height * vv.scale > 100;
    document.body.classList.toggle('kb', !!editing && open);
  }
  window.visualViewport?.addEventListener('resize', syncKeyboard);
  window.addEventListener('pageshow', syncKeyboard);
  document.addEventListener('visibilitychange', syncKeyboard);
  document.addEventListener('focusin', ev => { syncKeyboard(); if (ev.target.id === 'food') bearLook(true); });
  document.addEventListener('change', ev => { const sw = ev.target.closest && ev.target.closest('input[data-sw]'); if (sw) swChange(sw.dataset.sw, sw.checked); });
  // пауза привычки — переключатель в её карточке
  document.addEventListener('change', ev => {
    const p = ev.target.closest && ev.target.closest('input[data-hbpause]'); if (!p) return;
    const h = hbFind(p.dataset.hbpause); if (!h) return;
    hbSetPaused(h, p.checked); save(); render();
    toast(p.checked ? `«${h.name}» на паузе — дни не считаются пропусками` : `«${h.name}» снова в деле`);
    const y = $('#sheet').scrollTop; hbDetail(h.id, true); $('#sheet').scrollTop = y;
  });
  document.addEventListener('focusout', ev => { if (ev.target.id === 'food') bearLook(false); });
  document.addEventListener('focusout', () => setTimeout(syncKeyboard, 60));

  // После полуночи «Сегодня» переключается на новый день
  let bearHiddenAt = 0;
  document.addEventListener('visibilitychange', () => {

    if (document.visibilityState === 'hidden') bearHiddenAt = Date.now();
    if (document.visibilityState === 'visible') {
      const away = bearHiddenAt ? Date.now() - bearHiddenAt : 0;
      setTimeout(() => { if (away >= 10 * 60e3) bearWhenFree(() => bearMaybe(true), 700); if (S.settings.onboarded) bearWhenFree(bdayCardMaybe, 300); }, 0);
      if (ui.followToday && ui.day !== today() && !ui.draft.length && $('#backdrop').hidden) { ui.day = today(); ui.meal = autoMeal(); render(); }
      else if (!ui.mealTouched && !ui.draft.length) { ui.meal = autoMeal(); if (ui.view === 'today') { renderMeals(); renderPreview(); renderQuick(); } }
    }
  });

  function readingBook(f) {
    return `<svg width="32" height="32" viewBox="0 0 32 32" aria-hidden="true"><path fill="#9475ca" d="M1 7Q8 4 16 8Q24 4 31 7V27Q23 24 16 28Q9 24 1 27Z"/><path fill="#fff1df" d="M3 5Q10 3 16 7Q23 3 29 5V24Q22 22 16 26Q9 22 3 24Z"/><path d="M16 7V26M6 10l7 1m-7 3 7 1m-7 3 7 1m6-8 7-1m-7 5 7-1m-7 5 7-1" stroke="#cda9ad" fill="none"/><path fill="#ed7c9d" d="M21 4h5v${6+14*f}l-2.5-2-2.5 2Z"/></svg>`
  }
  const forms=['love','drop','leaf','cut','wing','kite','moon','orb'];
  const names=['Сердечко','Капля','Лепесток','Бриллиант','Бабочка','Ромб','Месяц','Кружочек'];
  const cuts=['classic','heart','mix'], labels=['Кружочки','Сердечки','Микс'];
  const stone=(id,cl='')=>`<svg class="${cl}" viewBox="0 0 24 24" aria-hidden="true"><use href="#${id}" width="24" height="24"/></svg>`;
  function gemShape(){return cuts.includes(S.settings.gemShape)?S.settings.gemShape:'heart'}
  function jewelId(c='',i=GEM_COLORS.indexOf(c)){
    if(c==='-ny2027')return 'nyStar';
    if(winterJewels?.ready&&c!=='-present')return winterJewels.paletteStone(i);
    return c==='-present'?'gem-present':(gemShape()==='heart'?'love':gemShape()==='classic'?'orb':forms[Math.max(0,i)%forms.length])+c;
  }
  window.PorciaJewel={id:jewelId,label:(c,i)=>c==='-ny2027'?'Полярная звезда 2027':c==='-present'?'Подарок от мишки':names[gemShape()==='heart'?0:gemShape()==='classic'?7:i%8]};
  function gemPrefs(){
    const shape=gemShape();
    let card=$('#setGems');
    if(!card){
      card=document.createElement('div');card.className='card';card.id='setGems';$('#setLook').after(card);
      card.innerHTML='<h2>Стразики <span class="setting-value"></span></h2><p class="small muted">Выбери огранку для шкатулки и ёлочки. Цвета и количество сохранятся.</p><div class="cuts">'+cuts.map((key,i)=>`<button data-cut="${key}">${stone(['orb-mint','love','moon-gold'][i])}${labels[i]}</button>`).join('')+'</div><div class="samples"></div><p class="tiny muted" style="margin:10px 0 0">Подарок от мишки всегда остаётся сердечком.</p>';
      card.querySelectorAll('button').forEach(b=>b.onclick=()=>{S.settings.gemShape=b.dataset.cut;save();gemPrefs()});
    }
    const label=labels[cuts.indexOf(shape)];
    if(card.dataset.current===shape)return;
    card.dataset.current=shape;card.querySelector('.setting-value').textContent=label;
    card.querySelectorAll('[data-cut]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.cut===shape)));
    card.querySelector('.samples').innerHTML=forms.map((form,i)=>stone((shape==='mix'?form:shape==='heart'?'love':'orb')+['-ruby','-aqua','-peach','-lilac','-candy','-peri','-gold','-mint'][i])).join('');
  }
  function gift(){
    if(nyOffered||S.gift124 || !S.settings.onboarded)return;
    if(document.hidden || document.querySelector('.pg,.pg-hold') || !$('#backdrop').hidden || document.body.classList.contains('kb')){
      setTimeout(gift,800);return;
    }
    S.gift124=today();save();render();
    const modal=document.createElement('dialog');modal.id='present';
    modal.setAttribute('aria-labelledby','loveTitle');
    modal.innerHTML=`<div class="party"><div class="partyDust"></div><div class="giftGlow"></div>
      <div class="showHeart">${stone('love','jewel')}<i>✦</i><i>✦</i></div>
      <div class="giftText"><div class="signed">ПОДАРОК ОТ МИШКИ</div>
      <h2 id="loveTitle">Соня, держи!</h2><p>Это просто тебе за то,<br>что ты есть.</p>
      <button class="btn block" autofocus>Спасибо, мишка</button>
      <div class="receipt">Сердечко уже в шкатулке</div></div></div>`;
    document.body.append(modal);modal.showModal();
    modal.onclose=()=>modal.remove();
    modal.querySelector('button').onclick=()=>{
      if(calm()){modal.close();return}
      const q=modal.querySelector('.showHeart');
      q.animate([{transform:'scale(1)'},{transform:'scale(1.12)',offset:.23},{transform:'translate(70px,185px) scale(.05)',opacity:0}],{duration:540,easing:'ease-in',fill:'forwards'});
      modal.querySelector('.giftText').animate([{opacity:1},{opacity:0}],{duration:350,fill:'forwards'});
      setTimeout(()=>{if(modal.open)modal.close()},550);
    };
    if(calm())return;
    const fire=(x,y,n,delay,r)=>{
      for(let i=0;i<n;i++){
        const a=i*6.283/n+.2,el=document.createElement('i'),l=r*(.65+(i%3)*.17);
        el.className='sparkBit';el.style.left=x+'%';el.style.top=y+'%';
        el.style.background=['#ffcdda','#ffe1a2','#cfbaff','#affff2'][i%4];
        modal.querySelector('.partyDust').append(el);
        const dx=Math.cos(a)*l,dy=Math.sin(a)*l;
        el.animate([{opacity:0,transform:'scale(.1)'},{opacity:1,offset:.12},{opacity:.9,transform:`translate(${dx*.85}px,${dy*.85}px) rotate(${i*74}deg)`,offset:.56},{transform:`translate(${dx}px,${dy+34}px) rotate(${i*90}deg) scale(.25)`,opacity:0}],{delay:delay+i%3*29,duration:1080+i%5*60,easing:'ease-out',fill:'both'});
      }
    };
    fire(19,23,21,130,68);fire(81,19,24,420,72);fire(48,34,32,710,154);
  }
  function settingValues(){
    for(const [id,value] of Object.entries({setLimit:limitFor(today())?nf(limitFor(today()))+' ккал':'Без лимита',setProtein:[S.settings.protein,S.settings.fat,S.settings.carb,S.settings.fiberGoal].filter(Boolean).length+' из 4 целей',setWater:S.settings.water?nf(S.settings.water)+' мл':'Нет цели',setAct:S.settings.stepGoal?nf(S.settings.stepGoal)+' шагов':'Нет цели',setXmas:xmasCfg().on?(xmasCfg().gar==='off'?'Без гирлянды':XG_MODES.find(m=>m[0]===xmasCfg().mode)[1]):'Выключено',setLook:themeGet()==='dark'?'Тёмная':themeGet()==='light'?'Светлая':'Авто',setAi:photoKey()?'Код сохранён':'Нет кода',setBear:$('#setBear .look[data-match=true] .look-name')?.textContent || 'Гардероб'})){
      const h=document.querySelector('#'+id+' > h2'); if(!h)continue;
      let v=h.querySelector('.setting-value');if(!v){v=document.createElement('span');v.className='setting-value';h.append(v)}
      if(v.textContent!==value)v.textContent=value;
    }
  }
  // Оформление и отклик. Объединяем обновления одного кадра.
  let party;
  const refreshDetails = (() => {
const q=(s,r=document)=>r.querySelector(s),all=(s,r=document)=>[...r.querySelectorAll(s)],anim=(el,k,d=750,delay=0)=>!calm()&&el?.animate(k,{duration:d,delay,easing:'ease-out'}),svg=(el,content)=>el.insertAdjacentHTML('beforeend',content)
const paints=['#ffadbf','#ffe38c','#8ed8ca','#ffbb90','#f49ec8','#b3ccff','#c6abff','#ffc6de','#8ddcff','#dabfff']
party = msg=>{if(msg){let b=document.createElement('div');b.className='toastJoy';b.textContent=msg;document.body.append(b);setTimeout(()=>b.remove(),2500)}
if(calm())return;for(let i=0;i<18;i++){let b=document.createElement('span');b.className='fete';b.innerHTML=gemC('-candy');document.body.append(b);let a=i*2.4,r=90+i%5*21;b.style.filter='hue-rotate('+i*23+'deg)';anim(b,[{transform:'scale(.1)'},{transform:'translate('+Math.sin(a)*r+'px,'+Math.cos(a)*r+'px) rotate(32deg)',offset:.6},{opacity:0,transform:'translate('+Math.sin(a)*r+'px,'+(Math.cos(a)*r+85)+'px) scale(.5)'}],1350,i*20);setTimeout(()=>b.remove(),1800)}}
function smile(){if(isBearAsleep())return;let bear=q('.story-art .story-bear'),cat=q('.story-art .story-cat-head');if(!bear||!cat)return
if(calm())return
const scene=bear.closest('.story-scene');if(!scene||ui.view!=='today')return
clearTimeout(scene.cheerTimer);scene.classList.remove('happy');q('.cheer',bear)?.remove()
void scene.offsetHeight;scene.classList.add('happy')
scene.cheerTimer=setTimeout(()=>scene.classList.remove('happy'),1680)
svg(bear,'<g class="cheer"><path d="M393 214q7 13 14 0q-4 3-7-2-4 5-7 2" fill="#a34e77"/><path d="M457 174c-18-11-3-21 0-13 6-9 17 2 0 13" fill="#ff98bd" stroke="#fff4e8" stroke-width="1.5"/></g>');let g=q('.cheer',bear);anim(g,[{opacity:0},{opacity:1},{opacity:1},{opacity:0}],1600);setTimeout(()=>g.remove(),1600)}
function one(s,fn){for(let el of all(s))if(!el.dataset.dec){el.dataset.dec=1;fn(el)}}
function light(){let el=all('.tree-button .tree-ornament').at(-1);if(!el)return;el.style.transformBox='fill-box';el.style.transformOrigin='center';anim(el,[{opacity:0,transform:'translate(18px,-42px) scale(2)'},{opacity:1,transform:'translate(0,0) scale(1.7)',filter:'drop-shadow(0 0 5px white) brightness(1.8)',offset:.58},{transform:'scale(1)'}],1900)}
let old={},last=Object.create(null),active=false
function refresh(){
active=false;
one('.school .story-paw-right',paw=>paw.insertAdjacentHTML('beforebegin','<g transform="rotate(27 438 264)" stroke="#874e59" stroke-width="1.5" stroke-linejoin="round"><path fill="#f2a4b0" d="M432 264h12v10q0 2-2 2h-8q-2 0-2-2z"/><path fill="#ffe2aa" d="M432 220l6-14 6 14v4h-12z"/><path fill="#604357" d="m435.6 212 2.4-6 2.4 6z"/><path fill="#f5a85b" d="M432 220l3 2 3-2 3 2 3-2v47h-12Z"/><path fill="none" stroke="#ffe294" stroke-width="3" d="M436 224v39"/></g>'))

if(seasonNow()==='winter' && xmasCfg().on)one('[clip-path="url(#story-pane)"]',el=>{
svg(el,'<defs><radialGradient id="mist" cx=".5" cy=".7" r=".66"><stop offset=".48" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#daf6ff" stop-opacity=".74"/></radialGradient></defs><rect x="115" y="30" width="410" height="218" fill="url(#mist)"/><path d="M134 196q0-60 60-110M494 137q20 43 15 85" stroke="white" opacity=".37" stroke-width="6" fill="none" stroke-linecap="round"/>')
if(bearCfg().season)for(let i=0;i<18;i++){svg(el,'<circle fill="#fff" cx="'+(125+i*67%388)+'" cy="33" r="'+(1.3+i%3*.8)+'"/>');if(!calm() && bearCfg().season)el.lastElementChild.animate([{transform:'translateY(0)'},{transform:'translate(11px,218px)'}],{iterations:Infinity,duration:5600+415*(i%9),delay:-1739*i})}})
one('.ring .val',el=>{el.parentNode.insertAdjacentHTML('afterbegin','<defs><linearGradient id="shineArc" x1="0%" y1="0%" x2="95%" y2="100%"><stop stop-color="#8deafa"/><stop offset=".36" stop-color="#86daef"/><stop offset=".6" stop-color="#ffe2f2"/><stop offset=".83" stop-color="#b198fc"/><stop offset="1" stop-color="#ffaaca"/></linearGradient></defs>');if(!calm())q('#shineArc').insertAdjacentHTML('beforeend','<animateTransform attributeName="gradientTransform" type="rotate" values="-20 .5 .5;45 .5 .5;-20 .5 .5" dur="6s" repeatCount="indefinite"/>')})
for(let p of all('.composer p'))if(p.textContent.includes('Пиши как')&&!p.closest('details')){let d=document.createElement('details');d.innerHTML='<summary>Примеры ввода</summary>';p.before(d);d.append(p)}
if(ui.view==='today')all('.glass').forEach((el,i)=>{let f=el.style.getPropertyValue('--f')||getComputedStyle(el).getPropertyValue('--f');if(el.classList.contains('pop') && +f>+old[i]){all('.glass-liquid circle',el).forEach((c,j)=>anim(c,[{transform:'translateY(6px)',opacity:0},{opacity:1},{transform:'translateY(-8px)',opacity:0}],850,j*140));anim(q('.glass-liquid path',el),[{transform:'translateX(-1px)'},{transform:'translateX(1px)'},{transform:'translateX(0)'}],850)}old[i]=f})
one('.tree-button svg,.tree-sheet',s=>{for(let i=0;i<12;i++){let y=38+Math.floor(i/4)*24;svg(s,'<circle cx="'+(52+(i%4-1.5)*y*.23)+'" cy="'+(y+(i%4===1||i%4===2?6:1))+'" r="1.85" fill="'+paints[i%5]+'" style="filter:drop-shadow(0 0 2px gold)"/>');if(!calm() && xmasCfg().mode!=='static')s.lastElementChild.animate([{opacity:.42},{opacity:1}],{duration:1200,iterations:Infinity,direction:'alternate',delay:-i*300})}})
one('.tree-button .tree-ornament.new',()=>light())
all('.tchip').forEach((e,i)=>{if(!e.style.getPropertyValue('--paint'))e.style.setProperty('--paint',paints[i%10])})
one('.hab-row', e => {
  const id = e.dataset.day + '/' + e.dataset.id;
  const fraction = +e.style.getPropertyValue('--f');
  const prev = last[id] ?? fraction;
  e.style.setProperty('--prev', prev * 100 + '%');
  if (fraction !== prev && !calm()) e.classList.add('progress-changed');
  last[id] = fraction;
})
one('#setBear .look .story-portrait',pic=>{
 const btn=pic.closest('button');btn.setAttribute('aria-pressed',btn.dataset.match)
 // Same face centre and paw baseline in every tile. Only the umbrella is shortened around the grip.
 pic.setAttribute('viewBox','290 80 220 220')
 if(pic.dataset.item==='umbrella')q('.story-umbrella',pic).setAttribute('transform','translate(477 246) rotate(5) scale(.9) translate(-477 -246)')
})
one('#setBear .look:first-child',el=>{el.parentNode.insertAdjacentHTML('beforebegin','<div class="look-status" role="status">'+(q('.look[data-match=true]')?'Выбран образ «'+q('.look[data-match=true] .look-name').textContent+'»':'Свой образ')+'</div>')})
one('#v-more>.card>h2:first-child',h=>{let k=h.parentElement.id,paths={setLimit:'M20 12a8 8 0 1 1-8-8v8z M15 3v6h6q-1-5-6-6',setProtein:'M3 19V9h4v10zM10 19V4h4v15zM17 19v-7h4v7z',setWater:'M12 2Q5 11 5 15a7 7 0 0 0 14 0q0-4-7-13Z',setAct:'M2 12h5l3-7 4 14 3-7h5',setXmas:'M12 2 5 11h3l-5 7h18l-5-7h3zM12 18v4',setBear:'M5 9Q0 3 6 3l3 2h6l3-2q6 0 1 6a8 8 0 1 1-14 0M9 12h.1M15 12h.1M11 15h2',setLook:'M20 15A9 9 0 0 1 9 4a9 9 0 1 0 11 11Z',setBackup:'M4 13v6h16v-6M12 3v12m-5-5 5 5 5-5',setFoods:'M6 3v18M3 3v6h6V3M18 21V3q-7 7 0 10',setDetail:'M5 10a7 7 0 1 1 14 0v5l2 3H3l2-3zM10 21h4',setAi:'M3 7h4l2-3h6l2 3h4v13H3zM16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0',setDanger:'M4 6h16M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7','':'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M9 9a3 3 0 1 1 4.5 2.6C12 12 12 13 12 14m0 3h.01'};h.insertAdjacentHTML('afterbegin','<svg class="pin" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round"><path d="'+(paths[k]||'M12 2Q12 12 2 12Q12 12 12 22Q12 12 22 12Q12 12 12 2Z')+'"/></svg>')})
if(happyDay && ui.view==='today' && ui.day===today()){if(happyDay===today())setTimeout(smile,260);happyDay=''}
}

    function scheduleRefresh(){
      if(active)return;
      active=true;
      requestAnimationFrame(refresh);
    }
    const observer = new MutationObserver(records => {
      if(records.some(r => r.type==='attributes' || [...r.addedNodes].some(n => n.nodeType===1))) scheduleRefresh();
    });
    for(const node of document.querySelectorAll('#v-today,#v-act,#v-more,#v-habits,#v-diary,#sheet,.tabbar')){
      observer.observe(node,{subtree:true,childList:true,attributes:true,attributeFilter:['hidden']});
    }
    document.addEventListener('click',e=>{
      if(e.target.closest('[data-tab]'))all('.toastJoy,.fete').forEach(el=>el.remove());
    },true);
    scheduleRefresh();
    return scheduleRefresh;
  })();

  // Stop decorative animations outside the active tab and react to system changes live.
  function syncMotion() {
    const quiet = calm(), hidden = document.hidden;
    for (const root of document.querySelectorAll('.story-scene,.tree-button,.xgar,#skyTint')) {
      const idle = quiet || hidden || !!root.closest('[hidden]') || !$('#backdrop').hidden;
      for (const anim of root.getAnimations?.({subtree:true}) || []) {
        if (anim.effect?.getTiming().iterations !== Infinity) continue;
        if (idle && anim.playState === 'running') { anim.pause(); anim.porciaPaused = true; }
        else if (!idle && anim.porciaPaused) { anim.play(); anim.porciaPaused = false; }
      }
    }
    const arc = $('#summary .ring svg');
    if (arc) {
      if (quiet || hidden || ui.view !== 'today' || !$('#backdrop').hidden) arc.pauseAnimations?.();
      else arc.unpauseAnimations?.();
    }
  }
  matchMedia('(prefers-reduced-motion: reduce)').addEventListener?.('change', syncMotion);
  document.addEventListener('visibilitychange', syncMotion);
  new MutationObserver(syncMotion).observe($('#backdrop'), {attributes:true,attributeFilter:['hidden']});
  if (hbMigrateArchives()) save();
  const winterJewels=window.initJewels?.({getSettings:()=>S.settings,view:()=>ui.view,save,openSheet,renderGems,treeGemColors,gemsTotal,gemPrefs,stone,jewelId,names,gemShape,habitStone,habitNames:HB_COLOR_NAMES});
  // ---------- Запуск ----------
  { const v = $('#appVer'); if (v) v.textContent = 'Порция  версия ' + APP_VER; }
  if (!S.settings.gemV2) { S.settings.gemV2 = Date.now(); save(); } // с этого момента у новых стразиков 14 расцветок
  bearApply();
  if (!window.PorciaDemo && window.PorciaVisual) {
    document.documentElement.classList.add('design-frost','design-stickers');
    window.PorciaVisual.setIcons(true);
    previousTreeTotal = gemsTotal();
  }
  if (S.settings.sky === false) document.documentElement.classList.add('dz-nosky');
  syncBearSleep();
  // Мост для Porcia Vision (чистый доступ к состоянию и методам без хрупкого парсинга DOM)
  window.PorciaVisionHost = {
    getState: () => S,
    getUI: () => ui,
    save, render, renderSummary, renderWater, renderEntries, renderAct, renderDiary, renderHabits,
    today, addDays, fmtShort, fmtDay, fmtLong, nf, g1, plural,
    dayItems, totals, limitFor, actDay, waterMl, waterPlan, waterAdd, waterUndo,
    openSheet, closeSheet, toast, bearSay,
    openWhatsNew: () => whatsNew(true),
    setTheme: themeSet,
    getTheme: themeGet,
    skyApply,
    hbList, hbDueOn, hbDone, hbFrac, hbStreak, hbToggle: (id) => actions['hb-tap']?.({ dataset: { id } }),
    switchTab: (tab) => { ui.view = tab; render(); window.scrollTo({ top: 0, behavior: 'instant' }); },
    selectDay: (d) => { ui.day = d; render(); },
    openWorkoutNew: (type) => { actions['wk-new']?.({ dataset: { type: type || 'walk' } }); },
    commitFoodText: (text, mealKey) => {
      const ta = $('#food');
      if (!ta) return false;
      if (mealKey) {
        const mb = document.querySelector(`#meals [data-m="${mealKey}"]`);
        if (mb) mb.click();
      }
      ta.value = text;
      ta.dispatchEvent(new Event('input', { bubbles: true }));
      setTimeout(() => {
        const btn = document.querySelector('#preview [data-act="commit"]');
        if (btn) btn.click();
      }, 60);
      return true;
    },
    isCalm: calm
  };
  render();
  skyInit();
  wxInit();
  let holidayClock=today();
  setInterval(()=>{
    const now=today();
    if(now===holidayClock||document.hidden||!$('#backdrop').hidden||ui.draft.length)return;
    holidayClock=now;
    if(ui.followToday&&ui.day!==now){ui.day=now;ui.meal=autoMeal();render()}
  },30000);
  const isDemoMode = location.search.indexOf('demo=1') >= 0;
  document.addEventListener('visibilitychange',checkNewYear);
  window.addEventListener('pageshow',checkNewYear);
  setTimeout(checkNewYear,180);
  if (!isDemoMode && S.settings.onboarded) bearWhenFree(bdayCardMaybe, 300);
  // Памятка новичку не должна смениться открыткой прямо во время первого ввода.
  if (!isDemoMode && DZ() && S.settings.onboarded) bearWhenFree(() => whatsNew(false), 1400);
  else if (!isDemoMode && DZ()) whatsNew(false);
  if (!isDemoMode && S.settings.onboarded) bearWhenFree(() => bearMaybe(true), 900);
  if (!isDemoMode && S.settings.onboarded) bearWhenFree(() => hugNewMaybe(0), 3200);
  xmasApply(true);
  if (!isDemoMode && !S.settings.onboarded) howtoSheet(true);
  try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {}); } catch (e) { /* нет поддержки */ }
  function canReloadForUpdate() {
    return !$('#nyCard') && storageOk && $('#backdrop').hidden && !$('#food').value.trim() && !ui.draft.length && !ui.photo &&
      !Array.from(document.querySelectorAll('#bodyForm input[inputmode="decimal"]')).some(el => el.value.trim()) &&
      (!$('#bDate').value || $('#bDate').value === today()) &&
      !document.activeElement?.matches('input,textarea,[contenteditable=true]');
  }
  if (!isDemoMode && 'serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
    const hadController = !!navigator.serviceWorker.controller;
    let reloading = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      // Новая версия приложения: перезагружаемся, если ничего не набрано
      if (!hadController || reloading || !canReloadForUpdate()) return;
      reloading = true; location.reload();
    });
    window.addEventListener('load', () => { navigator.serviceWorker.register('sw.js').catch(() => {}); });
  }
})();
