/* DISCIPLINE_TIMELINE_EDITOR */
// ---- Editable Disciplines (one card per habit) & Daily Rhythm Timeline ----
const NOTE_KEY_MAP = { table: 'tables', square: 'squares', cube: 'cubes', fraction: 'fractions' };
const noteKey = (id) => NOTE_KEY_MAP[id] || id;
const noteKeys = () => appData.habits.map((h) => noteKey(h.id));

const DEFAULT_DISCIPLINES = {
  table: {
    badge: 'Speed Math',
    title: 'Multiplication Tables',
    target: 'Target: Tables 1 to 30 (≤ 2s recall)',
    bullets: [
      'Drill tables 11 to 20 daily in dodge & reverse mode.',
      'Master prime tables: 19, 23, 27, and 29.',
      'Run 5-minute timed sprint every morning.',
    ],
    placeholder: 'Tables weak spots...',
  },
  square: {
    badge: 'Instant Recall',
    title: 'Squares (1 to 50)',
    target: 'Target: Perfect recall 1² to 50²',
    bullets: [
      'Master base 1-25 squares with instant flashcards.',
      'Use base-50 shortcut: (50 − x)² = (25 − x)100 + x².',
      'Write out complete 1-50 table every Sunday.',
    ],
    placeholder: 'Squares to revise today...',
  },
  cube: {
    badge: 'Speed Math',
    title: 'Cubes (1 to 20)',
    target: 'Target: Instant recognition 1³ to 20³',
    bullets: [
      'Lock in 1–15 cubes (11³=1331, 12³=1728, 15³=3375).',
      'Drill 16–20 cubes (17³=4913, 19³=6859, 20³=8000).',
      'Learn cube root estimation by unit digit patterns.',
    ],
    placeholder: 'Cubes drill checklist...',
  },
  fraction: {
    badge: 'Arithmetic',
    title: 'Fractions & Percentages',
    target: 'Target: 1/2 to 1/25 in % & Decimals',
    bullets: [
      'Standard: 1/6=16.67%, 1/7=14.28%, 1/8=12.5%.',
      'Key: 1/11=9.09%, 1/12=8.33%, 1/14=7.14%.',
      'Multiples: 3/8=37.5%, 5/8=62.5%, 4/7=57.14%.',
    ],
    placeholder: 'Conversion drills score...',
  },
  reading: {
    badge: 'Verbal / RC',
    title: 'Reading English',
    target: 'Target: 30–45 mins Editorial Analysis',
    bullets: [
      'Read 1–2 editorials (The Hindu / Indian Express).',
      'Log 5 new vocabulary words with full sentences.',
      'Practice 3-sentence summary of the main opinion.',
    ],
    placeholder: "Today's editorial / book title...",
  },
  hons: {
    badge: 'Core Degree',
    title: 'Hons Subject Deep Dive',
    target: 'Target: 2 Hours Focused Theory/PYQ',
    bullets: [
      'Cover unit syllabus according to exam planner.',
      'Make 1-page mind maps and proof summaries.',
      'Solve past 5-year university questions (PYQs).',
    ],
    placeholder: 'Hons topic & chapter covered...',
  },
  pw: {
    badge: 'Physics Wallah',
    title: 'PW Class Lecture & DPP',
    target: 'Target: Full Class + 100% DPP Daily',
    bullets: [
      'Watch scheduled lecture with handwritten notes.',
      'Highlight key formula boxes and edge-case exceptions.',
      'Solve Daily Practice Problem (DPP) independently.',
    ],
    placeholder: 'PW lecture # & DPP status...',
  },
  chant: {
    badge: 'Mindfulness',
    title: 'Chanting & Meditation',
    target: 'Target: Early Morning Japa Routine',
    bullets: [
      'Complete target rounds (Maha Mantra / Gayatri).',
      'Practice during Brahma Muhurta / sunrise.',
      'Maintain upright posture and clear mental presence.',
    ],
    placeholder: 'Rounds completed / minutes...',
  },
};

const DEFAULT_TIMELINE = [
  {
    habit: 'chant',
    start: '05:30',
    end: '06:30',
    title: 'Chant & Meditation',
    sub: 'Mental stillness & focus',
  },
  {
    habit: 'square',
    start: '06:30',
    end: '07:30',
    title: 'Speed Math Arsenal',
    sub: 'Tables, Sq, Cubes & %',
  },
  {
    habit: 'pw',
    start: '09:00',
    end: '12:30',
    title: 'PW Class & DPPs',
    sub: 'Lecture + problem solving',
  },
  {
    habit: 'hons',
    start: '14:00',
    end: '16:30',
    title: 'Honours Degree Core',
    sub: 'Theorems, proofs & PYQs',
  },
  {
    habit: 'reading',
    start: '17:00',
    end: '18:00',
    title: 'English Editorial',
    sub: 'Reading & 5-word vocab log',
  },
  {
    habit: '',
    start: '21:30',
    end: '22:00',
    title: 'Review & Plan',
    sub: 'Update scorecard & set day',
  },
];

