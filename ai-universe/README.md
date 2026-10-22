# AI UNIVERSE

**실행 문제 분석과 개선 사항:** [실행 장애 분석](docs/runtime-audit.md), [LIVE 운영 안내](docs/live-operations.md).

현재 LIVE는 임원별 Agents SDK와 웹 검색, 도구가 반환한 출처 기록, TOP 3 사업 평가·재무 추정, 상호 검토, 비서실장 권고, 업무별 외부 작업 제안 → CEO 승인 → worker 실행 경로를 제공합니다. 실제 자격증명이 없는 환경에서 실제 모델·검색·외부 서비스의 성공을 검증했다고 보고하지 않습니다. `npm run doctor`로 미설정과 worker 상태를 먼저 확인하세요.

인간 CEO가 6명의 독립 AI 임원을 지휘하는 로컬 기업 운영 플랫폼입니다. Node.js 24 이상이 필요합니다.

## 시작

이미 설치·빌드된 이 PC에서는 `AI-UNIVERSE-시작.cmd`를 더블클릭하거나 `npm run launch`를 실행하면 웹 서버와 worker를 숨김 백그라운드 프로세스로 함께 켭니다. 접속 주소는 http://127.0.0.1:3001 입니다. PC 재시작 후에는 이 시작 파일을 다시 실행하세요. 로그는 `data/server.log`, `data/server.error.log`, `data/worker.log`, `data/worker.error.log`에 기록됩니다.

```powershell
cd "C:\Users\tlscj\OneDrive\문서\ChatGPT\AI 유니버스 컴퍼니\ai-universe"
npm install
npm run setup
npm run dev
```

별도 터미널에서 작업 실행 프로세스를 켭니다.

```powershell
npm run worker
```

