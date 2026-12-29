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
  if (
    typeof gsap !== 'undefined' &&
    !window.matchMedia('(prefers-reduced-motion: reduce)').matches
  ) {
    const rows = document.querySelectorAll('#trackerTableBody tr');
    if (rows.length) {
      gsap.from(Array.from(rows).slice(0, 12), {
        opacity: 0,
        y: 6,
        duration: 0.22,
        ease: 'power2.out',
        stagger: 0.02,
        scrollTrigger: { trigger: '#trackerTableBody', start: 'top 95%' },
      });
    }
  }
});

/* UPDATE_SITE_V1: jump to today */
function activeHabits() {
  return appData.habits;
}

window.addEventListener('DOMContentLoaded', () =>
  setTimeout(() => {
    const box = document.querySelector('.tracker-scroll');
    const cell = document.getElementById('score_cell_' + new Date().getDate());
    const head = document.getElementById('trackerHead');
    if (!box || !cell || !head) return;
    box.scrollTop +=
      cell.parentElement.getBoundingClientRect().top -
      box.getBoundingClientRect().top -
      head.offsetHeight;
  }, 300),
);
