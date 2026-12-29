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

const BASE_KEY = 'tracker_base'; // last copy this device and the account agreed on
const BACKUP_KEY = 'tracker_backup'; // copy that was replaced most recently
let later = false; // "Decide later" was chosen; stay paused until reload

const isObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const byId = (v) => Array.isArray(v) && v.every((x) => isObj(x) && x.id);
const copy = (v) => (v === undefined ? v : JSON.parse(JSON.stringify(v)));
const sameData = (a, b) => {
  if (a === b) return true;
  if (!a || !b || typeof a !== 'object' || typeof b !== 'object') return false;
  const k = Object.keys(a);
  return k.length === Object.keys(b).length && k.every((x) => x in b && sameData(a[x], b[x]));
};

// three-way merge: whichever side changed wins; if both did, this device wins
function merge(base, local, remote) {
  if (sameData(local, remote) || sameData(remote, base)) return copy(local);
  if (sameData(local, base)) return copy(remote);
  if (byId(local) && byId(remote)) {
    const map = (a) => Object.fromEntries((byId(a) ? a : []).map((x) => [x.id, x]));
    const m = merge(map(base), map(local), map(remote));
    const ids = new Set([...local, ...remote].map((x) => x.id));
    return [...ids].filter((id) => m[id]).map((id) => m[id]);
  }
  if (isObj(local) && isObj(remote)) {
    const out = {};
    for (const k of new Set([...Object.keys(local), ...Object.keys(remote)])) {
      if (k === '__proto__') continue;
      const v = merge(isObj(base) ? base[k] : undefined, local[k], remote[k]);
      if (v !== undefined) out[k] = v;
    }
    return out;
  }
  // an untouched blank never overrides a real value
  if (base === undefined && (local === false || local === '' || local === undefined)) return copy(remote);
  return copy(local);
}

const validData = (d) =>
  isObj(d) &&
  (d.months === undefined || isObj(d.months)) &&
  (d.habits === undefined || (byId(d.habits) && d.habits.every((h) => /^[\w-]+$/.test(h.id))));

function readJSON(key) {
  try {
    return JSON.parse(store.get(key));
  } catch (e) {
    return null;
  }
}

// throws if the backup cannot be written, so nothing is replaced without one
function backup(data) {
  localStorage.setItem(BACKUP_KEY, JSON.stringify({ user: user.id, at: Date.now(), data }));
}

function chooseCopy(localTime, remoteTime) {
  return new Promise((resolve) => {
    const d = document.createElement('dialog');
    d.style.cssText = 'max-width:22rem;padding:1.25rem;border-radius:1rem;background:#111827;color:#e2e8f0;border:1px solid #334155';
    const when = (t) => (t ? new Date(t).toLocaleString() : 'unknown');
    d.innerHTML = '<h3 style="font-weight:800">Which data do you want to keep?</h3><p></p>';
    d.querySelector('p').textContent = `Account updated: ${when(remoteTime)}. This device updated: ${when(localTime)}.`;
    let armed = '';
    const done = (v) => {
      d.close();
      d.remove();
      resolve(v);
    };
    [['account', 'Use account data'], ['device', "Upload this device's data"], ['later', 'Decide later']].forEach(([v, label]) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = label;
      b.style.cssText = 'display:block;width:100%;margin-top:.6rem;padding:.6rem;border-radius:.6rem;background:#4f46e5;color:#fff;font-weight:700';
      b.onclick = () => {
        if (v === 'later' || armed === v) return done(v);
        armed = v;
        b.textContent = 'Tap again to replace the other copy';
      };
      d.appendChild(b);
    });
    d.addEventListener('cancel', (e) => {
      e.preventDefault();
      done('later');
    });
    document.body.appendChild(d);
    d.showModal();
  });
}

async function syncOnce() {
  const { data: row, error } = await sb
    .from('user_tracker')
    .select('data, updated_at')
    .eq('user_id', user.id)
    .maybeSingle();
  if (error) throw error;
  const remote = row && row.data;
  if (remote && !validData(remote)) throw new Error('Account data is not valid');

  const owner = store.get(OWNER_KEY);
  const mine = copy(persistable());
  let base = readJSON(BASE_KEY);
  let next = mine;

  if (owner && owner !== user.id) {
    // never mix in another person's data
    next = remote || freshData();
  } else if (!owner && remote && mine.updatedAt) {
    const choice = await chooseCopy(mine.updatedAt, remote.updatedAt);
    if (choice === 'later') {
      later = true;
      return 'later';
    }
    backup(choice === 'account' ? mine : remote);
    next = choice === 'account' ? remote : mine;
  } else if (remote) {
    if (base) next = merge(base, mine, remote);
    else {
      // first sync after this update: keep both, newer copy wins clashes
      backup((remote.updatedAt || 0) > (mine.updatedAt || 0) ? mine : remote);
      next = (remote.updatedAt || 0) > (mine.updatedAt || 0) ? merge(undefined, remote, mine) : merge(undefined, mine, remote);
    }
    next.updatedAt = Math.max(mine.updatedAt || 0, remote.updatedAt || 0);
  }

  if (!remote || !sameData(next, remote)) {
    const values = { user_id: user.id, data: next, updated_at: new Date().toISOString() };
    // the update only succeeds if nobody else saved since we read the row
    const res = row
      ? await sb.from('user_tracker').update(values).eq('user_id', user.id).eq('updated_at', row.updated_at).select('user_id')
      : await sb.from('user_tracker').insert(values).select('user_id');
    if ((res.error && res.error.code === '23505') || (!res.error && !res.data.length)) return 'retry';
    if (res.error) throw res.error;
  }

  store.set(OWNER_KEY, user.id);
  store.set(BASE_KEY, JSON.stringify(next));
  ready = true;
  // keep anything typed while we were waiting for the server
  const now = copy(persistable());
  const merged = owner && owner !== user.id ? next : merge(mine, now, next);
  if (!sameData(merged, now)) applyRemote(merged);
  if (sameData(merged, next)) store.del(DIRTY_KEY);
  else cloudPush();
  return 'ok';
}

