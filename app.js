let DAYS_IN_NOV = 30;
    const DISCIPLINE_KEYS = ['table', 'square', 'cube', 'fraction', 'reading', 'hons', 'pw', 'chant'];
    const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

    function getDayOfWeek(dayNum) {
      return DAY_NAMES[new Date(VIEW.y, VIEW.m, dayNum).getDay()];
    }

    const MONTH_NAMES = ['January','February','March','April','May','June','July','August','September','October','November','December'];
    const VIEW_KEY = 'tracker_view_v1';
    let VIEW = { y: new Date().getFullYear(), m: new Date().getMonth() };
    function monthKey() { return VIEW.y + '-' + String(VIEW.m + 1).padStart(2, '0'); }

    // Bind the viewed month's data (days / milestones) into appData.days / appData.milestones.
    // Old single-month data (November 2026) is migrated into appData.months once.
    function bindMonth() {
      DAYS_IN_NOV = new Date(VIEW.y, VIEW.m + 1, 0).getDate();
      if (!appData.months) {
        appData.months = {};
        if (appData.days && Object.keys(appData.days).length) {
          appData.months['2026-11'] = { days: appData.days, milestones: appData.milestones || {}, reflection: appData.reflection || '' };
        }
      }
      const key = monthKey();
      const mo = appData.months[key] || (appData.months[key] = { days: {}, milestones: {}, reflection: '' });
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
      try { localStorage.setItem(VIEW_KEY, JSON.stringify(VIEW)); } catch (e) {}
      loadState();
      updateMonthLabels();
      renderHead();
      renderTable();
      updateStats();
    }
    function shiftMonth(d) { const dt = new Date(VIEW.y, VIEW.m + d, 1); setView(dt.getFullYear(), dt.getMonth()); }
    function goToday() { const n = new Date(); setView(n.getFullYear(), n.getMonth()); }

    const DEFAULT_MS = {
      w1: 'Set speed math rhythm & zero zero-days foundation',
      w2: 'Zero errors in squares 1-50 & cubes 1-20 drills',
      w3: 'Speed recall surge & unbroken PW lecture/DPP streak',
      w4: 'Peak momentum & deep Honours PYQs coverage',
      w5: 'Grand finish, scorecard audit & December blueprint'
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
      modal.className = 'fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4';
      const draw = () => {
        modal.innerHTML = `
        <div class="bg-[#111827] rounded-2xl p-5 w-full max-w-xl max-h-[85vh] overflow-y-auto border border-slate-800 space-y-3">
          <h3 class="text-base font-bold text-white">Customize Weekly Milestones <span class="text-xs text-slate-500">(saved for this sync code)</span></h3>
          ${[1, 2, 3, 4, 5].map(i => `
            <div class="flex items-center gap-2">
              <span class="w-8 text-xs font-black text-indigo-300">W${i}</span>
              <input type="text" maxlength="120" data-w="w${i}" value="${esc(cur['w' + i])}" class="flex-1 min-w-0 text-xs p-2 bg-slate-900 border border-slate-700 rounded-lg text-white">
            </div>`).join('')}
          <div class="flex gap-2 pt-2">
            <button id="msDefaults" class="px-3 py-2 text-xs font-bold bg-slate-800 text-slate-400 rounded-xl border border-slate-700">Restore defaults</button>
            <span class="flex-1"></span>
            <button id="msCancel" class="px-3 py-2 text-xs font-bold bg-slate-800 text-slate-300 rounded-xl border border-slate-700">Cancel</button>
            <button id="msSave" class="px-4 py-2 text-xs font-bold bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl">Save</button>
          </div>
        </div>`;
        modal.querySelectorAll('input[data-w]').forEach(el => el.addEventListener('input', () => { cur[el.dataset.w] = el.value; }));
        modal.querySelector('#msDefaults').onclick = () => { Object.assign(cur, DEFAULT_MS); draw(); };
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
      const nb = document.getElementById('mnavCfg');
      if (nb) { nb.classList.toggle('text-sky-300', sheet); nb.classList.toggle('text-slate-400', !sheet); }
    }
    function initDateCtl() {
      const ctl = document.getElementById('cfgCtl'), p = document.getElementById('cfgPanel');
      if (!ctl || !p) return;
      // Config sits beside the sync button instead of in the navigation
      const sync = document.getElementById('syncBtn');
      if (sync) {
        const dock = document.createElement('div');
        dock.id = 'fabDock';
        dock.className = 'no-print';
        document.body.appendChild(dock);
        dock.append(ctl, sync);
        document.getElementById('mnavCfg')?.remove();
        const nav = document.getElementById('mobileNav');
        if (nav) nav.style.gridTemplateColumns = `repeat(${nav.children.length}, 1fr)`;
      }
      // a select/input that is being used keeps the panel open until it loses focus
      const editing = () => { const a = document.activeElement; return a && p.contains(a) && (a.tagName === 'SELECT' || (a.tagName === 'INPUT' && a.type !== 'checkbox')); };
      ctl.addEventListener('mouseenter', () => { if (!isMobileCfg()) dateCtl(true); });
      ctl.addEventListener('mouseleave', () => { if (!isMobileCfg() && !editing()) dateCtl(false); });
      document.getElementById('cfgBtn').addEventListener('click', () => dateCtl(isMobileCfg() ? p.classList.contains('hidden') : true));
      p.addEventListener('focusout', () => setTimeout(() => { if (!isMobileCfg() && !ctl.matches(':hover') && !editing()) dateCtl(false); }, 150));
      window.addEventListener('resize', () => { if (!p.classList.contains('hidden')) dateCtl(true); });
      document.addEventListener('click', e => { if (!ctl.contains(e.target) && !e.target.closest('#mnavCfg')) dateCtl(false); });
    }

    function initPicker() {
      initDateCtl();
      const sel = document.getElementById('monthSelect');
      if (sel) sel.innerHTML = MONTH_NAMES.map((n, i) => `<option value="${i}">${n}</option>`).join('');
    }

    function updateMonthLabels() {
      const mn = MONTH_NAMES[VIEW.m], ms = mn.slice(0, 3), N = DAYS_IN_NOV;
      const set = (id, t) => { const e = document.getElementById(id); if (e) e.textContent = t; };
      set('heroMonthYear', `${mn.toUpperCase()} ${VIEW.y}`);
      set('wkMonthBadge', `${ms} ${VIEW.y}`);
      set('tableMonthYear', `${mn} ${VIEW.y}`);
      set('scMonthName', mn);
      set('dateBtnLabel', `${ms} ${VIEW.y}`);
      set('statDaysLabel', N);
      set('statDaysCount', N);
      document.title = `${mn} ${VIEW.y} Daily Task & Habit Tracker`;
      [[1, 7], [8, 14], [15, 21], [22, 28], [29, N]].forEach(([a, b], i) => {
        set('wkRange' + (i + 1), a === b ? `${ms} ${a}` : `${ms} ${a}–${b}`);
      });
      const w5 = document.getElementById('w5_check');
      if (w5 && w5.closest('label')) w5.closest('label').classList.toggle('hidden', N <= 28);
      const sel = document.getElementById('monthSelect'); if (sel) sel.value = VIEW.m;
      const yr = document.getElementById('yearInput'); if (yr) yr.value = VIEW.y;
    }

    const DEFAULT_HABITS = [
      {id:'table',label:'TABLE',sub:'1–30',color:'#8b5cf6'},
      {id:'square',label:'SQUARE',sub:'1–50',color:'#0ea5e9'},
      {id:'cube',label:'CUBE',sub:'1–20',color:'#06b6d4'},
      {id:'fraction',label:'FRACTION',sub:'1/2–1/25',color:'#10b981'},
      {id:'reading',label:'READING',sub:'English Ed.',color:'#f59e0b'},
      {id:'hons',label:'HONS',sub:'Core Deg.',color:'#f43f5e'},
      {id:'pw',label:'PW',sub:'Lec + DPP',color:'#6366f1'},
      {id:'chant',label:'CHANT',sub:'Mantra',color:'#d946ef'}
    ];
    const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

    /* DISCIPLINE_TIMELINE_EDITOR */
    // ---- Editable Disciplines (one card per habit) & Daily Rhythm Timeline ----
    const NOTE_KEY_MAP = { table: 'tables', square: 'squares', cube: 'cubes', fraction: 'fractions' };
    const noteKey = id => NOTE_KEY_MAP[id] || id;
    const noteKeys = () => appData.habits.map(h => noteKey(h.id));

    const DEFAULT_DISCIPLINES = {
      table: { badge: 'Speed Math', title: 'Multiplication Tables', target: 'Target: Tables 1 to 30 (≤ 2s recall)',
        bullets: ['Drill tables 11 to 20 daily in dodge & reverse mode.', 'Master prime tables: 19, 23, 27, and 29.', 'Run 5-minute timed sprint every morning.'],
        placeholder: 'Tables weak spots...' },
      square: { badge: 'Instant Recall', title: 'Squares (1 to 50)', target: 'Target: Perfect recall 1² to 50²',
        bullets: ['Master base 1-25 squares with instant flashcards.', 'Use base-50 shortcut: (50 − x)² = (25 − x)100 + x².', 'Write out complete 1-50 table every Sunday.'],
        placeholder: 'Squares to revise today...' },
      cube: { badge: 'Speed Math', title: 'Cubes (1 to 20)', target: 'Target: Instant recognition 1³ to 20³',
        bullets: ['Lock in 1–15 cubes (11³=1331, 12³=1728, 15³=3375).', 'Drill 16–20 cubes (17³=4913, 19³=6859, 20³=8000).', 'Learn cube root estimation by unit digit patterns.'],
        placeholder: 'Cubes drill checklist...' },
      fraction: { badge: 'Arithmetic', title: 'Fractions & Percentages', target: 'Target: 1/2 to 1/25 in % & Decimals',
        bullets: ['Standard: 1/6=16.67%, 1/7=14.28%, 1/8=12.5%.', 'Key: 1/11=9.09%, 1/12=8.33%, 1/14=7.14%.', 'Multiples: 3/8=37.5%, 5/8=62.5%, 4/7=57.14%.'],
        placeholder: 'Conversion drills score...' },
      reading: { badge: 'Verbal / RC', title: 'Reading English', target: 'Target: 30–45 mins Editorial Analysis',
        bullets: ['Read 1–2 editorials (The Hindu / Indian Express).', 'Log 5 new vocabulary words with full sentences.', 'Practice 3-sentence summary of the main opinion.'],
        placeholder: "Today's editorial / book title..." },
      hons: { badge: 'Core Degree', title: 'Hons Subject Deep Dive', target: 'Target: 2 Hours Focused Theory/PYQ',
        bullets: ['Cover unit syllabus according to exam planner.', 'Make 1-page mind maps and proof summaries.', 'Solve past 5-year university questions (PYQs).'],
        placeholder: 'Hons topic & chapter covered...' },
      pw: { badge: 'Physics Wallah', title: 'PW Class Lecture & DPP', target: 'Target: Full Class + 100% DPP Daily',
        bullets: ['Watch scheduled lecture with handwritten notes.', 'Highlight key formula boxes and edge-case exceptions.', 'Solve Daily Practice Problem (DPP) independently.'],
        placeholder: 'PW lecture # & DPP status...' },
      chant: { badge: 'Mindfulness', title: 'Chanting & Meditation', target: 'Target: Early Morning Japa Routine',
        bullets: ['Complete target rounds (Maha Mantra / Gayatri).', 'Practice during Brahma Muhurta / sunrise.', 'Maintain upright posture and clear mental presence.'],
        placeholder: 'Rounds completed / minutes...' }
    };

    const DEFAULT_TIMELINE = [
      { habit: 'chant',   start: '05:30', end: '06:30', title: 'Chant & Meditation',  sub: 'Mental stillness & focus' },
      { habit: 'square',  start: '06:30', end: '07:30', title: 'Speed Math Arsenal',  sub: 'Tables, Sq, Cubes & %' },
      { habit: 'pw',      start: '09:00', end: '12:30', title: 'PW Class & DPPs',     sub: 'Lecture + problem solving' },
      { habit: 'hons',    start: '14:00', end: '16:30', title: 'Honours Degree Core', sub: 'Theorems, proofs & PYQs' },
      { habit: 'reading', start: '17:00', end: '18:00', title: 'English Editorial',   sub: 'Reading & 5-word vocab log' },
      { habit: '',        start: '21:30', end: '22:00', title: 'Review & Plan',       sub: 'Update scorecard & set day' }
    ];

    function defaultDiscipline(h) {
      const d = DEFAULT_DISCIPLINES[h.id];
      if (d) return JSON.parse(JSON.stringify(d));
      return { badge: 'Habit', title: h.label, target: 'Target: set your goal', bullets: ['Add your key steps here.'], placeholder: 'Notes...' };
    }
    function getDiscipline(h) {
      const base = defaultDiscipline(h);
      const o = (appData.settings && appData.settings.disciplines && appData.settings.disciplines[h.id]) || {};
      const d = Object.assign(base, o);
      if (!Array.isArray(d.bullets)) d.bullets = base.bullets;
      return d;
    }
    function getTimeline() {
      const t = appData.settings && appData.settings.timeline;
      return Array.isArray(t) ? t : JSON.parse(JSON.stringify(DEFAULT_TIMELINE));
    }

    // Show/hide checklist inside the Config panel
    function renderCfgDisciplines() {
      const panel = document.getElementById('cfgPanel');
      if (!panel) return;
      let box = document.getElementById('cfgDisc');
      if (!box) {
        box = document.createElement('details');
        box.id = 'cfgDisc';
        box.className = 'rounded-lg bg-[#1e293b] text-xs font-bold text-slate-200';
        box.innerHTML = '<summary class="cursor-pointer px-3 py-1.5">👁️ Show / hide disciplines</summary><div class="max-h-48 overflow-y-auto px-3 pb-2"></div>';
        panel.firstElementChild.appendChild(box);
        box.lastElementChild.addEventListener('change', e => { toggleHabit(e.target.dataset.id); e.target.blur(); });
      }
      box.lastElementChild.innerHTML = appData.habits.map(h => `
        <label class="flex items-center gap-2 py-1 cursor-pointer">
          <input type="checkbox" data-id="${esc(h.id)}" ${h.off ? '' : 'checked'}>
          <span style="color:${esc(h.color)}">${esc(h.label)}</span>
        </label>`).join('');
    }

    function renderDisciplines() {
      renderCfgDisciplines();
      const g = document.getElementById('disciplinesGrid');
      if (!g) return;
      const notes = appData.notes || {};
      g.innerHTML = appData.habits.map((h, i) => {
        if (h.off) return '';
        const d = getDiscipline(h), c = esc(h.color), nk = noteKey(h.id);
        return `
        <div class="bg-[#111827] rounded-2xl p-4 shadow-xl border border-slate-800 flex flex-col justify-between" style="border-top:4px solid ${c}">
          <div>
            <div class="flex items-center justify-between gap-2">
              <span class="text-xs font-black uppercase tracking-wider" style="color:${c}">Discipline ${String(i + 1).padStart(2, '0')}</span>
              <span class="text-[10px] font-bold px-2 py-0.5 rounded-full border" style="color:${c};background:color-mix(in srgb, ${c} 16%, #0f172a);border-color:color-mix(in srgb, ${c} 45%, transparent)">${esc(d.badge)}</span>
            </div>
            <h4 class="font-extrabold text-white mt-1">${esc(d.title)}</h4>
            <div class="text-[11px] font-bold mt-0.5 mb-2" style="color:${c}">${esc(d.target)}</div>
            <ul class="text-xs text-slate-300 space-y-1.5 list-disc list-inside">${d.bullets.map(b => `<li>${esc(b)}</li>`).join('')}</ul>
          </div>
          <div class="mt-4 pt-2 border-t border-slate-800">
            <input type="text" id="note_${esc(nk)}" value="${esc(notes[nk] || '')}" placeholder="${esc(d.placeholder)}" oninput="saveArsenalNotes()" class="w-full text-[11px] p-2 bg-slate-900 border border-slate-800 rounded-lg text-slate-200 placeholder-slate-600 focus:outline-none focus:border-slate-500">
          </div>
        </div>`;
      }).join('');
    }

    function renderTimeline() {
      const g = document.getElementById('timelineGrid');
      if (!g) return;
      const tl = getTimeline();
      g.innerHTML = tl.map(t => {
        const h = appData.habits.find(x => x.id === t.habit);
        const c = esc(h ? h.color : '#94a3b8');
        return `
        <div class="p-3 rounded-xl border" style="background:color-mix(in srgb, ${c} 14%, #0f172a);border-color:color-mix(in srgb, ${c} 45%, transparent)">
          <span class="font-mono font-bold block" style="color:${c}">${esc(t.start || '--:--')} – ${esc(t.end || '--:--')}</span>
          <span class="font-bold text-white mt-1 block">${esc(t.title)}</span>
          <span class="text-[10px] text-slate-400">${esc(t.sub)}</span>
        </div>`;
      }).join('') || '<div class="text-xs text-slate-500">No time slots yet. Use Config → Edit Disciplines &amp; Timeline.</div>';
      const r = document.getElementById('timelineRange');
      if (r) {
        const starts = tl.map(t => t.start).filter(Boolean).sort();
        const ends = tl.map(t => t.end).filter(Boolean).sort();
        r.textContent = (starts.length && ends.length) ? `${starts[0]} to ${ends[ends.length - 1]} Routine` : 'Custom Routine';
      }
    }

    function openDisciplineEditor() {
      const discWork = {};
      appData.habits.forEach(h => { discWork[h.id] = getDiscipline(h); });
      const tlWork = JSON.parse(JSON.stringify(getTimeline()));
      let tab = 'disc';
      const modal = document.createElement('div');
      modal.id = 'discModal';
      modal.className = 'fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4';
      const FIELD = 'w-full text-xs p-2 mt-1 bg-slate-900 border border-slate-700 rounded-lg text-white';
      const LBL = 'block text-[10px] font-bold uppercase text-slate-400';

      const draw = () => {
        const discHtml = appData.habits.map((h, i) => {
          const d = discWork[h.id];
          return `
          <details class="rounded-xl border border-slate-800 bg-slate-900/50" ${i === 0 ? 'open' : ''}>
            <summary class="cursor-pointer px-3 py-2 text-xs font-bold flex items-center gap-2" style="color:${esc(h.color)}">
              <span class="inline-block w-2.5 h-2.5 rounded-full" style="background:${esc(h.color)}"></span>${esc(h.label)}
              <span class="text-slate-500 font-normal truncate">· Discipline ${String(i + 1).padStart(2, '0')}</span>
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
        }).join('');

        const habitOpts = sel => '<option value="">— No habit —</option>' +
          appData.habits.map(h => `<option value="${esc(h.id)}" ${h.id === sel ? 'selected' : ''}>${esc(h.label)}</option>`).join('');
        const tlHtml = tlWork.map((t, i) => `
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
          </div>`).join('');

        const tabCls = on => 'px-3 py-1.5 text-xs font-bold rounded-lg border ' + (on ? 'bg-indigo-600 text-white border-indigo-500' : 'bg-slate-800 text-slate-300 border-slate-700');
        modal.innerHTML = `
        <div class="bg-[#111827] rounded-2xl p-5 w-full max-w-2xl max-h-[85vh] overflow-y-auto border border-slate-800 space-y-3">
          <h3 class="text-base font-bold text-white">Edit Disciplines &amp; Timeline <span class="text-xs text-slate-500">(saved for this sync code)</span></h3>
          <div class="flex gap-2">
            <button type="button" id="dTabDisc" class="${tabCls(tab === 'disc')}">🧩 Disciplines</button>
            <button type="button" id="dTabTl" class="${tabCls(tab === 'tl')}">⏰ Daily Timeline</button>
          </div>
          <p class="text-[11px] text-slate-400">${tab === 'disc'
            ? 'One card per habit. Colour comes from the habit (change it in Edit Habits).'
            : 'Each slot takes its colour from the habit you pick. Slots are sorted by start time when saved.'}</p>
          <div class="space-y-2">${tab === 'disc' ? discHtml : (tlHtml || '<p class="text-xs text-slate-500">No slots yet.</p>')}</div>
          <div class="flex flex-wrap gap-2 pt-2">
            ${tab === 'tl' ? '<button type="button" id="dAdd" class="px-3 py-2 text-xs font-bold bg-slate-800 text-slate-200 rounded-xl border border-slate-700">+ Add slot</button>' : ''}
            <button type="button" id="dDefaults" class="px-3 py-2 text-xs font-bold bg-slate-800 text-slate-400 rounded-xl border border-slate-700">Restore ${tab === 'disc' ? 'all card' : 'timeline'} defaults</button>
            <span class="flex-1"></span>
            <button type="button" id="dCancel" class="px-3 py-2 text-xs font-bold bg-slate-800 text-slate-300 rounded-xl border border-slate-700">Cancel</button>
            <button type="button" id="dSave" class="px-4 py-2 text-xs font-bold bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl">Save</button>
          </div>
        </div>`;

        modal.querySelector('#dTabDisc').onclick = () => { tab = 'disc'; draw(); };
        modal.querySelector('#dTabTl').onclick = () => { tab = 'tl'; draw(); };
        modal.querySelectorAll('[data-d]').forEach(el => el.addEventListener('input', () => {
          const d = discWork[el.dataset.d];
          d[el.dataset.f] = el.dataset.f === 'bullets' ? el.value.split('\n') : el.value;
        }));
        modal.querySelectorAll('[data-t]').forEach(el => el.addEventListener('input', () => { tlWork[+el.dataset.t][el.dataset.f] = el.value; }));
        modal.querySelectorAll('[data-dreset]').forEach(b => b.onclick = () => {
          const h = appData.habits.find(x => x.id === b.dataset.dreset);
          if (h) { discWork[h.id] = defaultDiscipline(h); draw(); }
        });
        modal.querySelectorAll('[data-tdel]').forEach(b => b.onclick = () => { tlWork.splice(+b.dataset.tdel, 1); draw(); });
        const add = modal.querySelector('#dAdd');
        if (add) add.onclick = () => { tlWork.push({ habit: '', start: '', end: '', title: 'New slot', sub: '' }); draw(); };
        modal.querySelector('#dDefaults').onclick = () => {
          if (tab === 'disc') appData.habits.forEach(h => { discWork[h.id] = defaultDiscipline(h); });
          else tlWork.splice(0, tlWork.length, ...JSON.parse(JSON.stringify(DEFAULT_TIMELINE)));
          draw();
        };
        modal.querySelector('#dCancel').onclick = () => modal.remove();
        modal.querySelector('#dSave').onclick = () => {
          const disc = {};
          appData.habits.forEach(h => {
            const d = discWork[h.id];
            disc[h.id] = {
              badge: (d.badge || '').trim(),
              title: (d.title || '').trim() || h.label,
              target: (d.target || '').trim(),
              bullets: (d.bullets || []).map(s => s.trim()).filter(Boolean),
              placeholder: (d.placeholder || '').trim()
            };
          });
          appData.settings.disciplines = disc;
          appData.settings.timeline = tlWork
            .filter(t => (t.title || '').trim() || (t.sub || '').trim())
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

    function renderHead() {
      if (!document.getElementById('trackerHead')) return;
      const n = activeHabits().length;
      document.getElementById('trackerHead').innerHTML = `
        <th class="py-3 px-3 w-28 sticky-date bg-[#090d16] shadow-md" style="top:0;z-index:30">DATE <span class="block text-[10px] font-medium text-slate-400">${MONTH_NAMES[VIEW.m].slice(0, 3)} 1–${DAYS_IN_NOV}</span></th>
        ${activeHabits().map(h => `<th class="py-2.5 px-2 text-center w-16 bg-[#090d16]" style="position:sticky;top:0;z-index:20;color:${esc(h.color)}">${esc(h.label)}<span class="block text-[9px] font-normal opacity-80">${esc(h.sub)}</span></th>`).join('')}
        <th class="py-2.5 px-2 text-center text-slate-300 w-20 bg-[#090d16]" style="position:sticky;top:0;z-index:20">SCORE<span class="block text-[9px] font-normal text-slate-400"></span></th>
        <th class="py-2.5 px-3 text-slate-300 min-w-[160px] bg-[#090d16]" style="position:sticky;top:0;z-index:20">REMARKS &amp; MOOD<span class="block text-[9px] font-normal text-slate-400">Notes / Focus Level</span></th>`;
    }

    function openHabitEditor() {
      const work = JSON.parse(JSON.stringify(appData.habits));
      const modal = document.createElement('div');
      modal.id = 'habitModal';
      modal.className = 'fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4';
      const draw = () => {
        modal.innerHTML = `
        <div class="bg-[#111827] rounded-2xl p-5 w-full max-w-xl max-h-[85vh] overflow-y-auto border border-slate-800 space-y-3">
          <h3 class="text-base font-bold text-white">Edit Daily Habits <span class="text-xs text-slate-500">(saved for this sync code)</span></h3>
          ${work.map((h, i) => `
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
            </div>`).join('')}
          <div class="flex gap-2 pt-2">
            <button id="hAdd" class="px-3 py-2 text-xs font-bold bg-slate-800 text-slate-200 rounded-xl border border-slate-700">+ Add habit</button>
            <button id="hDefaults" class="px-3 py-2 text-xs font-bold bg-slate-800 text-slate-400 rounded-xl border border-slate-700">Restore defaults</button>
            <span class="flex-1"></span>
            <button id="hCancel" class="px-3 py-2 text-xs font-bold bg-slate-800 text-slate-300 rounded-xl border border-slate-700">Cancel</button>
            <button id="hSave" class="px-4 py-2 text-xs font-bold bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl">Save</button>
          </div>
        </div>`;
        modal.querySelectorAll('input[data-f]').forEach(el => el.addEventListener('input', () => { work[el.dataset.i][el.dataset.f] = el.value; }));
        modal.querySelectorAll('[data-del]').forEach(b => b.onclick = () => { work.splice(+b.dataset.del, 1); draw(); });
        const move = (from, to) => {
          if (to < 0 || to >= work.length || from === to) return;
          const top = modal.firstElementChild.scrollTop;
          work.splice(to, 0, work.splice(from, 1)[0]);
          draw();
          modal.firstElementChild.scrollTop = top;
        };
        modal.querySelectorAll('[data-up]').forEach(b => b.onclick = () => move(+b.dataset.up, +b.dataset.up - 1));
        modal.querySelectorAll('[data-down]').forEach(b => b.onclick = () => move(+b.dataset.down, +b.dataset.down + 1));
        modal.querySelectorAll('[data-drag]').forEach(el => el.ondragstart = e => e.dataTransfer.setData('text/plain', el.dataset.drag));
        modal.querySelectorAll('[data-row]').forEach(row => {
          row.ondragover = e => e.preventDefault();
          row.ondrop = e => {
            e.preventDefault();
            const from = e.dataTransfer.getData('text/plain');
            if (from !== '') move(+from, +row.dataset.row);
          };
        });
        modal.querySelector('#hAdd').onclick = () => { work.push({id:'h' + Date.now(), label:'NEW', sub:'', color:'#94a3b8'}); draw(); };
        modal.querySelector('#hDefaults').onclick = () => { work.splice(0, work.length, ...JSON.parse(JSON.stringify(DEFAULT_HABITS))); draw(); };
        modal.querySelector('#hCancel').onclick = () => modal.remove();
        modal.querySelector('#hSave').onclick = () => {
          if (!work.length) { alert('Keep at least one habit.'); return; }
          appData.habits = work;
          renderHead(); renderTable(); renderDisciplines(); renderTimeline(); saveState();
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
        streakGoal: ''
      },
      milestones: {
        w1: false, w2: false, w3: false, w4: false, w5: false
      },
      reflection: '',
      notes: {
        tables: '', squares: '', cubes: '', fractions: '', reading: '', hons: '', pw: '', chant: ''
      },
      hiddenSections: {
        squares: false,
        cubes: false,
        fractions: false,
        tables: false,
        tablesCollapsed: false
      }
    };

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
        appData.hiddenSections = { squares: false, cubes: false, fractions: false, tables: false, tablesCollapsed: false };
      }

      bindMonth();

      for (let i = 1; i <= DAYS_IN_NOV; i++) {
        if (!appData.days[i]) {
          appData.days[i] = {
            table: false,
            square: false,
            cube: false,
            fraction: false,
            reading: false,
            hons: false,
            pw: false,
            chant: false,
            remarks: ''
          };
        }
      }

      document.getElementById('userFocus').value = appData.meta.focus || '';
      document.getElementById('userHours').value = appData.meta.hours || '';
      document.getElementById('userStreakGoal').value = appData.meta.streakGoal || '';
      (document.getElementById('monthlyReflection') || {}).value = appData.months[monthKey()].reflection || '';
      applyMilestoneSettings();

      ['w1', 'w2', 'w3', 'w4', 'w5'].forEach(w => {
        const el = document.getElementById(`${w}_check`);
        if (el) el.checked = !!appData.milestones[w];
      });

      renderDisciplines();
      renderTimeline();
      noteKeys().forEach(k => {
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

    // Build the 30-Day Table
    function renderTable() {
      if (!document.getElementById('trackerTableBody')) return;
      const tbody = document.getElementById('trackerTableBody');
      tbody.innerHTML = '';

      for (let day = 1; day <= DAYS_IN_NOV; day++) {
        const dStr = String(day).padStart(2, '0');
        const dayName = getDayOfWeek(day);
        const isWeekend = (dayName === 'Sun' || dayName === 'Sat');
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
        tr.appendChild(tdDate);

        // 8 Habit Checkboxes
        activeHabits().forEach(h => { const key = h.id;
          const td = document.createElement('td');
          td.className = 'py-2 px-1 text-center align-middle';
          
          const chk = document.createElement('input');
          chk.type = 'checkbox';
          chk.className = 'habit-check'; chk.style.setProperty('--c', h.color);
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
        remInput.className = 'w-full text-[11px] p-1.5 bg-transparent border border-transparent rounded-lg hover:border-slate-700 focus:border-indigo-500 focus:bg-slate-900 focus:outline-none transition-all text-slate-200 font-medium placeholder-slate-600';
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
      return activeHabits().filter(h => d[h.id]).length;
    }

    function updateRowScore(day, rowEl) {
      const score = calculateDayScore(day);
      const scoreCell = rowEl ? rowEl.querySelector(`#score_cell_${day}`) : document.getElementById(`score_cell_${day}`);
      if (!scoreCell) return;

      let badgeClass = 'bg-slate-800/80 text-slate-400 border border-slate-700';
      if (score === activeHabits().length) {
        badgeClass = 'bg-gradient-to-r from-emerald-600 to-teal-500 text-white shadow-lg shadow-emerald-500/20';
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

    // Dynamic Generator: Squares 1 to 50
    function generateSquaresGrid() {
      if (!document.getElementById('squaresGrid')) return;
      const container = document.getElementById('squaresGrid');
      container.innerHTML = '';
      const isHidden = appData.hiddenSections.squares;

      for (let i = 1; i <= 50; i++) {
        const sq = i * i;
        const box = document.createElement('div');
        box.className = `p-1.5 rounded-lg border text-[11px] transition cursor-pointer select-none ${
          i > 25 ? 'bg-sky-950/30 border-sky-900/60 text-sky-200' : 'bg-slate-900/80 border-slate-800 text-slate-300'
        }`;
        box.innerHTML = `
          <span class="text-slate-400 font-semibold">${i}²=</span><b class="sq-val ${isHidden ? 'answer-hidden' : 'text-sky-400 font-bold'}">${sq}</b>
        `;
        box.title = `Click to reveal/hide ${i}²`;
        box.addEventListener('click', () => {
          const valEl = box.querySelector('.sq-val');
          valEl.classList.toggle('answer-hidden');
        });
        container.appendChild(box);
      }

      document.getElementById('toggleSquaresText').textContent = isHidden ? 'Show Answers' : 'Hide Answers';
    }

    // Dynamic Generator: Cubes 1 to 20
    function generateCubesGrid() {
      if (!document.getElementById('cubesGrid')) return;
      const container = document.getElementById('cubesGrid');
      container.innerHTML = '';
      const isHidden = appData.hiddenSections.cubes;

      for (let i = 1; i <= 20; i++) {
        const cube = i * i * i;
        const box = document.createElement('div');
        box.className = `p-1.5 rounded-lg border text-[11px] transition cursor-pointer select-none ${
          i > 10 ? 'bg-cyan-950/40 border-cyan-800/80 text-cyan-200' : 'bg-slate-900/80 border-slate-800 text-slate-300'
        }`;
        box.innerHTML = `
          <span class="text-slate-400 font-semibold">${i}³=</span><b class="cube-val ${isHidden ? 'answer-hidden' : 'text-cyan-400 font-bold'}">${cube}</b>
        `;
        box.title = `Click to reveal/hide ${i}³`;
        box.addEventListener('click', () => {
          const valEl = box.querySelector('.cube-val');
          valEl.classList.toggle('answer-hidden');
        });
        container.appendChild(box);
      }

      document.getElementById('toggleCubesText').textContent = isHidden ? 'Show Answers' : 'Hide Answers';
    }

    // Dynamic Generator: Fractions and Multiples
    const FRACTION_DATA = [
      { f: '1/2', v: '50%' }, { f: '1/3', v: '33.33%' }, { f: '1/4', v: '25%' },
      { f: '1/5', v: '20%' }, { f: '1/6', v: '16.67%' }, { f: '1/7', v: '14.28%' },
      { f: '1/8', v: '12.5%' }, { f: '1/9', v: '11.11%' }, { f: '1/10', v: '10%' },
      { f: '1/11', v: '9.09%' }, { f: '1/12', v: '8.33%' }, { f: '1/14', v: '7.14%' },
      { f: '1/15', v: '6.67%' }, { f: '1/16', v: '6.25%' }, { f: '1/20', v: '5%' },
      { f: '1/25', v: '4%' }, { f: '3/8', v: '37.5%' }, { f: '5/8', v: '62.5%' },
      { f: '4/7', v: '57.14%' }, { f: '7/8', v: '87.5%' }
    ];

    function generateFractionsGrid() {
      if (!document.getElementById('fractionsGrid')) return;
      const container = document.getElementById('fractionsGrid');
      container.innerHTML = '';
      const isHidden = appData.hiddenSections.fractions;

      FRACTION_DATA.forEach(item => {
        const box = document.createElement('div');
        box.className = 'p-1.5 rounded-lg border border-slate-800 bg-slate-900/80 text-[11px] transition cursor-pointer select-none';
        box.innerHTML = `
          <span class="text-slate-400 font-semibold">${item.f} = </span><b class="frac-val ${isHidden ? 'answer-hidden' : 'text-emerald-400 font-bold'}">${item.v}</b>
        `;
        box.addEventListener('click', () => {
          box.querySelector('.frac-val').classList.toggle('answer-hidden');
        });
        container.appendChild(box);
      });

      document.getElementById('toggleFracText').textContent = isHidden ? 'Show %' : 'Hide %';
    }

    // Dynamic Generator: Multiplication Tables 1 to 30 Complete
    function generateTablesGrid() {
      if (!document.getElementById('tablesContainer')) return;
      const container = document.getElementById('tablesContainer');
      container.innerHTML = '';
      const isHidden = appData.hiddenSections.tables;

      for (let t = 1; t <= 30; t++) {
        const card = document.createElement('div');
        const isPrimeOrHigh = [13, 17, 19, 23, 27, 29].includes(t);
        card.className = `p-2.5 rounded-xl border transition ${
          isPrimeOrHigh ? 'bg-purple-950/30 border-purple-800/80' : 'bg-slate-900/70 border-slate-800'
        }`;

        let rowsHtml = '';
        for (let m = 1; m <= 10; m++) {
          const prod = t * m;
          rowsHtml += `
            <div class="flex justify-between py-0.5 border-b border-slate-800/60 last:border-none text-[10.5px]">
              <span class="text-slate-400 font-mono">${t} × ${m} =</span>
              <span class="table-prod font-mono font-bold ${isHidden ? 'answer-hidden' : 'text-purple-300'}" onclick="this.classList.toggle('answer-hidden')">${prod}</span>
            </div>
          `;
        }

        card.innerHTML = `
          <div class="flex items-center justify-between pb-1 mb-1.5 border-b border-slate-800">
            <span class="font-black text-xs ${isPrimeOrHigh ? 'text-purple-300' : 'text-white'}">Table ${t}</span>
            <span class="text-[9px] px-1 rounded ${isPrimeOrHigh ? 'bg-purple-900 text-purple-200' : 'bg-slate-800 text-slate-400'}">1–10</span>
          </div>
          <div class="space-y-0.5">
            ${rowsHtml}
          </div>
        `;

        container.appendChild(card);
      }

      document.getElementById('toggleTablesText').textContent = isHidden ? 'Show Products' : 'Hide Products';
    }

    // Section Visibility Toggles
    function toggleSectionVisibility(sec) {
      appData.hiddenSections[sec] = !appData.hiddenSections[sec];
      saveState();

      if (sec === 'squares') generateSquaresGrid();
      if (sec === 'cubes') generateCubesGrid();
      if (sec === 'fractions') generateFractionsGrid();
      if (sec === 'tables') generateTablesGrid();

      showToast(`Toggled ${sec} answers visibility!`);
    }

    function toggleTablesContainer() {
      const container = document.getElementById('tablesContainer');
      const textEl = document.getElementById('collapseTablesText');
      appData.hiddenSections.tablesCollapsed = !appData.hiddenSections.tablesCollapsed;
      saveState();

      if (appData.hiddenSections.tablesCollapsed) {
        container.classList.add('hidden');
        textEl.textContent = 'Expand Tables View';
      } else {
        container.classList.remove('hidden');
        textEl.textContent = 'Collapse Tables View';
      }
    }

    function toggleAllArsenalAnswers() {
      const anyVisible = !appData.hiddenSections.squares || !appData.hiddenSections.cubes || !appData.hiddenSections.tables;
      const targetState = anyVisible; // if any visible, hide all; else show all

      appData.hiddenSections.squares = targetState;
      appData.hiddenSections.cubes = targetState;
      appData.hiddenSections.fractions = targetState;
      appData.hiddenSections.tables = targetState;
      saveState();

      generateSquaresGrid();
      generateCubesGrid();
      generateFractionsGrid();
      generateTablesGrid();

      showToast(targetState ? 'All calculations hidden (Flash Practice Mode)!' : 'All calculations shown!');
    }

    // Live Metrics Computation
    function updateStats() {
      if (!document.getElementById('statChecked')) return;
      let totalChecks = 0;
      let activeDays = 0;
      let perfectDays = 0;

      for (let day = 1; day <= DAYS_IN_NOV; day++) {
        const score = calculateDayScore(day);
        totalChecks += score;
        if (score > 0) activeDays++;
        if (score === activeHabits().length) perfectDays++;
      }

      const totalPossible = DAYS_IN_NOV * activeHabits().length;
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
        badgeEl.className = 'font-bold text-xs px-2 py-0.5 rounded bg-slate-800 text-slate-400 border border-slate-700';
      }
    }

    function saveMeta() {
      appData.meta.focus = document.getElementById('userFocus').value;
      appData.meta.hours = document.getElementById('userHours').value;
      appData.meta.streakGoal = document.getElementById('userStreakGoal').value;
      saveState();
    }

    function saveMilestones() {
      ['w1', 'w2', 'w3', 'w4', 'w5'].forEach(w => {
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
      noteKeys().forEach(k => {
        const el = document.getElementById(`note_${k}`);
        if (el) appData.notes[k] = el.value;
      });
      saveState();
    }

    function markTodayAll() {
      const now = new Date();
      let targetDay = 1;
      if (now.getFullYear() === VIEW.y && now.getMonth() === VIEW.m) {
        targetDay = Math.min(Math.max(now.getDate(), 1), 30);
      }
      
      activeHabits().map(h => h.id).forEach(k => {
        appData.days[targetDay][k] = true;
      });
      
      renderTable();
      saveState();
      triggerConfetti();
      showToast(`Marked all tasks complete for ${MONTH_NAMES[VIEW.m]} ${targetDay}! 🎉`, '🚀');
    }

    function resetAllData() {
      const msg = document.createElement('div');
      msg.className = 'fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4';
      msg.id = 'resetModal';
      msg.innerHTML = `
        <div class="bg-[#111827] rounded-2xl p-6 max-w-sm w-full shadow-2xl border border-slate-800 text-center space-y-4">
          <div class="w-12 h-12 rounded-full bg-rose-950/80 border border-rose-800 text-rose-400 flex items-center justify-center mx-auto text-xl font-bold">⚠️</div>
          <h3 class="text-base font-bold text-white">Reset This Month&#39;s Data?</h3>
          <p class="text-xs text-slate-400">This will clear all checkboxes, remarks, and the reflection for the month you are viewing. This action cannot be undone.</p>
          <div class="flex gap-2">
            <button onclick="document.getElementById('resetModal').remove()" class="flex-1 px-4 py-2 text-xs font-bold bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl transition border border-slate-700">Cancel</button>
            <button onclick="executeReset()" class="flex-1 px-4 py-2 text-xs font-bold bg-rose-600 hover:bg-rose-500 text-white rounded-xl transition shadow-lg shadow-rose-600/30">Yes, Clear All</button>
          </div>
        </div>
      `;
      document.body.appendChild(msg);
    }

    function executeReset() {
      const modal = document.getElementById('resetModal');
      if (modal) modal.remove();
      
      for (let i = 1; i <= DAYS_IN_NOV; i++) {
        appData.days[i] = {
          table: false, square: false, cube: false, fraction: false,
          remarks: ''
        };
      }
      appData.months[monthKey()].reflection = '';
      document.getElementById('monthlyReflection').value = '';
      renderTable();
      saveState();
      showToast('All progress reset to clean slate.', '🧹');
    }

    const PAGES = { tracker: 'index.html', blueprint: 'arsenal.html', practice: 'practice.html' };
    function switchView(v) {
      if (v !== document.body.dataset.page) location.href = PAGES[v];
    }
    window.addEventListener('DOMContentLoaded', () => {
      const page = document.body.dataset.page;
      const ids = { tracker: 'tabTrackerBtn', blueprint: 'tabBlueprintBtn', practice: 'tabPracticeBtn' };
      const base = 'px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all ';
      for (const key in ids) {
        document.getElementById(ids[key]).className = base + (key === page
          ? 'shadow-md bg-gradient-to-r from-indigo-600 via-indigo-500 to-sky-500 text-white'
          : 'bg-[#1e293b] text-slate-300 hover:text-white hover:bg-slate-700 border border-slate-700');
      }
      document.querySelectorAll('.mnav-btn[data-view]').forEach(el => {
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
          colors: ['#8b5cf6', '#0ea5e9', '#06b6d4', '#10b981', '#f59e0b', '#f43f5e', '#d946ef']
        });
      }
    }


    // ===================== Supabase cloud sync =====================
    // Paste your own values from Supabase -> Project Settings -> API
    const SUPABASE_URL = 'https://bviajtintpyxscehppkl.supabase.co';
    const SUPABASE_KEY = 'sb_publishable_yAM5XZz7EXlBvRe55meeGg_Kgv_dohG';
    const SYNC_CODE_KEY = 'nov2026_tracker_sync_code';

    let pushTimer = null;
    let applyingRemote = false;

    function syncConfigured() {
      return !SUPABASE_URL.startsWith('PASTE') && !SUPABASE_KEY.startsWith('PASTE');
    }
    function getSyncCode() {
      try { return localStorage.getItem(SYNC_CODE_KEY) || ''; } catch (e) { return ''; }
    }
    function setSyncStatus(text, dot) {
      const el = document.getElementById('syncStatus');
      const d = document.getElementById('syncDot');
      if (el) el.textContent = text;
      if (d) d.className = 'inline-block w-2 h-2 rounded-full ' + dot;
    }
    async function sbRpc(fn, args) {
      const r = await fetch(SUPABASE_URL.replace(/\/$/, '') + '/rest/v1/rpc/' + fn, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'apikey': SUPABASE_KEY },
        body: JSON.stringify(args)
      });
      if (!r.ok) throw new Error(await r.text());
      const t = await r.text();
      return t ? JSON.parse(t) : null;
    }
    function applyRemote(remote) {
      applyingRemote = true;
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(remote));
        loadState();
        updateMonthLabels();
        renderHead();
        renderTable();
        generateSquaresGrid();
        generateCubesGrid();
        generateFractionsGrid();
        generateTablesGrid();
        updateStats();
        const tc = document.getElementById('tablesContainer') || document.createElement('div');
        const tx = document.getElementById('collapseTablesText');
        if (appData.hiddenSections.tablesCollapsed) {
          tc.classList.add('hidden');
          if (tx) tx.textContent = 'Expand Tables View';
        } else {
          tc.classList.remove('hidden');
          if (tx) tx.textContent = 'Collapse Tables View';
        }
      } finally { applyingRemote = false; }
    }
    async function cloudPushNow() {
      const code = getSyncCode();
      if (!syncConfigured() || !code) return;
      try {
        setSyncStatus('Saving…', 'bg-amber-400');
        await sbRpc('save_tracker', { p_code: code, p_data: persistable() });
        setSyncStatus('Synced', 'bg-emerald-400');
      } catch (e) {
        console.error('Cloud save failed', e);
        setSyncStatus('Offline – saved on this device', 'bg-rose-400');
      }
    }
    function cloudPush() {
      if (applyingRemote || !syncConfigured() || !getSyncCode()) return;
      clearTimeout(pushTimer);
      pushTimer = setTimeout(cloudPushNow, 800);
    }
    async function cloudPull() {
      const code = getSyncCode();
      if (!syncConfigured() || !code) return;
      try {
        setSyncStatus('Syncing…', 'bg-amber-400');
        const remote = await sbRpc('get_tracker', { p_code: code });
        const localTs = appData.updatedAt || 0;
        const remoteTs = (remote && remote.updatedAt) || 0;
        if (remote && remoteTs > localTs) {
          applyRemote(remote);
          setSyncStatus('Synced', 'bg-emerald-400');
        } else if (!remote || localTs > remoteTs) {
          if (!appData.updatedAt) appData.updatedAt = Date.now();
          await cloudPushNow();
        } else {
          setSyncStatus('Synced', 'bg-emerald-400');
        }
      } catch (e) {
        console.error('Cloud sync failed', e);
        setSyncStatus('Offline – saved on this device', 'bg-rose-400');
      }
    }
    async function setupSync() {
      if (!syncConfigured()) {
        alert('Cloud sync is not set up yet. Paste your Supabase URL and key into the file first.');
        return;
      }
      const current = getSyncCode();
      const entered = prompt(
        'Enter your private sync code (min 8 characters).\nUse the SAME code on every device.\nLeave empty to turn sync off.',
        current
      );
      if (entered === null) return;
      const code = entered.trim();
      if (code === '') {
        try { localStorage.removeItem(SYNC_CODE_KEY); } catch (e) {}
        setSyncStatus('Sync off', 'bg-slate-500');
        return;
      }
      if (code.length < 8) { alert('Sync code must be at least 8 characters.'); return; }
      try { localStorage.setItem(SYNC_CODE_KEY, code); } catch (e) {}
      try {
        setSyncStatus('Syncing…', 'bg-amber-400');
        const remote = await sbRpc('get_tracker', { p_code: code });
        if (remote) {
          const useCloud = confirm('Cloud data found for this code.\n\nOK = load it here (replaces this device\'s data)\nCancel = keep this device\'s data and overwrite the cloud copy');
          if (useCloud) { applyRemote(remote); setSyncStatus('Synced', 'bg-emerald-400'); return; }
        } else if (confirm('No cloud data for this code yet.\n\nOK = start fresh with the default habit list\nCancel = upload this device\'s data & habits')) {
          applyRemote({ habits: JSON.parse(JSON.stringify(DEFAULT_HABITS)), days: {}, meta: {}, milestones: {}, reflection: '', notes: {}, hiddenSections: {}, updatedAt: Date.now() });
          await cloudPushNow();
          return;
        }
        if (!appData.updatedAt) appData.updatedAt = Date.now();
        await cloudPushNow();
      } catch (e) {
        console.error(e);
        setSyncStatus('Offline – saved on this device', 'bg-rose-400');
      }
    }
    function cloudInit() {
      const btn = document.getElementById('syncBtn');
      if (btn) btn.classList.remove('hidden');
      if (!syncConfigured()) { setSyncStatus('Set up sync', 'bg-slate-500'); return; }
      if (!getSyncCode()) { setSyncStatus('Sync off', 'bg-slate-500'); return; }
      cloudPull();
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') cloudPull();
      });
    }
    // ===============================================================

    window.addEventListener('DOMContentLoaded', () => {
      loadState();
      setTimeout(() => cloudInit(), 0);
      initPicker();
      updateMonthLabels();
      renderHead();
      renderTable();
      generateSquaresGrid();
      generateCubesGrid();
      generateFractionsGrid();
      generateTablesGrid();
      updateStats();

      if (appData.hiddenSections.tablesCollapsed && document.getElementById('tablesContainer')) {
        document.getElementById('tablesContainer').classList.add('hidden');
        document.getElementById('collapseTablesText').textContent = 'Expand Tables View';
      }

      // Staggered entrance for the 30-day tracker rows (first 12 visible only,
      // so the reveal stays snappy instead of spanning the whole table).
      if (typeof gsap !== 'undefined' && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        const rows = document.querySelectorAll('#trackerTableBody tr');
        if (rows.length) {
          gsap.from(Array.from(rows).slice(0, 12), {
            opacity: 0,
            y: 6,
            duration: 0.22,
            ease: 'power2.out',
            stagger: 0.02,
            scrollTrigger: { trigger: '#trackerTableBody', start: 'top 95%' }
          });
        }
      }
    });
  
/* FAB_COLLAPSE */
window.addEventListener('DOMContentLoaded', () => {
  const dock = document.getElementById('fabDock');
  if (!dock) return;
  const toggle = document.createElement('button');
  toggle.id = 'fabToggle';
  toggle.type = 'button';
  toggle.title = 'Settings and sync';
  toggle.setAttribute('aria-label', 'Settings and sync');
  toggle.setAttribute('aria-expanded', 'false');
  toggle.innerHTML = '<span aria-hidden="true">\u2699\uFE0F</span><span id="fabDot"></span>';
  dock.appendChild(toggle);

  const setOpen = open => {
    dock.classList.toggle('open', open);
    toggle.setAttribute('aria-expanded', String(open));
    if (!open) dateCtl(false);
  };
  toggle.addEventListener('click', () => setOpen(!dock.classList.contains('open')));
  document.addEventListener('click', e => { if (!dock.contains(e.target)) setOpen(false); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') setOpen(false); });

  // Show the sync status colour on the gear while it is closed
  const dot = document.getElementById('syncDot');
  if (dot) {
    const copy = () => { document.getElementById('fabDot').className = dot.className; };
    new MutationObserver(copy).observe(dot, { attributes: true, attributeFilter: ['class'] });
    copy();
  }
});

/* UPDATE_SITE_V1: discipline show/hide and jump to today */
function activeHabits() { return appData.habits.filter(h => !h.off); }

function toggleHabit(id) {
  const habit = appData.habits.find(h => h.id === id);
  if (!habit) return;
  if (!habit.off && activeHabits().length === 1) { showToast('Keep at least one discipline visible', '⚠️'); renderCfgDisciplines(); return; }
  habit.off = !habit.off;
  saveState();
  renderHead();
  renderTable();
  renderDisciplines();
  updateStats();
}

window.addEventListener('DOMContentLoaded', () => setTimeout(() => {
  const box = document.querySelector('.tracker-scroll');
  const cell = document.getElementById('score_cell_' + new Date().getDate());
  const head = document.getElementById('trackerHead');
  if (!box || !cell || !head) return;
  box.scrollTop += cell.parentElement.getBoundingClientRect().top - box.getBoundingClientRect().top - head.offsetHeight;
}, 300));
