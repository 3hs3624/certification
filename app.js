/* ===== 앱 엔진 ===== */
const KEY = 'msdoc.v1';
const el = (tag, at = {}, ...kids) => { const e = document.createElement(tag); for (const k in at) { const v = at[k]; if (v == null || v === false) continue; if (k === 'class') e.className = v; else if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (k === 'value') e.value = v; else if (k === 'checked' || k === 'disabled') e[k] = !!v; else e.setAttribute(k, v); } for (const c of kids.flat(9)) { if (c == null || c === false) continue; e.append(c.nodeType ? c : document.createTextNode(String(c))); } return e; };
const now = () => new Date().toISOString();
const dstr = s => s ? s.slice(0, 16).replace('T', ' ') : '';
const uid = () => Math.random().toString(36).slice(2, 9);
const clone = o => JSON.parse(JSON.stringify(o));
let ST = null, DL = null, saveT = null, saveErr = false, loadErr = false;

/* ----- 상태 ----- */
function fresh() {
  const p = newProject('샘플 주식회사 ISMS 구축 (예시 데이터)', '샘플 주식회사', 'iso27001');
  p.data.gov = { org: { name: '샘플 주식회사', biz: '소프트웨어 개발', size: '120', loc: '서울', ceo: '대표이사' }, roles: SEEDS.roles(p).map((r, i) => ({ ...r, title: ['정보보호 최고책임자', '대표이사', '컴플라이언스 팀장', 'IT 운영 팀장', '내부감사 담당'][i], person: '예시 담당자 ' + 'ABCDE'[i] })) };
  return { ws: { name: '내 워크스페이스', members: [{ name: '컨설턴트(나)', role: '소유자', access: '전체 프로젝트' }], auditors: [], logs: [{ t: now(), who: '시스템', msg: '워크스페이스를 만들고 예시 프로젝트를 추가했습니다.' }] }, projects: [p], cur: { view: 'home' } };
}
function newProject(name, org, fw) { return { id: uid(), name, org, fw, created: now(), fmt: { header: '대외비', footer: '', color: '#6b2d5c', font: '맑은 고딕', prefix: FW[fw].tm.sys }, data: {}, appr: {} }; }
function load() { try { const s = localStorage.getItem(KEY); if (s) { const o = JSON.parse(s); if (o && o.projects && o.ws) return o; loadErr = keepBroken(s); } } catch (e) { try { loadErr = keepBroken(localStorage.getItem(KEY)); } catch (x) { } } return fresh(); }
// 읽지 못한 원본은 새 데이터로 덮어쓰기 전에 따로 남긴다
function keepBroken(s) { if (!s) return false; try { localStorage.setItem(KEY + '.broken', s); } catch (e) { } return true; }
function save() { clearTimeout(saveT); saveT = setTimeout(flush, 300); }
// 대기 중인 변경을 바로 기록한다. 실패하면 성공할 때까지 경고 띠를 띄운다
function flush() {
  clearTimeout(saveT); saveT = null;
  try { localStorage.setItem(KEY, JSON.stringify(ST)); saveErr = false; } catch (e) { saveErr = true; }
  showSave(); return !saveErr;
}
function flushPending() { if (saveT !== null || saveErr) flush(); }
const SAVE_MSG = { ok: '입력 내용은 자동 저장됩니다', bad: '저장되지 않았습니다' };
function showSave() {
  const bar = document.getElementById('savebar'), s = document.getElementById('save-st');
  if (s) { s.textContent = saveErr ? SAVE_MSG.bad : SAVE_MSG.ok; s.classList.toggle('bad-t', saveErr); }
  if (!saveErr) { bar.hidden = true; return; }
  if (!bar.hidden) return;
  bar.replaceChildren(el('span', { class: 'grow' }, '변경 내용을 이 브라우저에 저장하지 못했습니다. 저장 공간이 부족하거나 저장이 차단된 상태입니다. 창을 닫기 전에 파일로 내보내세요.'),
    el('button', { class: 'btn sm', onclick: exportAll }, '파일로 내보내기(.json)'), el('button', { class: 'btn sm', onclick: () => { if (flush()) toast('저장했습니다.'); else toast('아직 저장할 수 없습니다.'); } }, '다시 저장'));
  bar.hidden = false;
}
const exportAll = () => saveFile('workspace ' + now().slice(0, 10) + '.json', JSON.stringify(ST, null, 1));
const me = () => (ST.ws.members[0] && ST.ws.members[0].name) || '사용자';
function log(msg) { ST.ws.logs.unshift({ t: now(), who: me(), msg }); if (ST.ws.logs.length > 300) ST.ws.logs.length = 300; save(); }
const proj = () => ST.projects.find(p => p.id === ST.cur.pid);
const fwOf = p => FW[p.fw];
const orgName = p => (p.data.gov && p.data.gov.org && p.data.gov.org.name) || p.org || '';

/* ----- 데이터 접근 ----- */
function stepVal(p, st, step) {
  const d = p.data[st.id] || (p.data[st.id] = {});
  if (d[step.id] === undefined) {
    if (step.t === 'form') { d[step.id] = {}; step.fields.forEach(f => { if (f.def) d[step.id][f.k] = L(f.def, fwOf(p).tm); }); }
    else if (step.t === 'table') { d[step.id] = step.seed ? SEEDS[step.seed](p, st) : (step.min ? [{}] : []); }
    else if (step.t === 'docedit') d[step.id] = {};
  }
  return d[step.id];
}
const stg = (p, sid) => fwOf(p).stages.find(s => s.id === sid);
function getD(p, sid, stepId, snap) { const st = stg(p, sid); if (!st) return undefined; const a = p.appr[sid]; if (snap && a && !a.open && a.snap[stepId] !== undefined) return a.snap[stepId]; const step = st.steps.find(s => s.id === stepId); return step ? stepVal(p, st, step) : undefined; }
const locked = (p, sid) => !!(p.appr[sid] && !p.appr[sid].open);
const unlocked = (p, i) => i === 0 || !!p.appr[fwOf(p).stages[i - 1].id];

