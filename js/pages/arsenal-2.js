(function () {
  const val = (v, color) =>
    `<span class="pp-val inline-block cursor-pointer font-bold ${color}">${v}</span>`;
  const bases = [2, 3, 4, 5, 6, 7, 8, 9, 10];

  let html =
    '<thead><tr class="text-slate-400 border-b border-slate-700"><th class="sticky left-0 bg-[#111827] p-2 text-left">Power</th>' +
    bases.map((b) => `<th class="p-2">Base ${b}</th>`).join('') +
    '</tr></thead><tbody>';
  for (let p = 1; p <= 10; p++) {
    html +=
      `<tr class="border-b border-slate-800"><th class="sticky left-0 bg-[#111827] p-2 text-left text-slate-400">n<sup>${p}</sup></th>` +
      bases
        .map(
          (b) => `<td class="p-2">${val((b ** p).toLocaleString('en-US'), 'text-amber-300')}</td>`,
        )
        .join('') +
      '</tr>';
  }
  document.getElementById('powersGrid').innerHTML = html + '</tbody>';

  const primes = [];
  for (let n = 2; n <= 200; n++) if (!primes.some((p) => n % p === 0)) primes.push(n);
  document.getElementById('primesGrid').innerHTML = [1, 51, 101, 151]
    .map((start) => {
      const group = primes.filter((n) => n >= start && n < start + 50);
      return `<div class="rounded-xl border border-slate-800 bg-slate-900/60 p-3">
          <div class="mb-2 text-[11px] font-bold text-slate-400">${start} to ${start + 49} (${group.length} primes)</div>
          <div class="flex flex-wrap gap-2 text-xs font-mono">${group.map((n) => `<span class="rounded-lg bg-slate-800 px-2 py-1">${val(n, 'text-rose-300')}</span>`).join('')}</div>
        </div>`;
    })
    .join('');

  const buttons = document.querySelectorAll('[data-hide]');
  function setHidden(btn, hide) {
    document
      .querySelectorAll(`#${btn.dataset.hide} .pp-val`)
      .forEach((el) => el.classList.toggle('answer-hidden', hide));
    btn.dataset.hidden = hide ? '1' : '';
    btn.textContent = hide ? 'Show Answers' : 'Hide Answers';
  }
  buttons.forEach((btn) =>
    btn.addEventListener('click', () => setHidden(btn, !btn.dataset.hidden)),
  );
  ['powersGrid', 'primesGrid'].forEach((id) =>
    document.getElementById(id).addEventListener('click', (e) => {
      const el = e.target.closest('.pp-val');
      if (el) el.classList.toggle('answer-hidden');
    }),
  );

  // Follow the existing "Toggle All Answers" button
  document
    .getElementById('masterToggleBtn')
    .addEventListener('click', () =>
      buttons.forEach((btn) => setHidden(btn, appData.hiddenSections.squares)),
    );
})();
