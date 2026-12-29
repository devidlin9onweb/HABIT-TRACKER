function loadState() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      appData = JSON.parse(saved);
    }
  } catch (e) {
    console.error('Error loading state', e);
  }

  if (!Array.isArray(appData.habits) || !appData.habits.length) {
    appData.habits = JSON.parse(JSON.stringify(DEFAULT_HABITS));
  }

  if (!appData.settings) appData.settings = {};
  if (appData.settings.showMilestones === undefined) appData.settings.showMilestones = true;
  if (!appData.settings.milestoneText) appData.settings.milestoneText = {};
  if (!appData.settings.disciplines) appData.settings.disciplines = {};
  if (!appData.notes) appData.notes = {};

  if (!appData.hiddenSections) {
    appData.hiddenSections = {
      squares: false,
      cubes: false,
      fractions: false,
      tables: false,
      tablesCollapsed: false,
    };
  }

  bindMonth();

  for (let i = 1; i <= daysInMonth; i++) {
    if (!appData.days[i]) {
      appData.days[i] = { remarks: '' };
      appData.habits.forEach((h) => (appData.days[i][h.id] = false));
    }
  }

  document.getElementById('userFocus').value = appData.meta.focus || '';
  document.getElementById('userHours').value = appData.meta.hours || '';
  document.getElementById('userStreakGoal').value = appData.meta.streakGoal || '';
  (document.getElementById('monthlyReflection') || {}).value =
    appData.months[monthKey()].reflection || '';
  applyMilestoneSettings();

  ['w1', 'w2', 'w3', 'w4', 'w5'].forEach((w) => {
    const el = document.getElementById(`${w}_check`);
    if (el) el.checked = !!appData.milestones[w];
  });

  renderDisciplines();
  renderTimeline();
  noteKeys().forEach((k) => {
    const el = document.getElementById(`note_${k}`);
    if (el && appData.notes[k]) el.value = appData.notes[k];
  });
}

function saveState() {
  try {
    appData.updatedAt = Date.now();
    localStorage.setItem(STORAGE_KEY, JSON.stringify(persistable()));
    if (typeof cloudPush === 'function') cloudPush();
  } catch (e) {
    console.error('Could not save to localStorage', e);
  }
  updateStats();
}

function showToast(msg, icon = '✨') {
  const toast = document.getElementById('toast');
  const toastMsg = document.getElementById('toastMsg');
  const toastIcon = document.getElementById('toastIcon');
  toastMsg.textContent = msg;
  toastIcon.textContent = icon;
  toast.classList.remove('translate-y-20', 'opacity-0');
  setTimeout(() => {
    toast.classList.add('translate-y-20', 'opacity-0');
  }, 2200);
}
