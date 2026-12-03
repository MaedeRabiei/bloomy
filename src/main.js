const now = new Date();

const dayName = new Intl.DateTimeFormat('fa-IR', {
  weekday: 'long',
}).format(now);

const todayDate = new Intl.DateTimeFormat('fa-IR', {
  year: 'numeric',
  month: 'long',
  day: 'numeric',
}).format(now);

document.getElementById('dayName').textContent = dayName;
document.getElementById('todayDate').textContent = todayDate;

const modal = document.getElementById('nameModal');
const userGreeting = document.getElementById('userGreeting');
const userNameInput = document.getElementById('userNameInput');
const userBtn = document.getElementById('userBtn');
const saveNameBtn = document.getElementById('saveNameBtn');

function openModal() {
  modal.classList.remove('hidden');
  modal.classList.add('flex');
  userNameInput.value = localStorage.getItem('userName') || '';
  userNameInput.focus();
}

function closeModal() {
  modal.classList.add('hidden');
  modal.classList.remove('flex');
}

function renderGreeting() {
  const name = localStorage.getItem('userName');
  userGreeting.textContent = name ? `Hi, ${name}` : 'Hi';
}

function saveName() {
  const name = userNameInput.value.trim();
  if (!name) return;
  localStorage.setItem('userName', name);
  renderGreeting();
  closeModal();
}

userBtn.addEventListener('click', openModal);
saveNameBtn.addEventListener('click', saveName);
userNameInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') saveName();
});

// کلیک روی پس‌زمینه‌ی تیره، مودال را می‌بندد
modal.addEventListener('click', (e) => {
  if (e.target === modal) closeModal();
});

// موقع لود صفحه
renderGreeting();
if (!localStorage.getItem('userName')) openModal();

///

const MONTHS = [
  'فروردین',
  'اردیبهشت',
  'خرداد',
  'تیر',
  'مرداد',
  'شهریور',
  'مهر',
  'آبان',
  'آذر',
  'دی',
  'بهمن',
  'اسفند',
];
const WEEKDAYS = ['ش', 'ی', 'د', 'س', 'چ', 'پ', 'ج']; // شنبه تا جمعه
const fa = (n) => Number(n).toLocaleString('fa-IR', { useGrouping: false });
const DAY = 86400000;

const fmt = new Intl.DateTimeFormat('en-u-ca-persian-nu-latn', {
  year: 'numeric',
  month: 'numeric',
  day: 'numeric',
});
function jp(date) {
  const p = fmt.formatToParts(date);
  const g = (t) => +p.find((x) => x.type === t).value;
  return { y: g('year'), m: g('month'), d: g('day') };
}
const key = (p) => p.y * 12 + p.m;

// اولین روز ماه شمسی (y, m) به‌صورت Date میلادی
function monthStart(y, m) {
  const target = y * 12 + m;
  let d = new Date(y + 621, 2, 21 + Math.round((m - 1) * 30.4), 12);
  while (key(jp(d)) >= target) d = new Date(d.getTime() - DAY);
  while (key(jp(d)) < target) d = new Date(d.getTime() + DAY);
  return d;
}
function monthLength(y, m) {
  const ny = m === 12 ? y + 1 : y,
    nm = m === 12 ? 1 : m + 1;
  return Math.round((monthStart(ny, nm) - monthStart(y, m)) / DAY);
}

// ---- ذخیره‌ی برنامه‌ها ----
let events = {};
try {
  events = JSON.parse(localStorage.getItem('jalali-events') || '{}');
} catch (e) {}
const save = () => {
  try {
    localStorage.setItem('jalali-events', JSON.stringify(events));
  } catch (e) {}
};
const k = (y, m, d) => `${y}-${m}-${d}`;

// ---- وضعیت ----
const today = jp(new Date());
let view = { y: today.y, m: today.m };
let sel = { ...today };

const $ = (id) => document.getElementById(id);
$('weekdays').innerHTML = WEEKDAYS.map(
  (w, i) => `<div class="py-1 ${i === 6 ? 'text-blue-700' : ''}">${w}</div>`
).join('');

