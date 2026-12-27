import io
js = open('fw.js', encoding='utf-8').read() + "\n" + open('app.js', encoding='utf-8').read()
assert '</script' not in js
html = open('shell.html', encoding='utf-8').read().replace('/*__JS__*/', js)
import os; os.makedirs('dist', exist_ok=True)
open('dist/index.html', 'w', encoding='utf-8').write(html); print('built', len(html))
