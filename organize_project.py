"""Arrange the HABIT-TRACKER project into a clean folder structure.

Usage:
    python organize_project.py path/to/HABIT-TRACKER          # preview only
    python organize_project.py path/to/HABIT-TRACKER --apply  # make the changes

HTML pages stay in the root, so their links and web addresses do not change.
If Node.js is installed, the code is also formatted with Prettier.
"""
import re
import shutil
import subprocess
import sys
from pathlib import Path

PAGES = ["index.html", "hero.html", "arsenal.html", "practice.html", "vedic.html"]

MOVES = {
    "common.css": "css/common.css",
    "effects.js": "js/effects.js",
    "practice.js": "js/practice.js",
    "logo.jpg": "assets/logo.jpg",
}

# app.js is cut into consecutive pieces, in the original order.
# Each entry: (new file, pattern of its first line). None = start of the file.
APP_PARTS = [
    ("01-calendar.js", None),
    ("02-milestones.js", r"\s*const DEFAULT_MS\b"),
    ("03-settings-panel.js", r"\s*/\* CONFIG_MOBILE_SHEET"),
    ("04-disciplines.js", r"\s*/\* DISCIPLINE_TIMELINE_EDITOR"),
    ("05-habits.js", r"\s*function renderHead\("),
    ("06-storage.js", r"\s*function loadState\("),
    ("07-tracker-table.js", r"\s*// Build the 30-Day Table"),
    ("08-arsenal.js", r"\s*// Dynamic Generator: Squares"),
    ("09-stats-and-actions.js", r"\s*// Live Metrics"),
    ("10-cloud-sync.js", r"\s*// =+ Supabase"),
    ("11-startup.js", r"\s*// ={20,}\s*$"),
]

INLINE = re.compile(r"^([ \t]*)<(style|script)>(.*?)</\2>", re.S | re.M)


def read(path):
    return path.read_bytes().decode("utf-8")


def split_app(text):
    lines = text.splitlines(keepends=True)
    starts = []
    position = 0
    for name, pattern in APP_PARTS:
        if pattern:
            position = next((i for i in range(position + 1, len(lines))
                             if re.match(pattern, lines[i])), None)
            if position is None:
                sys.exit(f"Could not find the start of {name}; nothing changed.")
        starts.append(position)
    ends = starts[1:] + [len(lines)]
    return {f"js/app/{name}": "".join(lines[a:b])
            for (name, _), a, b in zip(APP_PARTS, starts, ends)}


def build(root):
    """Work out every new file in memory, before touching the disk."""
    files = split_app(read(root / "app.js"))
    app_tags = [f'<script src="{path}"></script>' for path in files]

    for page in PAGES:
        html = read(root / page)
        counts = {"style": 0, "script": 0}

        def extract(match):
            indent, tag, body = match.groups()
            counts[tag] += 1
            folder, ext = ("css", "css") if tag == "style" else ("js/pages", "js")
            path = f"{folder}/{Path(page).stem}-{counts[tag]}.{ext}"
            files[path] = body.strip("\r\n") + "\n"
            if tag == "style":
                return f'{indent}<link rel="stylesheet" href="{path}">'
            return f'{indent}<script src="{path}"></script>'

        html = INLINE.sub(extract, html)
        html = html.replace('<script src="app.js"></script>', "\n".join(app_tags))
        for old, new in MOVES.items():
            html = re.sub(rf'(src|href)="{re.escape(old)}"', rf'\1="{new}"', html)
        files[page] = html

    return files


def check_safe_to_change(root):
    missing = [f for f in ["app.js", *PAGES, *MOVES] if not (root / f).is_file()]
    if missing:
        sys.exit("Missing files (already organized?): " + ", ".join(missing))
    status = subprocess.run(
        ["git", "status", "--porcelain", "--untracked-files=no"],
        cwd=root, capture_output=True, text=True)
    if status.returncode != 0:
        sys.exit("This folder is not a git repository; nothing changed.")
    if status.stdout.strip():
        sys.exit("Commit your changes first (including the dead code removal), "
                 "then run this again.")


def format_code(root, paths):
    npx = shutil.which("npx")
    if not npx:
        print("Node.js not found: files organized, but not formatted.")
        return
    result = subprocess.run(
        [npx, "--yes", "prettier@3.6.2", "--write", "--print-width", "100",
         "--single-quote", "--end-of-line", "auto", *paths], cwd=root)
    if result.returncode != 0:
        print("Formatting failed: files are organized, but not all formatted.")


def main():
    args = [a for a in sys.argv[1:] if a != "--apply"]
    root = Path(args[0] if args else ".").resolve()
    check_safe_to_change(root)
    files = build(root)

    print("Files to create or update:")
    for path in sorted(files):
        print("  ", path)
    print("Files to move:")
    for old, new in MOVES.items():
        print(f"   {old} -> {new}")

    if "--apply" not in sys.argv:
        print("\nPreview only. Run again with --apply to make these changes.")
        return

    for old, new in MOVES.items():
        (root / new).parent.mkdir(parents=True, exist_ok=True)
        (root / old).rename(root / new)
    for path, text in files.items():
        target = root / path
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_bytes(text.encode("utf-8"))
    (root / "app.js").unlink()

    # Pages are left unformatted: reflowing HTML can change visible spacing.
    format_code(root, [p for p in [*files, *MOVES.values()]
                       if p.endswith((".js", ".css"))])
    print("\nDone. Open hero.html and test before committing.")


if __name__ == "__main__":
    main()