function render() {
  $('title').textContent = `${MONTHS[view.m - 1]} ${fa(view.y)}`;
  const first = monthStart(view.y, view.m);
  const offset = (first.getDay() + 1) % 7; // شنبه = 0
  const len = monthLength(view.y, view.m);
  let html = '';
  for (let i = 0; i < offset; i++) html += '<div></div>';
  for (let d = 1; d <= len; d++) {
    const isToday = view.y === today.y && view.m === today.m && d === today.d;
    const isSel = view.y === sel.y && view.m === sel.m && d === sel.d;
    const hasEv = (events[k(view.y, view.m, d)] || []).length > 0;
    const col = (offset + d - 1) % 7;
    let cls =
      'relative mx-auto flex h-11 w-11 flex-col items-center justify-center rounded-xl transition ';
    if (isToday) cls += 'bg-blue-800 font-bold text-white shadow-md';
    else if (isSel) cls += 'bg-slate-400/30 font-semibold';
    else cls += 'hover:bg-white/40 ' + (col === 6 ? 'text-blue-700' : '');
    html += `<button data-d="${d}" class="${cls}">${fa(d)}${hasEv ? `<span class="absolute bottom-1.5 h-1 w-1 rounded-full ${isToday ? 'bg-white' : 'bg-blue-400'}"></span>` : ''}</button>`;
  }
  $('grid').innerHTML = html;
  renderSelected();
}

function renderSelected() {
  $('selLabel').textContent = `${fa(sel.d)} ${MONTHS[sel.m - 1]}`;
  const list = events[k(sel.y, sel.m, sel.d)] || [];
  $('events').innerHTML = list.length
    ? list
        .map(
          (t, i) =>
            `<li class="flex items-center justify-between rounded-lg bg-white/40 px-3 py-1.5"><span></span><button data-i="${i}" class="text-slate-500 hover:text-red-600" aria-label="حذف">✕</button></li>`
        )
        .join('')
    : '<li class="text-xs text-slate-500">برنامه‌ای برای این روز ثبت نشده.</li>';
  // متن را امن (بدون innerHTML) درج می‌کنیم
  $('events')
    .querySelectorAll('li > span')
    .forEach((el, i) => (el.textContent = list[i]));
}

// ---- رویدادها ----
$('grid').addEventListener('click', (e) => {
  const b = e.target.closest('button[data-d]');
  if (!b) return;
  sel = { y: view.y, m: view.m, d: +b.dataset.d };
  render();
});
const shift = (n) => {
  let m = view.m + n,
    y = view.y;
  if (m > 12) {
    m = 1;
    y++;
  } else if (m < 1) {
    m = 12;
    y--;
  }
  view = { y, m };
  render();
};
$('prev').onclick = () => shift(1); // در RTL فلش راست = ماه بعد
$('next').onclick = () => shift(-1);
$('todayBtn').onclick = () => {
  view = { y: today.y, m: today.m };
  sel = { ...today };
  render();
};

function addEvent() {
  const v = $('eventInput').value.trim();
  if (!v) return;
  const kk = k(sel.y, sel.m, sel.d);
  (events[kk] = events[kk] || []).push(v);
  save();
  $('eventInput').value = '';
  render();
}
$('addBtn').onclick = addEvent;
$('eventInput').addEventListener('keydown', (e) => {
  if (e.key === 'Enter') addEvent();
});
$('events').addEventListener('click', (e) => {
  const b = e.target.closest('button[data-i]');
  if (!b) return;
  const kk = k(sel.y, sel.m, sel.d);
  events[kk].splice(+b.dataset.i, 1);
  if (!events[kk].length) delete events[kk];
  save();
  render();
});

render();