/* ----- 초기 행(seed)·계산·일괄 처리 ----- */
const RESP = { ISMS: ['정보보호 경영시스템의 수립·실행·유지·개선을 총괄한다.', '정책, 위험 수용, 주요 결정을 승인한다.', '위험을 평가·처리하고 수용 여부를 판단한다.', '통제를 구현·유지하고 운영 상태를 점검한다.', '독립적으로 내부심사를 수행한다.'] };
const bands = p => { const a = (p.data.meth && p.data.meth.accept) || {}; return [+a.b1 || 4, +a.b2 || 9, +a.b3 || 16]; };
const lvl = (p, s) => { if (!s) return ''; const [a, b, c] = bands(p); return s <= a ? '낮음' : s <= b ? '보통' : s <= c ? '높음' : '심각'; };
const SEEDS = {
  roles: p => { const s = fwOf(p).tm.sys; return [s + ' 책임자', '승인권자', '위험 책임자', s === 'ISMS' ? '통제 책임자' : '프로세스 책임자', '내부심사원'].map((r, i) => ({ role: r, title: '', person: '', resp: RESP.ISMS[i].replace('정보보호 경영시스템', fwOf(p).tm.dom + ' 경영시스템').replace('통제를', s === 'ISMS' ? '통제를' : '프로세스를'), _lock: 1 })); },
  clauses: p => CL[p.fw].map(([cl, topic]) => ({ cl, topic })),
  controls: p => { const used = new Set(((p.data.risk && p.data.risk.treat) || []).flatMap(r => String(r.ctrls || '').split(/[,\s]+/))); return CONTROLS.map(c => ({ id: c.id, name: c.name, app: used.has(c.id) ? '적용' : '', why: used.has(c.id) ? '위험 처리 계획에서 선택' : '' })); },
  evidence: p => ((p.data.soa && p.data.soa.soa) || []).filter(r => r.app === '적용').map(r => ({ id: r.id, name: r.name })),
  ops: p => { const t = ((p.data.risk && p.data.risk.treat) || []).filter(r => r.action).map(r => ({ item: r.action, status: '미착수' })); return t.length ? t : [{}]; },
  kpis: p => { const o = ((p.data.base && p.data.base.objs) || []).filter(r => r.obj).map(r => ({ obj: r.obj + (r.kpi ? ' / ' + r.kpi : ''), target: r.target || '' })); return o.length ? o : [{}]; },
  aware9001: () => ['품질 방침', '관련 품질 목표', 'QMS 효과성에 대한 기여', 'QMS 요구사항 미준수의 영향', '품질 문화와 윤리적 행동'].map(topic => ({ topic })),
  impact: () => ['경미', '낮음', '보통', '중대', '치명'].map((n, i) => ({ lvl: i + 1, name: n, def: ['업무 영향 거의 없음', '일부 업무 지연', '주요 업무 일시 중단 또는 제한적 정보 노출', '핵심 서비스 중단 또는 중요 정보 유출', '사업 지속 곤란 또는 대규모 유출·법적 제재'][i] })),
  like: () => ['희박', '낮음', '가능', '높음', '거의 확실'].map((n, i) => ({ lvl: i + 1, name: n, def: ['5년에 1회 미만', '2~5년에 1회', '연 1회 수준', '분기 1회 수준', '월 1회 이상'][i] })),
  poldocs: p => [['정보보호 정책', '정책', '5.1'], ['접근통제 정책', '정책', '5.15~5.18, 8.2~8.5'], ['자산 관리 절차', '절차', '5.9~5.13'], ['공급자 보안 관리 절차', '절차', '5.19~5.23'], ['사고 대응 절차', '절차', '5.24~5.28'], ['업무 연속성 절차', '절차', '5.29, 5.30'], ['인적 보안 지침', '지침', '6.1~6.8'], ['물리 보안 지침', '지침', '7.1~7.14'], ['암호 사용 정책', '정책', '8.24'], ['백업 절차', '절차', '8.13'], ['변경 관리 절차', '절차', '8.32'], ['안전한 개발 지침', '지침', '8.25~8.31'], ['로그·모니터링 절차', '절차', '8.15~8.17'], ['문서 관리 절차', '절차', '7.5']].map(([name, kind, ctrls], i) => ({ name, kind, ctrls, no: p.fmt.prefix + '-P-' + String(i + 1).padStart(2, '0'), ver: '1.0', cycle: '연 1회' }))
};
const CALC = {
  score: r => (+r.imp && +r.lik) ? String(r.imp * r.lik) : '',
  level: (r, p) => lvl(p, r.imp * r.lik),
  rscore: (r, p) => (+r.rimp && +r.rlik) ? r.rimp * r.rlik + ' (' + lvl(p, r.rimp * r.rlik) + ')' : ''
};
const BULK = {
  fillSoa: (p, rows) => { rows.forEach(r => { if (!r.app) r.app = '적용'; if (!r.why) r.why = r.app === '적용' ? '위험 평가 결과와 사업 요구사항에 따라 적용' : ''; }); },
  syncEvid: (p, rows) => { const have = new Map(rows.map(r => [r.id, r])); const next = SEEDS.evidence(p).map(r => have.get(r.id) || r); rows.length = 0; rows.push(...next); }
};

/* ----- 검증 ----- */
const empty = v => v === undefined || v === null || String(v).trim() === '';
const CHECKS = {
  gov: (p, d, out) => { const rs = d.roles || []; const f = k => rs.find(r => String(r.role).includes(k)); const [au, co] = [f('내부심사원'), rs[3]]; if (au && co && au.person && au.person === co.person) out.push({ lv: 'warn', msg: '내부심사원과 ' + co.role + '가 같은 사람입니다. 심사 독립성을 확보할 방법을 정하세요.' }); },
  bands: (p, d, out) => { const a = d.accept || {}; if (!(+a.b1 < +a.b2 && +a.b2 < +a.b3 && +a.b3 < 25)) out.push({ lv: 'err', msg: '등급 상한 점수는 낮음 < 보통 < 높음 < 25 순서여야 합니다.' }); },
  risk: (p, d, out) => { const r = (d.risks || []).filter(x => x.threat), t = (d.treat || []).filter(x => x.risk); if (t.length < r.length) out.push({ lv: 'err', msg: '처리 결정이 없는 위험이 ' + (r.length - t.length) + '건 있습니다.' }); const acc = ((p.data.meth && p.data.meth.accept) || {}).acc || '낮음'; const ok = acc === '보통' ? ['낮음', '보통'] : ['낮음']; const n = t.filter(x => +x.rimp && +x.rlik && !ok.includes(lvl(p, x.rimp * x.rlik)) && empty(x.accby)).length; if (n) out.push({ lv: 'err', msg: '수용 기준을 넘는 잔여 위험 ' + n + '건에 수용 승인자가 없습니다.' }); },
  soa: (p, d, out) => { const rows = d.soa || []; const n = rows.filter(r => r.app === '적용' && empty(r.owner)).length; if (n) out.push({ lv: 'err', msg: '적용 통제 ' + n + '개에 통제 책임자가 없습니다.' }); const used = new Set(((p.data.risk && p.data.risk.treat) || []).flatMap(r => String(r.ctrls || '').split(/[,\s]+/))); const x = rows.filter(r => r.app === '제외' && used.has(r.id)).map(r => r.id); if (x.length) out.push({ lv: 'err', msg: '위험 처리에 쓰인 통제가 제외로 표시되어 있습니다: ' + x.join(', ') }); },
  pol: (p, d, out) => { if (!(d.docs || []).some(r => r.kind === '정책' && String(r.name).includes('정보보호 정책'))) out.push({ lv: 'err', msg: '문서 세트에 정보보호 정책이 있어야 합니다.' }); },
  audit: (p, d, out) => { const nc = (d.afind || []).filter(r => r.type === '부적합').length, cap = (d.acap || []).filter(r => r.find).length; if (cap < nc) out.push({ lv: 'err', msg: '부적합 ' + nc + '건 중 시정조치가 등록되지 않은 건이 있습니다.' }); if ((d.aplan || {}).indep === '확인 필요') out.push({ lv: 'warn', msg: '심사원 독립성이 확인 필요 상태입니다.' }); },
  dd: (p, d, out) => { const a = d.app || {}; if (a.apply === '적용 제외' && empty(a.why)) out.push({ lv: 'err', msg: '설계·개발을 적용 제외하려면 사유가 필요합니다.' }); if (a.apply === '적용' && empty((d.ddplan || {}).stages)) out.push({ lv: 'err', msg: '설계·개발 단계와 검토·검증 방법을 입력하세요.' }); },
  ready: (p, d, out) => { const fw = fwOf(p); const n = fw.stages.slice(0, -1).filter(s => !p.appr[s.id] || p.appr[s.id].open).length; if (n) out.push({ lv: 'err', msg: '승인되지 않은 선행 스테이지가 ' + n + '개 있습니다.' }); }
};
function issues(p, st) {
  const out = [], d = p.data[st.id] || {};
  for (const step of st.steps) {
    if (step.t === 'form') { const v = stepVal(p, st, step); const miss = step.fields.filter(f => f.req && empty(v[f.k])).map(f => f.l); if (miss.length) out.push({ lv: 'err', step: step.id, msg: step.n + ': 필수 항목 ' + miss.length + '개가 비어 있습니다 (' + miss.slice(0, 3).join(', ') + (miss.length > 3 ? ' 외' : '') + ').' }); }
    if (step.t === 'table') { const rows = stepVal(p, st, step); const real = rows.filter(r => step.cols.some(c => c.ty !== 'ro' && c.ty !== 'calc' && !empty(r[c.k]))); if (!step.fixed && real.length < (step.min || 0)) out.push({ lv: 'err', step: step.id, msg: step.n + ': ' + step.min + '건 이상 입력해야 합니다.' }); const base = step.fixed ? rows : real; const bad = base.filter(r => step.cols.some(c => c.req && empty(r[c.k]))).length; if (bad) out.push({ lv: 'err', step: step.id, msg: step.n + ': 필수 열이 비어 있는 행이 ' + bad + '개 있습니다.' }); }
  }
  for (const step of st.steps) if (step.t === 'docedit') { const rows = docRows(p, st, step), v = stepVal(p, st, step); const n = rows.filter(r => empty(v[r._id])).length; if (n) out.push({ lv: 'err', step: step.id, msg: step.n + ': 본문이 없는 문서가 ' + n + '건 있습니다.' }); }
  if (st.check) CHECKS[st.check](p, d, out);
  if (p.appr[st.id] && p.appr[st.id].stale) out.push({ lv: 'warn', msg: '선행 스테이지가 개정되었습니다. 영향을 확인하세요.' });
  return out;
}
function progress(p, st) { const steps = st.steps.filter(s => s.t !== 'info' && s.t !== 'review'); const bad = new Set(issues(p, st).filter(i => i.lv === 'err' && i.step).map(i => i.step)); return steps.length ? Math.round(100 * (steps.length - bad.size) / steps.length) : 100; }