[CEO 경영 센터](http://localhost:3000)에 접속합니다. `CEO-시작-안내.txt`의 생성 비밀번호로 로그인합니다. 이 파일과 `.env`는 Git에서 제외됩니다. 초기 설정은 기존 `.env`를 덮어쓰지 않습니다.

프로덕션 로컬 실행: `npm run build` → `npm start`, 별도 터미널 `npm run worker`. Windows 샌드박스의 Turbopack junction 제한 때문에 webpack을 사용합니다.

## 첫 운영

1. 새 프로젝트 지시 → 목표 입력 → 실행 방식을 선택합니다.
2. MOCK는 고정 테스트 응답이며 실제 AI가 아닙니다. 실제 AI는 아래 환경 설정과 회의별 CEO 예산 승인이 필요합니다.
3. worker가 비서실장 안건 분석 → 전문 임원 독립 의견 → 반론 → 비서실장 종합을 실행합니다.
4. 회의실에서 임원별 사진과 말풍선으로 발언·근거·이견을 확인합니다.
5. 결의안 승인 시 업무가 생성되고 담당 임원에게 배분됩니다. 실제 업무 호출 예산은 별도 승인합니다.
6. 업무 산출물은 회사 지식에 저장됩니다. CEO가 검토 완료하면 선행 업무에 의존하는 다음 업무가 실행됩니다.

## 실제 AI 설정

`.env.example`을 참고해 `.env`에 `OPENAI_API_KEY`, `OPENAI_MODEL`, `INPUT_USD_PER_MILLION`, `OUTPUT_USD_PER_MILLION`, `USD_KRW`를 설정하고 웹 서버/worker를 재시작합니다. 단가는 모델별 현재 요금을 확인하여 지정합니다. API 키를 채팅에 공유하지 마세요. **AI 임원진 → 임원 설정에서 각 임원의 실제 API 모델도 지정하세요.** 이미 초기화된 DB의 모델 설정은 환경변수 변경으로 덮어쓰지 않습니다.

ChatGPT/Codex 구독 인증과 OpenAI API 과금은 별개입니다. 이 앱은 Codex 인증 파일을 읽거나 재사용하지 않습니다. 실제 호출 비용은 추정이며 공급자의 청구 확정 금액과 구분합니다. 모든 실제 호출은 개별 CEO 예산 승인 후 진행합니다.

## 구현 범위

- 6개 역할 MD(각 15개 운영 항목), 정책 5개, 회사 헌장 및 Codex standalone TOML
- 각 MD/공통 정책/페르소나를 매 호출 로드하는 OpenAI Agents SDK 독립 Agent
- 최대 2라운드 회의, 임원별 실행/의견/반론 저장, 결의안과 의존 업무 배분
- CEO 로그인, 승인 대상/내용 SHA-256 일치·만료·단회 검증, 역할별 외부 작업 허용 목록
- 9개 메뉴의 한국어 대시보드, 라이트/다크, 반응형, 4초 주기 상태 갱신
- 6명의 20대 한국 여성 가상 임원 프로필 이미지와 대화형 회의 기록
- 월/프로젝트/임원/작업 예산, 입력/출력/호출 제한, 보수적 비용 예약
- SQLite WAL 영속 저장, DB 작업 큐, 원자적 claim, 정기 일정, 중단 복구 표시, 감사 기록
- GitHub 저장소/branches/issues/PR/commits 읽기, Issue/개발 브랜치/draft PR 생성
- Gmail 검색/메일 읽기, 초안 생성/발송; Calendar 일정 조회/생성; Figma 파일 읽기/댓글
- Google OAuth refresh token 갱신, 서버 전용 인증정보, 실제 연결 검증 상태

## 현재 제한 및 연결 대기

**OpenAI API 키와 외부 서비스 인증이 없어 실제 AI 호출/외부 API 실행은 검증하지 않았습니다.** 자동화 검증은 별도의 임시 DB와 Mock transport로 수행하며 실제 연결 성공으로 보고하지 않습니다.

- PostgreSQL/Prisma는 현재 런타임에 사용하지 않습니다. 설치 없는 로컬 운영을 위해 Node 내장 SQLite를 사용합니다. 다중 서버 운영 전 관계형 마이그레이션과 분산 큐 검증이 필요합니다.
- 실무 산출물은 현재 내부 문서/코드 초안입니다. 모델에 셸·임의 HTTP·자동 배포·코드 push 권한을 부여하지 않았습니다. CTO 초안을 실제 파일에 적용/실행하는 격리 도구는 다음 개발 항목입니다.
- 웹앱 연결은 Codex 커넥터 연결을 상속하지 않습니다. Google OAuth 연결 UI/신규 동의 흐름은 미구현이며 로컬 환경변수에 발급받은 refresh token을 설정합니다.
- Figma 디자인 노드 생성/수정, GitHub 코드 push/PR 병합/리뷰, 메일 첨부·라벨·기존 초안 수정, 일정 변경/삭제/참석 가능 시간은 미구현입니다.
- 자동화는 고정 시간 간격과 UTC 실행 시각으로 영속화합니다. 시간대별 cron/DST 달력 스케줄은 미구현입니다.
- 결과가 불확실한 유료 호출/외부 쓰기는 자동 재시도하지 않습니다. 중복 과금·발송 방지를 위해 CEO 검토 후 새 요청을 생성합니다. 외부 쓰기 실패는 UNKNOWN입니다.
- 긴급 중지는 새 실행을 차단하고 진행 중 AI 호출을 취소 요청합니다. 이미 외부 시스템에 전달된 작업의 원상복구는 보장하지 않습니다.
- 로컬 단일 CEO 전용입니다. 인터넷 공개 전 TLS, 사용자 관리, 강화된 비밀 저장소·백업·감사 보존 정책이 필요합니다.
- 임원 추가용 역할 MD/portrait를 확장할 수 있으나 현재 관리자 화면은 기존 6명 수정만 지원합니다. 권한 허용 목록 변경은 코드 검토가 필요합니다.

## 검증

```powershell
npm run typecheck
npm test
npm run build
```

상세: [설치](docs/setup.md), [아키텍처](docs/architecture.md), [운영](docs/operations.md), [검증 보고서](docs/validation.md), [이미지 생성 명세](docs/portrait-prompts.md).
