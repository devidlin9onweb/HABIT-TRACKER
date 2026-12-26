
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

    // ===================== Practice Lab Module =====================
    let practiceState = {
      selectedTables: [],
      questions: [],
      currentQuestionIndex: 0,
      answers: [],
      startTime: 0,
      questionStartTime: 0,
      timerInterval: null,
      timeLimit: 60,
      totalTime: 0,
      questionTimes: [],
      mode: 'single',
      advancing: false,
      answerMode: 'choice',
      answeredBy: {}
    };

    const PCFG_DEFAULT = {
      topic: 'tables',
      mulFrom: 1, mulTo: 10, skipEasy: true,
      sq: { from: 1, to: 30, style: 'power' },
      cu: { from: 1, to: 20, style: 'power' },
      fr: { dens: [2, 3, 4, 5, 6, 7, 8, 9, 10], multiples: false, dir: 'f2p' }
    };
    let PCFG = JSON.parse(JSON.stringify(PCFG_DEFAULT));
    const TOPICS = [['tables', '✖️', 'Tables'], ['squares', '²', 'Squares'], ['cubes', '³', 'Cubes'], ['fractions', '½', 'Fractions']];
    const CHIP = 'px-3 py-1.5 text-xs font-bold bg-slate-800 text-slate-300 border border-slate-700 hover:bg-slate-700 rounded-lg transition';
    const r2 = x => parseFloat(x.toFixed(2));
    const gcd = (a, b) => (b ? gcd(b, a % b) : a);

    // answers match exactly for integers and within 0.06 for decimals (16.7 matches 16.67)
    function same(a, b) {
      const num = /^\d*\.?\d+$/;
      if (num.test(String(a).trim()) && num.test(String(b).trim())) return Math.abs(parseFloat(a) - parseFloat(b)) < 0.06;
      return String(a).trim() === String(b).trim();
    }
    function fmtAns(q, v) { return v === undefined || v === null ? '—' : v + (q && q.unit ? q.unit : ''); }

    function initPracticeLab() { loadPracticeConfig(); }

    // ---- question pool ----
    function buildPool() {
      const t = PCFG.topic, out = [];
      if (t === 'tables') {
        const skip = PCFG.skipEasy ? [1, 2, 10] : [];
        practiceState.selectedTables.forEach(tb => {
          for (let m = PCFG.mulFrom; m <= PCFG.mulTo; m++) {
            if (skip.includes(m)) continue;
            out.push({ topic: t, group: `Table ${tb}`, prompt: `${tb} × ${m} = ?`, reveal: `${tb} × ${m} = ${tb * m}`, meta: `Table ${tb} • Multiplier ${m}`, answer: tb * m,
              distract: () => [tb * (m + 1), tb * (m - 1), (tb + 1) * m, (tb - 1) * m, tb * m + tb, tb * m - tb, Math.round(tb * m * 1.1), Math.round(tb * m * 0.9), tb * m + m, tb * m - m] });
          }
        });
      } else if (t === 'squares' || t === 'cubes') {
        const sq = t === 'squares', c = sq ? PCFG.sq : PCFG.cu, p = sq ? 2 : 3, sym = sq ? '²' : '³', rt = sq ? '√' : '∛', nm = sq ? 'Squares' : 'Cubes';
        for (let n = c.from; n <= c.to; n++) {
          const v = Math.pow(n, p), lo = Math.floor((n - 1) / 10) * 10 + 1, group = `${nm} ${lo}–${lo + 9}`;
          const near = [n + 1, n - 1, n + 2, n - 2];
          if (c.style !== 'root') out.push({ topic: t, group, prompt: `${n}${sym} = ?`, reveal: `${n}${sym} = ${v}`, meta: `${sq ? 'Square' : 'Cube'} of ${n}`, answer: v,
            distract: () => [...near.map(x => Math.pow(x, p)), v + n, v - n, v + 10, v - 10] });
          if (c.style !== 'power') out.push({ topic: t, group, prompt: `${rt}${v} = ?`, reveal: `${rt}${v} = ${n}`, meta: `${sq ? 'Square' : 'Cube'} root`, answer: n,
            distract: () => [...near, n + 3, n + 5, n - 3] });
        }
      } else {
        const f = PCFG.fr, ok = (a, b) => a >= 1 && b >= 2 && a < b;
        f.dens.forEach(den => {
          const ks = f.multiples ? Array.from({ length: den - 1 }, (_, i) => i + 1) : [1];
          ks.forEach(k => {
            if (gcd(k, den) !== 1) return;
            const pct = r2(100 * k / den), fr = `${k}/${den}`;
            const nearP = [r2(100 * k / (den + 1)), r2(100 * k / (den - 1)), r2(100 * (k + 1) / den), r2(100 * (k - 1) / den), r2(100 * (k + 1) / (den + 1)), r2(100 * (k + 2) / den)];
            const nearF = [[k, den + 1], [k, den - 1], [k + 1, den], [k - 1, den], [k + 1, den + 1], [k + 2, den]].filter(([a, b]) => ok(a, b)).map(([a, b]) => `${a}/${b}`);
            if (f.dir !== 'p2f') out.push({ topic: t, group: `Denominator ${den}`, prompt: `${fr} = ? %`, reveal: `${fr} = ${pct}%`, meta: `Fraction ${fr}`, answer: pct, unit: '%', dec: true, distract: () => nearP.filter(x => x > 0 && x < 100) });
            if (f.dir !== 'f2p') out.push({ topic: t, group: `Denominator ${den}`, prompt: `${pct}% = ? (fraction)`, reveal: `${pct}% = ${fr}`, meta: `Percent to fraction`, answer: fr, mcqOnly: true, distract: () => nearF });
          });
        });
      }
      return out;
    }

    function generateQuestions() {
      if (practiceState.reuse) {
        practiceState.reuse = false;
        practiceState.currentQuestionIndex = 0; practiceState.answers = []; practiceState.questionTimes = [];
        practiceState.questionOptions = {}; practiceState.answeredBy = {};
        return;
      }
      const raw = document.getElementById('questionCount').value;
      const count = raw === 'all' ? Infinity : parseInt(raw, 10);
      const pool = buildPool();
      if (document.getElementById('shuffleQuestions').checked) {
        for (let i = pool.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [pool[i], pool[j]] = [pool[j], pool[i]];
        }
      }
      practiceState.questions = pool.slice(0, count);
      practiceState.currentQuestionIndex = 0;
      practiceState.answers = [];
      practiceState.questionTimes = [];
      practiceState.questionOptions = {};
      practiceState.answeredBy = {};
    }

    // ---- config UI ----
    function renderTopicTabs() {
      const box = document.getElementById('topicTabs');
      if (!box) return;
      box.innerHTML = TOPICS.map(([id, ic, name]) => {
        const on = PCFG.topic === id;
        return `<button type="button" onclick="pcTopic('${id}')" class="px-3 py-2.5 rounded-xl text-sm font-bold border transition ${on ? 'bg-emerald-600 text-white border-emerald-500 shadow-lg shadow-emerald-600/20' : 'bg-slate-900/80 text-slate-300 border-slate-700 hover:bg-slate-800'}">${ic} ${name}</button>`;
      }).join('');
    }
    function pcTopic(t) { PCFG.topic = t; renderTopicTabs(); renderTopicConfig(); savePracticeConfig(); }

    function renderTopicConfig() {
      const box = document.getElementById('topicConfig');
      if (!box) return;
      const t = PCFG.topic;
      const lbl = x => `<label class="text-[11px] font-bold text-slate-400 uppercase mb-2 block">${x}</label>`;
      const numIn = (id, v, min, max, h = 'pcRead()') => `<input id="${id}" type="number" min="${min}" max="${max}" value="${v}" ${h ? `onchange="${h}"` : ''} class="w-16 acrylic-input text-sm font-semibold text-white rounded-lg px-2 py-1.5 focus:outline-none">`;
      const chips = list => `<div class="flex flex-wrap items-center gap-2 mt-2">${list.map(([txt, fn]) => `<button type="button" onclick="${fn}" class="${CHIP}">${txt}</button>`).join('')}</div>`;
      const range = (a, b, from, to, min, max) => `<div class="flex items-center gap-2 text-xs text-slate-300">From ${numIn(a, from, min, max)} to ${numIn(b, to, min, max)}</div>`;
      const sel = 'acrylic-input text-sm font-semibold text-white rounded-lg px-3 py-2 focus:outline-none';
      let h = '';
      if (t === 'tables') {
        h = lbl('Select Tables (1-30)') + `<div id="tableCheckboxes" class="grid grid-cols-5 sm:grid-cols-6 md:grid-cols-10 gap-2 max-h-48 overflow-y-auto p-2 acrylic-light rounded-xl"></div>`
          + chips([['All', "pcTables('all')"], ['None', "pcTables('none')"], ['Core 2–12', "pcTables('core')"], ['Advanced 13–20', "pcTables('adv')"], ['Hard (13,17,19,23,27,29)', "pcTables('hard')"], ['Odd', "pcTables('odd')"], ['Even', "pcTables('even')"]])
          + `<div class="flex flex-wrap items-center gap-2 mt-3 text-xs text-slate-300">Quick range: tables ${numIn('tblFrom', 2, 1, 30, '')} to ${numIn('tblTo', 20, 1, 30, '')} <button type="button" onclick="pcTableRange()" class="${CHIP}">Select range</button></div>`
          + `<div class="mt-4">${lbl('Multipliers')}${range('mulFrom', 'mulTo', PCFG.mulFrom, PCFG.mulTo, 1, 30)}${chips([['1–10', 'pcMul(1,10)'], ['6–12', 'pcMul(6,12)'], ['11–20', 'pcMul(11,20)']])}`
          + `<label class="flex items-center gap-2 mt-3 cursor-pointer"><input type="checkbox" id="skipEasy" ${PCFG.skipEasy ? 'checked' : ''} onchange="pcRead()" class="habit-check pchk" style="--c:#10b981"><span class="text-xs text-slate-300">Skip easy multipliers (1, 2 &amp; 10)</span></label></div>`;
      } else if (t === 'squares' || t === 'cubes') {
        const sq = t === 'squares', k = sq ? 'sq' : 'cu', c = PCFG[k];
        const presets = sq ? [[1, 10], [11, 20], [21, 30], [31, 40], [41, 50], [1, 25], [1, 50]] : [[1, 5], [6, 10], [11, 15], [16, 20], [1, 10], [1, 20]];
        const opt = (v, txt) => `<option value="${v}" ${c.style === v ? 'selected' : ''}>${txt}</option>`;
        h = lbl(`${sq ? 'Squares' : 'Cubes'} range`) + range(k + 'From', k + 'To', c.from, c.to, 1, sq ? 100 : 30)
          + chips(presets.map(([a, b]) => [`${a}–${b}`, `pcRange('${k}',${a},${b})`]))
          + `<div class="mt-4">${lbl('Question style')}<select id="${k}Style" onchange="pcRead()" class="${sel}">`
          + opt('power', sq ? 'n² = ?  (find the square)' : 'n³ = ?  (find the cube)') + opt('root', sq ? '√ = ?  (find the root)' : '∛ = ?  (find the cube root)') + opt('mixed', 'Mixed') + `</select></div>`;
      } else {
        const f = PCFG.fr, o = (v, txt) => `<option value="${v}" ${f.dir === v ? 'selected' : ''}>${txt}</option>`;
        h = lbl('Denominators (1/n)') + `<div class="grid grid-cols-5 sm:grid-cols-8 md:grid-cols-12 gap-2 p-2 acrylic-light rounded-xl">`
          + Array.from({ length: 24 }, (_, i) => i + 2).map(d => `<label class="flex items-center gap-1.5 p-1.5 rounded-lg cursor-pointer hover:bg-slate-800/50"><input type="checkbox" ${f.dens.includes(d) ? 'checked' : ''} onchange="pcDen(${d})" class="habit-check pchk" style="--c:#10b981"><span class="text-xs font-mono font-semibold text-slate-300">${d}</span></label>`).join('')
          + `</div>` + chips([['All 2–25', "pcDens('all')"], ['None', "pcDens('none')"], ['Core 2–10', "pcDens('core')"], ['Up to 16', "pcDens('16')"], ['Tricky (7,9,11,12,13,14,15)', "pcDens('tricky')"]])
          + `<div class="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-4"><div>${lbl('Direction')}<select id="frDir" onchange="pcRead()" class="${sel}">`
          + o('f2p', 'Fraction → % (type or choose)') + o('p2f', '% → Fraction (choices)') + o('mixed', 'Mixed') + `</select></div>`
          + `<div class="flex items-end"><label class="flex items-center gap-2 cursor-pointer"><input type="checkbox" id="frMultiples" ${f.multiples ? 'checked' : ''} onchange="pcRead()" class="habit-check pchk" style="--c:#10b981"><span class="text-xs text-slate-300">Include multiples (3/8, 5/8, 4/7 …)</span></label></div></div>`;
      }
      box.innerHTML = h;
      if (t === 'tables') renderTableCheckboxes();
      updatePoolInfo();
    }

    function renderTableCheckboxes() {
      const container = document.getElementById('tableCheckboxes');
      if (!container) return;
      container.innerHTML = '';
      for (let t = 1; t <= 30; t++) {
        const hard = [13, 17, 19, 23, 27, 29].includes(t);
        const label = document.createElement('label');
        label.className = `flex items-center gap-2 p-1.5 rounded-lg cursor-pointer transition hover:bg-slate-800/50 ${hard ? 'border-l-2 border-purple-500' : ''}`;
        label.innerHTML = `<input type="checkbox" value="${t}" ${practiceState.selectedTables.includes(t) ? 'checked' : ''} onchange="toggleTable(${t})" class="habit-check pchk" style="--c:#8b5cf6"><span class="text-xs font-mono font-semibold ${hard ? 'text-purple-300' : 'text-slate-300'}">${t}</span>`;
        container.appendChild(label);
      }
    }
    function toggleTable(t) {
      const i = practiceState.selectedTables.indexOf(t);
      if (i >= 0) practiceState.selectedTables.splice(i, 1); else practiceState.selectedTables.push(t);
      savePracticeConfig();
    }
    function pcTables(kind) {
      const r = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i), all = r(1, 30);
      practiceState.selectedTables = kind === 'all' ? all : kind === 'none' ? [] : kind === 'core' ? r(2, 12) : kind === 'adv' ? r(13, 20)
        : kind === 'hard' ? [13, 17, 19, 23, 27, 29] : kind === 'odd' ? all.filter(x => x % 2) : all.filter(x => x % 2 === 0);
      renderTableCheckboxes(); savePracticeConfig();
    }
    function pcTableRange() {
      let a = parseInt(document.getElementById('tblFrom').value, 10) || 1, b = parseInt(document.getElementById('tblTo').value, 10) || 30;
      a = Math.min(30, Math.max(1, a)); b = Math.min(30, Math.max(1, b));
      if (a > b) [a, b] = [b, a];
      practiceState.selectedTables = Array.from({ length: b - a + 1 }, (_, i) => a + i);
      renderTableCheckboxes(); savePracticeConfig();
    }
    function pcMul(a, b) { PCFG.mulFrom = a; PCFG.mulTo = b; renderTopicConfig(); savePracticeConfig(); }
    function pcRange(k, a, b) { PCFG[k].from = a; PCFG[k].to = b; renderTopicConfig(); savePracticeConfig(); }
    function pcDens(kind) {
      const r = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
      PCFG.fr.dens = kind === 'all' ? r(2, 25) : kind === 'none' ? [] : kind === 'core' ? r(2, 10) : kind === '16' ? r(2, 16) : [7, 9, 11, 12, 13, 14, 15];
      renderTopicConfig(); savePracticeConfig();
    }
    function pcDen(d) {
      const a = PCFG.fr.dens, i = a.indexOf(d);
      if (i >= 0) a.splice(i, 1); else a.push(d);
      savePracticeConfig();
    }
    // read the number boxes / selects of the current topic
    function pcRead() {
      const g = id => document.getElementById(id);
      const num = (id, lo, hi, d) => { const e = g(id); if (!e) return d; let v = parseInt(e.value, 10); if (isNaN(v)) v = d; v = Math.min(hi, Math.max(lo, v)); return v; };
      const fix = (a, b) => (a > b ? [b, a] : [a, b]);
      const t = PCFG.topic;
      if (t === 'tables') {
        [PCFG.mulFrom, PCFG.mulTo] = fix(num('mulFrom', 1, 30, PCFG.mulFrom), num('mulTo', 1, 30, PCFG.mulTo));
        PCFG.skipEasy = g('skipEasy').checked;
        g('mulFrom').value = PCFG.mulFrom; g('mulTo').value = PCFG.mulTo;
      } else if (t === 'squares' || t === 'cubes') {
        const k = t === 'squares' ? 'sq' : 'cu', max = t === 'squares' ? 100 : 30;
        [PCFG[k].from, PCFG[k].to] = fix(num(k + 'From', 1, max, PCFG[k].from), num(k + 'To', 1, max, PCFG[k].to));
        PCFG[k].style = g(k + 'Style').value;
        g(k + 'From').value = PCFG[k].from; g(k + 'To').value = PCFG[k].to;
      } else {
        PCFG.fr.dir = g('frDir').value;
        PCFG.fr.multiples = g('frMultiples').checked;
      }
      savePracticeConfig();
    }

    function updatePoolInfo() {
      const el = document.getElementById('poolInfo');
      if (!el) return;
      const n = buildPool().length, want = document.getElementById('questionCount').value;
      el.textContent = !n ? '⚠️ Nothing selected yet — pick at least one option above'
        : `${n} question${n === 1 ? '' : 's'} available in this set` + (want !== 'all' && n < parseInt(want, 10) ? ` — quiz will have ${n}` : '');
    }

    function savePracticeConfig() {
      const g = id => document.getElementById(id);
      try {
        localStorage.setItem('practiceLabConfig2', JSON.stringify({
          pcfg: PCFG, sel: practiceState.selectedTables,
          questionCount: g('questionCount').value, answerMode: g('answerMode').value, timeLimit: g('timeLimit').value,
          questionMode: document.querySelector('input[name="questionMode"]:checked').value,
          shuffleQuestions: g('shuffleQuestions').checked, shuffleOptions: g('shuffleOptions').checked, showTimer: g('showTimer').checked
        }));
      } catch (e) {}
      updatePoolInfo();
    }
    function loadPracticeConfig() {
      const g = id => document.getElementById(id);
      practiceState.selectedTables = Array.from({ length: 11 }, (_, i) => i + 2);
      try {
        const c = JSON.parse(localStorage.getItem('practiceLabConfig2'));
        if (c) {
          const p = c.pcfg || {};
          PCFG = Object.assign({}, PCFG_DEFAULT, p, { sq: Object.assign({}, PCFG_DEFAULT.sq, p.sq), cu: Object.assign({}, PCFG_DEFAULT.cu, p.cu), fr: Object.assign({}, PCFG_DEFAULT.fr, p.fr) });
          if (Array.isArray(c.sel)) practiceState.selectedTables = c.sel;
          g('questionCount').value = c.questionCount || '10';
          g('answerMode').value = c.answerMode || 'choice';
          g('timeLimit').value = c.timeLimit || '60';
          const r = document.querySelector(`input[name="questionMode"][value="${c.questionMode || 'single'}"]`); if (r) r.checked = true;
          g('shuffleQuestions').checked = c.shuffleQuestions !== false;
          g('shuffleOptions').checked = c.shuffleOptions !== false;
          g('showTimer').checked = c.showTimer !== false;
        }
      } catch (e) {}
      renderTopicTabs();
      renderTopicConfig();
    }
    function updatePracticeMode() { savePracticeConfig(); }

    // Answers are stored as the numeric value, so the mode can be switched mid-quiz
    function getUserAnswer(idx) {
      const a = practiceState.answers[idx];
      if (a === undefined || a === null || a === -1) return undefined;
      return a;
    }

    function setAnswerMode(mode) {
      practiceState.answerMode = mode;
      document.getElementById('answerMode').value = mode;
      savePracticeConfig();
      updateAnswerModeToggle();
      if (practiceState.mode === 'single') renderSingleQuestion();
      else renderListQuestions();
    }

    function updateAnswerModeToggle() {
      ['choice', 'type'].forEach(m => {
        const btn = document.getElementById('amBtn_' + m);
        const on = practiceState.answerMode === m;
        btn.className = 'px-3 py-1 rounded-lg text-xs font-bold transition ' +
          (on ? 'bg-emerald-600 text-white shadow' : 'text-slate-400 hover:text-white');
        btn.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
    }

    function isAnswerCorrect(idx) {
      const v = getUserAnswer(idx);
      return v !== undefined && same(v, practiceState.questions[idx].answer);
    }

    function onTypedInput(el) {
      el.value = el.value.replace(/[^0-9.]/g, '');
      const idx = practiceState.currentQuestionIndex;
      if (el.value === '') {
        delete practiceState.answers[idx];
      } else {
        practiceState.answers[idx] = el.value;
        practiceState.answeredBy[idx] = 'type';
      }
      document.getElementById('nextQuestionBtn').disabled = el.value === '';
    }

    function onTypedKey(e) {
      if (e.key === 'Enter') {
        e.preventDefault();
        const btn = document.getElementById('nextQuestionBtn');
        if (!btn.disabled) submitAnswer();
      }
    }

    function getOptions(qIdx) {
      // Options must be stable across re-renders, otherwise clicking an
      // answer reshuffles it to a new position. Generate once, cache by index.
      if (!practiceState.questionOptions[qIdx]) {
        practiceState.questionOptions[qIdx] = generateOptions(practiceState.questions[qIdx]);
      }
      return practiceState.questionOptions[qIdx];
    }

    function generateOptions(q) {
      const opts = [q.answer];
      const pool = (q.distract ? q.distract() : []).filter(v => typeof v === 'string' || (isFinite(v) && v > 0));
      while (opts.length < 4 && pool.length) {
        const v = pool.splice(Math.floor(Math.random() * pool.length), 1)[0];
        if (!opts.some(o => same(o, v))) opts.push(v);
      }
      let guard = 0;
      while (opts.length < 4 && guard++ < 120) {
        let v;
        if (typeof q.answer === 'number') { v = q.answer + Math.floor(Math.random() * 20) - 10; if (q.dec) v = r2(v + Math.random()); if (v <= 0) continue; }
        else { const a = 1 + Math.floor(Math.random() * 6), b = 2 + Math.floor(Math.random() * 24); if (a >= b) continue; v = `${a}/${b}`; }
        if (!opts.some(o => same(o, v))) opts.push(v);
      }
      if (document.getElementById('shuffleOptions').checked) {
        for (let i = opts.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [opts[i], opts[j]] = [opts[j], opts[i]];
        }
      }
      return opts;
    }

    function startPractice() {
      if (!buildPool().length) {
        showToast('Nothing to practice - adjust your selection', '⚠️');
        return;
      }

      generateQuestions();
      practiceState.startTime = Date.now();
      practiceState.totalTime = 0;
      practiceState.mode = document.querySelector('input[name="questionMode"]:checked').value;
      practiceState.answerMode = document.getElementById('answerMode').value;
      updateAnswerModeToggle();
      practiceState.timeLimit = parseInt(document.getElementById('timeLimit').value);

      document.getElementById('practiceConfig').classList.add('hidden');
      document.getElementById('practiceQuiz').classList.remove('hidden');
      document.getElementById('practiceResults').classList.add('hidden');
      syncPracticeBanner();

      if (practiceState.mode === 'single') {
        document.getElementById('singleQuestionView').classList.remove('hidden');
        document.getElementById('listQuestionView').classList.add('hidden');
        renderSingleQuestion();
        startQuestionTimer();
      } else {
        document.getElementById('singleQuestionView').classList.add('hidden');
        document.getElementById('listQuestionView').classList.remove('hidden');
        renderListQuestions();
      }

      updateQuizProgress();
    }

    function startQuestionTimer() {
      if (practiceState.timerInterval) clearInterval(practiceState.timerInterval);
      practiceState.questionStartTime = Date.now();

      const timerEl = document.getElementById('quizTimer');
      const showTimer = document.getElementById('showTimer').checked;

      if (practiceState.timeLimit > 0 && showTimer) {
        timerEl.classList.remove('hidden');
        let remaining = practiceState.timeLimit;
        timerEl.textContent = formatTime(remaining);

        practiceState.timerInterval = setInterval(() => {
          remaining--;
          timerEl.textContent = formatTime(remaining);
          if (remaining <= 0) {
            clearInterval(practiceState.timerInterval);
            autoSubmit();
          }
        }, 1000);
      } else {
        timerEl.classList.add('hidden');
      }
    }

    function formatTime(seconds) {
      const m = Math.floor(seconds / 60).toString().padStart(2, '0');
      const s = (seconds % 60).toString().padStart(2, '0');
      return `${m}:${s}`;
    }

    function renderSingleQuestion() {
      const q = practiceState.questions[practiceState.currentQuestionIndex];
      if (!q) return;

      document.getElementById('questionDisplay').textContent = q.prompt;
      document.getElementById('questionMeta').textContent = q.meta;

      const grid = document.getElementById('optionsGrid');
      const typedWrap = document.getElementById('typedAnswerWrap');
      const typedInput = document.getElementById('typedAnswer');
      const nextBtn = document.getElementById('nextQuestionBtn');
      const isTyped = practiceState.answerMode === 'type' && !q.mcqOnly;

      nextBtn.parentElement.classList.toggle('hidden', !isTyped);
      grid.classList.toggle('hidden', isTyped);
      typedWrap.classList.toggle('hidden', !isTyped);
      nextBtn.textContent = practiceState.currentQuestionIndex === practiceState.questions.length - 1 ? 'Finish Quiz' : 'Next Question';

      if (isTyped) {
        const existing = practiceState.answers[practiceState.currentQuestionIndex];
        typedInput.value = (existing !== undefined && existing !== -1) ? existing : '';
        nextBtn.disabled = typedInput.value === '';
        typedInput.focus();
        return;
      }

      grid.innerHTML = '';
      const options = getOptions(practiceState.currentQuestionIndex);
      options.forEach((opt, idx) => {
        const btn = document.createElement('button');
        btn.className = `p-4 rounded-xl font-mono text-xl font-bold transition-all border-2 ${
          practiceState.answers[practiceState.currentQuestionIndex] === opt
            ? 'bg-indigo-950/80 border-indigo-500 text-indigo-300 shadow-lg shadow-indigo-500/20'
            : 'bg-slate-900/80 border-slate-700 text-slate-200 hover:border-sky-500 hover:bg-slate-800'
        }`;
        btn.textContent = fmtAns(q, opt);
        btn.onclick = () => selectOption(idx);
        grid.appendChild(btn);
      });

      const cur = practiceState.answers[practiceState.currentQuestionIndex];
      nextBtn.disabled = cur === undefined || cur === -1;
    }

    function selectOption(idx) {
      if (practiceState.advancing) return; // ignore double-clicks
      const i = practiceState.currentQuestionIndex;
      practiceState.answers[i] = getOptions(i)[idx];
      practiceState.answeredBy[i] = 'choice';
      renderSingleQuestion(); // brief highlight of the picked option
      practiceState.advancing = true;
      setTimeout(() => {
        practiceState.advancing = false;
        // skip if the timer already moved on from this question
        if (practiceState.questionTimes.length === i) submitAnswer();
      }, 150);
    }

    function submitAnswer() {
      const timeTaken = (Date.now() - practiceState.questionStartTime) / 1000;
      practiceState.questionTimes.push(timeTaken);
      practiceState.totalTime += timeTaken;

      if (practiceState.currentQuestionIndex < practiceState.questions.length - 1) {
        practiceState.currentQuestionIndex++;
        renderSingleQuestion();
        startQuestionTimer();
        updateQuizProgress();
      } else {
        finishQuiz();
      }
    }

    function autoSubmit() {
      if (practiceState.answers[practiceState.currentQuestionIndex] === undefined) {
        practiceState.answers[practiceState.currentQuestionIndex] = -1; // timeout
      }
      submitAnswer();
    }

    function updateQuizProgress() {
      const current = practiceState.currentQuestionIndex + 1;
      const total = practiceState.questions.length;
      document.getElementById('questionCounter').textContent = `Question ${current} of ${total}`;
      const pct = (current / total) * 100;
      document.getElementById('quizProgressBar').style.width = `${pct}%`;
    }

    function renderListQuestions() {
      const tbody = document.getElementById('listQuestionsBody');
      tbody.innerHTML = '';
      const isTyped = practiceState.answerMode === 'type';

      practiceState.questions.forEach((q, idx) => {
        const current = practiceState.answers[idx];
        const answered = current !== undefined && current !== -1;
        const tr = document.createElement('tr');
        tr.className = 'hover:bg-slate-800/50 transition';

        let control;
        if (isTyped && !q.mcqOnly) {
          control = `<input type="text" inputmode="decimal" autocomplete="off" placeholder="Type answer" id="listOption_${idx}" value="${answered ? current : ''}" oninput="this.value=this.value.replace(/[^0-9.]/g,''); saveListAnswer(${idx}, this.value, 'type')" class="w-full max-w-[10rem] acrylic-input text-sm font-mono font-semibold text-white placeholder-slate-600 rounded-lg px-2 py-1 focus:outline-none">`;
        } else {
          const options = getOptions(idx);
          control = `<select class="w-full acrylic-input text-sm font-semibold text-white rounded-lg px-2 py-1 focus:outline-none" id="listOption_${idx}" onchange="saveListAnswer(${idx}, this.value, 'choice')">
              <option value="">Select answer...</option>
              ${options.map((opt, oi) => `<option value="${oi}" ${answered && opt === current ? 'selected' : ''}>${fmtAns(q, opt)}</option>`).join('')}
            </select>`;
        }

        tr.innerHTML = `
          <td class="py-2 px-3 font-mono text-sky-400">${idx + 1}</td>
          <td class="py-2 px-3 font-mono text-white">${q.prompt}</td>
          <td class="py-2 px-3">${control}</td>
          <td class="py-2 px-3" id="listStatus_${idx}">
            ${answered ? '<span class="text-xs text-sky-400">Answered</span>' : '<span class="text-xs text-slate-500">Pending</span>'}
          </td>
        `;
        tbody.appendChild(tr);
      });
    }

    function saveListAnswer(qIdx, value, how) {
      if (value === '') {
        delete practiceState.answers[qIdx];
        delete practiceState.answeredBy[qIdx];
      } else if (how === 'choice') {
        practiceState.answers[qIdx] = getOptions(qIdx)[parseInt(value, 10)];
        practiceState.answeredBy[qIdx] = 'choice';
      } else {
        practiceState.answers[qIdx] = value;
        practiceState.answeredBy[qIdx] = 'type';
      }
      const statusEl = document.getElementById(`listStatus_${qIdx}`);
      statusEl.innerHTML = value === ''
        ? '<span class="text-xs text-slate-500">Pending</span>'
        : '<span class="text-xs text-sky-400">Answered</span>';
    }

    function finishListQuiz() {
      const unanswered = practiceState.questions.filter((_, i) => practiceState.answers[i] === undefined).length;
      if (unanswered > 0) {
        if (!confirm(`${unanswered} question(s) unanswered. Finish anyway?`)) return;
      }
      practiceState.totalTime = 0; // Not timed in list mode
      practiceState.questionTimes = practiceState.questions.map(() => 0);
      finishQuiz();
    }

    function finishQuiz() {
      if (practiceState.timerInterval) clearInterval(practiceState.timerInterval);
      document.getElementById('practiceQuiz').classList.add('hidden');
      document.getElementById('practiceResults').classList.remove('hidden');
      renderResults();
      syncPracticeBanner();
      triggerConfetti();
    }

    function renderResults() {
      let correct = 0;
      const tableStats = {};

      practiceState.questions.forEach((q, idx) => {
        const isCorrect = isAnswerCorrect(idx);
        if (isCorrect) correct++;

        if (!tableStats[q.group]) tableStats[q.group] = { total: 0, correct: 0 };
        tableStats[q.group].total++;
        if (isCorrect) tableStats[q.group].correct++;
      });

      const total = practiceState.questions.length;
      const accuracy = total > 0 ? Math.round((correct / total) * 100) : 0;
      const avgTime = practiceState.questionTimes.length > 0
        ? (practiceState.questionTimes.reduce((a,b) => a+b, 0) / practiceState.questionTimes.length).toFixed(1)
        : 0;

      document.getElementById('resultAccuracy').textContent = `${accuracy}%`;
      document.getElementById('resultScore').textContent = `${correct} / ${total}`;
      document.getElementById('resultTime').textContent = formatTime(Math.round(practiceState.totalTime));
      document.getElementById('resultAvgTime').textContent = `${avgTime}s`;

      // Table performance
      const tablePerfEl = document.getElementById('tablePerformance');
      tablePerfEl.innerHTML = '';
      Object.entries(tableStats).sort((a,b) => a[0].localeCompare(b[0], undefined, { numeric: true })).forEach(([table, stats]) => {
        const pct = Math.round((stats.correct / stats.total) * 100);
        const color = pct === 100 ? 'text-emerald-400' : pct >= 70 ? 'text-sky-400' : pct >= 40 ? 'text-amber-400' : 'text-rose-400';
        const bgColor = pct === 100 ? 'bg-emerald-950/30' : pct >= 70 ? 'bg-sky-950/30' : pct >= 40 ? 'bg-amber-950/30' : 'bg-rose-950/30';
        const borderColor = pct === 100 ? 'border-emerald-800' : pct >= 70 ? 'border-sky-800' : pct >= 40 ? 'border-amber-800' : 'border-rose-800';
        const div = document.createElement('div');
        div.className = `p-3 rounded-xl ${bgColor} border ${borderColor} flex items-center justify-between`;
        div.innerHTML = `
          <div class="flex items-center gap-3">
            <span class="font-mono font-bold text-lg ${color}">${table}</span>
            <span class="text-xs font-semibold ${color}">${stats.correct}/${stats.total}</span>
          </div>
          <div class="w-32 h-2 bg-slate-800 rounded-full overflow-hidden">
            <div class="h-full ${color.replace('text-', 'bg-')} rounded-full transition-all duration-500" style="width: ${pct}%"></div>
          </div>
        `;
        tablePerfEl.appendChild(div);
      });

      // Difficulty analysis
      const diffEl = document.getElementById('difficultyAnalysis');
      const easy = Object.entries(tableStats).filter(([_,s]) => (s.correct/s.total) >= 0.8).length;
      const medium = Object.entries(tableStats).filter(([_,s]) => (s.correct/s.total) >= 0.5 && (s.correct/s.total) < 0.8).length;
      const hard = Object.entries(tableStats).filter(([_,s]) => (s.correct/s.total) < 0.5).length;
      diffEl.innerHTML = `
        <div class="p-3 rounded-xl bg-emerald-950/30 border border-emerald-800 flex items-center justify-between">
          <div class="flex items-center gap-2"><span class="w-2 h-2 rounded-full bg-emerald-400"></span><span class="text-xs font-semibold text-emerald-300">Mastered (≥80%)</span></div>
          <span class="font-black text-lg text-emerald-400">${easy} groups</span>
        </div>
        <div class="p-3 rounded-xl bg-sky-950/30 border border-sky-800 flex items-center justify-between">
          <div class="flex items-center gap-2"><span class="w-2 h-2 rounded-full bg-sky-400"></span><span class="text-xs font-semibold text-sky-300">Learning (50-79%)</span></div>
          <span class="font-black text-lg text-sky-400">${medium} groups</span>
        </div>
        <div class="p-3 rounded-xl bg-rose-950/30 border border-rose-800 flex items-center justify-between">
          <div class="flex items-center gap-2"><span class="w-2 h-2 rounded-full bg-rose-400"></span><span class="text-xs font-semibold text-rose-300">Needs Work (&lt;50%)</span></div>
          <span class="font-black text-lg text-rose-400">${hard} groups</span>
        </div>
      `;

      renderReview();
    }

    function renderReview() {
      const filter = document.getElementById('reviewFilter').value;
      const container = document.getElementById('reviewContainer');
      container.innerHTML = '';

      practiceState.questions.forEach((q, idx) => {
        const isCorrect = isAnswerCorrect(idx);
        const userAnswer = getUserAnswer(idx);
        const isTyped = practiceState.answeredBy[idx] === 'type';

        if (filter === 'wrong' && isCorrect) return;
        if (filter === 'correct' && !isCorrect) return;

        let body;
        if (isTyped) {
          body = `
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-2 text-sm">
              <div class="p-2 rounded-lg font-mono font-semibold flex items-center justify-between gap-2 ${isCorrect ? 'bg-emerald-900 text-emerald-300 border border-emerald-600' : 'bg-rose-900 text-rose-300 border border-rose-600'}">
                <span class="text-[10px] font-sans uppercase">Your answer</span>
                <span>${userAnswer !== undefined ? fmtAns(q, userAnswer) : '—'}</span>
              </div>
              <div class="p-2 rounded-lg font-mono font-semibold flex items-center justify-between gap-2 bg-emerald-900/50 text-emerald-400 border border-emerald-800">
                <span class="text-[10px] font-sans uppercase">Correct</span>
                <span>${fmtAns(q, q.answer)}</span>
              </div>
            </div>`;
        } else {
          const options = getOptions(idx);
          const userAnsIdx = options.indexOf(userAnswer);
          body = `
            <div class="grid grid-cols-2 gap-2 text-sm">
              ${options.map((opt, oi) => `
                <div class="p-2 rounded-lg font-mono font-semibold flex-wrap ${oi === userAnsIdx ? (isCorrect ? 'bg-emerald-900 text-emerald-300 border border-emerald-600' : 'bg-rose-900 text-rose-300 border border-rose-600') : (same(opt, q.answer) ? 'bg-emerald-900/50 text-emerald-400 border border-emerald-800' : 'bg-slate-800 text-slate-300')} flex items-center gap-2">
                  <span class="w-5 h-5 flex items-center justify-center text-[10px] font-bold rounded ${oi === userAnsIdx ? (isCorrect ? 'bg-emerald-700 text-white' : 'bg-rose-700 text-white') : 'bg-slate-700 text-slate-500'}">${String.fromCharCode(65 + oi)}</span>
                  <span>${fmtAns(q, opt)}</span>
                  ${oi === userAnsIdx && !isCorrect ? '<span class="text-[10px] text-rose-300">your answer</span>' : ''}
                  ${same(opt, q.answer) && !isCorrect ? '<span class="text-[10px] text-emerald-300">correct</span>' : ''}
                  ${oi === userAnsIdx && isCorrect ? '<span class="text-[10px] text-emerald-300">✓</span>' : ''}
                </div>
              `).join('')}
            </div>`;
        }

        const card = document.createElement('div');
        card.className = `p-4 rounded-xl border transition ${isCorrect ? 'bg-emerald-950/30 border-emerald-800' : 'bg-rose-950/30 border-rose-800'}`;
        card.innerHTML = `
          <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-3">
            <div class="flex items-center gap-3">
              <span class="font-mono text-xl font-black ${isCorrect ? 'text-emerald-400' : 'text-rose-400'}">${q.reveal}</span>
              <span class="px-2 py-0.5 text-[10px] font-bold rounded-full ${isCorrect ? 'bg-emerald-900 text-emerald-300' : 'bg-rose-900 text-rose-300'}">${isCorrect ? '✓ Correct' : '✗ Wrong'}</span>
            </div>
            <span class="text-xs text-slate-500 font-mono">Time: ${practiceState.questionTimes[idx] ? practiceState.questionTimes[idx].toFixed(1) + 's' : 'N/A'}</span>
          </div>
          ${body}
        `;
        container.appendChild(card);
      });
    }

    function syncPracticeBanner() {
      const shown = id => !document.getElementById(id).classList.contains('hidden');
      const state = shown('practiceResults') ? 'results' : shown('practiceQuiz') ? 'quiz' : 'config';
      [['startPracticeBtn', 'config'], ['pbHome', 'quiz', 'results'], ['pbNew', 'results'], ['pbRetake', 'results'], ['pbExport', 'results']].forEach(([id, ...on]) => {
        const b = document.getElementById(id);
        if (b) b.classList.toggle('hidden', !on.includes(state));
      });
    }
    function practiceHome() {
      const inQuiz = !document.getElementById('practiceQuiz').classList.contains('hidden');
      if (inQuiz && !confirm('Leave this quiz? Your progress will be lost.')) return;
      newQuiz();
      window.scrollTo({ top: 0 });
    }
    // Retake = the same questions again; New Quiz (startPractice) = fresh questions, same settings
    function retakeQuiz() {
      practiceState.reuse = true;
      startPractice();
    }

    function newQuiz() {
      if (practiceState.timerInterval) clearInterval(practiceState.timerInterval);
      document.getElementById('practiceConfig').classList.remove('hidden');
      document.getElementById('practiceQuiz').classList.add('hidden');
      document.getElementById('practiceResults').classList.add('hidden');
      document.getElementById('singleQuestionView').classList.add('hidden');
      document.getElementById('listQuestionView').classList.add('hidden');
      syncPracticeBanner();
    }

    function exportResults() {
      const data = {
        date: new Date().toISOString(),
        config: {
          tables: practiceState.selectedTables,
          questionCount: practiceState.questions.length,
          topic: PCFG.topic,
          mode: practiceState.mode,
          answerMode: practiceState.answerMode,
          timeLimit: practiceState.timeLimit
        },
        results: {
          accuracy: document.getElementById('resultAccuracy').textContent,
          score: document.getElementById('resultScore').textContent,
          totalTime: document.getElementById('resultTime').textContent,
          avgTime: document.getElementById('resultAvgTime').textContent
        },
        details: practiceState.questions.map((q, idx) => {
          const userAnswer = getUserAnswer(idx);
          const isCorrect = isAnswerCorrect(idx);
          return {
            question: q.prompt,
            correctAnswer: q.answer,
            yourAnswer: userAnswer !== undefined ? userAnswer : 'No answer',
            correct: isCorrect,
            time: practiceState.questionTimes[idx] ? practiceState.questionTimes[idx].toFixed(1) : 0
          };
        })
      };

      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `practice-results-${new Date().toISOString().slice(0,10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      showToast('Results exported!', '📥');
    }

    function initPage() {
      initPracticeLab();
    }
    window.addEventListener("DOMContentLoaded", initPage);
  