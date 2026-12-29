// ===================== Supabase email + password sign-in =====================
const SUPABASE_URL = 'https://bviajtintpyxscehppkl.supabase.co';
const SUPABASE_KEY = 'sb_publishable_yAM5XZz7EXlBvRe55meeGg_Kgv_dohG';
const OWNER_KEY = 'tracker_owner'; // account that the data on this device belongs to
const DIRTY_KEY = 'tracker_unsaved'; // set while changes are not yet online
const DATA_KEY = 'nov2026_tracker_data_v2'; // STORAGE_KEY, which vedic.html does not load

const sb = window.supabase ? window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY) : null;

let user = null;
let ready = false; // true once device data and account data are reconciled
let pushTimer = null;
let applyingRemote = false;
let syncing = false;
let status = '';

// vedic.html has no tracker data, so it only signs in and out
const hasData = () => typeof loadState === 'function';

const store = {
  get: (k) => {
    try {
      return localStorage.getItem(k);
    } catch (e) {
      return null;
    }
  },
  set: (k, v) => {
    try {
      localStorage.setItem(k, v);
    } catch (e) {}
  },
  del: (k) => {
    try {
      localStorage.removeItem(k);
    } catch (e) {}
  },
};

/* ---------- data ---------- */
function freshData() {
  return {
    habits: JSON.parse(JSON.stringify(DEFAULT_HABITS)),
    days: {},
    meta: {},
    milestones: {},
    reflection: '',
    notes: {},
    hiddenSections: {},
  };
}

function applyRemote(data) {
  applyingRemote = true;
  try {
    store.set(STORAGE_KEY, JSON.stringify(data));
    loadState();
    updateMonthLabels();
    renderHead();
    renderTable();
    generateSquaresGrid();
    generateCubesGrid();
    generateFractionsGrid();
    generateTablesGrid();
    updateStats();
    const box = document.getElementById('tablesContainer');
    const text = document.getElementById('collapseTablesText');
    const closed = !!appData.hiddenSections.tablesCollapsed;
    if (box) box.classList.toggle('hidden', closed);
    if (text) text.textContent = closed ? 'Expand Tables View' : 'Collapse Tables View';
  } finally {
    applyingRemote = false;
  }
}

async function cloudPushNow() {
  if (!user || !ready || !hasData()) return false;
  clearTimeout(pushTimer);
  setStatus('Saving…');
  const sent = appData.updatedAt;
  const { error } = await sb
    .from('user_tracker')
    .upsert({ user_id: user.id, data: persistable(), updated_at: new Date().toISOString() });
  if (error) {
    console.error('Save failed', error);
    setStatus('Not saved online yet');
    return false;
  }
  if (appData.updatedAt === sent) store.del(DIRTY_KEY);
  setStatus('Saved');
  return true;
}

// called by saveState()
function cloudPush() {
  if (applyingRemote) return;
  store.set(DIRTY_KEY, '1');
  if (!user || !ready) return;
  clearTimeout(pushTimer);
  pushTimer = setTimeout(cloudPushNow, 800);
}

async function reconcile() {
  if (!user || !hasData() || syncing) return;
  syncing = true;
  try {
    setStatus('Syncing…');
    const { data: row, error } = await sb
      .from('user_tracker')
      .select('data')
      .eq('user_id', user.id)
      .maybeSingle();
    if (error) throw error;

    const owner = store.get(OWNER_KEY);
    const remote = row && row.data;
    const localTime = appData.updatedAt || 0;
    const remoteTime = (remote && remote.updatedAt) || 0;
    let upload = false;

    if (owner && owner !== user.id) {
      // never mix in another person's data
      applyRemote(remote || freshData());
    } else if (!owner && remote && localTime) {
      const useAccount = confirm(
        'Your account already has saved data.\n\nOK = load it on this device\nCancel = replace it with the data on this device',
      );
      if (useAccount) applyRemote(remote);
      else upload = true;
    } else if (remote && remoteTime > localTime) {
      applyRemote(remote);
    } else if (!remote || localTime > remoteTime) {
      upload = true;
    }

    store.set(OWNER_KEY, user.id);
    ready = true;
    if (upload) {
      if (!appData.updatedAt) appData.updatedAt = Date.now();
      store.set(STORAGE_KEY, JSON.stringify(persistable()));
      await cloudPushNow();
    } else {
      store.del(DIRTY_KEY);
      setStatus('Saved');
    }
  } catch (e) {
    console.error('Sync failed', e);
    setStatus('Offline – saved on this device');
  } finally {
    syncing = false;
  }
}

