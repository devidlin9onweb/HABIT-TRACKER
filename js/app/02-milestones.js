const DEFAULT_MS = {
  w1: 'Set speed math rhythm & zero zero-days foundation',
  w2: 'Zero errors in squares 1-50 & cubes 1-20 drills',
  w3: 'Speed recall surge & unbroken PW lecture/DPP streak',
  w4: 'Peak momentum & deep Honours PYQs coverage',
  w5: 'Grand finish, scorecard audit & December blueprint',
};

function applyMilestoneSettings() {
  const st = appData.settings || {};
  const show = st.showMilestones !== false;
  const card = document.getElementById('milestoneCard');
  if (card) {
    card.classList.toggle('hidden', !show);
    if (card.parentElement) {
      card.parentElement.classList.toggle('md:grid-cols-3', show);
      card.parentElement.classList.toggle('md:grid-cols-2', !show);
    }
  }
  const t = Object.assign({}, DEFAULT_MS, st.milestoneText || {});
  for (let i = 1; i <= 5; i++) {
    const e = document.getElementById('wkText' + i);
    if (e) e.textContent = t['w' + i];
  }
  const cb = document.getElementById('msToggle');
  if (cb) cb.checked = show;
}

function toggleMilestones(on) {
  appData.settings.showMilestones = !!on;
  saveState();
  applyMilestoneSettings();
}

function openMilestoneEditor() {
  const cur = Object.assign({}, DEFAULT_MS, appData.settings.milestoneText || {});
  const modal = document.createElement('div');
  modal.id = 'msModal';
  modal.className =
    'fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4';
  const draw = () => {
    modal.innerHTML = `
        <div class="bg-[#111827] rounded-2xl p-5 w-full max-w-xl max-h-[85vh] overflow-y-auto border border-slate-800 space-y-3">
          <h3 class="text-base font-bold text-white">Customize Weekly Milestones <span class="text-xs text-slate-500">(saved to your account)</span></h3>
          ${[1, 2, 3, 4, 5]
            .map(
              (i) => `
            <div class="flex items-center gap-2">
              <span class="w-8 text-xs font-black text-indigo-300">W${i}</span>
              <input type="text" maxlength="120" data-w="w${i}" value="${esc(cur['w' + i])}" class="flex-1 min-w-0 text-xs p-2 bg-slate-900 border border-slate-700 rounded-lg text-white">
            </div>`,
            )
            .join('')}
          <div class="flex gap-2 pt-2">
            <button id="msDefaults" class="px-3 py-2 text-xs font-bold bg-slate-800 text-slate-400 rounded-xl border border-slate-700">Restore defaults</button>
            <span class="flex-1"></span>
            <button id="msCancel" class="px-3 py-2 text-xs font-bold bg-slate-800 text-slate-300 rounded-xl border border-slate-700">Cancel</button>
            <button id="msSave" class="px-4 py-2 text-xs font-bold bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl">Save</button>
          </div>
        </div>`;
    modal.querySelectorAll('input[data-w]').forEach((el) =>
      el.addEventListener('input', () => {
        cur[el.dataset.w] = el.value;
      }),
    );
    modal.querySelector('#msDefaults').onclick = () => {
      Object.assign(cur, DEFAULT_MS);
      draw();
    };
    modal.querySelector('#msCancel').onclick = () => modal.remove();
    modal.querySelector('#msSave').onclick = () => {
      appData.settings.milestoneText = Object.assign({}, cur);
      saveState();
      applyMilestoneSettings();
      modal.remove();
      showToast('Milestones updated!', '🎯');
    };
  };
  draw();
  document.body.appendChild(modal);
}
