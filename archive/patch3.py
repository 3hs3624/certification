f = open('fw.js', encoding='utf-8').read()
def rf(a, b):
    global f
    assert f.count(a) == 1, (f.count(a), a[:70])
    f = f.replace(a, b)
rf("const D = (n, ...secs) => ({ n, secs });", "const D = (n, ...secs) => ({ n, secs });\n/* 본문 편집 단계: 스테이지 입력값(src)으로 초안을 만드는 문서 목록 */\nconst DE = (...docs) => ({ id: 'bodies', n: '본문 편집', t: 'docedit', docs: docs.map(([n, kind, ...src]) => ({ id: n, n, kind, src })) });")
E = "\n    ], ["
def de(old_docs, de_call, new_docs):
    rf(E + old_docs, ",\n      " + de_call + E + new_docs)
# ISO/IEC 20000-1
de("D('위험관리 체계서', 'accept'), D('위험·기회 등록부', 'risks'), D('서비스관리 계획서', 'smplan')]", "DE(['위험관리 절차서', '절차', 'accept', 'risks'], ['서비스관리 계획서', '계획', 'smplan'])", "D('위험·기회 등록부', 'risks')]")
de("D('서비스 요구사항 정의서', 'svcreq')", "DE(['서비스 포트폴리오 관리 절차서', '절차', 'svcreq', 'others'], ['자산·구성 관리 절차서', '절차', 'assets', 'cis'])", "D('서비스 요구사항 정의서', 'svcreq')")
de("D('사업 관계 관리 기록', 'brm'), D('서비스 수준 합의 목록', 'sla'), D('공급자 관리대장', 'supp'), D('예산·회계 방침서', 'budget'), D('수요·용량 계획서', 'demand', 'cap')]", "DE(['사업 관계 관리 절차서', '절차', 'brm'], ['서비스 수준 관리 절차서', '절차', 'sla'], ['공급자 관리 절차서', '절차', 'supp'], ['예산·회계 관리 절차서', '절차', 'budget'], ['수요·용량 관리 절차서', '절차', 'demand', 'cap'])", "D('사업 관계 관리 기록', 'brm'), D('서비스 수준 합의 목록', 'sla'), D('공급자 관리대장', 'supp'), D('수요·용량 계획서', 'demand', 'cap')]")
de("D('변경 관리 정책서', 'chgpol'), D('변경 관리 절차서', 'chgact'), D('서비스 설계·전환 절차서', 'design'), D('릴리스·배치 절차서', 'release')]", "DE(['변경 관리 정책서', '정책', 'chgpol'], ['변경 관리 절차서', '절차', 'chgact'], ['서비스 설계·전환 절차서', '절차', 'design'], ['릴리스·배치 절차서', '절차', 'release'])", "]")
de("D('인시던트 관리 절차서', 'inc'), D('서비스 요청 관리 절차서', 'sr'), D('문제 관리 절차서', 'prob'), D('가용성 관리 기록', 'avail'), D('서비스 연속성 계획서', 'cont'), D('정보보안 정책서', 'sec')]", "DE(['인시던트 관리 절차서', '절차', 'inc'], ['서비스 요청 관리 절차서', '절차', 'sr'], ['문제 관리 절차서', '절차', 'prob'], ['서비스 가용성 관리 절차서', '절차', 'avail'], ['서비스 연속성 계획서', '계획', 'cont'], ['정보보안 정책서', '정책', 'sec'])", "D('가용성 관리 기록', 'avail')]")
de("D('역량 관리표', 'comp'), D('의사소통 계획서', 'comm'), D('문서 관리대장', 'docs'), D('지식 관리 기준서', 'know'), D('서비스 보고 정의서', 'rep')]", "DE(['지식 관리 기준서', '절차', 'know'], ['문서화된 정보 관리 절차서', '절차', 'docs'], ['서비스 보고 절차서', '절차', 'rep'])", "D('역량 관리표', 'comp'), D('의사소통 계획서', 'comm'), D('문서 관리대장', 'docs'), D('서비스 보고 정의서', 'rep')]")
# ISO 9001
rf("g.docs.push(D('품질 문화·윤리 및 고객 중심 방침서', 'culture', 'cf'));", "g.steps.splice(g.steps.length - 1, 0, DE(['품질 문화·윤리 및 고객 중심 방침서', '정책', 'culture', 'cf']));")
de("D('위험 등록부', 'risks'), D('기회 등록부', 'opps'), D('변경 기획 기준서', 'chg')]", "DE(['위험·기회 관리 절차서', '절차', 'risks', 'opps'], ['변경 기획 기준서', '절차', 'chg'])", "D('위험 등록부', 'risks'), D('기회 등록부', 'opps')]")
de("D('자원 관리 기준서', 'resrc'), D('측정 자원 관리대장', 'mmr'),", "DE(['자원 관리 기준서', '절차', 'resrc'], ['문서화된 정보 관리 절차서', '절차', 'docs'])", "D('측정 자원 관리대장', 'mmr'),")
de("D('고객 의사소통 절차서', 'ccomm'), D('요구사항 검토 기록', 'reqs')]", "DE(['고객 의사소통 절차서', '절차', 'ccomm'], ['요구사항 검토 절차서', '절차', 'reqs'])", "D('요구사항 검토 기록', 'reqs')]")
de("D('설계·개발 적용성 기록', 'app'), D('설계·개발 절차서', 'ddplan')], 'dd')", "DE(['설계·개발 절차서', '절차', 'app', 'ddplan'])", "D('설계·개발 적용성 기록', 'app')], 'dd')")
de("D('외부 공급자 관리대장', 'provs'), D('외부 제공 관리 절차서', 'info')]", "DE(['외부 제공 관리 절차서', '절차', 'info', 'provs'])", "D('외부 공급자 관리대장', 'provs')]")
de("D('생산·서비스 제공 절차서', 'ctrl'), D('불출 기준서', 'rls'), D('부적합 출력 관리 절차서', 'nc')]", "DE(['생산·서비스 제공 절차서', '절차', 'ctrl'], ['불출 기준서', '절차', 'rls'], ['부적합 출력 관리 절차서', '절차', 'nc'])", "D('부적합 출력 처리 기준표', 'nc')]")
rf("...auditSteps(T90), ...mrSteps(T90)\n    ], [D('고객 만족 모니터링 계획서', 'csat'), D('분석·평가 기준서', 'analysis'),", "...auditSteps(T90), ...mrSteps(T90),\n      DE(['분석·평가 기준서', '절차', 'analysis', 'csat'])\n    ], [D('고객 만족 모니터링 계획서', 'csat'),")
open('fw.js', 'w', encoding='utf-8').write(f)