async function signOut() {
  if (hasData()) {
    if (store.get(DIRTY_KEY) && !(await cloudPushNow())) {
      if (!confirm('Some changes are not saved online and will be lost. Sign out anyway?')) return;
    }
  } else if (store.get(DIRTY_KEY)) {
    alert('Open the tracker page once to save your changes, then sign out.');
    return;
  }
  clearTimeout(pushTimer);
  ready = false;
  await sb.auth.signOut({ scope: 'local' });
  [DATA_KEY, OWNER_KEY, DIRTY_KEY].forEach(store.del);
  location.reload();
}

/* ---------- avatar ---------- */
function nickname() {
  if (!user) return '';
  return (user.user_metadata && user.user_metadata.nickname) || user.email || '';
}

function setStatus(text) {
  status = text;
  const el = document.getElementById('authStatus');
  if (el) el.textContent = text;
}

// account button inside the Config panel, styled like the other buttons there
function paintProfileRow() {
  const box = document.querySelector('#cfgPanel > div');
  if (!box) return;
  let row = document.getElementById('profileRow');
  if (!row) {
    row = document.createElement('button');
    row.id = 'profileRow';
    row.type = 'button';
    const like = box.querySelector('[onclick^="openHabitEditor"]');
    if (like) row.className = like.className;
    row.addEventListener('click', () => {
      dateCtl(false);
      openAuth(user ? 'account' : 'signin');
    });
    box.insertBefore(row, box.children[1] || null);
  }
  row.textContent = user ? `👤 ${nickname()}` : '👤 Sign in';
}

function paintAvatar() {
  paintProfileRow();
  const letter = user ? Array.from(nickname().trim())[0].toUpperCase() : '👤';
  document.querySelectorAll('.acct-btn').forEach((b) => {
    b.textContent = letter;
    b.title = user ? nickname() : 'Sign in';
    b.setAttribute('aria-label', b.title);
  });
}

function addAvatar() {
  const style = document.createElement('style');
  style.textContent = `
    .acct-btn { width: 2.4rem; height: 2.4rem; flex: none; border-radius: 50%; border: 2px solid #a5b4fc;
      background: #4f46e5; color: #fff; font-weight: 800; cursor: pointer; }
    .acct-mobile { display: none; position: fixed; right: .75rem; z-index: 45;
      top: calc(.55rem + env(safe-area-inset-top, 0px)); }
    .acct-desktop { margin-left: .25rem; }
    @media (max-width: 767px) { .acct-mobile { display: block; } .acct-desktop { display: none; } }
    @media print { .acct-btn { display: none !important; } }
    #authModal { position: fixed; inset: 0; z-index: 90; display: flex; align-items: center;
      justify-content: center; padding: 1rem; background: rgba(2,6,23,.85); }
    #authModal form { width: 100%; max-width: 22rem; max-height: 90vh; overflow-y: auto; display: grid;
      gap: .7rem; padding: 1.25rem; border-radius: 1rem; background: #111827; border: 1px solid #334155; color: #e2e8f0; }
    #authModal h3 { font-weight: 800; font-size: 1.1rem; margin: 0; }
    #authModal input { padding: .65rem; border-radius: .6rem; border: 1px solid #334155;
      background: #0f172a; color: #fff; font-size: 16px; }
    #authModal button { padding: .6rem; border-radius: .6rem; border: 0; font-weight: 700; cursor: pointer;
      background: #4f46e5; color: #fff; }
    #authModal button.link { background: none; color: #93c5fd; padding: .2rem; }
    #authModal p { margin: 0; font-size: .85rem; color: #fcd34d; }`;
  document.head.appendChild(style);

  const make = (cls) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = `acct-btn no-print ${cls}`;
    b.addEventListener('click', () => {
      const panel = document.getElementById('cfgPanel');
      // vedic.html has no Config panel, so it opens the account window
      if (panel) dateCtl(panel.classList.contains('hidden'));
      else openAuth(user ? 'account' : 'signin');
    });
    return b;
  };
  const tab = document.getElementById('tabTrackerBtn');
  const bar = document.getElementById('topActions') || (tab && tab.parentElement);
  if (bar) bar.appendChild(make('acct-desktop'));
  document.body.appendChild(make('acct-mobile'));
  paintAvatar();
}