// src/tasks.js
// منطق کارها، عادت‌ها و درصد پیشرفت. داخل IIFE است تا با نام‌های main.js تداخل نکند.
(() => {
  'use strict';

  /* ---------- ابزارها ---------- */
  const STORE_KEY = 'bloomy-data';
  const $ = (id) => document.getElementById(id);
  const fa = (n) => Number(n).toLocaleString('fa-IR', { useGrouping: false });
  const pad = (n) => String(n).padStart(2, '0');
  const toISO = (d) =>
    `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const fromISO = (s) => {
    const [y, m, d] = s.split('-').map(Number);
    return new Date(y, m - 1, d, 12);
  };
  const uid = () =>
    Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  const esc = (s) =>
    String(s).replace(
      /[&<>"']/g,
      (c) =>
        ({
          '&': '&amp;',
          '<': '&lt;',
          '>': '&gt;',
          '"': '&quot;',
          "'": '&#39;',
        })[c]
    );
  const show = (el) => {
    el.classList.remove('hidden');
    el.classList.add('flex');
  };
  const hide = (el) => {
    el.classList.add('hidden');
    el.classList.remove('flex');
  };

  const TODAY = toISO(new Date());

  // تاریخ شمسی (fa-IR به‌صورت پیش‌فرض تقویم جلالی است)
  const optionFmt = new Intl.DateTimeFormat('fa-IR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
  const shortFmt = new Intl.DateTimeFormat('fa-IR', {
    day: 'numeric',
    month: 'long',
  });
  function dateLabel(iso) {
    const diff = Math.round((fromISO(iso) - fromISO(TODAY)) / 86400000);
    if (diff === 0) return 'امروز';
    if (diff === 1) return 'فردا';
    if (diff === -1) return 'دیروز';
    return shortFmt.format(fromISO(iso));
  }

  /* ---------- آیکون‌ها ---------- */
  const CHECK = `<svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="m5 12 4 4L19 6" /></svg>`;
  const PENCIL = `<svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M12 20h9" /><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L8 18l-4 1 1-4Z" /></svg>`;
  const TRASH = `<svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6M10 11v6M14 11v6" /></svg>`;
  const HABIT_ICON = `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M16 12.75H8C7.59 12.75 7.25 12.41 7.25 12C7.25 11.59 7.59 11.25 8 11.25H16C16.41 11.25 16.75 11.59 16.75 12C16.75 12.41 16.41 12.75 16 12.75Z" fill="#1f7fc9" /><path d="M12 16.75C11.59 16.75 11.25 16.41 11.25 16V8C11.25 7.59 11.59 7.25 12 7.25C12.41 7.25 12.75 7.59 12.75 8V16C12.75 16.41 12.41 16.75 12 16.75Z" fill="#1f7fc9" /><path d="M15 22.75H9C3.57 22.75 1.25 20.43 1.25 15V9C1.25 3.57 3.57 1.25 9 1.25H15C20.43 1.25 22.75 3.57 22.75 9V15C22.75 20.43 20.43 22.75 15 22.75ZM9 2.75C4.39 2.75 2.75 4.39 2.75 9V15C2.75 19.61 4.39 21.25 9 21.25H15C19.61 21.25 21.25 19.61 21.25 15V9C21.25 4.39 19.61 2.75 15 2.75H9Z" fill="#1f7fc9" /></svg>`;

  const PRIORITY = {
    high: { label: 'بالا', cls: 'bg-slate-200 text-slate-600' },
    medium: { label: 'متوسط', cls: 'bg-blue-100 text-blue-700' },
    low: { label: 'کم', cls: 'bg-slate-200 text-slate-600' },
  };

  /* ---------- داده و ذخیره‌سازی ---------- */
  const DEFAULTS = () => ({
    tasks: [
      {
        id: 't1',
        title: 'مطالعه فصل اول کتاب مدیریت شخصی',
        category: 'رشد فردی',
        priority: 'medium',
        date: TODAY,
        done: true,
      },
      {
        id: 't2',
        title: 'طراحی صفحه‌های پروژه جدید',
        category: 'کار و حرفه',
        priority: 'high',
        date: TODAY,
        done: false,
      },
      {
        id: 't3',
        title: '۳۰ دقیقه پیاده‌روی عصرگاهی',
        category: 'سلامتی',
        priority: 'medium',
        date: TODAY,
        done: false,
      },
      {
        id: 't4',
        title: 'گوش دادن به پادکست مورد علاقه',
        category: 'حال خوب',
        priority: 'low',
        date: TODAY,
        done: false,
      },
      {
        id: 't5',
        title: 'مرتب کردن میز کار و برنامه‌ریزی فردا',
        category: 'شخصی',
        priority: 'low',
        date: TODAY,
        done: false,
      },
    ],
    habits: [
      { id: 'h1', title: 'نوشیدن ۸ لیوان آب', doneOn: null },
      { id: 'h2', title: '۲۰ دقیقه مطالعه', doneOn: null },
      { id: 'h3', title: 'ورزش و تحرک', doneOn: null },
    ],
  });

  function load() {
    try {
      const raw = JSON.parse(localStorage.getItem(STORE_KEY));
      if (raw && Array.isArray(raw.tasks) && Array.isArray(raw.habits))
        return raw;
    } catch (e) {}
    return DEFAULTS();
  }
  function persist() {
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify(state));
    } catch (e) {}
  }

  const state = load();
  let tab = 'all'; // all | doing | done
  let editingId = null;

  // عادت فقط برای «امروز» انجام‌شده حساب می‌شود؛ فردا دوباره خالی است
  const habitDone = (h) => h.doneOn === TODAY;

  // اگر خواستی فقط کارهای امروز حساب شوند، همین‌جا فیلتر کن:
  // return state.tasks.filter((t) => t.date === TODAY);
  const visibleTasks = () => state.tasks;

  /* ---------- رندر ---------- */
  function renderStats() {
    const tasks = visibleTasks();
    const tDone = tasks.filter((t) => t.done).length;
    const hDone = state.habits.filter(habitDone).length;

    const ratios = [];
    if (tasks.length) ratios.push(tDone / tasks.length);
    if (state.habits.length) ratios.push(hDone / state.habits.length);
    const pct = ratios.length
      ? Math.round((ratios.reduce((a, b) => a + b, 0) / ratios.length) * 100)
      : 0;

    $('statProgress').textContent = `${fa(pct)}٪`;
    $('statTasks').textContent = `${fa(tDone)} از ${fa(tasks.length)}`;
    $('statHabits').textContent = `${fa(hDone)} از ${fa(state.habits.length)}`;
  }

  function taskRow(t) {
    const p = PRIORITY[t.priority] || PRIORITY.medium;
    const box = t.done
      ? `<button data-action="toggle" aria-label="برگرداندن به انجام‌نشده" class="mt-1 flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-blue-800 text-white">${CHECK}</button>`
      : `<button data-action="toggle" aria-label="انجام شد" class="mt-1 h-5 w-5 shrink-0 rounded-md border border-blue-300 hover:bg-blue-100"></button>`;
    return `
      <div data-id="${t.id}" class="flex items-center justify-between gap-4 py-4">
        <div class="flex items-start gap-3">
          <div class="text-right">
            <p class="text-xs leading-6 ${t.done ? 'line-through text-slate-500' : ''}">${esc(t.title)}</p>
            <p class="text-[10px] text-slate-500">${esc(t.category)} <span class="mx-1">•</span> ${dateLabel(t.date)}</p>
          </div>
          ${box}
        </div>
        <div class="flex items-center gap-3">
          <button data-action="edit" aria-label="ویرایش" class="text-blue-700 hover:text-blue-900">${PENCIL}</button>
          <span class="rounded-md px-2 py-1 text-[10px] ${p.cls}">${p.label}</span>
        </div>
      </div>`;
  }

  function renderTasks() {
    const all = visibleTasks();
    const list = all.filter((t) =>
      tab === 'doing' ? !t.done : tab === 'done' ? t.done : true
    );
    $('taskList').innerHTML = list.length
      ? list.map(taskRow).join('')
      : `<p class="py-6 text-center text-xs text-slate-500">کاری برای نمایش وجود ندارد.</p>`;

    $('allCount').textContent = fa(all.length);
    document.querySelectorAll('[data-tab]').forEach((b) => {
      const on = b.dataset.tab === tab;
      b.classList.toggle('border-b-2', on);
      b.classList.toggle('border-cobalt', on);
    });
  }

  function habitRow(h) {
    const done = habitDone(h);
    const check = done
      ? `<button data-action="toggle" aria-label="انجام نشد" class="w-6 h-6 rounded-full bg-[#1f7fc9] text-white flex items-center justify-center shrink-0">${CHECK}</button>`
      : `<button data-action="toggle" aria-label="انجام شد" class="w-6 h-6 rounded-full border border-[#1f7fc9] text-transparent hover:bg-[#1f7fc9]/20 flex items-center justify-center shrink-0">${CHECK}</button>`;
    return `
      <div data-id="${h.id}" class="flex items-center justify-between gap-3 rounded-xl bg-white/20 hover:bg-white/35 transition p-3">
        <div class="flex items-center gap-3 min-w-0">
          <div class="flex items-center justify-center w-8 h-8 rounded-xl shrink-0">${HABIT_ICON}</div>
          <div class="min-w-0">
            <p class="text-xs sm:text-sm text-slate-700 truncate ${done ? 'line-through text-slate-500' : ''}">${esc(h.title)}</p>
          </div>
        </div>
        <div class="flex items-center gap-2 shrink-0">
          <button data-action="delete" aria-label="حذف عادت" class="text-slate-400 hover:text-red-600">${TRASH}</button>
          ${check}
        </div>
      </div>`;
  }

  function renderHabits() {
    $('habitList').innerHTML = state.habits.length
      ? state.habits.map(habitRow).join('')
      : `<p class="py-2 text-center text-xs text-slate-500">هنوز عادتی اضافه نکرده‌ای.</p>`;
  }

  function render() {
    renderTasks();
    renderHabits();
    renderStats();
  }
  function commit() {
    persist();
    render();
  }

  /* ---------- کارها ---------- */
  const taskModal = $('taskModal');

  function fillDates(selected) {
    const days = [];
    for (let i = 0; i < 60; i++) {
      const d = new Date();
      d.setDate(d.getDate() + i);
      days.push(toISO(d));
    }
    if (selected && !days.includes(selected)) days.unshift(selected);
    $('taskDate').innerHTML = days
      .map(
        (iso) =>
          `<option value="${iso}">${optionFmt.format(fromISO(iso))}</option>`
      )
      .join('');
    $('taskDate').value = selected || TODAY;
  }

  function openTaskModal(id = null) {
    editingId = id;
    const t = id ? state.tasks.find((x) => x.id === id) : null;
    $('taskModalTitle').textContent = t ? 'ویرایش کار' : 'یک کار تازه';
    $('taskTitle').value = t ? t.title : '';
    $('taskCategory').value = t ? t.category : 'شخصی';
    $('taskPriority').value = t ? t.priority : 'medium';
    fillDates(t ? t.date : TODAY);
    $('taskDelete').classList.toggle('hidden', !t);
    show(taskModal);
    $('taskTitle').focus();
  }

  $('addTaskBtn').addEventListener('click', () => openTaskModal());

  $('taskForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const title = $('taskTitle').value.trim();
    if (!title) return $('taskTitle').focus();
    const data = {
      title,
      category: $('taskCategory').value,
      priority: $('taskPriority').value,
      date: $('taskDate').value,
    };
    if (editingId) {
      Object.assign(
        state.tasks.find((t) => t.id === editingId),
        data
      );
    } else {
      state.tasks.push({ id: uid(), done: false, ...data });
    }
    commit();
    hide(taskModal);
  });

  $('taskDelete').addEventListener('click', () => {
    state.tasks = state.tasks.filter((t) => t.id !== editingId);
    commit();
    hide(taskModal);
  });

  $('taskList').addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-action]');
    if (!btn) return;
    const id = btn.closest('[data-id]').dataset.id;
    if (btn.dataset.action === 'edit') return openTaskModal(id);
    const t = state.tasks.find((x) => x.id === id);
    t.done = !t.done;
    commit();
  });

  document.querySelectorAll('[data-tab]').forEach((b) =>
    b.addEventListener('click', () => {
      tab = b.dataset.tab;
      renderTasks();
    })
  );

  /* ---------- عادت‌ها ---------- */
  const habitModal = $('habitModal');

  $('addHabitBtn').addEventListener('click', () => {
    $('habitTitle').value = '';
    show(habitModal);
    $('habitTitle').focus();
  });

  $('habitForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const title = $('habitTitle').value.trim();
    if (!title) return $('habitTitle').focus();
    state.habits.push({ id: uid(), title, doneOn: null });
    commit();
    hide(habitModal);
  });

  $('habitList').addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-action]');
    if (!btn) return;
    const id = btn.closest('[data-id]').dataset.id;
    if (btn.dataset.action === 'delete') {
      state.habits = state.habits.filter((h) => h.id !== id);
    } else {
      const h = state.habits.find((x) => x.id === id);
      h.doneOn = habitDone(h) ? null : TODAY;
    }
    commit();
  });

  
  const modals = [taskModal, habitModal];
  document.addEventListener('click', (e) => {
    const c = e.target.closest('[data-close]');
    if (c) hide($(c.dataset.close));
  });
  modals.forEach((m) =>
    m.addEventListener('click', (e) => {
      if (e.target === m) hide(m);
    })
  );
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') modals.forEach(hide);
  });

  render();
})();

