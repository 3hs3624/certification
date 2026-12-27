import re
t = open('app.js', encoding='utf-8').read()
def rep(a, b):
    global t
    assert t.count(a) == 1, (t.count(a), a[:70])
    t = t.replace(a, b)
rep("else if (step.t === 'table') { d[step.id] = step.seed ? SEEDS[step.seed](p, st) : (step.min ? [{}] : []); }",
    "else if (step.t === 'table') { d[step.id] = step.seed ? SEEDS[step.seed](p, st) : (step.min ? [{}] : []); }\n    else if (step.t === 'docedit') d[step.id] = {};")
rep("  if (st.check) CHECKS[st.check](p, d, out);",
    "  for (const step of st.steps) if (step.t === 'docedit') { const rows = docRows(p, st, step), v = stepVal(p, st, step); const n = rows.filter(r => empty(v[r._id])).length; if (n) out.push({ lv: 'err', step: step.id, msg: step.n + ': 본문이 없는 문서가 ' + n + '건 있습니다.' }); }\n  if (st.check) CHECKS[st.check](p, d, out);")
rep("fw.stages.forEach((st, si) => st.docs.forEach((doc, di) => {", "fw.stages.forEach((st, si) => { st.docs.forEach((doc, di) => {")
rep("final: !!(a && !a.open) }); })); return out; }", "final: !!(a && !a.open) }); }); dynDocs(p, st, si, out); }); return out; }")
# meta table + body for dynamic docs
m = re.search(r"  kids\.push\(table\(\[\['항목', '내용'\], \['문서 번호', ref\.no\].*?\['관련 조항', st\.cl\]\]\)\);", t)
assert m
orig = m.group(0)
inner = orig[len("  kids.push(table("):-3]
t = t.replace(orig, "  const r0 = ref.doc.row;\n  kids.push(table(r0 ? [['항목', '내용'], ['문서 번호', ref.no], ['문서 버전', r0.ver || ''], ['유형', r0.kind || ''], ['상태', fin ? '승인' : (a ? '개정 중' : '작성 중')], ['문서 승인자', r0.appr || ''], ['스테이지 승인', fin ? 'v' + a.rev + '.0 · ' + dstr(a.at) + ' · ' + a.by : '-'], ['검토 주기', r0.cycle || ''], ['관련 통제', r0.ctrls || '']] : " + inner + "));")
rep("  for (const sec of ref.doc.secs) {\n    kids.push(gap());",
    "  if (ref.doc.dyn) { kids.push(gap()); String((getD(p, st.id, ref.doc.dyn, fin) || {})[r0._id] || '').split('\\n').forEach(line => { const s = line.trim(); if (!s) return; if (s.startsWith('## ')) kids.push(new Paragraph({ heading: HeadingLevel.HEADING_1, children: [run(s.slice(3))] })); else if (s.startsWith('- ')) kids.push(new Paragraph({ bullet: { level: 0 }, children: [run(fill(s.slice(2)))] })); else kids.push(para(s)); }); }\n  for (const sec of (ref.doc.secs || [])) {\n    kids.push(gap());")