/* ---------- sign-in window ---------- */
function openAuth(mode, note = '') {
  document.getElementById('authModal')?.remove();
  const modal = document.createElement('div');
  modal.id = 'authModal';
  const input = (name, type, label, extra = '') =>
    `<input name="${name}" type="${type}" placeholder="${label}" aria-label="${label}" required ${extra}>`;
  const link = (to, label) =>
    `<button type="button" class="link" data-to="${to}">${label}</button>`;
  const email = input('email', 'email', 'Email', 'autocomplete="email"');
  const password = (auto, label = 'Password') =>
    input('password', 'password', label, `minlength="8" autocomplete="${auto}"`);

  const views = {
    signin: ['Sign in', email + password('current-password'), 'Sign in',
      link('signup', 'Create an account') + link('forgot', 'Forgot password?')],
    signup: ['Create account',
      input('nickname', 'text', 'Nickname', 'maxlength="30"') + email + password('new-password'),
      'Sign up', link('signin', 'I already have an account')],
    forgot: ['Reset password', email, 'Send reset link', link('signin', 'Back to sign in')],
    reset: ['Set a new password', password('new-password', 'New password') +
      input('confirm', 'password', 'Repeat new password', 'minlength="8" autocomplete="new-password"'),
      'Save password', ''],
    done: ['Password changed', '', 'Continue', ''],
    account: ['Your account', '<div id="authWho"></div><p id="authStatus"></p>', 'Sign out', ''],
  };
  const [title, fields, action, links] = views[mode];
  modal.innerHTML = `<form><h3>${title}</h3>${fields}<p id="authMsg" role="status"></p>
    <button type="submit">${action}</button>${links}${link('close', 'Close')}</form>`;
  document.body.appendChild(modal);
  modal.querySelector('#authMsg').textContent = note;
  if (mode === 'account') {
    // textContent, so a nickname can never run as HTML
    modal.querySelector('#authWho').textContent = `${nickname()} (${user.email})`;
    setStatus(status);
  }

  modal.addEventListener('click', (e) => {
    const to = e.target.dataset.to;
    if (e.target === modal || to === 'close') modal.remove();
    else if (to) openAuth(to);
  });

  modal.querySelector('form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const msg = modal.querySelector('#authMsg');
    const submit = modal.querySelector('[type=submit]');
    const f = Object.fromEntries(new FormData(e.target));
    // email links always come back to the tracker page
    const redirect = new URL('index.html', location.href).href;
    if (!sb) return void (msg.textContent = 'Sign-in could not load. Check your connection.');
    if (mode === 'account') return signOut();
    if (mode === 'done') return modal.remove();
    if (mode === 'reset' && f.password !== f.confirm)
      return void (msg.textContent = 'The two passwords do not match.');
    submit.disabled = true;
    msg.textContent = 'Please wait…';
    let result;
    if (mode === 'signin') {
      result = await sb.auth.signInWithPassword({ email: f.email, password: f.password });
    } else if (mode === 'signup') {
      result = await sb.auth.signUp({
        email: f.email,
        password: f.password,
        options: { data: { nickname: f.nickname.trim() || f.email }, emailRedirectTo: redirect },
      });
    } else if (mode === 'forgot') {
      result = await sb.auth.resetPasswordForEmail(f.email, { redirectTo: redirect });
    } else {
      result = await sb.auth.updateUser({ password: f.password });
    }
    submit.disabled = false;
    if (result.error) msg.textContent = result.error.message;
    else if (mode === 'signup' && !result.data.session)
      msg.textContent = 'Check your email and click the confirmation link.';
    else if (mode === 'forgot') msg.textContent = 'If that account exists, a reset link is on its way.';
    else if (mode === 'reset') openAuth('done');
    else modal.remove();
  });
}

/* ---------- start ---------- */
function setUser(next) {
  const changed = (next && next.id) !== (user && user.id);
  user = next;
  if (changed) ready = false;
  paintAvatar();
}

// Called by the tracker's startup code after the saved data has loaded
async function cloudInit() {
  if (!sb) return;
  const { data } = await sb.auth.getSession();
  setUser(data.session && data.session.user);
  sb.auth.onAuthStateChange((event, session) => {
    // run later: Supabase calls must not be awaited inside this callback
    setTimeout(() => {
      setUser(session && session.user);
      if (user && !ready) reconcile();
    }, 0);
  });
  reconcile();
  const retry = () => {
    if (document.visibilityState === 'visible') reconcile();
  };
  document.addEventListener('visibilitychange', retry);
  window.addEventListener('online', retry);
}

// listen at once, or the password reset link is missed
if (sb) {
  sb.auth.onAuthStateChange((event) => {
    if (event === 'PASSWORD_RECOVERY') setTimeout(() => openAuth('reset'), 300);
  });
}

// an expired or already used email link comes back with an error in the address
const linkError = new URLSearchParams(location.hash.slice(1)).get('error_description');

window.addEventListener('DOMContentLoaded', () => {
  addAvatar();
  if (linkError) openAuth('forgot', `${linkError}. Request a new link.`);
  if (!hasData()) cloudInit();
});