function defaultDiscipline(h) {
  const d = DEFAULT_DISCIPLINES[h.id];
  if (d) return JSON.parse(JSON.stringify(d));
  return {
    badge: 'Habit',
    title: h.label,
    target: 'Target: set your goal',
    bullets: ['Add your key steps here.'],
    placeholder: 'Notes...',
  };
}
function getDiscipline(h) {
  const base = defaultDiscipline(h);
  const o =
    (appData.settings && appData.settings.disciplines && appData.settings.disciplines[h.id]) || {};
  const d = Object.assign(base, o);
  if (!Array.isArray(d.bullets)) d.bullets = base.bullets;
  return d;
}
function getTimeline() {
  const t = appData.settings && appData.settings.timeline;
  return Array.isArray(t) ? t : JSON.parse(JSON.stringify(DEFAULT_TIMELINE));
}

function renderDisciplines() {
  const g = document.getElementById('disciplinesGrid');
  if (!g) return;
  const notes = appData.notes || {};
  g.innerHTML = appData.habits
    .map((h, i) => {
      const d = getDiscipline(h),
        c = esc(h.color),
        nk = noteKey(h.id);
      if (d.hidden) return '';
      return `
        <div class="bg-[#111827] rounded-2xl p-4 shadow-xl border border-slate-800 flex flex-col justify-between" style="border-top:4px solid ${c}">
          <div>
            <div class="flex items-center justify-between gap-2">
              <span class="text-xs font-black uppercase tracking-wider" style="color:${c}">Discipline ${String(i + 1).padStart(2, '0')}</span>
              <span class="text-[10px] font-bold px-2 py-0.5 rounded-full border" style="color:${c};background:color-mix(in srgb, ${c} 16%, #0f172a);border-color:color-mix(in srgb, ${c} 45%, transparent)">${esc(d.badge)}</span>
            </div>
            <h4 class="font-extrabold text-white mt-1">${esc(d.title)}</h4>
            <div class="text-[11px] font-bold mt-0.5 mb-2" style="color:${c}">${esc(d.target)}</div>
            <ul class="text-xs text-slate-300 space-y-1.5 list-disc list-inside">${d.bullets.map((b) => `<li>${esc(b)}</li>`).join('')}</ul>
          </div>
          <div class="mt-4 pt-2 border-t border-slate-800">
            <input type="text" id="note_${esc(nk)}" value="${esc(notes[nk] || '')}" placeholder="${esc(d.placeholder)}" oninput="saveArsenalNotes()" class="w-full text-[11px] p-2 bg-slate-900 border border-slate-800 rounded-lg text-slate-200 placeholder-slate-600 focus:outline-none focus:border-slate-500">
          </div>
        </div>`;
    })
    .join('');
}

function renderTimeline() {
  const g = document.getElementById('timelineGrid');
  if (!g) return;
  const tl = getTimeline();
  g.innerHTML =
    tl
      .map((t) => {
        const h = appData.habits.find((x) => x.id === t.habit);
        const c = esc(h ? h.color : '#94a3b8');
        return `
        <div class="p-3 rounded-xl border" style="background:color-mix(in srgb, ${c} 14%, #0f172a);border-color:color-mix(in srgb, ${c} 45%, transparent)">
          <span class="font-mono font-bold block" style="color:${c}">${esc(t.start || '--:--')} – ${esc(t.end || '--:--')}</span>
          <span class="font-bold text-white mt-1 block">${esc(t.title)}</span>
          <span class="text-[10px] text-slate-400">${esc(t.sub)}</span>
        </div>`;
      })
      .join('') ||
    '<div class="text-xs text-slate-500">No time slots yet. Use Config → Edit Disciplines &amp; Timeline.</div>';
  const r = document.getElementById('timelineRange');
  if (r) {
    const starts = tl
      .map((t) => t.start)
      .filter(Boolean)
      .sort();
    const ends = tl
      .map((t) => t.end)
      .filter(Boolean)
      .sort();
    r.textContent =
      starts.length && ends.length
        ? `${starts[0]} to ${ends[ends.length - 1]} Routine`
        : 'Custom Routine';
  }
}

