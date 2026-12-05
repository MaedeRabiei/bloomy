import './style.css';
'use strict';
/* ---------- ابزارها ---------- */
const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];
const fa = (n) => (+n).toLocaleString('fa-IR', { useGrouping: false });
const pad = (n) => String(n).padStart(2, '0');
const iso = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const fromISO = (s) => { const [a, b, c] = s.split('-').map(Number); return new Date(a, b - 1, c, 12); };
const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const jdate = (d, o) => new Intl.DateTimeFormat('fa-IR', o).format(d);
const clone = (id) => $(id).content.firstElementChild.cloneNode(true);
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const words = (t) => (t.trim() ? t.trim().split(/\s+/).length : 0);

const TODAY = iso(new Date());
const DAY = 864e5;
const MONTHS = ['فروردین','اردیبهشت','خرداد','تیر','مرداد','شهریور','مهر','آبان','آذر','دی','بهمن','اسفند'];
const PRI = { high: 'بالا', medium: 'متوسط', low: 'کم' };
const TITLES = { overview: 'نمای کلی', calendar: 'تقویم من', tasks: 'کارهای من', habits: 'عادت‌ها', journal: 'روزنوشت', goals: 'اهداف' };

/* ---------- تقویم جلالی ---------- */
const jf = new Intl.DateTimeFormat('en-u-ca-persian-nu-latn', { year: 'numeric', month: 'numeric', day: 'numeric' });
function jp(date) {
  const p = jf.formatToParts(date);
  const g = (t) => +p.find((x) => x.type === t || (t === 'year' && x.type === 'relatedYear')).value;
  return { y: g('year'), m: g('month'), d: g('day') };
}
const key = (p) => p.y * 12 + p.m;
function monthStart(y, m) {
  const t = y * 12 + m;
  let d = new Date(y + 621, 2, 21 + Math.round((m - 1) * 30.4), 12);
  while (key(jp(d)) >= t) d = new Date(d.getTime() - DAY);
  while (key(jp(d)) < t) d = new Date(d.getTime() + DAY);
  return d;
}
const monthLen = (y, m) => Math.round((monthStart(m === 12 ? y + 1 : y, m === 12 ? 1 : m + 1) - monthStart(y, m)) / DAY);
function dateLabel(s) {
  const n = Math.round((fromISO(s) - fromISO(TODAY)) / DAY);
  return n === 0 ? 'امروز' : n === 1 ? 'فردا' : n === -1 ? 'دیروز' : jdate(fromISO(s), { day: 'numeric', month: 'long' });
}

/* ---------- داده ---------- */
const KEY = 'bloomy-v2';
let S = null;
try { S = JSON.parse(localStorage.getItem(KEY)); } catch (e) {}
if (!S) {
  S = {
    name: localStorage.getItem('userName') || '',
    tasks: [
      { id: 't1', title: 'مطالعه فصل اول کتاب', cat: 'رشد فردی', pri: 'medium', date: TODAY, done: true },
      { id: 't2', title: 'طراحی صفحه‌های پروژه جدید', cat: 'کار و حرفه', pri: 'high', date: TODAY, done: false },
      { id: 't3', title: '۳۰ دقیقه پیاده‌روی عصرگاهی', cat: 'سلامتی', pri: 'medium', date: TODAY, done: false },
    ],
    habits: ['نوشیدن ۸ لیوان آب', '۲۰ دقیقه مطالعه', 'ورزش و تحرک'].map((title) => ({ id: uid(), title, log: {} })),
    goals: [{ id: uid(), title: 'هر روز، کمی بهتر از دیروز', freq: 'هفتگی', done: false }],
    journal: [],
  };
}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} };
const commit = () => { save(); render(); };

const now = jp(new Date());
const ui = { tab: 'all', q: '', view: { y: now.y, m: now.m }, sel: TODAY, jid: null, jShown: undefined, editId: null };
const getPage = () => { const p = location.hash.replace('#/', ''); return TITLES[p] ? p : 'overview'; };

/* ---------- رندرها ---------- */
function renderStats() {
  const td = S.tasks.filter((t) => t.date === TODAY);
  const tD = td.filter((t) => t.done).length;
  const hD = S.habits.filter((h) => h.log[TODAY]).length;
  const r = [];
  if (td.length) r.push(tD / td.length);
  if (S.habits.length) r.push(hD / S.habits.length);
  const pct = r.length ? Math.round((r.reduce((a, b) => a + b) / r.length) * 100) : 0;
  $('#stProg').textContent = fa(pct) + '٪';
  $('#stTasks').textContent = `${fa(tD)} از ${fa(td.length)}`;
  $('#stHabits').textContent = `${fa(hD)} از ${fa(S.habits.length)}`;
  $('#hMsg').textContent = `${fa(hD)} عادت از ${fa(S.habits.length)} `;
  $('#navCount').textContent = fa(S.tasks.length);
}

