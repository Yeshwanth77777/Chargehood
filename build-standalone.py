"""Build the offline app and the Node edition's on-demand guided tour."""
from pathlib import Path
import base64
import json

root = Path(__file__).resolve().parent
dist = root / 'dist'
tour = root / 'tour'
html = (dist / 'index.html').read_text()
css = '\n'.join((dist / path).read_text() for path in ['style.css', 'ev-theme.css', 'ride-theme.css'])
css = '\n'.join(line for line in css.splitlines() if not line.startswith('@import'))
logic = '\n'.join((dist / name).read_text().replace('export ', '') for name in
                  ['domain.mjs', 'live-data.mjs', 'network.mjs', 'accounts.mjs'])
app = '\n'.join(line for line in (dist / 'app.js').read_text().splitlines() if not line.startswith('import '))
links = '<link rel="stylesheet" href="./style.css"><link rel="stylesheet" href="./ev-theme.css"><link rel="stylesheet" href="./ride-theme.css"><script type="module" src="./app.js"></script>'
assert links in html
html = html.replace(links, '<style>'+css+'</style>')
logo = 'data:image/png;base64,' + base64.b64encode((dist/'assets/chargehood-logo.png').read_bytes()).decode()

def bundle(script):
    return html.replace('</body>', '<script type="module">\n'+logic+'\n'+script+'\n</script></body>')

def js_string(text):
    # Escape end tags at each nesting level, including the inner module script.
    return json.dumps(text, ensure_ascii=False).replace('</', '<\\/')

loader = "return (await import('./tour.mjs')).default;"
assert app.count(loader) == 1 and app.count('const tourPractice=false;') == 1
demo = app.replace('const tourPractice=false;', 'const tourPractice=true;').replace(loader, "return '';")
practice = bundle(demo+'\n'+(tour / 'demo.js').read_text())
# Local forms use submit events. Block outbound requests in the practice document.
practice = practice.replace('<head>', """<head><meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data: blob:; style-src 'unsafe-inline'; script-src 'unsafe-inline'; form-action 'none'; base-uri 'none'">""")
practice = practice.replace('</head>' , '<style>'+(tour / 'focus.css').read_text()+'</style></head>')
practice = practice.replace('./assets/chargehood-logo.png', '__TOUR_LOGO__')
frame = (tour / 'frame.html').read_text().replace('/*APP_SOURCE*/', js_string(practice))
assert practice.count('__STEP__') == 1
# Node loads the tour only when requested. Both bundled editions reuse the app logo.
(dist / 'tour.mjs').write_text('// Built by build-standalone.py\nexport default '+js_string(frame.replace('__TOUR_LOGO__',logo))+';\n')
inline = 'return '+js_string(frame)+""".replaceAll('__TOUR_LOGO__',document.querySelector('link[rel="icon"]').href);"""
offline = bundle(app.replace(loader, inline)).replace('./assets/chargehood-logo.png',logo)
(root / 'Chargehood.html').write_text(offline)
print('Built Chargehood.html and dist/tour.mjs with the integrated guided tour')
