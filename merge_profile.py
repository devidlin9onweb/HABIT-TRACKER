"""Remove the gear button and open the Config panel from the profile circle.

Usage:
    python merge_profile.py D:\\HABIT-TRACKER          # preview only
    python merge_profile.py D:\\HABIT-TRACKER --apply  # make the changes
"""
import re
import sys
from pathlib import Path

PANEL_CODE = """function dateCtl(open) {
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
  // on desktop, hang the panel under the profile circle
  const avatar = document.querySelector('.acct-desktop');
  if (open && !sheet && avatar) {
    const r = avatar.getBoundingClientRect();
    const ctl = document.getElementById('cfgCtl');
    ctl.style.left = `${r.right}px`;
    ctl.style.top = `${r.bottom}px`;
  }
}
function initDateCtl() {
  const ctl = document.getElementById('cfgCtl'),
    p = document.getElementById('cfgPanel');
  if (!ctl || !p) return;
  // the profile circle opens the panel, so the Config button is not needed
  document.getElementById('cfgBtn')?.remove();
  document.body.appendChild(ctl);
  Object.assign(ctl.style, { position: 'fixed', width: '0', zIndex: '75' });
  const close = () => {
    if (!p.classList.contains('hidden')) dateCtl(false);
  };
  document.addEventListener('click', (e) => {
    if (!p.contains(e.target) && !e.target.closest('.acct-btn')) close();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') close();
  });
  window.addEventListener('scroll', () => {
    if (!isMobileCfg() && !p.contains(document.activeElement)) close();
  });
  window.addEventListener('resize', () => {
    if (!p.classList.contains('hidden')) dateCtl(true);
  });
}

"""

OLD_CLICK = "b.addEventListener('click', () => openAuth(user ? 'account' : 'signin'));"
NEW_CLICK = """b.addEventListener('click', () => {
      const panel = document.getElementById('cfgPanel');
      // vedic.html has no Config panel, so it opens the account window
      if (panel) dateCtl(panel.classList.contains('hidden'));
      else openAuth(user ? 'account' : 'signin');
    });"""

ACCOUNT_ROW = """// account button inside the Config panel, styled like the other buttons there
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
  paintProfileRow();"""


def fail(message):
    sys.exit(message + " Nothing was changed.")


def swap(pattern, new, text, name):
    result, count = re.subn(pattern, lambda _: new, text, count=1, flags=re.S)
    if count != 1:
        fail(f"Expected code not found in {name}.")
    return result


def main():
    args = [a for a in sys.argv[1:] if a != "--apply"]
    root = Path(args[0] if args else ".")
    files = {}

    def edit(path, pattern, new):
        if not (root / path).is_file():
            fail(f"{path} not found.")
        text = files.get(path) or (root / path).read_bytes().decode("utf-8")
        files[path] = swap(pattern, new, text, path)

    edit("js/app/03-settings-panel.js",
         r"function dateCtl\(open\).*?(?=function initPicker)", PANEL_CODE)
    # the gear button
    edit("js/app/11-startup.js",
         r"/\* FAB_COLLAPSE \*/.*?(?=/\* UPDATE_SITE_V1)", "")
    edit("js/auth.js", re.escape(OLD_CLICK), NEW_CLICK)
    edit("js/auth.js", r"function paintAvatar\(\) \{", ACCOUNT_ROW)
    edit("js/nav.js", r"[ \t]*`<button type=\"button\" id=\"mnavCfg\"[^\n]*\n", "")
    edit("js/nav.js", r"grid-cols-5", "grid-cols-4")
    for page in ["index.html", "arsenal.html", "practice.html"]:
        text = (root / page).read_bytes().decode("utf-8")
        if "⚙️ Config</span>" in text:
            files[page] = text.replace("⚙️ Config</span>", "👤 Profile</span>")

    print("Will update:", ", ".join(files))
    if "--apply" not in sys.argv:
        print("Preview only. Run again with --apply.")
        return
    for path, text in files.items():
        (root / path).write_bytes(text.encode("utf-8"))
    print("Done.")


if __name__ == "__main__":
    main()