function renderTasks() {
  const p = getPage();
  let list;
  if (p === 'tasks') list = [...S.tasks].sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
  else if (p === 'calendar') list = S.tasks.filter((t) => t.date === ui.sel);
  else list = S.tasks.filter((t) => t.date === TODAY);

  if (p === 'overview' || p === 'tasks') {
    list = list.filter((t) => (ui.tab === 'doing' ? !t.done : ui.tab === 'done' ? t.done : ui.tab === 'high' ? t.pri === 'high' : true));
    if (p === 'tasks' && ui.q) list = list.filter((t) => t.title.includes(ui.q));
  }
  $('#tTitle').textContent = p === 'tasks' ? '' : p === 'calendar' ? jdate(fromISO(ui.sel), { weekday: 'long', day: 'numeric', month: 'long' }) : 'کارهای امروز';
  $$('[data-tab]').forEach((b) => b.classList.toggle('on', b.dataset.tab === ui.tab));

  const box = $('#tl');
  box.replaceChildren();
  if (!list.length) box.append(el('p', 'empty', p === 'calendar' ? 'برای این روز کاری ثبت نکرده‌ای.' : 'کاری برای نمایش وجود ندارد.'));
  list.forEach((t) => {
    const r = clone('#tpl-task');
    r.dataset.id = t.id;
    r.querySelector('.chk').classList.toggle('on', t.done);
    const tt = r.querySelector('.tt'); tt.textContent = t.title; tt.classList.toggle('dn', t.done);
    r.querySelector('.meta').textContent = `${t.cat} • ${dateLabel(t.date)}`;
    const g = r.querySelector('.tag'); g.textContent = PRI[t.pri]; g.classList.add(t.pri);
    box.append(r);
  });
}

function renderHabits() {
  const box = $('#hl');
  box.replaceChildren();
  if (!S.habits.length) box.append(el('p', 'empty', 'هنوز عادتی اضافه نکرده‌ای.'));
  S.habits.forEach((h) => {
    const r = clone('#tpl-habit');
    r.dataset.id = h.id;
    const tt = r.querySelector('.tt'); tt.textContent = h.title; tt.classList.toggle('dn', !!h.log[TODAY]);
    r.querySelector('.cir').classList.toggle('on', !!h.log[TODAY]);
    box.append(r);
  });

  // جدول هفتگی (شنبه تا جمعه)
  const off = (new Date().getDay() + 1) % 7;
  const W = [...Array(7)].map((_, i) => addDays(new Date(), i - off));
  const wk = $('#wk');
  wk.replaceChildren(el('div', 'wl', 'این هفته'));
  W.forEach((d) => {
    const c = el('div', '', jdate(d, { weekday: 'long' }));
    c.append(el('small', '', jdate(d, { day: 'numeric', month: 'long' })));
    wk.append(c);
  });
  S.habits.forEach((h) => {
    const l = el('div', 'wl', h.title);
    l.append(el('small', '', `${fa(W.filter((d) => h.log[iso(d)]).length)} از ۷ روز`));
    wk.append(l);
    W.forEach((d) => {
      const on = !!h.log[iso(d)];
      const b = el('button', 'wc' + (on ? ' on' : ''), on ? '✓' : '-');
      b.dataset.act = 'hcell'; b.dataset.id = h.id; b.dataset.d = iso(d);
      wk.append(b);
    });
  });
}

function renderCalendar() {
  const { y, m } = ui.view;
  $('#calTitle').textContent = `${MONTHS[m - 1]} ${fa(y)}`;
  $('#selLabel').textContent = jdate(fromISO(ui.sel), { day: 'numeric', month: 'long' });
  const first = monthStart(y, m);
  const off = (first.getDay() + 1) % 7;
  const grid = $('#calGrid');
  grid.replaceChildren();
  for (let i = 0; i < off; i++) grid.append(el('i'));
  for (let d = 1; d <= monthLen(y, m); d++) {
    const k = iso(addDays(first, d - 1));
    const b = el('button', 'day' + (k === TODAY ? ' today' : k === ui.sel ? ' sel' : ''), fa(d));
    b.dataset.act = 'pick'; b.dataset.d = k;
    if (S.tasks.some((t) => t.date === k)) b.append(el('b'));
    grid.append(b);
  }
}

