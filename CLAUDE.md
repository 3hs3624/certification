# 경영시스템 문서 생성 도구 (ISO 27001 / 20000-1 / 9001)

컨설팅 내부용 설치형 도구. 인증 준비를 표준별 10개 스테이지로 고정하고, 입력값을 템플릿에 결합해 .docx·.xlsx 산출물을 만든다. **AI 호출 없음.** 자세한 배경과 결정 이력은 인수인계서(HANDOFF, 구글 드라이브 보관, 이 저장소에는 없음)를 참고할 것.

## 작업 원칙
- 한국어로 답하고 결론을 먼저 쓴다. 확인된 사실, 가정, 권고를 구분한다.
- 규격 조항·수치·출처를 지어내지 않는다. 근거 없는 목표값(응답 시간, 가용성 등)은 대괄호 자리표시자로 둔다.
- 개인정보·조직 내부 정보는 샘플 데이터에 넣지 않는다. 예시 조직명은 "샘플 주식회사"처럼 가상으로 쓴다.
- ISO 20000 툴킷 미리보기 자료는 약관상 내부 업무용만 허용되므로, 그 문구를 그대로 템플릿에 옮기지 않는다.

## 구조
| 파일 | 역할 |
|---|---|
| `fw.js` | 표준 정의 메타데이터(Framework → Stage → Step → Field/Col, docs). 표준 추가·변경은 대부분 여기서 끝난다 |
| `app.js` | 엔진과 화면. 상태(localStorage `msdoc.v1`), SEEDS, CALC, CHECKS, issues, 문서 생성(buildDoc, buildXlsx, polTemplate, procTemplate, TPL), 화면 함수(vHome, vWs, vProj, vDash, vStage, vReview, vDocEdit) |
| `shell.html` | CSS와 HTML 틀. `<!--__LIBS__-->`에 라이브러리, `/*__JS__*/`에 JS가 들어간다. 외부 자원(CDN, 웹폰트)을 참조하지 않는다 |
| `build.py` | fw.js + app.js + node_modules의 docx@8.5.0·exceljs@4.4.0 → `dist/index.html` 단일 파일(오프라인 동작). 버전이 다르거나 외부 참조가 남으면 실패 |
| `gen.js` | fw.js에서 설계 문서 HTML 생성 → `docs/common.html`, `iso27001.html`, `iso20000.html`, `iso9001.html` |
| `test.js` | node vm. 세 표준 전 스테이지를 채워 승인하고 모든 docx·xlsx 생성 |
| `ui.test.js` | jsdom. 전 화면 렌더, 승인·잠금·개정 흐름, 문서 편집기 |
| `Dockerfile`, `compose.yaml`, `docker/nginx.conf` | `dist/index.html`을 비관리자 nginx로 제공. 버전을 올리면 compose.yaml의 이미지 태그도 함께 올린다 |
| `archive/patch*.py` | 과거 일회성 편집 스크립트. 참고용, 다시 실행하지 말 것 |

## 명령
```bash
npm ci                 # docx, exceljs(빌드에 내장), jsdom(테스트용)
python3 build.py       # dist/index.html 생성
node test.js           # 기대: 27001 51종 / 20000 59종 / 9001 47종, docx 157, xlsx 80, readiness auto 100
node ui.test.js        # 기대: save checks ok, screens rendered 208 errors 0
node gen.js            # 설계 문서 재생성(docs/, 저장소에 올리지 않고 드라이브에 보관)
```
변경 후에는 항상 `build.py → test.js → ui.test.js` 순서로 돌린다.

## 핵심 규칙(코드에 반영됨)
- Step 유형: `info`, `form`, `table`, `docedit`, `review`. Field 유형: `text`, `area`, `sel`, `date`, `num`, `ro`, `calc`.
- 본문 편집 단계는 fw.js의 `DE(...docs)` 헬퍼로 추가한다: `['문서명','종류','소스키']`. 전용 템플릿이 필요하면 app.js `TPL['문서명']`에 함수 추가(procTemplate이 TPL을 먼저 확인).
- 승인하면 스테이지가 잠기고(snap 사본, rev, hist), 다시 열면 뒤 스테이지가 stale 표시된다.
- `issues()`가 err를 하나라도 내면 승인 불가. docedit 단계는 본문이 비어 있으면 err.
- 준비도는 자동 점검(%)과 자가 평가(0~10)를 따로 표시한다.
- 저장: `save()`는 0.3초 뒤 `flush()`를 부른다. 저장 실패는 `saveErr`와 상단 `#savebar`로 알리며 조용히 무시하지 않는다.
- `</script` 문자열이 JS에 들어가면 build.py가 실패한다(단일 HTML 내장 때문).
