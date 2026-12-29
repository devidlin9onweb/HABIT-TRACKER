function renderHead() {
  if (!document.getElementById('trackerHead')) return;
  const n = activeHabits().length;
  document.getElementById('trackerHead').innerHTML = `
        <th class="py-3 px-3 w-28 sticky-date bg-[#090d16] shadow-md" style="top:0;z-index:30">DATE <span class="block text-[10px] font-medium text-slate-400">${MONTH_NAMES[VIEW.m].slice(0, 3)} 1–${daysInMonth}</span></th>
        ${activeHabits()
          .map(
            (h) =>
              `<th class="py-2.5 px-2 text-center w-16 bg-[#090d16]" style="position:sticky;top:0;z-index:20;color:${esc(h.color)}">${esc(h.label)}<span class="block text-[9px] font-normal opacity-80">${esc(h.sub)}</span></th>`,
          )
          .join('')}
        <th class="py-2.5 px-2 text-center text-slate-300 w-20 bg-[#090d16]" style="position:sticky;top:0;z-index:20">SCORE<span class="block text-[9px] font-normal text-slate-400"></span></th>
        <th class="py-2.5 px-3 text-slate-300 min-w-[160px] bg-[#090d16]" style="position:sticky;top:0;z-index:20">REMARKS &amp; MOOD<span class="block text-[9px] font-normal text-slate-400">Notes / Focus Level</span></th>`;
}

function openHabitEditor() {
  const work = JSON.parse(JSON.stringify(appData.habits));
  const modal = document.createElement('div');
  modal.id = 'habitModal';
  modal.className =
    'fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4';
  const draw = () => {
    modal.innerHTML = `
        <div class="bg-[#111827] rounded-2xl p-5 w-full max-w-xl max-h-[85vh] overflow-y-auto border border-slate-800 space-y-3">
          <h3 class="text-base font-bold text-white">Edit Daily Habits <span class="text-xs text-slate-500">(saved to your account)</span></h3>
          ${work
            .map(
              (h, i) => `
            <div class="flex items-center gap-1.5" data-row="${i}">
              <span data-drag="${i}" draggable="true" title="Drag to reorder" class="cursor-grab select-none text-slate-500 px-1">⠿</span>
              <span class="flex flex-col leading-none">
                <button type="button" data-up="${i}" aria-label="Move up" class="px-1 text-[10px] text-slate-400 hover:text-white">▲</button>
                <button type="button" data-down="${i}" aria-label="Move down" class="px-1 text-[10px] text-slate-400 hover:text-white">▼</button>
              </span>
              <input type="color" value="${esc(h.color)}" data-i="${i}" data-f="color" class="w-8 h-8 bg-transparent rounded">
              <input type="text" value="${esc(h.label)}" data-i="${i}" data-f="label" placeholder="Name" class="flex-1 min-w-0 text-xs p-2 bg-slate-900 border border-slate-700 rounded-lg text-white">
              <input type="text" value="${esc(h.sub)}" data-i="${i}" data-f="sub" placeholder="Subtitle" class="w-20 sm:w-28 text-xs p-2 bg-slate-900 border border-slate-700 rounded-lg text-white">
              <button data-del="${i}" class="px-2 py-1 text-rose-400 hover:text-rose-300 font-bold">✕</button>
            </div>`,
            )
            .join('')}
          <div class="flex gap-2 pt-2">
            <button id="hAdd" class="px-3 py-2 text-xs font-bold bg-slate-800 text-slate-200 rounded-xl border border-slate-700">+ Add habit</button>
            <button id="hDefaults" class="px-3 py-2 text-xs font-bold bg-slate-800 text-slate-400 rounded-xl border border-slate-700">Restore defaults</button>
            <span class="flex-1"></span>
            <button id="hCancel" class="px-3 py-2 text-xs font-bold bg-slate-800 text-slate-300 rounded-xl border border-slate-700">Cancel</button>
            <button id="hSave" class="px-4 py-2 text-xs font-bold bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl">Save</button>
          </div>
        </div>`;
    modal.querySelectorAll('input[data-f]').forEach((el) =>
      el.addEventListener('input', () => {
        work[el.dataset.i][el.dataset.f] = el.value;
      }),
    );
    modal.querySelectorAll('[data-del]').forEach(
      (b) =>
        (b.onclick = () => {
          work.splice(+b.dataset.del, 1);
          draw();
        }),
    );
    const move = (from, to) => {
      if (to < 0 || to >= work.length || from === to) return;
      const top = modal.firstElementChild.scrollTop;
      work.splice(to, 0, work.splice(from, 1)[0]);
      draw();
      modal.firstElementChild.scrollTop = top;
    };
    modal
      .querySelectorAll('[data-up]')
      .forEach((b) => (b.onclick = () => move(+b.dataset.up, +b.dataset.up - 1)));
    modal
      .querySelectorAll('[data-down]')
      .forEach((b) => (b.onclick = () => move(+b.dataset.down, +b.dataset.down + 1)));
    modal
      .querySelectorAll('[data-drag]')
      .forEach(
        (el) => (el.ondragstart = (e) => e.dataTransfer.setData('text/plain', el.dataset.drag)),
      );
    modal.querySelectorAll('[data-row]').forEach((row) => {
      row.ondragover = (e) => e.preventDefault();
      row.ondrop = (e) => {
        e.preventDefault();
        const from = e.dataTransfer.getData('text/plain');
        if (from !== '') move(+from, +row.dataset.row);
      };
    });
    modal.querySelector('#hAdd').onclick = () => {
      work.push({ id: 'h' + Date.now(), label: 'NEW', sub: '', color: '#94a3b8' });
      draw();
    };
    modal.querySelector('#hDefaults').onclick = () => {
      work.splice(0, work.length, ...JSON.parse(JSON.stringify(DEFAULT_HABITS)));
      draw();
    };
    modal.querySelector('#hCancel').onclick = () => modal.remove();
    modal.querySelector('#hSave').onclick = () => {
      if (!work.length) {
        alert('Keep at least one habit.');
        return;
      }
      appData.habits = work;
      renderHead();
      renderTable();
      renderDisciplines();
      renderTimeline();
      saveState();
      modal.remove();
      showToast('Habits updated!', '✏️');
    };
  };
  draw();
  document.body.appendChild(modal);
}

const STORAGE_KEY = 'nov2026_tracker_data_v2';

let appData = {
  days: {},
  meta: {
    focus: '',
    hours: '',
    streakGoal: '',
  },
  milestones: {
    w1: false,
    w2: false,
    w3: false,
    w4: false,
    w5: false,
  },
  reflection: '',
  notes: {
    tables: '',
    squares: '',
    cubes: '',
    fractions: '',
    reading: '',
    hons: '',
    pw: '',
    chant: '',
  },
  hiddenSections: {
    squares: false,
    cubes: false,
    fractions: false,
    tables: false,
    tablesCollapsed: false,
  },
};