function openDisciplineEditor() {
  const discWork = {};
  appData.habits.forEach((h) => {
    discWork[h.id] = getDiscipline(h);
  });
  const tlWork = JSON.parse(JSON.stringify(getTimeline()));
  let tab = 'disc';
  const modal = document.createElement('div');
  modal.id = 'discModal';
  modal.className =
    'fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4';
  const FIELD =
    'w-full text-xs p-2 mt-1 bg-slate-900 border border-slate-700 rounded-lg text-white';
  const LBL = 'block text-[10px] font-bold uppercase text-slate-400';

  const draw = () => {
    const discHtml = appData.habits
      .map((h, i) => {
        const d = discWork[h.id];
        return `
          <details class="rounded-xl border border-slate-800 bg-slate-900/50" ${i === 0 ? 'open' : ''}>
            <summary class="cursor-pointer px-3 py-2 text-xs font-bold flex items-center gap-2" style="color:${esc(h.color)}">
              <span class="inline-block w-2.5 h-2.5 rounded-full" style="background:${esc(h.color)}"></span>${esc(h.label)}
              <span class="text-slate-500 font-normal truncate">· Discipline ${String(i + 1).padStart(2, '0')}</span>
              <label class="ml-auto flex items-center gap-1 text-slate-300 cursor-pointer"><input type="checkbox" data-show="${esc(h.id)}" ${d.hidden ? '' : 'checked'}> Show card</label>
            </summary>
            <div class="p-3 space-y-2">
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <label class="${LBL}">Badge<input type="text" maxlength="30" data-d="${esc(h.id)}" data-f="badge" value="${esc(d.badge)}" class="${FIELD}"></label>
                <label class="${LBL}">Title<input type="text" maxlength="60" data-d="${esc(h.id)}" data-f="title" value="${esc(d.title)}" class="${FIELD}"></label>
              </div>
              <label class="${LBL}">Target<input type="text" maxlength="90" data-d="${esc(h.id)}" data-f="target" value="${esc(d.target)}" class="${FIELD}"></label>
              <label class="${LBL}">Points (one per line)<textarea rows="4" data-d="${esc(h.id)}" data-f="bullets" class="${FIELD}">${esc(d.bullets.join('\n'))}</textarea></label>
              <label class="${LBL}">Note box placeholder<input type="text" maxlength="60" data-d="${esc(h.id)}" data-f="placeholder" value="${esc(d.placeholder)}" class="${FIELD}"></label>
              <button type="button" data-dreset="${esc(h.id)}" class="px-3 py-1.5 text-[11px] font-bold bg-slate-800 text-slate-400 rounded-lg border border-slate-700">Restore this card's default</button>
            </div>
          </details>`;
      })
      .join('');

    const habitOpts = (sel) =>
      '<option value="">— No habit —</option>' +
      appData.habits
        .map(
          (h) =>
            `<option value="${esc(h.id)}" ${h.id === sel ? 'selected' : ''}>${esc(h.label)}</option>`,
        )
        .join('');
    const tlHtml = tlWork
      .map(
        (t, i) => `
          <div class="rounded-xl border border-slate-800 bg-slate-900/50 p-3 space-y-2">
            <div class="flex items-center gap-2 flex-wrap">
              <select data-t="${i}" data-f="habit" class="acrylic-input text-xs font-bold text-white rounded-lg px-2 py-2 focus:outline-none">${habitOpts(t.habit)}</select>
              <input type="time" data-t="${i}" data-f="start" value="${esc(t.start)}" class="text-xs p-2 bg-slate-900 border border-slate-700 rounded-lg text-white">
              <span class="text-slate-500">–</span>
              <input type="time" data-t="${i}" data-f="end" value="${esc(t.end)}" class="text-xs p-2 bg-slate-900 border border-slate-700 rounded-lg text-white">
              <span class="flex-1"></span>
              <button type="button" data-tdel="${i}" class="px-2 py-1 text-rose-400 hover:text-rose-300 font-bold" aria-label="Delete slot">✕</button>
            </div>
            <input type="text" maxlength="50" data-t="${i}" data-f="title" value="${esc(t.title)}" placeholder="Title" class="${FIELD}">
            <input type="text" maxlength="70" data-t="${i}" data-f="sub" value="${esc(t.sub)}" placeholder="Short description" class="${FIELD}">
          </div>`,
      )
      .join('');

    const tabCls = (on) =>
      'px-3 py-1.5 text-xs font-bold rounded-lg border ' +
      (on
        ? 'bg-indigo-600 text-white border-indigo-500'
        : 'bg-slate-800 text-slate-300 border-slate-700');
    modal.innerHTML = `
        <div class="bg-[#111827] rounded-2xl p-5 w-full max-w-2xl max-h-[85vh] overflow-y-auto border border-slate-800 space-y-3">
          <h3 class="text-base font-bold text-white">Edit Disciplines &amp; Timeline <span class="text-xs text-slate-500">(saved to your account)</span></h3>
          <div class="flex gap-2">
            <button type="button" id="dTabDisc" class="${tabCls(tab === 'disc')}">🧩 Disciplines</button>
            <button type="button" id="dTabTl" class="${tabCls(tab === 'tl')}">⏰ Daily Timeline</button>
          </div>
          <p class="text-[11px] text-slate-400">${
            tab === 'disc'
              ? 'One card per habit. Colour comes from the habit (change it in Edit Habits).'
              : 'Each slot takes its colour from the habit you pick. Slots are sorted by start time when saved.'
          }</p>
          <div class="space-y-2">${tab === 'disc' ? discHtml : tlHtml || '<p class="text-xs text-slate-500">No slots yet.</p>'}</div>
          <div class="flex flex-wrap gap-2 pt-2">
            ${tab === 'tl' ? '<button type="button" id="dAdd" class="px-3 py-2 text-xs font-bold bg-slate-800 text-slate-200 rounded-xl border border-slate-700">+ Add slot</button>' : ''}
            <button type="button" id="dDefaults" class="px-3 py-2 text-xs font-bold bg-slate-800 text-slate-400 rounded-xl border border-slate-700">Restore ${tab === 'disc' ? 'all card' : 'timeline'} defaults</button>
            <span class="flex-1"></span>
            <button type="button" id="dCancel" class="px-3 py-2 text-xs font-bold bg-slate-800 text-slate-300 rounded-xl border border-slate-700">Cancel</button>
            <button type="button" id="dSave" class="px-4 py-2 text-xs font-bold bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl">Save</button>
          </div>
        </div>`;

    modal.querySelector('#dTabDisc').onclick = () => {
      tab = 'disc';
      draw();
    };
    modal.querySelector('#dTabTl').onclick = () => {
      tab = 'tl';
      draw();
    };
    modal.querySelectorAll('[data-d]').forEach((el) =>
      el.addEventListener('input', () => {
        const d = discWork[el.dataset.d];
        d[el.dataset.f] = el.dataset.f === 'bullets' ? el.value.split('\n') : el.value;
      }),
    );
    modal.querySelectorAll('[data-show]').forEach((el) =>
      el.addEventListener('change', () => {
        discWork[el.dataset.show].hidden = !el.checked;
      }),
    );
    modal.querySelectorAll('[data-t]').forEach((el) =>
      el.addEventListener('input', () => {
        tlWork[+el.dataset.t][el.dataset.f] = el.value;
      }),
    );
    modal.querySelectorAll('[data-dreset]').forEach(
      (b) =>
        (b.onclick = () => {
          const h = appData.habits.find((x) => x.id === b.dataset.dreset);
          if (h) {
            discWork[h.id] = defaultDiscipline(h);
            draw();
          }
        }),
    );
    modal.querySelectorAll('[data-tdel]').forEach(
      (b) =>
        (b.onclick = () => {
          tlWork.splice(+b.dataset.tdel, 1);
          draw();
        }),
    );
    const add = modal.querySelector('#dAdd');
    if (add)
      add.onclick = () => {
        tlWork.push({ habit: '', start: '', end: '', title: 'New slot', sub: '' });
        draw();
      };
    modal.querySelector('#dDefaults').onclick = () => {
      if (tab === 'disc')
        appData.habits.forEach((h) => {
          discWork[h.id] = defaultDiscipline(h);
        });
      else tlWork.splice(0, tlWork.length, ...JSON.parse(JSON.stringify(DEFAULT_TIMELINE)));
      draw();
    };
    modal.querySelector('#dCancel').onclick = () => modal.remove();
    modal.querySelector('#dSave').onclick = () => {
      const disc = {};
      appData.habits.forEach((h) => {
        const d = discWork[h.id];
        disc[h.id] = {
          badge: (d.badge || '').trim(),
          title: (d.title || '').trim() || h.label,
          target: (d.target || '').trim(),
          bullets: (d.bullets || []).map((s) => s.trim()).filter(Boolean),
          placeholder: (d.placeholder || '').trim(),
          hidden: !!d.hidden,
        };
      });
      appData.settings.disciplines = disc;
      appData.settings.timeline = tlWork
        .filter((t) => (t.title || '').trim() || (t.sub || '').trim())
        .sort((a, b) => (a.start || '99:99').localeCompare(b.start || '99:99'));
      saveState();
      renderDisciplines();
      renderTimeline();
      modal.remove();
      showToast('Disciplines & timeline updated!', '🧩');
    };
  };
  draw();
  document.body.appendChild(modal);
}
