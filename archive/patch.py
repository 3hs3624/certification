import re
s = open('fw.js', encoding='utf-8').read()
def rep(a, b, n=1):
    global s
    assert s.count(a) >= 1, a[:60]
    s = s.replace(a, b) if n == 0 else s.replace(a, b, n)
# clause list 9001:2026
old = s[s.index("  iso9001: [...HS,"):s.index("\n};\n\n/* ISO/IEC 27001:2022 부속서")]
new = "  iso9001: [...HS, ['6.1.1', '위험과 기회 결정'], ['6.1.2', '위험 조치'], ['6.1.3', '기회 조치'], ['6.2', '품질 목표와 달성 계획'], ['6.3', '변경 기획(효과 모니터링·의사소통·결과 검토 포함)'], ['7.1', '자원(조직 지식의 보유·적용·공유 포함)'], ['7.2', '역량'], ['7.3', '인식(품질 문화와 윤리적 행동 포함)'], ['7.4', '의사소통'], ['7.5', '문서화된 정보'], ['8.1', '운영 기획과 통제'], ['8.2', '제품·서비스 요구사항(비상 조치 정보 제공 포함)'], ['8.3', '설계와 개발'], ['8.4', '외부 제공 관리'], ['8.5', '생산과 서비스 제공'], ['8.6', '제품·서비스 불출'], ['8.7', '부적합 출력 관리'], ['9.1', '모니터링·측정·분석·평가(고객 만족, 위험·기회 조치 효과성)'], ['9.2', '내부심사(심사별 목적·기준·범위)'], ['9.3', '경영검토'], ['10.1', '지속적 개선'], ['10.2', '부적합과 시정조치']]"
s = s.replace(old, new)
# common: parties extra, audit objective, MR inputs
rep("['party|이해관계자*', 'need|요구와 기대*|area', 'legal|법규·계약 요구|area', 'reflect|반영 여부|sel|반영,부분 반영,미반영']", "['party|이해관계자*', 'need|요구와 기대*|area', 'legal|법규·계약 요구|area', ...(o.partyExtra || []), 'reflect|반영 여부|sel|반영,부분 반영,미반영']")
rep("['scope|심사 범위*|area', 'crit|심사 기준*|area||' + tm.std,", "['obj|심사 목적*|area', 'scope|심사 범위*|area', 'crit|심사 기준*|area||' + tm.std,")
rep("'risk|위험·기회 조치 현황|area', 'opp|개선 기회|area'", "'risk|위험 조치 효과성|area', 'opp|기회 조치 효과성과 개선 기회|area'")
# 9001 block
a = s.index("/* ----- ISO 9001 ----- */"); b = s.index("const FW = ")
blk = '''/* ----- ISO 9001:2026 (2015년판 대비 변경은 공개 비교 자료 기준으로 반영, 표준 원문 대조 필요) ----- */
const T90 = { sys: 'QMS', dom: '품질', std: 'ISO 9001:2026' };
const iso9001 = {
  id: 'iso9001', name: 'ISO 9001', ed: '2026', tm: T90, note: '2026년 9월 발행판 기준. 2015년판 대비 변경은 인증·컨설팅 기관의 공개 비교 자료로 반영했으며 표준 원문 대조가 필요합니다.',
  stages: [
    govStage(T90, [F('culture', '품질 문화와 윤리', ['promote|품질 문화·윤리적 행동 증진 방법*|area', 'rbt|위험·기회 기반 사고 증진 방법*|area', 'integrity|변경 중 QMS 완전성 유지 책임자*']), F('cf', '고객 중심', ['req|고객·법규 요구사항 파악 방법*|area', 'risk|제품·서비스 적합성 위험·기회 대응|area', 'sat|고객 만족 증진 방침*|area'])]),
    baseStage(T90, { policy: true, partyExtra: ['address|QMS로 다룰 요구사항 여부*|sel|다룸,다루지 않음'], extra: [T('procs', '프로세스 정의', ['proc|프로세스*', 'input|입력', 'output|출력', 'owner|책임자*', 'kpi|성과 지표', 'seq|순서·상호작용'])], docs: [D('프로세스 정의서', 'procs')] }),
    S('plan', '위험·기회 조치와 변경 기획', '6.1.1~6.1.3, 6.3', '위험 조치와 기회 조치를 따로 관리하고, QMS 변경을 계획적으로 수행하는 방법을 정합니다.', [
      T('risks', '위험 조치', ['desc|위험*|area', 'src|출처|sel|조직 상황,이해관계자 요구,프로세스,외부 제공,기타', 'disrupt|중단 시 적합 출력 제공 위험|sel|해당,해당 없음', 'imp|영향도|' + S15, 'lik|가능성|' + S15, 'score|점수|calc|score', 'action|조치*', 'owner|책임자*', 'eff|효과성 평가 방법*']),
      T('opps', '기회 조치', ['desc|기회*|area', 'benefit|기대 효과', 'eval|분석·평가 결과*', 'action|조치*', 'owner|책임자*', 'eff|효과성 평가 방법*']),
      F('chg', '변경 기획', ['purpose|변경 목적과 잠재 결과*|area', 'integrity|QMS 완전성 영향*|area', 'res|자원 가용성|area', 'resp|책임·권한 배분|area', 'monitor|변경 효과 모니터링·평가 방법*|area', 'comm|변경 의사소통*|area', 'review|결과 검토 방법*|area'])
    ], [D('위험 등록부', 'risks'), D('기회 등록부', 'opps'), D('변경 기획 기준서', 'chg')]),
    S('sup', '자원과 지원', '7.1~7.5', '자원, 조직 지식, 측정 자원, 역량, 인식, 의사소통, 문서를 정의합니다.', [
      F('resrc', '자원과 조직 지식', ['people|인력*|area', 'infra|인프라(현장·원격 근무 포함)*|area', 'env|프로세스 운영 환경|area', 'know|필요한 조직 지식*|area', 'kshare|지식의 보유·적용·공유 방법*|area']),
      T('mmr', '모니터링·측정 자원', ['equip|측정 자원*', 'use|용도', 'cal|교정·검증 주기', 'trace|소급성 기준', 'status|상태|sel|유효,기한 임박,만료'], { min: 0 }),
      COMP,
      T('aware', '인식', ['topic|인식 대상|ro', 'how|전달 방법*', 'cycle|주기|sel|' + CY, 'ev|증적'], { seed: 'aware9001', fixed: true }),
      COMM, DOCS
    ], [D('자원 관리 기준서', 'resrc'), D('측정 자원 관리대장', 'mmr'), D('역량 관리표', 'comp'), D('인식 제고 계획서', 'aware'), D('의사소통 계획서', 'comm'), D('문서 관리대장', 'docs')]),
    S('cust', '고객 요구사항', '8.2', '고객 의사소통과 제품·서비스 요구사항 결정·검토 방법을 정의합니다.', [
      F('ccomm', '고객 의사소통', ['info|제품·서비스 정보 제공*|area', 'inq|문의·계약·변경 처리*|area', 'fb|고객 피드백·불만 처리*|area', 'prop|고객 자산 취급|area', 'cont|비상 조치 정보 제공(공급·서비스 중단 포함)*|area']),
      T('reqs', '요구사항 결정과 검토', ['ps|제품·서비스*', 'req|요구사항(명시·법규·조직)*|area', 'review|검토 방법*', 'rec|검토 증거(신규·변경 요구 포함)*', 'chg|변경 시 문서 갱신·전달 방법*'])
    ], [D('고객 의사소통 절차서', 'ccomm'), D('요구사항 검토 기록', 'reqs')]),
    S('dd', '설계와 개발', '8.3', '설계·개발 적용 여부를 정하고 적용 시 통제 방법을 정의합니다.', [
      F('app', '적용 여부', ['apply|설계·개발 요구사항*|sel|적용,적용 제외', 'why|적용 제외 사유|area']),
      F('ddplan', '설계·개발 기획과 통제', ['stages|단계와 검토·검증·실현성 확인|area', 'parties|고객·이해관계자 관여 방법|area', 'inputs|입력|area', 'outputs|출력(의도한·안전한·올바른 사용 정보 포함)|area', 'changes|변경 관리|area'])
    ], [D('설계·개발 적용성 기록', 'app'), D('설계·개발 절차서', 'ddplan')], 'dd'),
    S('ext', '외부 제공 관리', '8.4', '외부 공급자의 평가·선정·모니터링 기준을 정의합니다.', [
      T('provs', '외부 공급자', ['prov|공급자*', 'what|제공 프로세스·제품·서비스*', 'crit|평가·선정 기준*', 'ctrl|통제 유형과 범위*', 'mon|성과 모니터링', 'reeval|재평가 주기|sel|' + CY]),
      F('info', '외부 공급자 전달 정보', ['items|전달 항목*|area', 'interact|고객·이해관계자와의 상호작용 요구사항*|area', 'verify|검증 활동|area'])
    ], [D('외부 공급자 관리대장', 'provs'), D('외부 제공 관리 절차서', 'info')]),
    S('prod', '생산·서비스 제공과 불출', '8.1, 8.5~8.7', '공정 기준과 합격 기준, 제공 관리 조건, 불출, 부적합 출력 처리를 정의합니다.', [
      F('ctrl', '생산·서비스 제공 관리', ['proccrit|공정 기준*|area', 'acccrit|제품·서비스 합격 기준*|area', 'cond|관리 조건(특성·활동·결과)*|area', 'ident|식별과 추적성|area', 'prop|고객·외부 공급자 자산|area', 'pres|보존|area', 'post|인도 후 활동|area', 'chg|변경 관리|area']),
      F('rls', '제품·서비스 불출', ['crit|불출 판정 기준*|area', 'auth|불출 승인자*', 'rec|기록 방법*|area']),
      T('nc', '부적합 출력 관리', ['type|부적합 유형*', 'action|처리 방법*|sel|시정,격리·반품,특채,폐기', 'auth|결정 권한자*', 'rec|기록'])
    ], [D('생산·서비스 제공 절차서', 'ctrl'), D('불출 기준서', 'rls'), D('부적합 출력 관리 절차서', 'nc')]),
    S('perf', '성과 평가', '9.1~9.3', '고객 만족, 분석·평가, 내부심사, 경영검토를 수행합니다.', [
      T('csat', '고객 만족 모니터링', ['source|정보 출처*|sel|설문,불만,고객 면담,반품·보증,온라인 평판,기타', 'cycle|주기|sel|' + CY, 'owner|담당', 'use|결과 활용']),
      F('analysis', '분석과 평가', ['what|모니터링·측정 대상*|area', 'method|방법*|area', 'when|시기*|area', 'riskeff|위험 조치 효과성 평가*|area', 'oppeff|기회 조치 효과성 평가*|area']),
      ...auditSteps(T90), ...mrSteps(T90)
    ], [D('고객 만족 모니터링 계획서', 'csat'), D('분석·평가 기준서', 'analysis'), ...auditDocs, ...mrDocs], 'audit'),
    readyStage(T90)
  ]
};
'''
s = s[:a] + blk + s[b:]
rep("L('품질 문화", "L('품질 문화") if False else None
open('fw.js', 'w', encoding='utf-8').write(s)
t = open('app.js', encoding='utf-8').read()
t = t.replace("  impact: () =>", "  aware9001: () => ['품질 방침', '관련 품질 목표', 'QMS 효과성에 대한 기여', 'QMS 요구사항 미준수의 영향', '품질 문화와 윤리적 행동'].map(topic => ({ topic })),\n  impact: () =>", 1)
assert 'aware9001' in t
open('app.js', 'w', encoding='utf-8').write(t)
