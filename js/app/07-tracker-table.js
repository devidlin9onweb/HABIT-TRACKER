// Build the 30-Day Table
function renderTable() {
  if (!document.getElementById('trackerTableBody')) return;
  const tbody = document.getElementById('trackerTableBody');
  tbody.innerHTML = '';

  for (let day = 1; day <= daysInMonth; day++) {
    const dStr = String(day).padStart(2, '0');
    const dayName = getDayOfWeek(day);
    const isWeekend = dayName === 'Sun' || dayName === 'Sat';
    const dayData = appData.days[day];

    const tr = document.createElement('tr');
    tr.className = `transition-colors duration-150 ${isWeekend ? 'bg-slate-900/90 hover:bg-slate-800/90' : 'hover:bg-slate-800/50'}`;

    // Date Cell
    const tdDate = document.createElement('td');
    tdDate.className = `py-2 px-3 font-mono font-bold sticky-date ${isWeekend ? 'bg-[#0f172a] text-sky-400' : 'bg-[#111827] text-slate-200'} border-r border-slate-800 shadow-sm`;
    tdDate.innerHTML = `
          <div class="flex items-center gap-1.5">
            <span class="text-xs font-black text-white">${dStr}</span>
            <span class="text-[10px] px-1.5 py-0.2 rounded font-bold ${isWeekend ? 'bg-sky-950 text-sky-300 border border-sky-800' : 'bg-slate-800 text-slate-400 border border-slate-700'}">${dayName}</span>
          </div>
        `;
    const now = new Date();
    if (VIEW.y === now.getFullYear() && VIEW.m === now.getMonth() && day === now.getDate()) {
      tdDate.firstElementChild.insertAdjacentHTML(
        'beforeend',
        '<span aria-hidden="true" style="width:7px;height:7px;flex:none;border-radius:50%;background:#22c55e;box-shadow:0 0 6px #22c55e"></span>',
      );
    }
    tr.appendChild(tdDate);
    // 8 Habit Checkboxes
    activeHabits().forEach((h) => {
      const key = h.id;
      const td = document.createElement('td');
      td.className = 'py-2 px-1 text-center align-middle';

      const chk = document.createElement('input');
      chk.type = 'checkbox';
      chk.className = 'habit-check';
      chk.style.setProperty('--c', h.color);
      chk.checked = !!dayData[key];
      chk.title = `${h.label} - Day ${day}`;

      chk.addEventListener('change', (e) => {
        dayData[key] = e.target.checked;
        saveState();
        updateRowScore(day, tr);

        if (calculateDayScore(day) === activeHabits().length) {
          triggerConfetti();
          showToast(`Day ${day} fully completed! 8/8 Mastery!`, '🏆');
        }
      });

      td.appendChild(chk);
      tr.appendChild(td);
    });

    // Score Badge Cell
    const tdScore = document.createElement('td');
    tdScore.className = 'py-2 px-2 text-center align-middle font-mono font-bold';
    tdScore.id = `score_cell_${day}`;
    tr.appendChild(tdScore);

    // Remarks Input Cell
    const tdRemarks = document.createElement('td');
    tdRemarks.className = 'py-2 px-3';
    const remInput = document.createElement('input');
    remInput.type = 'text';
    remInput.placeholder = 'Notes, mood, weak spots...';
    remInput.value = dayData.remarks || '';
    remInput.className =
      'w-full text-[11px] p-1.5 bg-transparent border border-transparent rounded-lg hover:border-slate-700 focus:border-indigo-500 focus:bg-slate-900 focus:outline-none transition-all text-slate-200 font-medium placeholder-slate-600';
    remInput.addEventListener('input', (e) => {
      dayData.remarks = e.target.value;
      saveState();
    });
    tdRemarks.appendChild(remInput);
    tr.appendChild(tdRemarks);

    tbody.appendChild(tr);
    updateRowScore(day, tr);
  }
}

function calculateDayScore(day) {
  const d = appData.days[day];
  return activeHabits().filter((h) => d[h.id]).length;
}

function updateRowScore(day, rowEl) {
  const score = calculateDayScore(day);
  const scoreCell = rowEl
    ? rowEl.querySelector(`#score_cell_${day}`)
    : document.getElementById(`score_cell_${day}`);
  if (!scoreCell) return;

  let badgeClass = 'bg-slate-800/80 text-slate-400 border border-slate-700';
  if (score === activeHabits().length) {
    badgeClass =
      'bg-gradient-to-r from-emerald-600 to-teal-500 text-white shadow-lg shadow-emerald-500/20';
  } else if (score >= activeHabits().length * 0.6) {
    badgeClass = 'bg-indigo-950 text-indigo-300 border border-indigo-700';
  } else if (score >= 1) {
    badgeClass = 'bg-amber-950 text-amber-300 border border-amber-700';
  }

  scoreCell.innerHTML = `
        <span class="inline-block px-2 py-0.5 rounded-full text-[11px] font-black ${badgeClass}">
          ${score}
        </span>
      `;
}
