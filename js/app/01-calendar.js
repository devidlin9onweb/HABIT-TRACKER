let daysInMonth = 30;
const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function getDayOfWeek(dayNum) {
  return DAY_NAMES[new Date(VIEW.y, VIEW.m, dayNum).getDay()];
}

const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];
let VIEW = { y: new Date().getFullYear(), m: new Date().getMonth() };
function monthKey() {
  return VIEW.y + '-' + String(VIEW.m + 1).padStart(2, '0');
}

// Bind the viewed month's data (days / milestones) into appData.days / appData.milestones.
// Old single-month data (November 2026) is migrated into appData.months once.
function bindMonth() {
  daysInMonth = new Date(VIEW.y, VIEW.m + 1, 0).getDate();
  if (!appData.months) {
    appData.months = {};
    if (appData.days && Object.keys(appData.days).length) {
      appData.months['2026-11'] = {
        days: appData.days,
        milestones: appData.milestones || {},
        reflection: appData.reflection || '',
      };
    }
  }
  const key = monthKey();
  const mo =
    appData.months[key] || (appData.months[key] = { days: {}, milestones: {}, reflection: '' });
  mo.days = mo.days || {};
  mo.milestones = mo.milestones || {};
  mo.reflection = mo.reflection || '';
  appData.days = mo.days;
  appData.milestones = mo.milestones;
}

// What actually gets saved / synced: months hold the data, so drop the per-view aliases.
function persistable() {
  const { days, milestones, reflection, ...rest } = appData;
  return rest;
}

function setView(y, m) {
  VIEW = { y: Math.min(2200, Math.max(1900, y)), m: Math.min(11, Math.max(0, m)) };
  loadState();
  updateMonthLabels();
  renderHead();
  renderTable();
  updateStats();
}
function shiftMonth(d) {
  const dt = new Date(VIEW.y, VIEW.m + d, 1);
  setView(dt.getFullYear(), dt.getMonth());
}
function goToday() {
  const n = new Date();
  setView(n.getFullYear(), n.getMonth());
}