(() => {
  'use strict';

  // widgets: کدام ویجت‌ها (data-widget) در آن صفحه دیده شوند. null = همه
  const PAGES = {
    overview: { title: 'نمای کلی', widgets: null },
    calendar: { title: 'تقویم من', widgets: ['calendar'] },
    tasks: { title: 'کارهای من', widgets: ['tasks'] },
    habits: { title: 'عادت‌ها', widgets: ['habits'] },
    journal: { title: 'روزنوشت', widgets: ['journal'] },
    mood: { title: 'حال‌وهوا', widgets: [] },
    goals: { title: 'اهداف', widgets: [] },
  };

  const $ = (id) => document.getElementById(id);
  const cols = document.querySelector('[data-cols]');
  const pad = (n) => String(n).padStart(2, '0');
  const d = new Date();
  const TODAY = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  const read = (k, fallback) => {
    try {
      return JSON.parse(localStorage.getItem(k)) ?? fallback;
    } catch (e) {
      return fallback;
    }
  };
  const write = (k, v) => {
    try {
      localStorage.setItem(k, JSON.stringify(v));
    } catch (e) {}
  };

  /* ---------- صفحه‌ی حال‌وهوا و اهداف (ساخته می‌شوند) ---------- */
  const extra = document.createElement('div');
  extra.innerHTML = `
    <section data-view="mood" hidden class="max-w-3xl mx-auto p-5 mt-10">
      <div class="main-blur p-6">
        <h2 class="text-base font-semibold text-blue">امروز چه حسی داری؟</h2>
        <div id="moodRow" class="mt-6 grid grid-cols-5 gap-2 text-center text-xs text-deep-navy"></div>
        <p id="moodNote" class="mt-6 text-center text-xs text-dblue"></p>
      </div>
    </section>

    <section data-view="goals" hidden class="max-w-3xl mx-auto p-5 mt-10">
      <div class="main-blur p-6">
        <h2 class="text-base font-semibold text-blue">هدف‌های من</h2>
        <div class="mt-5 flex gap-2">
          <input id="goalInput" type="text" maxlength="80" placeholder="هدف تازه‌ات چیست؟"
            class="min-w-0 flex-1 rounded-lg border border-white/50 bg-white/40 px-3 py-2 text-sm outline-none placeholder:text-blue focus:border-blue" />
          <button id="goalAdd" class="rounded-lg bg-blue px-4 py-2 text-sm text-white transition hover:bg-dblue cursor-pointer">افزودن</button>
        </div>
        <ul id="goalList" class="mt-5 space-y-2"></ul>
      </div>
    </section>`;
  cols.after(...extra.children);


  // اهداف
  const goalKey = 'bloomy-goals';
  let goals = read(goalKey, []);
  function renderGoals() {
    const ul = $('goalList');
    ul.innerHTML = '';
    if (!goals.length) {
      ul.innerHTML = '<li class="text-xs text-slate-500">هنوز هدفی ثبت نکرده‌ای.</li>';
      return;
    }
    goals.forEach((g) => {
      const li = document.createElement('li');
      li.className = 'flex items-center justify-between gap-3 rounded-xl bg-white/30 p-3';
      li.innerHTML = `<label class="flex min-w-0 items-center gap-3 cursor-pointer">
          <input type="checkbox" class="h-4 w-4 accent-[#1d4e89]" ${g.done ? 'checked' : ''} />
          <span class="truncate text-sm"></span></label>
        <button aria-label="حذف" class="cursor-pointer text-slate-400 hover:text-red-600">✕</button>`;
      const span = li.querySelector('span');
      span.textContent = g.title;
      if (g.done) span.classList.add('line-through', 'text-slate-500');
      li.querySelector('input').onchange = () => {
        g.done = !g.done;
        write(goalKey, goals);
        renderGoals();
      };
      li.querySelector('button').onclick = () => {
        goals = goals.filter((x) => x.id !== g.id);
        write(goalKey, goals);
        renderGoals();
      };
      ul.append(li);
    });
  }
  function addGoal() {
    const v = $('goalInput').value.trim();
    if (!v) return;
    goals.push({ id: uid(), title: v, done: false });
    write(goalKey, goals);
    $('goalInput').value = '';
    renderGoals();
  }
  $('goalAdd').onclick = addGoal;
  $('goalInput').addEventListener('keydown', (e) => e.key === 'Enter' && addGoal());

  /* ---------- مسیریاب ---------- */
  function go() {
    const name = location.hash.replace('#/', '');
    const page = PAGES[name] ? name : 'overview';
    const cfg = PAGES[page];

    document.querySelectorAll('[data-widget]').forEach((el) => {
      el.hidden = cfg.widgets !== null && !cfg.widgets.includes(el.dataset.widget);
    });
    document.querySelectorAll('[data-overview-only]').forEach((el) => {
      el.hidden = page !== 'overview';
    });
    document.querySelectorAll('[data-view]').forEach((el) => {
      el.hidden = el.dataset.view !== page;
    });
    // ستونی که همه‌ی ویجت‌هایش پنهان است، پنهان شود
    const colEls = cols.querySelectorAll('[data-col]');
    colEls.forEach((c) => (c.hidden = !c.querySelector('[data-widget]:not([hidden])')));
    cols.hidden = ![...colEls].some((c) => !c.hidden);
    cols.classList.toggle('solo', page !== 'overview');

    document.querySelectorAll('[data-nav]').forEach((a) => {
      const on = a.dataset.nav === page;
      a.classList.toggle('active', on);
      on ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current');
    });
    document.title = `bloomy — ${cfg.title}`;
    if (page === 'mood') renderMood();
    if (page === 'goals') renderGoals();
    window.scrollTo({ top: 0 });
  }
  window.addEventListener('hashchange', go);

  // شمارنده‌ی کارها در منو (از همان عدد تب «همه» کپی می‌شود)
  const src = $('allCount'),
    dst = $('navTaskCount');
  if (src && dst) {
    const sync = () => (dst.textContent = src.textContent);
    sync();
    new MutationObserver(sync).observe(src, { childList: true, characterData: true, subtree: true });
  }

  go();
})();
