// Header and profile menu shared by the tracker, practice and arsenal pages
document.write(`
<header class="text-white relative z-30 px-3 sm:px-6 lg:px-8 pt-4">
    <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 bg-gradient-to-r from-slate-950 via-[#0f172a] to-slate-950 shadow-2xl border border-slate-800 rounded-2xl">
      <div class="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <div class="flex items-center gap-2 mb-1">
            <span class="px-2.5 py-0.5 text-xs font-black tracking-wider uppercase bg-gradient-to-r from-amber-400 via-rose-400 to-fuchsia-400 text-slate-950 rounded-full shadow-lg shadow-rose-500/20">HABIT-TRACKER Dark Edition</span>
          </div>
          <h1 id="heroTitle" class="text-2xl sm:text-3xl font-black tracking-tight font-display bg-gradient-to-r from-sky-400 via-indigo-400 to-fuchsia-400 bg-clip-text text-transparent flex items-center gap-2">
            <img src="assets/logo.jpg" alt="Logo" class="h-9 w-9 sm:h-11 sm:w-11 rounded-xl object-contain animate-float">
            <span id="heroMonthYear" class="reveal-word inline-block">NOVEMBER 2026</span> <span class="reveal-word inline-block bg-gradient-to-r from-sky-400 via-indigo-400 to-fuchsia-400 bg-clip-text text-transparent">DAILY TRACKER</span>
          </h1>
          
        </div>

        <!-- Navigation Tabs / Quick Action Buttons -->
        <div id="topActions" class="flex flex-wrap items-center gap-2.5 no-print">
          <script src="js/nav.js" data-nav="top"><\/script>
          <div id="cfgCtl" class="relative no-print">
            <button id="cfgBtn" type="button" aria-haspopup="true" class="w-full px-4 py-2 rounded-xl text-xs sm:text-sm font-bold bg-[#1e293b] text-slate-300 hover:text-white hover:bg-slate-700 transition-all border border-slate-700">⚙️ Config</button>
            <div id="cfgPanel" class="hidden absolute left-0 md:left-auto md:right-0 top-full z-50 pt-1">
              <div class="flex flex-col gap-2 p-2 rounded-xl bg-[#0f172a] border border-indigo-500/60 shadow-2xl whitespace-nowrap">
                <div class="md:hidden flex items-center justify-between px-1 pb-1">
                  <span class="text-sm font-black text-white">👤 Profile</span>
                  <button type="button" onclick="dateCtl(false)" aria-label="Close" class="px-3 py-1.5 rounded-lg text-sm font-bold bg-[#1e293b] text-slate-300">✕ Close</button>
                </div>
                <button type="button" onclick="openHabitEditor(); dateCtl(false)" class="px-3 py-1.5 rounded-lg text-xs font-bold bg-[#1e293b] text-slate-200 hover:text-white hover:bg-slate-700 text-left">✏️ Edit Habits</button>
                <button type="button" onclick="openDisciplineEditor(); dateCtl(false)" class="px-3 py-1.5 rounded-lg text-xs font-bold bg-[#1e293b] text-slate-200 hover:text-white hover:bg-slate-700 text-left">🧩 Edit Disciplines &amp; Timeline</button>
                <div class="flex items-center justify-between gap-3 px-1">
                  <label class="flex items-center gap-2 text-xs font-bold text-slate-200 cursor-pointer"><input type="checkbox" id="msToggle" checked onchange="toggleMilestones(this.checked); this.blur()">🎯 Weekly milestones</label>
                  <button type="button" onclick="openMilestoneEditor(); dateCtl(false)" class="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-[#1e293b] text-slate-300 hover:text-white hover:bg-slate-700 border border-slate-700">Customize</button>
                </div>
                <div class="cfg-month flex items-center gap-1">
                  <button type="button" onclick="shiftMonth(-1)" aria-label="Previous month" class="px-2 py-1.5 rounded-lg text-xs font-bold bg-[#1e293b] text-slate-300 hover:text-white hover:bg-slate-700">◀</button>
                  <select id="monthSelect" onchange="setView(VIEW.y, +this.value); this.blur()" aria-label="Month" class="acrylic-input text-xs font-bold text-white rounded-lg px-1.5 py-1.5 focus:outline-none"></select>
                  <input id="yearInput" type="number" min="1900" max="2200" aria-label="Year" onchange="setView(parseInt(this.value, 10) || VIEW.y, VIEW.m); this.blur()" class="w-16 acrylic-input text-xs font-bold text-white rounded-lg px-1.5 py-1.5 focus:outline-none">
                  <button type="button" onclick="shiftMonth(1)" aria-label="Next month" class="px-2 py-1.5 rounded-lg text-xs font-bold bg-[#1e293b] text-slate-300 hover:text-white hover:bg-slate-700">▶</button>
                  <button type="button" onclick="goToday()" class="px-2.5 py-1.5 rounded-lg text-xs font-bold bg-indigo-600 hover:bg-indigo-500 text-white">Today</button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- User Target Inputs Strip -->
      <div class="mt-4 pt-4 border-t border-slate-800/80 grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div class="bg-[#111827]/80 backdrop-blur rounded-xl p-2.5 border border-slate-800 flex items-center gap-3">
          <div class="w-8 h-8 rounded-lg bg-indigo-500/20 text-indigo-400 flex items-center justify-center font-bold text-sm">🎯</div>
          <div class="flex-1">
            <div class="text-[10px] font-bold uppercase tracking-wider text-slate-400">Target Focus / Exam</div>
            <input id="userFocus" type="text" placeholder="e.g., GATE 2027 / SSC CGL / Hons" oninput="saveMeta()" class="w-full bg-transparent text-xs font-semibold text-white focus:outline-none placeholder-slate-600">
          </div>
        </div>
        <div class="bg-[#111827]/80 backdrop-blur rounded-xl p-2.5 border border-slate-800 flex items-center gap-3">
          <div class="w-8 h-8 rounded-lg bg-amber-500/20 text-amber-400 flex items-center justify-center font-bold text-sm">⏱️</div>
          <div class="flex-1">
            <div class="text-[10px] font-bold uppercase tracking-wider text-slate-400">Target Hours / Day</div>
            <input id="userHours" type="text" placeholder="e.g., 8 Hours Deep Focus" oninput="saveMeta()" class="w-full bg-transparent text-xs font-semibold text-white focus:outline-none placeholder-slate-600">
          </div>
        </div>
        <div class="bg-[#111827]/80 backdrop-blur rounded-xl p-2.5 border border-slate-800 flex items-center gap-3">
          <div class="w-8 h-8 rounded-lg bg-rose-500/20 text-rose-400 flex items-center justify-center font-bold text-sm">🔥</div>
          <div class="flex-1">
            <div class="text-[10px] font-bold uppercase tracking-wider text-slate-400">Streak Goal</div>
            <input id="userStreakGoal" type="text" placeholder="e.g., 30 Days Unbroken" oninput="saveMeta()" class="w-full bg-transparent text-xs font-semibold text-white focus:outline-none placeholder-slate-600">
          </div>
        </div>
      </div>
    </div>
  </header>
`);
