/* CONFIG_MOBILE_SHEET */
const isMobileCfg = () => window.matchMedia('(max-width: 767px)').matches;
function dateCtl(open) {
  const p = document.getElementById('cfgPanel');
  if (!p) return;
  p.classList.toggle('hidden', !open);
  const sheet = !!open && isMobileCfg();
  document.body.classList.toggle('cfg-open', sheet);
  document.body.style.overflow = sheet ? 'hidden' : '';
  let bd = document.getElementById('cfgBackdrop');
  if (sheet && !bd) {
    bd = document.createElement('div');
    bd.id = 'cfgBackdrop';
    bd.className = 'no-print';
    bd.addEventListener('click', () => dateCtl(false));
    document.body.appendChild(bd);
  }
  if (bd) bd.style.display = sheet ? 'block' : 'none';
  // on desktop, hang the panel under the profile circle
  const avatar = document.querySelector('.acct-desktop');
  if (open && !sheet && avatar) {
    const r = avatar.getBoundingClientRect();
    const ctl = document.getElementById('cfgCtl');
    ctl.style.left = `${r.right}px`;
    ctl.style.top = `${r.bottom}px`;
  }
}
function initDateCtl() {
  const ctl = document.getElementById('cfgCtl'),
    p = document.getElementById('cfgPanel');
  if (!ctl || !p) return;
  // the profile circle opens the panel, so the Config button is not needed
  document.getElementById('cfgBtn')?.remove();
  document.body.appendChild(ctl);
  Object.assign(ctl.style, { position: 'fixed', width: '0', zIndex: '75' });
  const close = () => {
    if (!p.classList.contains('hidden')) dateCtl(false);
  };
  document.addEventListener('click', (e) => {
    if (!p.contains(e.target) && !e.target.closest('.acct-btn')) close();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') close();
  });
  window.addEventListener('scroll', () => {
    if (!isMobileCfg() && !p.contains(document.activeElement)) close();
  });
  window.addEventListener('resize', () => {
    if (!p.classList.contains('hidden')) dateCtl(true);
  });
}

function initPicker() {
  initDateCtl();
  const sel = document.getElementById('monthSelect');
  if (sel) sel.innerHTML = MONTH_NAMES.map((n, i) => `<option value="${i}">${n}</option>`).join('');
}

function updateMonthLabels() {
  const mn = MONTH_NAMES[VIEW.m],
    ms = mn.slice(0, 3),
    N = daysInMonth;
  const set = (id, t) => {
    const e = document.getElementById(id);
    if (e) e.textContent = t;
  };
  set('heroMonthYear', `${mn.toUpperCase()} ${VIEW.y}`);
  set('wkMonthBadge', `${ms} ${VIEW.y}`);
  set('tableMonthYear', `${mn} ${VIEW.y}`);
  set('scMonthName', mn);
  set('dateBtnLabel', `${ms} ${VIEW.y}`);
  set('statDaysLabel', N);
  set('statDaysCount', N);
  document.title = `${mn} ${VIEW.y} Daily Task & Habit Tracker`;
  [
    [1, 7],
    [8, 14],
    [15, 21],
    [22, 28],
    [29, N],
  ].forEach(([a, b], i) => {
    set('wkRange' + (i + 1), a === b ? `${ms} ${a}` : `${ms} ${a}–${b}`);
  });
  const w5 = document.getElementById('w5_check');
  if (w5 && w5.closest('label')) w5.closest('label').classList.toggle('hidden', N <= 28);
  const sel = document.getElementById('monthSelect');
  if (sel) sel.value = VIEW.m;
  const yr = document.getElementById('yearInput');
  if (yr) yr.value = VIEW.y;
}

const DEFAULT_HABITS = [
  { id: 'table', label: 'TABLE', sub: '1–30', color: '#8b5cf6' },
  { id: 'square', label: 'SQUARE', sub: '1–50', color: '#0ea5e9' },
  { id: 'cube', label: 'CUBE', sub: '1–20', color: '#06b6d4' },
  { id: 'fraction', label: 'FRACTION', sub: '1/2–1/25', color: '#10b981' },
  { id: 'reading', label: 'READING', sub: 'English Ed.', color: '#f59e0b' },
  { id: 'hons', label: 'HONS', sub: 'Core Deg.', color: '#f43f5e' },
  { id: 'pw', label: 'PW', sub: 'Lec + DPP', color: '#6366f1' },
  { id: 'chant', label: 'CHANT', sub: 'Mantra', color: '#d946ef' },
];
const esc = (s) =>
  String(s ?? '').replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  );