# xlsx + helpers
rep("/* ----- 화면 공통 ----- */", r'''/* ----- 문서 세트의 개별 문서(본문 편집 대상) ----- */
function docRows(p, st, step) { const rows = stepVal(p, st, st.steps.find(s => s.id === step.src)).filter(r => !empty(r.name)); rows.forEach(r => { if (!r._id) r._id = uid(); }); return rows; }
function dynDocs(p, st, si, out) { const a = p.appr[st.id], fin = !!(a && !a.open); st.steps.filter(x => x.t === 'docedit').forEach(step => { const live = docRows(p, st, step); const rows = fin ? (getD(p, st.id, step.src, 1) || []).filter(r => !empty(r.name)) : live; rows.forEach((r, k) => out.push({ st, si, di: 100 + k, doc: { n: r.name, dyn: step.id, row: r }, no: r.no || (p.fmt.prefix + '-' + String(si + 1).padStart(2, '0') + '-D' + (k + 1)), status: fin ? '승인 v' + a.rev + '.0' : a ? '개정 중' : '초안', final: fin })); }); }
const SPEC = [
  ['정보보호 정책', v => ['정보는 ' + (v.classes || '공개, 내부, 대외비, 기밀') + ' 등급으로 분류하고 등급에 맞게 보호한다.', '위험 평가 결과에 따라 통제를 선택하고 적용성 보고서로 관리한다.', '보안 교육은 ' + (v.train || '연 1회') + ' 실시한다.', '보안 사고는 발견 즉시 신고하고 ' + (v.incident || '24') + '시간 이내에 보고한다.']],
  ['접근통제', v => ['접근 권한은 최소 권한과 직무 분리 원칙에 따라 부여한다.', '계정은 개인별로 발급하고 공용 계정은 사용하지 않는다.', '비밀번호는 ' + (v.pwlen || '10') + '자 이상으로 하고 ' + (v.pwexp || '90') + '일 주기로 변경한다.', '다중 인증 적용 범위: ' + (v.mfa || '적용 범위를 정해 기재한다') + '.', '접근 권한은 ' + (v.accrev || '반기') + ' 주기로 검토하고 퇴직·직무 변경 시 즉시 회수한다.', '특수 권한은 별도 승인을 받아 부여하고 사용 내역을 기록한다.']],
  ['자산 관리', v => ['정보 자산 목록을 유지하고 자산마다 소유자를 지정한다.', '자산은 ' + (v.classes || '공개, 내부, 대외비, 기밀') + ' 등급으로 분류하고 표시한다.', '자산의 반출은 소유자의 승인을 받는다.', '퇴직·계약 종료 시 지급 자산을 반납받는다.', '폐기 시 저장된 정보를 복구할 수 없게 삭제한다.']],
  ['공급자', () => ['계약 전에 공급자의 보안 수준과 접근 범위를 평가한다.', '계약서에 보안 요구사항과 비밀유지 조항을 넣는다.', '공급자의 접근은 업무에 필요한 범위로 제한한다.', '공급자 서비스는 연 1회 이상 점검하고 변경 사항을 관리한다.', '클라우드 서비스는 이용 전에 책임 분담 범위를 확인한다.']],
  ['사고 대응', v => ['이상 징후를 발견한 구성원은 즉시 신고한다.', '신고 접수 후 ' + (v.incident || '24') + '시간 이내에 ISMS 책임자에게 보고한다.', '사고는 유형과 영향에 따라 분류하고 대응 우선순위를 정한다.', '대응 과정에서 증거를 보존한다.', '종료 후 원인을 분석하고 재발 방지 대책을 등록한다.', '법규상 신고 의무가 있는지 확인하고 기한 내에 신고한다.']],
  ['업무 연속성', () => ['핵심 업무와 복구 목표 시간을 정한다.', '업무 중단 상황에서도 정보보호 수준을 유지한다.', '대체 수단과 복구 절차를 준비한다.', '연 1회 이상 훈련하고 결과를 계획에 반영한다.']],
  ['인적 보안', v => ['채용 시 직무에 필요한 범위에서 경력과 자격을 확인한다.', '입사 시 보안 서약을 받는다.', '보안 교육은 ' + (v.train || '연 1회') + ' 실시하고 이수 기록을 남긴다.', '원격 근무는 승인된 단말과 암호화 통신을 사용한다.', '퇴직 시 접근 권한을 회수하고 비밀유지 의무를 안내한다.']],
  ['물리 보안', () => ['보호 구역을 지정하고 출입을 통제한다.', '방문자는 기록하고 보호 구역에서는 동행한다.', '자리를 비울 때 화면을 잠그고 문서를 정리한다.', '장비의 반출입은 승인을 받는다.', '저장 매체는 복구할 수 없게 처리한 뒤 폐기한다.']],
  ['암호', () => ['중요 정보는 전송과 저장 시 암호화한다.', '검증된 알고리즘과 충분한 키 길이를 사용한다.', '암호 키의 생성, 보관, 교체, 폐기 절차를 정한다.', '암호 키 접근은 지정된 인원으로 제한한다.']],
  ['백업', v => ['중요 데이터는 ' + (v.backup || '매일') + ' 백업한다.', '백업본은 원본과 분리된 장소에 보관한다.', '복구 시험을 반기 1회 이상 수행하고 결과를 기록한다.', '백업 매체는 암호화하고 보존 기간을 정한다.']],
  ['변경 관리', () => ['모든 변경은 요청을 기록한다.', '변경 전에 영향과 위험을 평가한다.', '승인된 변경만 수행한다.', '실패에 대비한 복구 계획을 마련한다.', '긴급 변경은 수행 후 사후 승인을 받는다.', '변경 후 결과를 검토한다.']],
  ['개발', () => ['요구사항 단계에서 보안 요구사항을 정의한다.', '시큐어 코딩 기준을 적용한다.', '개발, 시험, 운영 환경을 분리한다.', '운영 데이터는 비식별 처리 없이 시험에 사용하지 않는다.', '배포 전에 보안 시험을 수행한다.', '외주 개발 결과물은 보안 검수를 거친다.']],
  ['로그', () => ['접근, 관리자 작업, 보안 이벤트 로그를 수집한다.', '시스템 시각을 동기화한다.', '로그는 위변조되지 않게 보호하고 보존 기간을 정한다.', '로그를 정기적으로 검토하고 이상 징후에 대응한다.']],
  ['문서 관리', () => ['문서마다 번호와 버전을 부여한다.', '문서는 승인 후 배포한다.', '최신본을 필요한 곳에서 볼 수 있게 한다.', '폐지된 문서는 식별해 오용을 막는다.', '기록은 정한 기간 동안 보존한다.']]
];
function polTemplate(p, r) {
  const g = p.data.gov || {}, org = orgName(p) || '조직', roles = g.roles || [], v = (p.data.pol && p.data.pol.vals) || {}, isp = (p.data.pol && p.data.pol.ispol) || {}, sc = (p.data.base && p.data.base.scope) || {};
  const who = i => roles[i] && (roles[i].title || roles[i].person) ? roles[i].role + '(' + (roles[i].title || roles[i].person) + ')' : (roles[i] ? roles[i].role : '담당자');
  const sp = SPEC.find(([k]) => String(r.name).includes(k)), isPol = String(r.name).includes('정보보호 정책');
  const lines = ['## 목적', isPol && isp.purpose ? isp.purpose : '이 문서는 ' + org + '의 ' + String(r.name).replace(/ ?(정책|절차|지침)$/, '') + '에 관한 기준을 정한다.',
    '## 적용 범위', 'ISMS 적용범위 안의 모든 임직원, 외부 인력, 정보 자산에 적용한다.' + (sc.unit ? ' 대상 조직: ' + sc.unit + '.' : '') + (sc.loc ? ' 위치: ' + sc.loc + '.' : ''),
    '## 역할과 책임', '- ' + who(0) + ': 이 문서의 유지와 이행 점검', '- ' + who(1) + ': 제정과 개정 승인', '- ' + who(3) + ': 관련 통제의 구현과 운영', '- 모든 구성원: 준수와 위반 사항 보고',
    '## 세부 기준', ...(isPol && isp.principles ? String(isp.principles).split(/\n|(?<=\.)\s+/).filter(Boolean).map(x => '- ' + x.trim()) : []), ...(sp ? sp[1](v) : ['이 문서의 세부 기준을 작성한다.']).map(x => '- ' + x),
    ...(isPol && isp.comm ? ['## 전달과 공표', isp.comm] : []),
    '## 기록', '이행 기록은 통제 증적 등록부에 등록한다.',
    '## 위반과 예외', '위반은 징계 절차에 따라 처리한다. 예외는 사유와 기간을 적어 ' + who(0) + '의 승인을 받는다.',
    '## 검토와 개정', (r.cycle || '연 1회') + ' 주기로 검토하고 중대한 변경이나 사고가 있으면 수시로 개정한다.' + (r.ctrls ? ' 관련 통제: ' + r.ctrls + '.' : '')];
  return lines.join('\n');
}
/* ----- 등록부(.xlsx) 생성 ----- */
function secStep(p, st, sec) { const [sid, stepId] = sec.includes('.') ? sec.split('.') : [st.id, sec]; const sst = stg(p, sid); return { sid, step: sst && sst.steps.find(s => s.id === stepId) }; }
const hasTable = (p, d) => !!(d.doc.secs && d.doc.secs.some(s => typeof s === 'string' && (secStep(p, d.st, s).step || {}).t === 'table'));
async function buildXlsx(E, p, ref) {
  const wb = new E.Workbook(), st = ref.st, a = p.appr[st.id], fin = ref.final, col = 'FF' + (p.fmt.color || '#6b2d5c').replace('#', '').toUpperCase(); wb.creator = orgName(p);
  const info = wb.addWorksheet('문서 정보'); [['문서명', ref.doc.n], ['문서 번호', ref.no], ['조직', orgName(p)], ['버전', fin ? a.rev + '.0' : '초안'], ['상태', fin ? '승인' : '작성 중'], ['승인자', fin ? a.by : '-'], ['승인 일시', fin ? dstr(a.at) : '-'], ['관련 조항', st.cl]].forEach(r => info.addRow(r)); info.getColumn(1).width = 14; info.getColumn(2).width = 52; info.getColumn(1).font = { bold: true };
  const used = new Set(['문서 정보']);
  for (const sec of ref.doc.secs) {
    if (typeof sec !== 'string') continue; const { sid, step } = secStep(p, st, sec); if (!step || step.t !== 'table') continue;
    const rows = (getD(p, sid, step.id, fin || sid !== st.id) || []).filter(r => step.fixed || step.cols.some(c => !empty(r[c.k])));
    let name = step.n.replace(/[\[\]:*?\/\\]/g, ' ').slice(0, 28); while (used.has(name)) name += ' 2'; used.add(name);
    const ws = wb.addWorksheet(name, { views: [{ state: 'frozen', ySplit: 1 }] });
    ws.columns = step.cols.map(c => ({ header: c.l, width: c.ty === 'area' ? 44 : (c.ty === 'ro' || c.ty === 'calc' || c.ty === 'num') ? 14 : 24 }));
    rows.forEach(r => ws.addRow(step.cols.map(c => { const v = c.ty === 'calc' ? CALC[c.opts[0]](r, p) : r[c.k]; return v == null ? '' : (c.ty === 'num' && v !== '' && !isNaN(v) ? +v : v); })));
    ws.getRow(1).eachCell(c => { c.font = { bold: true, color: { argb: 'FFFFFFFF' } }; c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: col } }; });
    ws.eachRow((row, n) => { if (n > 1) row.alignment = { vertical: 'top', wrapText: true }; });
    ws.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: step.cols.length } };
  }
  return wb.xlsx.writeBuffer();
}
async function downloadXlsx(p, ref) {
  if (typeof ExcelJS === 'undefined') { toast('표 파일 생성 라이브러리를 불러오지 못했습니다. 인터넷 연결을 확인하세요.'); return; }
  try { const buf = await buildXlsx(ExcelJS, p, ref); await saveFile(ref.no + ' ' + ref.doc.n + (ref.final ? '' : ' 초안') + '.xlsx', new Blob([buf])); log(ref.doc.n + ' 등록부(.xlsx)를 내려받았습니다.'); } catch (e) { toast('표 파일을 만들지 못했습니다: ' + (e && e.message || e)); }
}
function vDocEdit(p, st, step, ro) {
  const rows = docRows(p, st, step), val = stepVal(p, st, step);
  if (!rows.length) return el('section', { class: 'card' }, el('h2', {}, step.n), el('p', { class: 'note' }, '문서 세트 단계에서 문서를 먼저 등록하세요.'));
  const k = Math.min(ST.cur.doc || 0, rows.length - 1), r = rows[k];
  const mk = x => { val[x._id] = polTemplate(p, x); };
  return el('section', { class: 'card' }, el('h2', {}, step.n), el('p', { class: 'muted' }, '문서마다 본문을 편집합니다. 템플릿 초안은 정책 설정값과 1단계 역할을 채워 만든 시작점이므로 조직에 맞게 고쳐야 합니다. 줄 머리의 "## "는 제목, "- "는 글머리표로 문서에 들어갑니다.'),
    el('div', { class: 'de' }, el('div', { class: 'de-list' }, rows.map((x, i) => el('button', { class: 'nav' + (i === k ? ' on' : ''), onclick: () => { ST.cur.doc = i; save(); render(); } }, el('span', { class: 'nav-t' }, x.name), empty(val[x._id]) ? pill('본문 없음', 'warn') : pill(x.kind || '문서', 'soft')))),
      el('div', { class: 'stack grow' }, el('div', { class: 'row' }, el('strong', {}, r.name), el('span', { class: 'muted' }, (r.no || '') + ' · v' + (r.ver || '')), el('span', { class: 'grow' }),
        !ro ? el('button', { class: 'btn sm', onclick: () => { if (empty(val[r._id])) { mk(r); save(); render(); } else modal('초안 다시 만들기', el('p', {}, '현재 본문을 템플릿 초안으로 덮어씁니다. 고친 내용은 사라집니다.'), [{ label: '덮어쓰기', fn: () => { mk(r); save(); render(); } }]); } }, '템플릿으로 초안 만들기') : null,
        !ro ? el('button', { class: 'btn sm', onclick: () => { let n = 0; rows.forEach(x => { if (empty(val[x._id])) { mk(x); n++; } }); save(); render(); toast('본문이 없던 문서 ' + n + '건에 초안을 만들었습니다.'); } }, '빈 문서 모두 초안 만들기') : null,
        el('button', { class: 'btn sm', onclick: () => downloadDoc(p, allDocs(p).find(d => d.doc.dyn && d.doc.row._id === r._id)) }, '.docx')),
        el('textarea', { id: 'body-ta', class: 'body', rows: 22, disabled: ro, 'aria-label': r.name + ' 본문', value: val[r._id] || '', oninput: e => { val[r._id] = e.target.value; save(); } }))));
}

/* ----- 화면 공통 ----- */''')
rep("  else body = vReview(p, st, i);", "  else if (step.t === 'docedit') body = vDocEdit(p, st, step, ro);\n  else body = vReview(p, st, i);")
rep("unlocked(p, d.si) ? el('button', { class: 'btn sm', onclick: () => downloadDoc(p, d) }, '.docx') : ''", "unlocked(p, d.si) ? [el('button', { class: 'btn sm', onclick: () => downloadDoc(p, d) }, '.docx'), hasTable(p, d) ? [' ', el('button', { class: 'btn sm', onclick: () => downloadXlsx(p, d) }, '.xlsx')] : null] : ''")
rep("el('button', { class: 'btn sm', onclick: () => downloadDoc(p, d) }, d.final ? '.docx 내려받기' : '초안 .docx')", "el('button', { class: 'btn sm', onclick: () => downloadDoc(p, d) }, d.final ? '.docx 내려받기' : '초안 .docx'), hasTable(p, d) ? el('button', { class: 'btn sm', onclick: () => downloadXlsx(p, d) }, '.xlsx') : null")
rep("'승인 전에는 초안 표시가 붙은 문서로 내려받습니다. 승인된 스테이지는 승인 시점 데이터로 만듭니다.'", "'승인 전에는 초안 표시가 붙은 문서로 내려받습니다. 승인된 스테이지는 승인 시점 데이터로 만듭니다. 표가 들어간 산출물은 .xlsx로도 받을 수 있습니다.'")
open('app.js', 'w', encoding='utf-8').write(t)
f = open('fw.js', encoding='utf-8').read()
a = "'comm|전달·공표 방법*|area'])\n    ], [D('정보보호 정책', { h: '선언', p: ['{org}의 최고경영자는 이 정책을 승인하고 모든 구성원과 관련 외부 당사자에게 전달한다.'] }, 'ispol', 'vals'), D('정책-통제 매핑표', 'docs'), D('문서 관리대장', 'docs')], 'pol'),"
assert f.count(a) == 1
f = f.replace(a, "'comm|전달·공표 방법*|area']),\n      { id: 'bodies', n: '본문 편집', t: 'docedit', src: 'docs' }\n    ], [D('정책-통제 매핑표', 'docs'), D('문서 관리대장', 'docs')], 'pol'),")
f = f.replace("'정책·절차 문서 세트를 정하고 조직별 설정값을 반영합니다.'", "'정책·절차 문서 세트를 정하고 조직별 설정값을 반영한 뒤 문서별 본문을 편집합니다.'")
open('fw.js', 'w', encoding='utf-8').write(f)
s = open('shell.html', encoding='utf-8').read()
s = s.replace('<script src="https://cdn.jsdelivr.net/npm/docx@8.5.0/build/index.umd.js"></script>', '<script src="https://cdn.jsdelivr.net/npm/docx@8.5.0/build/index.umd.js"></script>\n<script src="https://cdn.jsdelivr.net/npm/exceljs@4.4.0/dist/exceljs.min.js"></script>')
s = s.replace("#app{height:100%;overflow:auto}", ".de{display:flex;gap:14px;align-items:flex-start;flex-wrap:wrap}.de-list{width:236px;flex:none;display:flex;flex-direction:column;gap:2px;max-height:540px;overflow:auto}.stack.grow{flex:1;min-width:280px}textarea.body{min-height:440px;line-height:1.65}\n#app{height:100%;overflow:auto}")
assert 'exceljs' in s and '.de{' in s
open('shell.html', 'w', encoding='utf-8').write(s)
