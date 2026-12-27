"""fw.js + app.js + 문서 생성 라이브러리 -> dist/index.html (외부 접속 없이 동작하는 단일 파일)"""
import json, os, re

# (패키지, 고정 버전, 브라우저용 파일)
LIBS = [('docx', '8.5.0', 'build/index.umd.js'), ('exceljs', '4.4.0', 'dist/exceljs.min.js')]

def read(p):
    return open(p, encoding='utf-8').read()

def lib(name, ver, path):
    root = 'node_modules/' + name
    if not os.path.exists(root):
        raise SystemExit(name + ' 패키지가 없습니다. npm ci 를 먼저 실행하세요.')
    got = json.loads(read(root + '/package.json'))['version']
    assert got == ver, f'{name} 버전 불일치: {got} (기대 {ver})'
    # HTML 안의 script가 일찍 끝나거나 주석으로 해석되지 않게 한다. 해당 문자열은 JS 문자열과 주석에만 있다
    js = re.sub(r'<(?=!--|/?script)', r'\\x3c', read(f'{root}/{path}'), flags=re.I)
    js = re.sub(r'\n//# sourceMappingURL=.*', '', js)
    lic = read(root + '/LICENSE').strip()
    assert '*/' not in lic and '</script' not in lic
    return f'<script>\n/*! {name} {ver}\n{lic}\n*/\n{js}\n</script>'

js = read('fw.js') + '\n' + read('app.js')
assert '</script' not in js
html = read('shell.html')
for mark, body in (('<!--__LIBS__-->', '\n'.join(lib(*x) for x in LIBS)), ('/*__JS__*/', js)):
    assert html.count(mark) == 1, mark
    html = html.replace(mark, body)
assert not re.search(r'<(script|link)[^>]+(src|href)=["\']?https?:', html), '외부 자원 참조가 남아 있습니다'
os.makedirs('dist', exist_ok=True)
open('dist/index.html', 'w', encoding='utf-8', newline='\n').write(html)
print('built', len(html))
