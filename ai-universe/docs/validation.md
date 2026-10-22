# 검증 결과 · 2026-10-21 (Asia/Seoul)

## 2026-10-22 실행형 런타임 개선 검증

- `npm run typecheck`, `npm test` **26개**, 운영 서버 프로덕션 빌드, Pages 정적 빌드 통과.
- SDK 통합: 6개 독립 Agent/Runner, 검색 도구/required/호출 상한/출처 포함 요청, 공급자 응답에서 출처 추출, 5개 임원 반론, TOP 3·재무 계산·잠정 결론, 결의안 승인과 업무 생성, 작업별 예산, 외부 변경 제안/승인 큐/단회 실행/검토 상태 전환 검증. **HTTP 공급자·검색·외부 API는 대역이며 실제 네트워크 호출 없음.**
- SDK 함수 도구 루프: CTO → read_connected_service → 역할 검증/고정 GitHub 읽기 경로 → 도구 결과 → 후속 모델 요청 → 산출물 검토 경로 통과. HTTP만 대역.
- 모델 본문의 가짜 URL을 수집 출처로 오인하지 않는지, 비HTTP URL 차단, 출처 부족 강제 잠정 결론, 점수 범위/가정/경제성 입력 거부를 검증.
- 운영 UI: 새 비밀번호 로그인, worker ONLINE/heartbeat, 키/모델/단가/출력 한도 누락 안내, LIVE 요청 선행 차단, health 200, 모바일 가로 넘침 없음. 실제 로컬 서버에서 확인.
- Pages UI 회귀: 9개 메뉴, 이미지 6장, 예시 발언 12개, 승인/업무/브라우저 저장 복구, 외부 실행 차단, API 요청 0건 통과.
- `npm run test:live`: **SKIPPED**. 사용자 지시로 비과금 검증만 수행. API 키/모델 없음. 실제 모델 호출·실제 검색·실제 외부 쓰기 성공을 검증하지 않음.
- Docker가 설치되어 있지 않아 Compose 운영 실행, 외부 HTTPS 도메인과 OAuth 실제 인증은 미검증. 설정 파일 준비 상태.

현재 로컬 운영 주소: http://127.0.0.1:3001/ . Pages는 공개 체험판이며 실제 운영 서버가 아님. 상세 수정 원인은 runtime-audit.md, 설정/운영 방법은 live-operations.md 참고.

## 2026-10-22 GitHub Pages 배포 추가 검증

`npm run typecheck`, `npm test`(20개), `npm run build:pages` 통과. Pages 정적 번들을 `/AI_universe/` 하위 경로에서 브라우저로 검증했습니다. 9개 메뉴, 프로필 이미지 6장, 12개 예시 발언, 결의안 승인, 5개 의존 업무 검토와 최종 보고, 새로고침 후 브라우저 데이터 복구, 외부 서비스 접근 차단, 실제 AI 선택 비활성화, 모바일 가로 넘침 없음, 페이지 JavaScript 오류 없음, 서버 API 요청 0건을 확인했습니다.

Git 커밋 대상에서 실제 CEO 비밀번호/해시, 세션 키, API/OAuth 비밀, 로컬 DB, 실행 로그를 제외했습니다. 정적 빌드는 `.env`나 DB를 읽지 않고 명시된 공개 소스 및 프로필만 포함합니다. 공개 체험판과 실제 운영 서버의 차이는 deployment.md에 명시했습니다.

## 완료한 검증

- TypeScript 타입 검사 통과.
- Next.js 16.4.2 webpack 프로덕션 빌드 통과.
- `npm test`: 16개 테스트 전부 통과, 실패 0.
- 실제 OpenAI Agents SDK Runner + 6개 독립 Agent 실행 경로 통과. 공급자 API 응답만 Mock이며 실제 유료 AI 호출은 없음.
- 각 역할 MD 15개 항목, 공통 정책, 가상 인물 페르소나 로드 확인.
- Mock 회의 계획 → 5명 의견 → 5명 반론 → 종합, 총 12개 발언과 6명 발언자 확인.
- 결의안 승인 → 5개 의존 업무 순차 실행 → 내부 산출물 → CEO 검토 완료 → 최종 보고서 취합 확인.
- 승인 전 외부 쓰기 차단, payload 변조, 역할 위반, LEVEL 3 미지원, 만료, 승인 재사용 차단 확인.
- Mock transport로 GitHub/Gmail/Calendar/Figma 읽기 경로, Gmail 승인 발송 MIME, 외부 요청 timeout UNKNOWN 확인.
- 다른 Node 프로세스에서 SQLite 프로젝트/회의/업무/승인 영속성 확인.
- 월/프로젝트/임원/작업 예산 상한, 긴급 중지, 중복 enqueue, lease 복구, 문서 버전 충돌, 트랜잭션 롤백 확인.
- 영속 반복 스케줄 회차 중복 방지와 실제 실행 예산 승인 대기 확인.
- CEO 로그인/세션 변조/CSRF 검사 확인. 브라우저에서 localhost/127.0.0.1 호스트 처리 오류를 수정하고 실제 로그인 재검증.
- 설치된 Edge의 headless Playwright 브라우저: 로그인, 9개 메뉴, 회의 생성, 12개 발언/6명 프로필, 결의안 승인, 5개 업무 CEO 검토, 회사 지식 산출물, 라이트/다크, 모바일 390×844 가로 넘침 없음, 페이지 JavaScript 오류 0.

스크린샷: `test-results/dashboard.png`, `boardroom.png`, `dashboard-light.png`, `mobile.png`. 브라우저 결과: `test-results/browser.json`.

## 실제 인증이 없어 미검증

OpenAI 유료 모델 응답 품질/가용성, 실제 토큰 과금과 청구액 비교, GitHub/Gmail/Calendar/Figma 인증된 실제 읽기 및 외부 쓰기. 프로필 이미지 6장은 내장 image_gen으로 실제 생성했습니다. Codex 커스텀 TOML 발견/호출은 현재 앱 세션에서 미검증이며 웹은 Agents SDK를 사용합니다.

PostgreSQL/Prisma, OAuth 동의 UI, 격리된 코드 실행/자동 배포, Figma 노드 수정, 세부 연동 미지원 기능은 README에 기록했습니다.

## 환경에서 발견한 제한과 대응

Turbopack이 Windows 샌드박스에서 junction 생성에 실패하여 webpack으로 전환했습니다. 로컬 HTTP 소켓/브라우저 프로세스와 혼합 권한 빌드 파일 접근 제한은 승인된 로컬 실행/빌드로 검증했습니다. 현재 확인용 서버 주소는 http://127.0.0.1:3001 입니다. 일반 재실행 기본 포트는 3000입니다.

## 다음 우선순위

1. 사용자 서버 환경에 OpenAI 키/모델/공급자 단가/환율 설정 후 최소 한도로 실제 회의 검증.
2. 네 외부 서비스에 최소 권한 인증을 연결하고 읽기부터 검증, 별도 CEO 승인 후 테스트 쓰기.
3. 격리된 CTO 파일 산출물/코드 실행 도구와 테스트 결과 수집.
4. PostgreSQL/관계형 스키마/마이그레이션, OAuth 연결 UI, 운영 백업/배포 및 스케줄 확장.
