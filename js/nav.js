// One menu for all the app pages. Add or rename menu items here.
(function () {
  const TABS = [
    ['tracker', 'tabTrackerBtn', '📊', 'Daily Habit Grid', 'Grid'],
    ['blueprint', 'tabBlueprintBtn', '⚡', 'Speed Arsenal', 'Arsenal'],
    ['practice', 'tabPracticeBtn', '🧪', 'Practice Lab', 'Practice'],
  ];
  const MOBILE =
    'mnav-btn flex flex-col items-center justify-center gap-0.5 text-slate-400 text-[11px] font-bold';
  const icon = (i) => `<span class="text-lg leading-none">${i}</span>`;
  const script = document.currentScript;
  let html;

  // vedic.html has no app.js, so its menu uses plain links
  if (script.dataset.page === 'vedic') {
    const PAGES = { tracker: 'index.html', blueprint: 'arsenal.html', practice: 'practice.html' };
    const links = [
      ...TABS.map(([view, , i, label, short]) => [PAGES[view], i, label, view === 'tracker' ? 'Tracker' : short]),
      ['vedic.html', '🧮', 'Vedic Math', 'Vedic'],
    ];
    const here = (href) => href === 'vedic.html';

    if (script.dataset.nav === 'top') {
      const base = 'hidden md:inline-block px-4 py-2 rounded-xl text-sm font-bold ';
      html = links
        .map(([href, i, label]) => {
          const look = here(href)
            ? 'bg-gradient-to-r from-indigo-600 to-sky-500 text-white'
            : 'bg-[#1e293b] text-slate-300 hover:text-white border border-slate-700';
          return `<a href="${href}" class="${base}${look}">${i} ${label}</a>`;
        })
        .join(' ');
    } else {
      html =
        '<nav id="mobileNav" class="no-print md:hidden fixed bottom-0 inset-x-0 z-40 grid grid-cols-4 bg-[#0b1220]/95 border-t border-slate-800" style="padding-bottom: env(safe-area-inset-bottom, 0px)">' +
        links
          .map(
            ([href, i, , short]) =>
              `<a class="mnav-btn flex flex-col items-center justify-center text-[11px] font-bold ${here(href) ? 'text-sky-300' : 'text-slate-400'}" href="${href}"><span class="text-lg">${i}</span>${short}</a>`,
          )
          .join('') +
        '</nav>';
    }
  } else if (script.dataset.nav === 'top') {
    // app.js sets the button styles, using these ids
    html = TABS.map(
      ([view, id, i, label]) =>
        `<button id="${id}" onclick="switchView('${view}')">${i} ${label}</button>`,
    ).join(' ');
    html +=
      ' <a href="vedic.html" class="hidden md:inline-block px-4 py-2 rounded-xl text-xs sm:text-sm font-bold bg-[#1e293b] text-slate-300 hover:text-white hover:bg-slate-700 border border-slate-700">🧮 Vedic Math</a>';
  } else {
    html =
      '<nav id="mobileNav" class="no-print md:hidden fixed bottom-0 inset-x-0 z-40 grid grid-cols-4 bg-[#0b1220]/95 border-t border-slate-800" style="padding-bottom: env(safe-area-inset-bottom, 0px)">' +
      TABS.map(
        ([view, , i, , short]) =>
          `<button type="button" data-view="${view}" onclick="switchView('${view}')" class="${MOBILE}">${icon(i)}${short}</button>`,
      ).join('') +
      `<a href="vedic.html" class="${MOBILE}">${icon('🧮')}Vedic Math</a>` +
      '</nav>';
  }

  script.insertAdjacentHTML('beforebegin', html);
})();
