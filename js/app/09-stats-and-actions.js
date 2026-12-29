// Live Metrics Computation
function updateStats() {
  if (!document.getElementById('statChecked')) return;
  let totalChecks = 0;
  let activeDays = 0;
  let perfectDays = 0;

  for (let day = 1; day <= daysInMonth; day++) {
    const score = calculateDayScore(day);
    totalChecks += score;
    if (score > 0) activeDays++;
    if (score === activeHabits().length) perfectDays++;
  }

  const totalPossible = daysInMonth * activeHabits().length;
  const pct = ((totalChecks / totalPossible) * 100).toFixed(1);

  document.getElementById('statChecked').textContent = totalChecks;
  const N = activeHabits().length;
  document.getElementById('statTotalPossible').textContent = totalPossible;
  document.getElementById('statHabitCount').textContent = N;
  document.getElementById('statMasteryLabel').textContent = `${N}/${N}`;
  document.getElementById('scPossible').textContent = totalPossible;
  document.getElementById('statPercent').textContent = pct;
  document.getElementById('statProgressBar').style.width = `${Math.min(pct, 100)}%`;
  document.getElementById('statActiveDays').textContent = activeDays;
  document.getElementById('statPerfectDays').textContent = perfectDays;

  document.getElementById('scChecks').textContent = `${totalChecks} / ${totalPossible}`;
  document.getElementById('scRate').textContent = `${pct}%`;

  const badgeEl = document.getElementById('scBadge');
  if (pct >= 90) {
    badgeEl.textContent = '🌟 Legendary Master';
    badgeEl.className = 'font-bold text-xs px-2 py-0.5 rounded bg-emerald-500 text-white shadow';
  } else if (pct >= 75) {
    badgeEl.textContent = '🔥 Elite Consistency';
    badgeEl.className = 'font-bold text-xs px-2 py-0.5 rounded bg-sky-500 text-white shadow';
  } else if (pct >= 50) {
    badgeEl.textContent = '⚡ Dedicated Scholar';
    badgeEl.className = 'font-bold text-xs px-2 py-0.5 rounded bg-indigo-500 text-white shadow';
  } else {
    badgeEl.textContent = '🌱 Building Habit';
    badgeEl.className =
      'font-bold text-xs px-2 py-0.5 rounded bg-slate-800 text-slate-400 border border-slate-700';
  }
}

function saveMeta() {
  appData.meta.focus = document.getElementById('userFocus').value;
  appData.meta.hours = document.getElementById('userHours').value;
  appData.meta.streakGoal = document.getElementById('userStreakGoal').value;
  saveState();
}

function saveMilestones() {
  ['w1', 'w2', 'w3', 'w4', 'w5'].forEach((w) => {
    appData.milestones[w] = document.getElementById(`${w}_check`).checked;
  });
  saveState();
  showToast('Weekly milestones updated!');
}

function saveReflection() {
  appData.months[monthKey()].reflection = document.getElementById('monthlyReflection').value;
  saveState();
}

function saveArsenalNotes() {
  noteKeys().forEach((k) => {
    const el = document.getElementById(`note_${k}`);
    if (el) appData.notes[k] = el.value;
  });
  saveState();
}

const PAGES = { tracker: 'index.html', blueprint: 'arsenal.html', practice: 'practice.html' };
function switchView(v) {
  if (v !== document.body.dataset.page) location.href = PAGES[v];
}
window.addEventListener('DOMContentLoaded', () => {
  const page = document.body.dataset.page;
  const ids = {
    tracker: 'tabTrackerBtn',
    blueprint: 'tabBlueprintBtn',
    practice: 'tabPracticeBtn',
  };
  const base = 'px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all ';
  for (const key in ids) {
    document.getElementById(ids[key]).className =
      base +
      (key === page
        ? 'shadow-md bg-gradient-to-r from-indigo-600 via-indigo-500 to-sky-500 text-white'
        : 'bg-[#1e293b] text-slate-300 hover:text-white hover:bg-slate-700 border border-slate-700');
  }
  document.querySelectorAll('.mnav-btn[data-view]').forEach((el) => {
    el.classList.toggle('text-sky-300', el.dataset.view === page);
    el.classList.toggle('text-slate-400', el.dataset.view !== page);
  });
});

function triggerConfetti() {
  if (typeof confetti === 'function') {
    confetti({
      particleCount: 60,
      spread: 70,
      origin: { y: 0.8 },
      colors: ['#8b5cf6', '#0ea5e9', '#06b6d4', '#10b981', '#f59e0b', '#f43f5e', '#d946ef'],
    });
  }
}