function renderJournal() {
  $('#jTitle').textContent = 'روایت امروز من، ' + jdate(new Date(), { day: 'numeric', month: 'long' });
  const cur = S.journal.find((e) => e.id === ui.jid);
  if (ui.jShown !== ui.jid) { $('#jt').value = cur ? cur.text : ''; ui.jShown = ui.jid; }
  $('#wc').textContent = fa(words($('#jt').value)) + ' واژه';
  const box = $('#el');
  box.replaceChildren();
  if (!S.journal.length) box.append(el('p', 'empty', 'هنوز نوشته‌ای نداری.'));
  [...S.journal].reverse().forEach((e) => {
    const r = clone('#tpl-entry');
    r.dataset.id = e.id;
    r.classList.toggle('on', e.id === ui.jid);
    r.querySelector('.meta').textContent = jdate(fromISO(e.date), { day: 'numeric', month: 'long', year: 'numeric' });
    r.querySelector('.tt').textContent = e.text.slice(0, 70);
    box.append(r);
  });
}


function renderGoals() {
  const n = S.goals.filter((g) => g.done).length;
  $('#gbar').style.width = (S.goals.length ? (n / S.goals.length) * 100 : 0) + '%';
  $('#gcount').textContent = `${fa(n)} از ${fa(S.goals.length)} هدف محقق شده`;
  const box = $('#gl');
  box.replaceChildren();
  if (!S.goals.length) box.append(el('p', 'empty', 'هنوز هدفی نداری.'));
  S.goals.forEach((g) => {
    const r = clone('#tpl-goal');
    r.dataset.id = g.id;
    r.querySelector('.chk').classList.toggle('on', g.done);
    const tt = r.querySelector('.tt'); tt.textContent = g.title; tt.classList.toggle('dn', g.done);
    r.querySelector('.meta').textContent = g.freq;
    box.append(r);
  });
}

function render() {
  const p = getPage();
  document.body.dataset.page = p;
  document.title = `همراه — ${TITLES[p]}`;
  document.body.classList.toggle('solo', !['overview', 'calendar', 'journal'].includes(p));
  $$('[data-pages]').forEach((e) => (e.hidden = !e.dataset.pages.split(' ').includes(p)));
  $$('#c1,#c2').forEach((c) => (c.hidden = !c.querySelector(':scope > [data-pages]:not([hidden])')));
  $$('[data-nav]').forEach((a) => {
    const on = a.dataset.nav === p;
    a.classList.toggle('active', on);
    on ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current');
  });
  $('#dayName').textContent = jdate(new Date(), { weekday: 'long' });
  $('#todayDate').textContent = jdate(new Date(), { year: 'numeric', month: 'long', day: 'numeric' });
  $('#greet').textContent = 'سلام' + (S.name ? '، ' + S.name : '');
  renderStats(); renderTasks(); renderHabits(); renderCalendar(); renderJournal();  renderGoals();
}

/* ---------- مودال‌ها ---------- */
const openM = (id) => $(id).classList.add('show');
const closeM = () => $$('.modal').forEach((m) => m.classList.remove('show'));

function openTask(t, date) {
  ui.editId = t ? t.id : null;
  const cur = t ? t.date : date;
  const days = [...Array(60)].map((_, i) => iso(addDays(new Date(), i)));
  if (!days.includes(cur)) days.unshift(cur);
  $('#taskDate').replaceChildren(...days.map((d) => {
    const o = el('option', '', jdate(fromISO(d), { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }));
    o.value = d; return o;
  }));
  $('#taskDate').value = cur;
  $('#taskModalTitle').textContent = t ? 'ویرایش کار' : 'یک کار تازه';
  $('#taskTitle').value = t ? t.title : '';
  $('#taskCategory').value = t ? t.cat : 'شخصی';
  $('#taskPriority').value = t ? t.pri : 'medium';
  $('#taskDelete').hidden = !t;
  openM('#taskModal');
  $('#taskTitle').focus();
}

$('#taskForm').addEventListener('submit', (e) => {
  e.preventDefault();
  const title = $('#taskTitle').value.trim();
  if (!title) return $('#taskTitle').focus();
  const v = { title, cat: $('#taskCategory').value, pri: $('#taskPriority').value, date: $('#taskDate').value };
  const t = S.tasks.find((x) => x.id === ui.editId);
  t ? Object.assign(t, v) : S.tasks.push({ id: uid(), done: false, ...v });
  closeM(); commit();
});
$('#taskDelete').addEventListener('click', () => { S.tasks = S.tasks.filter((x) => x.id !== ui.editId); closeM(); commit(); });