t = open('app.js', encoding='utf-8').read()
def rep(a, b):
    global t
    assert t.count(a) == 1, (t.count(a), a[:70])
    t = t.replace(a, b)
rep("function docRows(p, st, step) { const rows =", "function docRows(p, st, step) { if (step.docs) return step.docs.map(d => ({ _id: d.id, name: d.n, kind: d.kind, src: d.src, _static: 1 })); const rows =")
rep("const live = docRows(p, st, step); const rows = fin ? (getD(p, st.id, step.src, 1) || []).filter(r => !empty(r.name)) : live;", "const live = docRows(p, st, step); const rows = fin && !step.docs ? (getD(p, st.id, step.src, 1) || []).filter(r => !empty(r.name)) : live;")
rep("  const r0 = ref.doc.row;\n", "  const rw = ref.doc.row, r0 = rw && !rw._static ? rw : null;\n")
rep("(getD(p, st.id, ref.doc.dyn, fin) || {})[r0._id]", "(getD(p, st.id, ref.doc.dyn, fin) || {})[rw._id]")
rep("function polTemplate(p, r) {", r'''function procTemplate(p, st, r) {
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
function polTemplate(p, r) {''')
rep("const mk = x => { val[x._id] = polTemplate(p, x); };", "const mk = x => { val[x._id] = mkBody(p, st, x); };")
rep("'문서마다 본문을 편집합니다. 템플릿 초안은 정책 설정값과 1단계 역할을 채워 만든 시작점이므로 조직에 맞게 고쳐야 합니다. 줄 머리의 \"## \"는 제목, \"- \"는 글머리표로 문서에 들어갑니다.'", "'문서마다 본문을 편집합니다. 템플릿 초안은 이 스테이지의 입력값과 1단계 역할을 채워 만든 시작점이므로 조직에 맞게 고쳐야 합니다. 입력값을 바꾼 뒤에는 초안을 다시 만들어야 반영됩니다. 줄 머리의 \"## \"는 제목, \"- \"는 글머리표로 문서에 들어갑니다.'")
rep("el('span', { class: 'muted' }, (r.no || '') + ' · v' + (r.ver || ''))", "el('span', { class: 'muted' }, r._static ? r.kind : (r.no || '') + ' · v' + (r.ver || ''))")
open('app.js', 'w', encoding='utf-8').write(t)
x = open('test.js', encoding='utf-8').read()
x = x.replace("v[r._id]=T.polTemplate(p,r);", "v[r._id]=T.mkBody(p,st,r);").replace("polTemplate,buildXlsx", "polTemplate,mkBody,buildXlsx")
x = x.replace("if(d.doc.n.includes('접근통제'))", "if(d.doc.n==='인시던트 관리 절차서')fs.writeFileSync('/tmp/inc.docx',buf);if(d.doc.n.includes('접근통제'))")
assert 'mkBody' in x
open('test.js', 'w', encoding='utf-8').write(x)