/* ----- 산출물 계산 문단 ----- */
const DCALC = {
  auditSum: (p, sid) => { const c = getD(p, sid, 'acheck', 1) || [], f = getD(p, sid, 'afind', 1) || []; const n = k => c.filter(r => r.res === k).length; return ['점검 항목 ' + c.length + '개: 적합 ' + n('적합') + ', 부적합 ' + n('부적합') + ', 관찰 ' + n('관찰') + ', 해당 없음 ' + n('해당 없음') + '.', '발견 사항 ' + f.filter(r => r.type).length + '건이 등록되었다.']; },
  readyScore: (p, sid) => { const r = readiness(p); return ['자동 점검: 스테이지 승인 ' + r.appr + '/' + r.total + ' (' + r.auto + '%).', '자가 평가: 조항별 완료 수준 평균 ' + r.self + '/10.', '두 점수는 따로 관리하며 합산 비율은 정하지 않았다.']; },
  riskSum: (p) => { const rs = (getD(p, 'risk', 'risks', 1) || []).filter(r => r.threat); const by = {}; rs.forEach(r => { const l = lvl(p, r.imp * r.lik) || '미평가'; by[l] = (by[l] || 0) + 1; }); return ['식별된 위험 ' + rs.length + '건. ' + Object.entries(by).map(([k, v]) => k + ' ' + v + '건').join(', ') + '.']; },
  evidRate: (p) => { const e = getD(p, 'evid', 'evid', 1) || []; const ok = e.filter(r => r.kind && r.kind !== '미확보').length; return ['적용 통제 ' + e.length + '개 중 증적 확보 ' + ok + '개 (' + (e.length ? Math.round(100 * ok / e.length) : 0) + '%).']; },
  master: (p) => allDocs(p).map(x => x.no + '  ' + x.doc.n + '  [' + x.status + ']')
};
function readiness(p) { const fw = fwOf(p), total = fw.stages.length; const appr = fw.stages.filter(s => p.appr[s.id] && !p.appr[s.id].open).length; const rows = ((p.data.ready || {}).rchk || []).filter(r => !empty(r.lvl)); const self = rows.length ? (rows.reduce((a, r) => a + Math.max(0, Math.min(10, +r.lvl || 0)), 0) / rows.length).toFixed(1) : '0.0'; return { total, appr, auto: Math.round(100 * appr / total), self }; }
function allDocs(p) { const fw = fwOf(p), out = []; fw.stages.forEach((st, si) => { st.docs.forEach((doc, di) => { const a = p.appr[st.id]; out.push({ st, doc, si, di, no: p.fmt.prefix + '-' + String(si + 1).padStart(2, '0') + '-' + String(di + 1).padStart(2, '0'), status: a && !a.open ? '승인 v' + a.rev + '.0' : a ? '개정 중' : '초안', final: !!(a && !a.open) }); }); dynDocs(p, st, si, out); }); return out; }

/* ----- 문서(.docx) 생성: 템플릿 결합 ----- */
function buildDoc(X, p, ref) {
  const { Document, Paragraph, TextRun, Table, TableRow, TableCell, HeadingLevel, WidthType, Header, Footer, PageNumber, PageOrientation, ShadingType } = X;
  const fw = fwOf(p), st = ref.st, a = p.appr[st.id], fin = ref.final, fmt = p.fmt, col = (fmt.color || '#6b2d5c').replace('#', '').toUpperCase(), org = orgName(p);
  const fill = s => String(s == null ? '' : s).replace(/\{org\}/g, org || '조직');
  const run = (t, o = {}) => new TextRun({ text: String(t == null ? '' : t), ...o });
  const para = (t, o = {}, r = {}) => new Paragraph({ spacing: { after: 120 }, ...o, children: [run(fill(t), r)] });
  const cell = (t, head) => new TableCell({ shading: head ? { type: ShadingType.CLEAR, fill: col, color: 'auto' } : undefined, margins: { top: 60, bottom: 60, left: 90, right: 90 }, children: String(t == null ? '' : t).split('\n').map(line => new Paragraph({ children: [run(line, head ? { bold: true, color: 'FFFFFF' } : {})] })) });
  const table = rows => new Table({ width: { size: 100, type: WidthType.PERCENTAGE }, rows: rows.map((r, i) => new TableRow({ tableHeader: i === 0, children: r.map(c => cell(c, i === 0)) })) });
  const gap = () => new Paragraph({ children: [] });
  const kids = []; let wide = false;
  kids.push(new Paragraph({ heading: HeadingLevel.TITLE, children: [run(ref.doc.n)] }));
  kids.push(para(org + '  |  ' + fw.name + ' ' + fw.tm.sys + (fin ? '' : '  |  초안')));
  const rw = ref.doc.row, r0 = rw && !rw._static ? rw : null;
  kids.push(table(r0 ? [['항목', '내용'], ['문서 번호', ref.no], ['문서 버전', r0.ver || ''], ['유형', r0.kind || ''], ['상태', fin ? '승인' : (a ? '개정 중' : '작성 중')], ['문서 승인자', r0.appr || ''], ['스테이지 승인', fin ? 'v' + a.rev + '.0 · ' + dstr(a.at) + ' · ' + a.by : '-'], ['검토 주기', r0.cycle || ''], ['관련 통제', r0.ctrls || '']] : [['항목', '내용'], ['문서 번호', ref.no], ['버전', fin ? a.rev + '.0' : '초안'], ['상태', fin ? '승인' : (a ? '개정 중' : '작성 중')], ['승인자', fin ? a.by : '-'], ['승인 일시', fin ? dstr(a.at) : '-'], ['관련 조항', st.cl]]));
  kids.push(gap(), new Paragraph({ heading: HeadingLevel.HEADING_1, children: [run('문서 이력')] }));
  const hist = (a && a.hist) || [];
  kids.push(table([['버전', '일자', '내용', '승인자'], ...(hist.length ? hist.map(h => [h.rev + '.0', dstr(h.at), h.rev === 1 ? '최초 승인' : '개정 승인', h.by]) : [['초안', dstr(now()), '작성 중', '-']])]));
  if (ref.doc.dyn) { kids.push(gap()); String((getD(p, st.id, ref.doc.dyn, fin) || {})[rw._id] || '').split('\n').forEach(line => { const s = line.trim(); if (!s) return; if (s.startsWith('## ')) kids.push(new Paragraph({ heading: HeadingLevel.HEADING_1, children: [run(s.slice(3))] })); else if (s.startsWith('- ')) kids.push(new Paragraph({ bullet: { level: 0 }, children: [run(fill(s.slice(2)))] })); else kids.push(para(s)); }); }
  for (const sec of (ref.doc.secs || [])) {
    kids.push(gap());
    if (typeof sec === 'string') {
      const [sid, stepId] = sec.includes('.') ? sec.split('.') : [st.id, sec]; const sst = stg(p, sid), step = sst && sst.steps.find(s => s.id === stepId); if (!step) continue;
      const v = getD(p, sid, stepId, fin || sid !== st.id);
      kids.push(new Paragraph({ heading: HeadingLevel.HEADING_1, children: [run(step.n)] }));
      if (step.t === 'form') kids.push(table([['항목', '내용'], ...step.fields.map(f => [f.l, (v || {})[f.k] || ''])]));
      else if (step.t === 'table') { const rows = (v || []).filter(r => step.fixed || step.cols.some(c => !empty(r[c.k]))); if (step.cols.length > 5) wide = true; kids.push(table([step.cols.map(c => c.l), ...(rows.length ? rows.map(r => step.cols.map(c => c.ty === 'calc' ? CALC[c.opts[0]](r, p) : (r[c.k] == null ? '' : r[c.k]))) : [step.cols.map(() => '')])])); }
    } else {
      kids.push(new Paragraph({ heading: HeadingLevel.HEADING_1, children: [run(sec.h)] }));
      (sec.calc ? DCALC[sec.calc](p, st.id) : sec.p).forEach(t => kids.push(para(t)));
    }
  }
  return new Document({
    creator: org, title: ref.doc.n,
    styles: { default: { document: { run: { font: fmt.font || '맑은 고딕', size: 20 } } } },
    sections: [{
      properties: wide ? { page: { size: { orientation: PageOrientation.LANDSCAPE } } } : {},
      headers: { default: new Header({ children: [new Paragraph({ children: [run(org + (fmt.header ? '  |  ' + fmt.header : '') + (fin ? '' : '  |  초안'), { size: 16, color: '666666' })] })] }) },
      footers: { default: new Footer({ children: [new Paragraph({ children: [run((fmt.footer || ref.no) + '   ', { size: 16, color: '666666' }), new TextRun({ children: [PageNumber.CURRENT], size: 16, color: '666666' })] })] }) },
      children: kids
    }]
  });
}
const safeName = s => String(s).replace(/[^\p{L}\p{N} ._-]/gu, ' ').replace(/\s+/g, ' ').trim();
async function saveFile(name, data) {
  name = safeName(name);
  if (DL) { try { await DL.save({ filename: name, data }); toast('저장했습니다: ' + name); return; } catch (e) { toast(e && e.code === 'declined' ? '저장을 취소했습니다.' : '이 화면에서는 파일을 저장할 수 없습니다. 브라우저에서 열어 다시 시도하세요.'); return; } }
  try { const blob = data instanceof Blob ? data : new Blob([data]); const u = URL.createObjectURL(blob); const a = el('a', { href: u, download: name }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 2000); toast('내려받기를 시작했습니다: ' + name); } catch (e) { toast('파일을 저장하지 못했습니다.'); }
}
async function downloadDoc(p, ref) {
  if (typeof docx === 'undefined') { toast('문서 생성 라이브러리를 불러오지 못했습니다. 도구 파일이 손상되었을 수 있으니 다시 받아 여세요.'); return; }
  try { const blob = await docx.Packer.toBlob(buildDoc(docx, p, ref)); await saveFile(ref.no + ' ' + ref.doc.n + (ref.final ? '' : ' 초안') + '.docx', blob); log(ref.doc.n + ' 문서를 내려받았습니다.'); } catch (e) { toast('문서를 만들지 못했습니다: ' + (e && e.message || e)); }
}