async function reconcile() {
  if (!user || !hasData() || later) return false;
  if (syncing) return false;
  syncing = true;
  clearTimeout(pushTimer);
  try {
    setStatus('Syncing…');
    let result = 'retry';
    for (let i = 0; i < 3 && result === 'retry'; i++) result = await syncOnce();
    setStatus(result === 'ok' ? 'Saved' : 'Sync paused – saved on this device');
    return result === 'ok';
  } catch (e) {
    console.error('Sync failed', e);
    setStatus('Offline – saved on this device');
    return false;
  } finally {
    syncing = false;
  }
}

const cloudPushNow = () => (ready ? reconcile() : Promise.resolve(false));

// called by saveState()
function cloudPush() {
  if (applyingRemote) return;
  store.set(DIRTY_KEY, '1');
  paintDot();
  if (!user || !ready) return;
  clearTimeout(pushTimer);
  pushTimer = setTimeout(() => (syncing ? cloudPush() : cloudPushNow()), 800);
}

async function restoreBackup() {
  const b = readJSON(BACKUP_KEY);
  if (!b || !user || b.user !== user.id || !validData(b.data)) return 'No usable backup';
  if (syncing) return 'Sync in progress, try again in a moment';
  if (!confirm(`Replace current data with the backup from ${new Date(b.at).toLocaleString()}?`)) return '';

  syncing = true;
  clearTimeout(pushTimer);
  try {
    const data = { ...b.data, updatedAt: Date.now() };
    const { data: rows, error } = await sb
      .from('user_tracker')
      .update({ data, updated_at: new Date().toISOString() })
      .eq('user_id', user.id)
      .select('user_id');
    if (error || !rows.length) return 'Restore failed, nothing was changed';

    backup(copy(persistable())); // lets you undo the restore
    store.set(STORAGE_KEY, JSON.stringify(data));
    store.set(BASE_KEY, JSON.stringify(data));
    store.del(DIRTY_KEY);
    location.reload();
    return 'Backup restored';
  } catch (e) {
    console.error('Restore failed', e);
    return 'Restore failed';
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
  [DATA_KEY, OWNER_KEY, DIRTY_KEY, BASE_KEY, BACKUP_KEY].forEach(store.del);
  location.reload();
}

/* ---------- avatar ---------- */
function nickname() {
  if (!user) return '';
  return (user.user_metadata && user.user_metadata.nickname) || user.email || '';
}

function paintDot() {
  const ok = !!user && status === 'Saved' && navigator.onLine && !store.get(DIRTY_KEY);
  document.querySelectorAll('.acct-btn').forEach((b) => {
    b.dataset.sync = ok ? 'ok' : 'off';
    b.title = `${user ? nickname() : 'Not signed in'} – ${ok ? 'synced' : 'not synced'}`;
    b.setAttribute('aria-label', b.title);
  });
}
window.addEventListener('offline', paintDot);
window.addEventListener('online', paintDot);

function setStatus(text) {
  status = text;
  paintDot();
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
  paintDot();
}

function addAvatar() {
  const style = document.createElement('style');
  style.textContent = `
    .acct-btn { width: 2.4rem; height: 2.4rem; flex: none; border-radius: 50%; border: 2px solid #a5b4fc;
      background: #4f46e5; color: #fff; font-weight: 800; cursor: pointer; }
    .acct-mobile { display: none; position: fixed; right: .75rem; z-index: 45;
      top: calc(.55rem + env(safe-area-inset-top, 0px)); }
    .acct-desktop { margin-left: .25rem; position: relative; }
    .acct-btn::after { content: ''; position: absolute; right: -1px; bottom: -1px; width: .65rem; height: .65rem;
      border-radius: 50%; border: 2px solid #020617; background: #ef4444; }
    .acct-btn[data-sync='ok']::after { background: #22c55e; }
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
    if (hasData() && readJSON(BACKUP_KEY)) {
      const r = document.createElement('button');
      r.type = 'button';
      r.textContent = 'Restore last backup';
      r.onclick = async () => {
        modal.querySelector('#authMsg').textContent = await restoreBackup();
      };
      modal.querySelector('form').insertBefore(r, modal.querySelector('[type=submit]'));
    }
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