$('#habitForm').addEventListener('submit', (e) => {
  e.preventDefault();
  const title = $('#habitTitle').value.trim();
  if (!title) return $('#habitTitle').focus();
  S.habits.push({ id: uid(), title, log: {} });
  closeM(); commit();
});
$('#goalForm').addEventListener('submit', (e) => {
  e.preventDefault();
  const title = $('#goalTitle').value.trim();
  if (!title) return $('#goalTitle').focus();
  S.goals.push({ id: uid(), title, freq: $('#goalFreq').value, done: false });
  closeM(); commit();
});
$('#nameForm').addEventListener('submit', (e) => {
  e.preventDefault();
  const n = $('#nameInput').value.trim();
  if (!n) return;
  S.name = n; closeM(); commit();
});

/* ---------- دکمه‌ها ---------- */
function shiftMonth(n) {
  let m = ui.view.m + n, y = ui.view.y;
  if (m > 12) { m = 1; y++; } else if (m < 1) { m = 12; y--; }
  ui.view = { y, m };
  render();
}

document.addEventListener('click', (e) => {
  if (e.target.classList.contains('modal') || e.target.closest('[data-close]')) return closeM();
  const tab = e.target.closest('[data-tab]');
  if (tab) { ui.tab = tab.dataset.tab; return renderTasks(); }
  const b = e.target.closest('[data-act]');
  if (!b) return;
  const row = b.closest('[data-id]');
  const id = row && row.dataset.id;
  const find = (arr) => arr.find((x) => x.id === id);

  const actions = {
    add: () => openTask(null, TODAY),
    addDay: () => openTask(null, ui.sel),
    edit: () => openTask(find(S.tasks)),
    tog: () => { const t = find(S.tasks); t.done = !t.done; commit(); },

    pick: () => { ui.sel = b.dataset.d; render(); },
    prev: () => shiftMonth(-1),
    next: () => shiftMonth(1),
    tod: () => { const n = jp(new Date()); ui.view = { y: n.y, m: n.m }; ui.sel = TODAY; render(); },

    hadd: () => { $('#habitTitle').value = ''; openM('#habitModal'); $('#habitTitle').focus(); },
    hdel: () => { S.habits = S.habits.filter((x) => x.id !== id); commit(); },
    htog: () => { const h = find(S.habits); h.log[TODAY] ? delete h.log[TODAY] : (h.log[TODAY] = 1); commit(); },
    hcell: () => { const h = find(S.habits), d = b.dataset.d; h.log[d] ? delete h.log[d] : (h.log[d] = 1); commit(); },

    jsave: () => {
      const text = $('#jt').value.trim();
      if (!text) return;
      const cur = S.journal.find((x) => x.id === ui.jid);
      if (cur) cur.text = text;
      else { const n = { id: uid(), date: TODAY, text }; S.journal.push(n); ui.jid = n.id; }
      commit();
    },
    jnew: () => { ui.jid = null; ui.jShown = undefined; render(); },
    jpick: () => { ui.jid = id; render(); },
    jdel: () => { S.journal = S.journal.filter((x) => x.id !== id); if (ui.jid === id) { ui.jid = null; ui.jShown = undefined; } commit(); },
    jquick: () => {
      const text = $('#jq').value.trim();
      if (!text) return;
      S.journal.push({ id: uid(), date: TODAY, text });
      $('#jq').value = '';
      commit();
    },

    
    gadd: () => { $('#goalTitle').value = ''; openM('#goalModal'); $('#goalTitle').focus(); },
    gtog: () => { const g = find(S.goals); g.done = !g.done; commit(); },
    gdel: () => { S.goals = S.goals.filter((x) => x.id !== id); commit(); },
  };
  if (actions[b.dataset.act]) actions[b.dataset.act]();
});

$('#userBtn').addEventListener('click', () => { $('#nameInput').value = S.name; openM('#nameModal'); $('#nameInput').focus(); });
$('#qInput').addEventListener('input', (e) => { ui.q = e.target.value; renderTasks(); });
$('#jt').addEventListener('input', (e) => { $('#wc').textContent = fa(words(e.target.value)) + ' واژه'; });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeM(); });
window.addEventListener('hashchange', () => { ui.tab = 'all'; ui.q = ''; $('#qInput').value = ''; render(); scrollTo(0, 0); });

render();
if (!S.name) { openM('#nameModal'); $('#nameInput').focus(); }