/* ----- 문서 세트의 개별 문서(본문 편집 대상) ----- */
function docRows(p, st, step) { if (step.docs) return step.docs.map(d => ({ _id: d.id, name: d.n, kind: d.kind, src: d.src, _static: 1 })); const rows = stepVal(p, st, st.steps.find(s => s.id === step.src)).filter(r => !empty(r.name)); rows.forEach(r => { if (!r._id) r._id = uid(); }); return rows; }
function dynDocs(p, st, si, out) { const a = p.appr[st.id], fin = !!(a && !a.open); st.steps.filter(x => x.t === 'docedit').forEach(step => { const live = docRows(p, st, step); const rows = fin && !step.docs ? (getD(p, st.id, step.src, 1) || []).filter(r => !empty(r.name)) : live; rows.forEach((r, k) => out.push({ st, si, di: 100 + k, doc: { n: r.name, dyn: step.id, row: r }, no: r.no || (p.fmt.prefix + '-' + String(si + 1).padStart(2, '0') + '-D' + (k + 1)), status: fin ? '승인 v' + a.rev + '.0' : a ? '개정 중' : '초안', final: fin })); }); }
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
/* 전용 본문 템플릿: 문서명으로 찾는다 */
const TPL = {
  '표준 서비스 수준 합의서': (p, st) => {
    const org = orgName(p) || '조직', roles = (p.data.gov || {}).roles || [], sla = (stepVal(p, st, st.steps.find(s => s.id === 'sla')) || []).filter(x => !empty(x.svc)), brm = (stepVal(p, st, st.steps.find(s => s.id === 'brm')) || []).filter(x => !empty(x.cust)), cat = (getD(p, 'port', 'svcreq', 1) || []).filter(x => !empty(x.svc));
    const who = i => roles[i] && (roles[i].title || roles[i].person) ? (roles[i].title || roles[i].person) : '[담당자]';
    const first = (rows, k) => (rows.find(x => !empty(x[k])) || {})[k];
    const svc = cat.length ? cat.map(x => '- ' + x.svc + (x.desc ? ': ' + String(x.desc).replace(/\n/g, ' ') : '') + (x.hours ? ' / 제공 시간: ' + x.hours : '') + (x.crit ? ' / 중요도: ' + x.crit : '')) : sla.map(x => '- ' + x.svc);
    return ['## 문서의 성격', '이 문서는 ' + org + '이(가) 고객과 맺는 서비스 수준 합의의 표준이다. 고객별 합의서는 이 문서를 바탕으로 대괄호 항목을 채워 작성하고, 표준과 다르게 정한 조건은 해당 합의서에 따로 적는다.',
      '## 합의 당사자와 기간', '- 서비스 제공자: ' + org, '- 고객: [고객명]', '- 유효 기간: [시작일] ~ [종료일]', '- 검토 주기: ' + (first(sla, 'review') || first(brm, 'review') || '[검토 주기]'), '- 고객 관계 책임자: ' + (first(brm, 'owner') || '[관계 책임자]'),
      '## 서비스 범위', ...(svc.length ? svc : ['- [합의 대상 서비스]']), '서비스 범위에 없는 요청은 서비스 요청 절차 또는 변경 관리 절차로 처리한다.',
      '## 서비스 시간과 지원 창구', '- 서비스 제공 시간: ' + (first(cat, 'hours') || '[제공 시간]'), '- 지원 창구: [서비스 데스크 연락처와 접수 방법]', '- 정기 점검 시간: [정기 점검 일정과 사전 통지 기한]',
      '## 서비스 수준 목표', ...(sla.length ? sla.map(x => '- ' + x.svc + (x.cust ? ' (' + x.cust + ')' : '') + ': ' + String(x.target || '[목표]').replace(/\n/g, ' ') + ' / 측정: ' + (x.measure || '[측정 방법]')) : ['- [서비스]: [목표] / 측정: [측정 방법]']), '목표는 측정 가능한 값으로 정하고, 측정 구간과 제외 시간(정기 점검, 고객 귀책 등)을 함께 적는다.',
      '## 인시던트와 서비스 요청 처리', '- 우선순위 1(서비스 중단): 응답 [시간], 해결 목표 [시간]', '- 우선순위 2(주요 기능 저하): 응답 [시간], 해결 목표 [시간]', '- 우선순위 3(일부 영향): 응답 [시간], 해결 목표 [시간]', '- 서비스 요청: 유형별 처리 기한 [기한]', '우선순위 기준과 중대 인시던트 절차는 인시던트 관리 절차서를 따른다.',
      '## 가용성과 연속성', '- 가용성 목표: [목표 값과 측정 기간]', '- 복구 목표: [목표 복구 시간], [목표 복구 시점]', '세부 사항은 서비스 가용성 관리 절차서와 서비스 연속성 계획서를 따른다.',
      '## 측정과 보고', '- 보고 방식: ' + (first(sla, 'report') || '[보고서 종류와 전달 방법]'), '- 보고 주기: [주기]', '- 서비스 검토 회의: ' + (first(brm, 'review') || '[주기]') + ' 주기로 열고 목표 달성 현황, 추세, 개선 사항을 다룬다.',
      '## 당사자의 책임', '- 서비스 제공자: 합의한 서비스 수준의 제공, 측정과 보고, 변경과 장애의 사전·사후 통지', '- 고객: 정해진 창구를 통한 접수, 필요한 정보와 접근의 제공, 수요 변화의 사전 공유',
      '## 변경 관리', '서비스 범위나 목표의 변경은 변경 관리 절차로 요청하고, 양측이 합의한 뒤 이 합의서를 개정한다.',
      '## 미달 시 조치와 에스컬레이션', '- 목표 미달 시 원인을 분석하고 개선 계획을 서비스 검토 회의에 보고한다.', '- 에스컬레이션 1차: ' + (first(brm, 'owner') || '[관계 책임자]'), '- 에스컬레이션 2차: ' + who(0), '- 불만 처리: ' + (first(brm, 'complaint') || '[불만 접수와 처리 방법]'),
      '## 예외', '- 고객 귀책 사유, 합의된 정기 점검, 불가항력으로 인한 중단은 서비스 수준 계산에서 제외한다.', '- 제외 사유와 시간은 서비스 보고서에 기록한다.',
      '## 검토와 개정', '정해진 검토 주기와 서비스·요구사항의 중대한 변경 시 검토한다. 개정은 양측 승인 후 효력이 생긴다.',
      '## 승인', '- 서비스 제공자: ' + who(1) + ' [서명] [일자]', '- 고객: [직책·성명] [서명] [일자]'].join('\n');
  }
};
function procTemplate(p, st, r) {
  if (TPL[r.name]) return TPL[r.name](p, st, r);
  const tm = fwOf(p).tm, g = p.data.gov || {}, org = orgName(p) || '조직', roles = g.roles || [], sc = (p.data.base && p.data.base.scope) || {};
  const who = i => roles[i] && (roles[i].title || roles[i].person) ? roles[i].role + '(' + (roles[i].title || roles[i].person) + ')' : (roles[i] ? roles[i].role : '담당자');
  const out = ['## 목적', '이 문서는 ' + org + '의 ' + String(r.name).replace(/ ?(정책서|절차서|계획서|기준서|방침서)$/, '') + '에 관한 기준과 수행 방법을 정한다.',
    '## 적용 범위', tm.sys + ' 적용범위 안의 조직과 서비스·업무에 적용한다.' + (sc.unit ? ' 대상 조직: ' + sc.unit + '.' : '') + (sc.svc ? ' 대상 서비스·업무: ' + String(sc.svc).replace(/\n/g, ', ') + '.' : ''),
    '## 역할과 책임', '- ' + who(0) + ': 이 문서의 유지와 이행 점검', '- ' + who(1) + ': 제정과 개정 승인', '- ' + who(3) + ': 절차의 수행과 기록 관리'];
  let any = false;
  for (const id of r.src || []) {
    const step = st.steps.find(s => s.id === id); if (!step) continue; const v = stepVal(p, st, step);
    if (step.t === 'form') step.fields.forEach(f => { if (empty(v[f.k])) return; any = true; out.push('## ' + f.l, ...String(v[f.k]).split('\n').filter(x => x.trim())); });
    if (step.t === 'table') { const rows = v.filter(x => step.cols.some(c => c.ty !== 'ro' && c.ty !== 'calc' && !empty(x[c.k]))); if (!rows.length) continue; any = true; out.push('## ' + step.n, ...rows.slice(0, 30).map(x => '- ' + step.cols.filter(c => c.ty !== 'calc' && !empty(x[c.k])).slice(0, 5).map(c => c.l + ': ' + String(x[c.k]).replace(/\n/g, ' ')).join(' / '))); if (rows.length > 30) out.push('전체 ' + rows.length + '건은 등록부를 따른다.'); }
  }
  if (!any) out.push('## 세부 기준', '- 이 스테이지의 입력 단계를 채운 뒤 초안을 다시 만들면 내용이 들어갑니다.');
  out.push('## 기록', '이 문서의 이행 기록은 문서 관리대장에 등록한 기록으로 남긴다.', '## 검토와 개정', '연 1회 이상 검토하고 경영검토 결과, 내부심사 결과, 중대한 변경을 반영해 개정한다.');
  return out.join('\n');
}
const mkBody = (p, st, r) => r._static ? procTemplate(p, st, r) : polTemplate(p, r);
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
  if (typeof ExcelJS === 'undefined') { toast('표 파일 생성 라이브러리를 불러오지 못했습니다. 도구 파일이 손상되었을 수 있으니 다시 받아 여세요.'); return; }
  try { const buf = await buildXlsx(ExcelJS, p, ref); await saveFile(ref.no + ' ' + ref.doc.n + (ref.final ? '' : ' 초안') + '.xlsx', new Blob([buf])); log(ref.doc.n + ' 등록부(.xlsx)를 내려받았습니다.'); } catch (e) { toast('표 파일을 만들지 못했습니다: ' + (e && e.message || e)); }
}
function vDocEdit(p, st, step, ro) {
  const rows = docRows(p, st, step), val = stepVal(p, st, step);
  if (!rows.length) return el('section', { class: 'card' }, el('h2', {}, step.n), el('p', { class: 'note' }, '문서 세트 단계에서 문서를 먼저 등록하세요.'));
  const k = Math.min(ST.cur.doc || 0, rows.length - 1), r = rows[k];
  const mk = x => { val[x._id] = mkBody(p, st, x); };
  return el('section', { class: 'card' }, el('h2', {}, step.n), el('p', { class: 'muted' }, '문서마다 본문을 편집합니다. 템플릿 초안은 이 스테이지의 입력값과 1단계 역할을 채워 만든 시작점이므로 조직에 맞게 고쳐야 합니다. 입력값을 바꾼 뒤에는 초안을 다시 만들어야 반영됩니다. 줄 머리의 "## "는 제목, "- "는 글머리표로 문서에 들어갑니다.'),
    el('div', { class: 'de' }, el('div', { class: 'de-list' }, rows.map((x, i) => el('button', { class: 'nav' + (i === k ? ' on' : ''), onclick: () => { ST.cur.doc = i; save(); render(); } }, el('span', { class: 'nav-t' }, x.name), empty(val[x._id]) ? pill('본문 없음', 'warn') : pill(x.kind || '문서', 'soft')))),
      el('div', { class: 'stack grow' }, el('div', { class: 'row' }, el('strong', {}, r.name), el('span', { class: 'muted' }, r._static ? r.kind : (r.no || '') + ' · v' + (r.ver || '')), el('span', { class: 'grow' }),
        !ro ? el('button', { class: 'btn sm', onclick: () => { if (empty(val[r._id])) { mk(r); save(); render(); } else modal('초안 다시 만들기', el('p', {}, '현재 본문을 템플릿 초안으로 덮어씁니다. 고친 내용은 사라집니다.'), [{ label: '덮어쓰기', fn: () => { mk(r); save(); render(); } }]); } }, '템플릿으로 초안 만들기') : null,
        !ro ? el('button', { class: 'btn sm', onclick: () => { let n = 0; rows.forEach(x => { if (empty(val[x._id])) { mk(x); n++; } }); save(); render(); toast('본문이 없던 문서 ' + n + '건에 초안을 만들었습니다.'); } }, '빈 문서 모두 초안 만들기') : null,
        el('button', { class: 'btn sm', onclick: () => downloadDoc(p, allDocs(p).find(d => d.doc.dyn && d.doc.row._id === r._id)) }, '.docx')),
        el('textarea', { id: 'body-ta', class: 'body', rows: 22, disabled: ro, 'aria-label': r.name + ' 본문', value: val[r._id] || '', oninput: e => { val[r._id] = e.target.value; save(); } }))));
}

