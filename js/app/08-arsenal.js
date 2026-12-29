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
      i > 25
        ? 'bg-sky-950/30 border-sky-900/60 text-sky-200'
        : 'bg-slate-900/80 border-slate-800 text-slate-300'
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

  document.getElementById('toggleSquaresText').textContent = isHidden
    ? 'Show Answers'
    : 'Hide Answers';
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
      i > 10
        ? 'bg-cyan-950/40 border-cyan-800/80 text-cyan-200'
        : 'bg-slate-900/80 border-slate-800 text-slate-300'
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

  document.getElementById('toggleCubesText').textContent = isHidden
    ? 'Show Answers'
    : 'Hide Answers';
}

// Dynamic Generator: Fractions and Multiples
const FRACTION_DATA = [
  { f: '1/2', v: '50%' },
  { f: '1/3', v: '33.33%' },
  { f: '1/4', v: '25%' },
  { f: '1/5', v: '20%' },
  { f: '1/6', v: '16.67%' },
  { f: '1/7', v: '14.28%' },
  { f: '1/8', v: '12.5%' },
  { f: '1/9', v: '11.11%' },
  { f: '1/10', v: '10%' },
  { f: '1/11', v: '9.09%' },
  { f: '1/12', v: '8.33%' },
  { f: '1/14', v: '7.14%' },
  { f: '1/15', v: '6.67%' },
  { f: '1/16', v: '6.25%' },
  { f: '1/20', v: '5%' },
  { f: '1/25', v: '4%' },
  { f: '3/8', v: '37.5%' },
  { f: '5/8', v: '62.5%' },
  { f: '4/7', v: '57.14%' },
  { f: '7/8', v: '87.5%' },
];

function generateFractionsGrid() {
  if (!document.getElementById('fractionsGrid')) return;
  const container = document.getElementById('fractionsGrid');
  container.innerHTML = '';
  const isHidden = appData.hiddenSections.fractions;

  FRACTION_DATA.forEach((item) => {
    const box = document.createElement('div');
    box.className =
      'p-1.5 rounded-lg border border-slate-800 bg-slate-900/80 text-[11px] transition cursor-pointer select-none';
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

  document.getElementById('toggleTablesText').textContent = isHidden
    ? 'Show Products'
    : 'Hide Products';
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
  const anyVisible =
    !appData.hiddenSections.squares ||
    !appData.hiddenSections.cubes ||
    !appData.hiddenSections.tables;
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

  showToast(
    targetState ? 'All calculations hidden (Flash Practice Mode)!' : 'All calculations shown!',
  );
}
