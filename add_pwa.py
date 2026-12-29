# Adds the manifest and service worker to every page. Safe to run twice.
import glob

TAGS = ('  <link rel="manifest" href="manifest.webmanifest">\n'
        '  <script src="js/pwa.js"></script>\n')

for page in glob.glob('*.html'):
    with open(page, encoding='utf-8', newline='') as f:
        html = f.read()
    if 'manifest.webmanifest' in html or '</head>' not in html:
        continue
    tags = TAGS.replace('\n', '\r\n') if '\r\n' in html else TAGS
    with open(page, 'w', encoding='utf-8', newline='') as f:
        f.write(html.replace('</head>', tags + '</head>', 1))
    print('updated', page)