/* ----- 화면 공통 ----- */
let toastT = null;
function toast(msg) { const t = document.getElementById('toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 4200); }
function modal(title, body, actions) { const bg = el('div', { class: 'modal-bg', onclick: e => { if (e.target === bg) bg.remove(); } }, el('div', { class: 'modal', role: 'dialog', 'aria-label': title }, el('h2', {}, title), body, el('div', { class: 'row end' }, el('button', { class: 'btn ghost', onclick: () => bg.remove() }, '닫기'), ...actions.map(a => el('button', { class: 'btn pri', onclick: () => { if (a.fn() !== false) bg.remove(); } }, a.label))))); document.body.append(bg); const f = bg.querySelector('input,select,textarea'); if (f) f.focus(); }
function go(cur) { ST.cur = { ...ST.cur, ...cur }; save(); render(); window.scrollTo(0, 0); const m = document.getElementById('main'); if (m) m.scrollTop = 0; }
const pill = (t, k = '') => el('span', { class: 'pill ' + k }, t);

function input(f, val, ro, onchg, id) {
  const set = e => onchg(e.target.value);
  if (f.ty === 'area') return el('textarea', { id, rows: 2, disabled: ro, oninput: set, value: val || '', 'aria-label': f.l });
  if (f.ty === 'sel') { const s = el('select', { id, disabled: ro, onchange: set, 'aria-label': f.l }, el('option', { value: '' }, '선택'), f.opts.map(o => el('option', { value: o }, o))); s.value = val || ''; return s; }
  return el('input', { id, type: f.ty === 'date' ? 'date' : f.ty === 'num' ? 'number' : 'text', disabled: ro, oninput: set, value: val == null ? '' : val, 'aria-label': f.l });
}
function tableEd(p, step, rows, ro, after) {
  const body = el('tbody');
  const draw = () => {
    body.replaceChildren(...rows.map((r, ri) => {
      const calcs = [];
      const tr = el('tr', {}, step.cols.map(c => {
        if (c.ty === 'ro') return el('td', { class: 'ro' }, r[c.k] == null ? '' : r[c.k]);
        if (c.ty === 'calc') { const td = el('td', { class: 'ro calc' }, CALC[c.opts[0]](r, p)); calcs.push([td, c]); return td; }
        if (r._lock && c === step.cols[0]) return el('td', { class: 'ro' }, r[c.k], ' ', pill('필수', 'soft'));
        return el('td', {}, input(c, r[c.k], ro, v => { r[c.k] = v; calcs.forEach(([td, cc]) => td.textContent = CALC[cc.opts[0]](r, p)); save(); after && after(); }, step.id + '-' + ri + '-' + c.k));
      }), !ro && !step.fixed ? el('td', { class: 'act' }, r._lock ? '' : el('button', { class: 'btn ghost sm', title: '행 삭제', onclick: () => { rows.splice(ri, 1); save(); draw(); after && after(); } }, '삭제')) : null);
      return tr;
    }));
  };
  draw();
  return el('div', {}, el('div', { class: 'tw' }, el('table', { class: 'grid' }, el('thead', {}, el('tr', {}, step.cols.map(c => el('th', {}, c.l, c.req ? el('span', { class: 'req' }, ' *') : null)), !ro && !step.fixed ? el('th', {}, '') : null)), body)),
    el('div', { class: 'row' }, !ro && !step.fixed ? el('button', { class: 'btn', onclick: () => { rows.push({}); save(); draw(); } }, '행 추가') : null,
      !ro && step.bulk ? el('button', { class: 'btn', onclick: () => { BULK[step.bulk.fn](p, rows); save(); draw(); after && after(); toast('반영했습니다.'); } }, step.bulk.label) : null,
      el('span', { class: 'muted' }, rows.length + '행')));
}
function matrix(p, rows) {
  const cnt = {}; rows.forEach(r => { if (+r.imp && +r.lik) cnt[r.imp + '-' + r.lik] = (cnt[r.imp + '-' + r.lik] || 0) + 1; });
  const g = el('div', { class: 'mx', role: 'img', 'aria-label': '5×5 위험 매트릭스' });
  for (let i = 5; i >= 1; i--) { g.append(el('div', { class: 'mx-l' }, '영향 ' + i)); for (let l = 1; l <= 5; l++) { const n = cnt[i + '-' + l] || 0, lv = lvl(p, i * l); g.append(el('div', { class: 'mx-c lv-' + ['낮음', '보통', '높음', '심각'].indexOf(lv) + (n ? ' has' : '') }, el('b', {}, n ? n + '건' : ''), el('small', {}, i * l))); } }
  g.append(el('div', {})); for (let l = 1; l <= 5; l++) g.append(el('div', { class: 'mx-l' }, '가능성 ' + l));
  return g;
}

/* ----- 홈·워크스페이스 ----- */
function vHome() {
  const cards = ST.projects.map(p => { const fw = fwOf(p), r = readiness(p); const next = fw.stages.findIndex(s => !p.appr[s.id] || p.appr[s.id].open);
    return el('article', { class: 'card pcard' }, el('div', { class: 'row' }, pill(fw.name, 'acc'), pill(fw.tm.sys, 'soft')), el('h3', {}, p.name), el('p', { class: 'muted' }, orgName(p) + ' · ' + dstr(p.created).slice(0, 10)),
      el('div', { class: 'bar' }, el('i', { style: 'width:' + r.auto + '%' })), el('p', { class: 'muted' }, '스테이지 ' + r.appr + '/' + r.total + ' 승인'),
      el('div', { class: 'row' }, el('button', { class: 'btn pri', onclick: () => go({ view: 'proj', pid: p.id, stage: next < 0 ? 'dash' : next, step: 0 }) }, next < 0 ? '대시보드 보기' : (next + 1) + '단계 이어서 진행'), el('button', { class: 'btn ghost', onclick: () => go({ view: 'proj', pid: p.id, stage: 'dash' }) }, '대시보드'))); });
  return el('div', { class: 'page' }, el('header', { class: 'hero' }, el('p', { class: 'eyebrow' }, ST.ws.name), el('h1', {}, '경영시스템 문서 생성 도구'), el('p', {}, '표준 요구사항을 10개 스테이지로 나누어 입력하고, 승인하면 산출물 문서가 만들어집니다. 진행 중인 프로젝트 ' + ST.projects.length + '개.')),
    el('div', { class: 'row' }, el('button', { class: 'btn pri', onclick: newProjDlg }, '새 프로젝트'), el('button', { class: 'btn', onclick: () => go({ view: 'ws', tab: 'members' }) }, '워크스페이스 관리')),
    el('section', { class: 'cards' }, cards.length ? cards : el('p', { class: 'muted' }, '프로젝트가 없습니다. 새 프로젝트를 만드세요.')),
    el('section', { class: 'card' }, el('h3', {}, '지원 표준'), el('div', { class: 'tw' }, el('table', { class: 'grid plain' }, el('thead', {}, el('tr', {}, ['표준', '판', '스테이지', '참고'].map(h => el('th', {}, h)))), el('tbody', {}, Object.values(FW).map(f => el('tr', {}, el('td', {}, f.name), el('td', {}, f.ed), el('td', {}, f.stages.map((s, i) => (i + 1) + ' ' + s.n).join(' · ')), el('td', {}, f.note || '-'))))))));
}
function newProjDlg() {
  const v = { name: '', org: '', fw: 'iso27001' };
  modal('새 프로젝트', el('div', { class: 'form' }, el('label', { for: 'np-name' }, '프로젝트명'), el('input', { id: 'np-name', oninput: e => v.name = e.target.value }), el('label', { for: 'np-org' }, '대상 조직명'), el('input', { id: 'np-org', oninput: e => v.org = e.target.value }), el('label', { for: 'np-fw' }, '표준'), el('select', { id: 'np-fw', onchange: e => v.fw = e.target.value }, Object.values(FW).map(f => el('option', { value: f.id }, f.name + ' (' + f.ed + ')')))),
    [{ label: '만들기', fn: () => { if (!v.name.trim() || !v.org.trim()) { toast('프로젝트명과 조직명을 입력하세요.'); return false; } const p = newProject(v.name.trim(), v.org.trim(), v.fw); p.data.gov = { org: { name: p.org, ceo: '대표이사' } }; ST.projects.push(p); log('프로젝트를 만들었습니다: ' + p.name + ' (' + FW[v.fw].name + ')'); go({ view: 'proj', pid: p.id, stage: 0, step: 0 }); } }]);
}
function vWs() {
  const tab = ST.cur.tab || 'members', w = ST.ws;
  const tabs = [['members', '구성원'], ['auditors', '심사원'], ['logs', '로그'], ['settings', '설정']];
  let body;
  if (tab === 'members') body = el('section', { class: 'card' }, el('h3', {}, '구성원'), el('p', { class: 'muted' }, '이 브라우저에만 저장되는 목록입니다. 첫 번째 구성원 이름이 승인·로그의 작성자로 쓰입니다.'), tableEd(null, T('m', '', ['name|이름*', 'role|역할|sel|소유자,컨설턴트,검토자', 'access|프로젝트 접근|sel|전체 프로젝트,지정 프로젝트']), w.members, false));
  else if (tab === 'auditors') body = el('section', { class: 'card' }, el('h3', {}, '심사원'), el('p', { class: 'muted' }, '내부심사에 배정할 심사원 후보를 관리합니다.'), tableEd(null, T('a', '', ['name|이름*', 'org|소속', 'qual|자격·경력', 'area|심사 가능 영역']), w.auditors, false));
  else if (tab === 'logs') body = el('section', { class: 'card' }, el('h3', {}, '로그'), el('div', { class: 'tw' }, el('table', { class: 'grid plain' }, el('thead', {}, el('tr', {}, ['일시', '작성자', '내용'].map(h => el('th', {}, h)))), el('tbody', {}, w.logs.map(l => el('tr', {}, el('td', { class: 'nw' }, dstr(l.t)), el('td', { class: 'nw' }, l.who), el('td', {}, l.msg)))))));
  else body = el('section', { class: 'card' }, el('h3', {}, '설정'), el('div', { class: 'form' }, el('label', { for: 'ws-name' }, '워크스페이스 이름'), el('input', { id: 'ws-name', value: w.name, oninput: e => { w.name = e.target.value; save(); } })),
    el('h3', {}, '데이터'), el('p', { class: 'muted' }, '모든 데이터는 이 브라우저에만 저장됩니다. 다른 PC로 옮기거나 보관하려면 파일로 내보내세요.'),
    el('div', { class: 'row' }, el('button', { class: 'btn', onclick: exportAll }, '전체 내보내기(.json)'), el('label', { class: 'btn', for: 'imp' }, '가져오기'), el('input', { id: 'imp', type: 'file', accept: '.json,application/json', class: 'hide', onchange: async e => { const f = e.target.files[0]; if (!f) return; try { const o = JSON.parse(await f.text()); if (!o.projects || !o.ws) throw 0; ST = o; ST.cur = { view: 'home' }; log('데이터 파일을 가져왔습니다.'); render(); toast('가져왔습니다.'); } catch (x) { toast('이 도구에서 내보낸 파일이 아닙니다.'); } } }),
      el('button', { class: 'btn ghost', onclick: () => modal('초기화', el('p', {}, '모든 프로젝트와 로그를 지우고 예시 프로젝트 상태로 되돌립니다. 되돌릴 수 없습니다.'), [{ label: '초기화', fn: () => { ST = fresh(); save(); render(); } }]) }, '초기화')));
  return el('div', { class: 'page' }, el('div', { class: 'row' }, el('button', { class: 'btn ghost', onclick: () => go({ view: 'home' }) }, '← 홈'), el('h1', { class: 'h-inline' }, w.name)), el('div', { class: 'tabs', role: 'tablist' }, tabs.map(([k, n]) => el('button', { class: 'tab' + (k === tab ? ' on' : ''), role: 'tab', 'aria-selected': k === tab, onclick: () => go({ tab: k }) }, n))), body);
}

/* ----- 프로젝트 ----- */
function vProj() {
  const p = proj(); if (!p) { ST.cur = { view: 'home' }; return vHome(); }
  const fw = fwOf(p), cur = ST.cur;
  const side = el('nav', { class: 'side', 'aria-label': '스테이지' }, el('button', { class: 'nav' + (cur.stage === 'dash' ? ' on' : ''), onclick: () => go({ stage: 'dash' }) }, el('span', { class: 'num' }, '▦'), '대시보드'),
    fw.stages.map((s, i) => { const a = p.appr[s.id], open = unlocked(p, i); return el('button', { class: 'nav' + (cur.stage === i ? ' on' : '') + (open ? '' : ' lock'), disabled: !open, title: open ? s.n : '앞 스테이지를 승인하면 열립니다', onclick: () => go({ stage: i, step: 0 }) }, el('span', { class: 'num' + (a && !a.open ? ' done' : '') }, a && !a.open ? '✓' : open ? i + 1 : '–'), el('span', { class: 'nav-t' }, s.n), a && a.stale ? pill('영향 확인', 'warn') : null); }));
  const top = el('div', { class: 'ptop' }, el('button', { class: 'btn ghost sm', onclick: () => go({ view: 'home' }) }, '← 프로젝트 목록'), el('strong', {}, p.name), pill(fw.name + ' ' + fw.ed, 'acc'), el('span', { class: 'grow' }), el('button', { class: 'btn sm', onclick: () => fmtDlg(p) }, '문서 서식'), cur.stage === 'dash' ? pill('전체 현황') : pill((cur.stage + 1) + ' / ' + fw.stages.length + ' 단계'));
  return el('div', { class: 'proj' }, top, el('div', { class: 'pbody' }, side, el('main', { id: 'main', class: 'main' }, cur.stage === 'dash' ? vDash(p) : vStage(p, cur.stage))));
}
function fmtDlg(p) {
  const f = p.fmt, row = (k, l, node) => [el('label', { for: 'fm-' + k }, l), node];
  const inp = (k, ty = 'text') => el('input', { id: 'fm-' + k, type: ty, value: f[k] || '', oninput: e => { f[k] = e.target.value; save(); } });
  const font = el('select', { id: 'fm-font', onchange: e => { f.font = e.target.value; save(); } }, ['맑은 고딕', '나눔고딕', '바탕', 'Calibri', 'Arial'].map(o => el('option', { value: o }, o))); font.value = f.font;
  modal('문서 서식', el('div', { class: 'form' }, el('p', { class: 'muted' }, '이 프로젝트의 모든 산출물에 적용됩니다. 조직명은 1단계 조직 기본 정보에서 가져옵니다.'), row('prefix', '문서 번호 접두어', inp('prefix')), row('header', '머리글 문구', inp('header')), row('footer', '바닥글 문구(비우면 문서 번호)', inp('footer')), row('color', '표 머리행 색상', inp('color', 'color')), row('font', '글꼴', font)), []);
}
function vDash(p) {
  const fw = fwOf(p), r = readiness(p), docs = allDocs(p);
  const ci = fw.stages.findIndex(s => !p.appr[s.id] || p.appr[s.id].open), cs = fw.stages[ci];
  const risks = fw.id === 'iso27001' ? ((p.data.risk && p.data.risk.risks) || []).filter(x => x.threat) : null;
  return el('div', { class: 'page' },
    el('div', { class: 'cards two' },
      el('section', { class: 'card' }, cs ? [pill('진행 중', 'acc'), el('h2', {}, (ci + 1) + '단계 ' + cs.n), el('p', {}, cs.goal), el('div', { class: 'bar' }, el('i', { style: 'width:' + progress(p, cs) + '%' })), el('p', { class: 'muted' }, '입력 완료 ' + progress(p, cs) + '% · 관련 조항 ' + cs.cl), el('p', { class: 'muted' }, '산출물: ' + cs.docs.map(d => d.n).join(', ')), el('button', { class: 'btn pri', onclick: () => go({ stage: ci, step: 0 }) }, '이어서 진행')] : [pill('완료', 'ok'), el('h2', {}, '모든 스테이지가 승인되었습니다'), el('p', {}, '아래에서 산출물을 내려받으세요.')]),
      el('section', { class: 'card' }, el('h3', {}, '인증 준비도'), el('div', { class: 'big' }, r.auto + '%'), el('p', { class: 'muted' }, '자동 점검: 스테이지 승인 ' + r.appr + '/' + r.total), el('div', { class: 'big sm' }, r.self + ' / 10'), el('p', { class: 'muted' }, '자가 평가: 10단계 준비도 체크리스트 평균'))),
    el('section', { class: 'card' }, el('h3', {}, '스테이지 현황'), el('div', { class: 'tiles' }, fw.stages.map((s, i) => { const a = p.appr[s.id], open = unlocked(p, i); return el('button', { class: 'tile', disabled: !open, onclick: () => go({ stage: i, step: 0 }) }, el('b', {}, (i + 1) + ' ' + s.n), el('span', { class: 'muted' }, s.docs.length + '종 · 조항 ' + s.cl), a && !a.open ? pill('승인 v' + a.rev + '.0', 'ok') : a ? pill('개정 중', 'warn') : open ? pill('진행 ' + progress(p, s) + '%', 'acc') : pill('잠김')); }))),
    risks ? el('section', { class: 'card' }, el('h3', {}, '위험 매트릭스 (5 × 5)'), el('p', { class: 'muted' }, risks.length ? '식별된 위험 ' + risks.length + '건' : '아직 등록된 위험이 없습니다. 4단계에서 입력합니다.'), matrix(p, risks)) : null,
    el('section', { class: 'card' }, el('h3', {}, '산출물 ' + docs.length + '종'), el('p', { class: 'muted' }, '승인 전에는 초안 표시가 붙은 문서로 내려받습니다. 승인된 스테이지는 승인 시점 데이터로 만듭니다. 표가 들어간 산출물은 .xlsx로도 받을 수 있습니다.'), el('div', { class: 'tw' }, el('table', { class: 'grid plain' }, el('thead', {}, el('tr', {}, ['문서 번호', '문서명', '스테이지', '상태', ''].map(h => el('th', {}, h)))), el('tbody', {}, docs.map(d => el('tr', {}, el('td', { class: 'nw' }, d.no), el('td', {}, d.doc.n), el('td', {}, (d.si + 1) + ' ' + d.st.n), el('td', {}, pill(d.status, d.final ? 'ok' : '')), el('td', { class: 'act' }, unlocked(p, d.si) ? [el('button', { class: 'btn sm', onclick: () => downloadDoc(p, d) }, '.docx'), hasTable(p, d) ? [' ', el('button', { class: 'btn sm', onclick: () => downloadXlsx(p, d) }, '.xlsx')] : null] : ''))))))));
}
function vStage(p, i) {
  const fw = fwOf(p), st = fw.stages[i]; if (!unlocked(p, i)) return vDash(p);
  const si = Math.min(ST.cur.step || 0, st.steps.length - 1), step = st.steps[si], ro = locked(p, st.id), a = p.appr[st.id];
  const bar = el('ol', { class: 'steps' }, st.steps.map((s, k) => el('li', {}, el('button', { class: 'stepb' + (k === si ? ' on' : ''), 'aria-current': k === si ? 'step' : null, onclick: () => go({ step: k }) }, el('span', {}, k + 1), s.n))));
  let body;
  if (step.t === 'info') body = el('section', { class: 'card' }, el('h2', {}, (i + 1) + '단계 ' + st.n), el('p', {}, st.goal), el('ul', {}, step.body.map(b => el('li', {}, b))), el('p', { class: 'muted' }, '관련 조항: ' + st.cl + ' · 산출물: ' + st.docs.map(d => d.n).join(', ')));
  else if (step.t === 'form') { const v = stepVal(p, st, step); body = el('section', { class: 'card' }, el('h2', {}, step.n), el('div', { class: 'form' }, step.fields.map(f => [el('label', { for: 'f-' + f.k }, f.l, f.req ? el('span', { class: 'req' }, ' *') : null), input(f, v[f.k], ro, x => { v[f.k] = x; save(); }, 'f-' + f.k)]))); }
  else if (step.t === 'table') body = el('section', { class: 'card' }, el('h2', {}, step.n), tableEd(p, step, stepVal(p, st, step), ro));
  else if (step.t === 'docedit') body = vDocEdit(p, st, step, ro);
  else body = vReview(p, st, i);
  return el('div', { class: 'page' }, el('header', { class: 'shead' }, el('div', {}, el('p', { class: 'eyebrow' }, (i + 1) + '단계 · 조항 ' + st.cl), el('h1', {}, st.n)), a && !a.open ? pill('승인 v' + a.rev + '.0 · ' + dstr(a.at), 'ok') : a ? pill('개정 중 (현재 v' + a.rev + '.0)', 'warn') : pill('작성 중', 'acc')), bar,
    ro ? el('p', { class: 'note ok' }, '승인된 스테이지입니다. 내용은 잠겨 있습니다. 변경하려면 검토·승인 단계에서 다시 열기(개정)를 누르세요.') : null, body,
    el('div', { class: 'foot' }, el('button', { class: 'btn ghost', disabled: si === 0, onclick: () => go({ step: si - 1 }) }, '← 이전'), el('span', { id: 'save-st', class: 'muted' + (saveErr ? ' bad-t' : '') }, saveErr ? SAVE_MSG.bad : SAVE_MSG.ok), si < st.steps.length - 1 ? el('button', { class: 'btn pri', onclick: () => go({ step: si + 1 }) }, '다음 →') : el('span', {})));
}
function vReview(p, st, i) {
  const fw = fwOf(p), iss = issues(p, st), errs = iss.filter(x => x.lv === 'err'), a = p.appr[st.id], ro = locked(p, st.id), docs = allDocs(p).filter(d => d.st === st);
  let ok = false, by = (p.data.gov && p.data.gov.roles && (p.data.gov.roles[1] || {}).person) || me();
  const btn = el('button', { class: 'btn pri', disabled: true, onclick: () => {
    const rev = ((a && a.rev) || 0) + 1, hist = [...((a && a.hist) || []), { rev, at: now(), by }];
    p.appr[st.id] = { rev, at: now(), by, hist, snap: clone(p.data[st.id] || {}) };
    log((i + 1) + '단계 ' + st.n + ' 승인 v' + rev + '.0 (승인자: ' + by + ')'); toast('승인했습니다. 산출물을 내려받을 수 있습니다.'); render();
  } }, (a ? '개정 ' : '') + '승인하고 산출물 확정');
  const upd = () => { btn.disabled = !(ok && !errs.length && String(by).trim()); };
  const risks = st.id === 'risk' ? (stepVal(p, st, st.steps[1]) || []).filter(x => x.threat) : null;
  return el('div', { class: 'stack' },
    el('section', { class: 'card' }, el('h2', {}, '점검 결과'), iss.length ? el('ul', { class: 'iss' }, iss.map(x => el('li', { class: x.lv }, pill(x.lv === 'err' ? '보완 필요' : '확인', x.lv === 'err' ? 'bad' : 'warn'), ' ', x.msg, x.step ? el('button', { class: 'btn ghost sm', onclick: () => go({ step: st.steps.findIndex(s => s.id === x.step) }) }, '이동') : null))) : el('p', { class: 'note ok' }, '모든 필수 항목이 입력되었습니다.')),
    risks ? el('section', { class: 'card' }, el('h2', {}, '위험 매트릭스'), matrix(p, risks)) : null,
    el('section', { class: 'card' }, el('h2', {}, '산출물 ' + docs.length + '종'), el('ul', { class: 'docs' }, docs.map(d => el('li', {}, el('span', { class: 'nw muted' }, d.no), el('span', { class: 'grow' }, d.doc.n), pill(d.status, d.final ? 'ok' : ''), el('button', { class: 'btn sm', onclick: () => downloadDoc(p, d) }, d.final ? '.docx 내려받기' : '초안 .docx'), hasTable(p, d) ? el('button', { class: 'btn sm', onclick: () => downloadXlsx(p, d) }, '.xlsx') : null)))),
    ro ? el('section', { class: 'card' }, el('h2', {}, '승인 기록'), el('p', {}, 'v' + a.rev + '.0 · ' + dstr(a.at) + ' · 승인자 ' + a.by), el('p', { class: 'muted' }, '다시 열면 내용을 수정할 수 있고, 재승인 시 개정 번호가 올라갑니다. 뒤 스테이지에는 영향 확인 표시가 붙습니다.'), el('div', { class: 'row' }, el('button', { class: 'btn', onclick: () => { a.open = true; fw.stages.slice(i + 1).forEach(s => { if (p.appr[s.id]) p.appr[s.id].stale = true; }); log((i + 1) + '단계 ' + st.n + ' 다시 열기(개정 시작)'); render(); } }, '다시 열기(개정)'), a.stale ? el('button', { class: 'btn', onclick: () => { delete a.stale; log((i + 1) + '단계 ' + st.n + ' 선행 개정 영향 없음 확인'); render(); } }, '영향 없음 확인') : null, i < fw.stages.length - 1 ? el('button', { class: 'btn pri', onclick: () => go({ stage: i + 1, step: 0 }) }, '다음 스테이지로') : null))
      : el('section', { class: 'card' }, el('h2', {}, '승인'), el('p', {}, '승인하면 이 스테이지의 데이터가 잠기고 승인 시점 기록이 남습니다.'), el('div', { class: 'form' }, el('label', { for: 'ap-by' }, '승인자'), el('input', { id: 'ap-by', value: by, oninput: e => { by = e.target.value; upd(); } })), el('label', { class: 'chk' }, el('input', { type: 'checkbox', id: 'ap-ok', onchange: e => { ok = e.target.checked; upd(); } }), ' 이 스테이지 내용을 검토했고 승인 기록을 남기는 데 동의합니다.'), errs.length ? el('p', { class: 'note bad' }, '보완 필요 항목 ' + errs.length + '건을 해결해야 승인할 수 있습니다.') : null, btn));
}

/* ----- 시작 ----- */
function render() { const v = ST.cur.view; document.getElementById('app').replaceChildren(v === 'proj' ? vProj() : v === 'ws' ? vWs() : vHome()); }
function init() { ST = load(); try { if (window.claude && window.claude.use) window.claude.use('downloads').then(d => { DL = d; }, () => { }); } catch (e) { } render();
  // 입력 직후 창을 닫거나 새로고침해도 마지막 입력을 남긴다
  window.addEventListener('pagehide', flushPending);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') flushPending(); });
  window.addEventListener('beforeunload', e => { flushPending(); if (saveErr) { e.preventDefault(); e.returnValue = ''; } });
  if (loadErr) modal('저장된 데이터를 읽지 못했습니다', el('p', {}, '예시 프로젝트로 시작합니다. 읽지 못한 원본은 브라우저 저장소의 ' + KEY + '.broken 항목에 남겨 두었습니다. 내보낸 .json 파일이 있으면 워크스페이스 관리 › 설정에서 가져오세요.'), []);
}
if (typeof document !== 'undefined') init();
if (typeof module !== 'undefined') module.exports = { buildDoc, allDocs, issues, newProject, stepVal, SEEDS, readiness, setState: s => { ST = s; } };
