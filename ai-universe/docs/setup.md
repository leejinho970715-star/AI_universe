# 설치 및 연결

Node 24 이상, npm이 필요합니다. `npm install` → `npm run setup` → `npm run dev`; 별도 터미널에서 `npm run worker`를 실행합니다. 브라우저는 http://localhost:3000 입니다.

`npm run setup`은 임의 비밀번호를 생성하고 scrypt 해시와 세션 HMAC 키만 `.env`에 저장합니다. 비밀번호는 `CEO-시작-안내.txt`에서 확인합니다. 이 파일은 로그인 후 안전한 장소로 옮깁니다. 비밀번호/키는 저장소에 커밋하지 않습니다.

## OpenAI

서버 `.env`에서 키/모델/단가/환율을 지정합니다. `OPENAI_MODEL`은 계정에서 사용 가능한 정확한 API 모델 ID입니다. 초기화 이후 임원별 모델은 AI 임원진 설정에서 변경합니다. 설정 후 두 프로세스를 재시작합니다. 키가 없어도 Mock 회의 및 모든 로컬 관리 기능을 사용할 수 있습니다.

## GitHub

환경변수 `GITHUB_TOKEN`에 최소 권한 fine-grained token을 지정합니다. 읽기 대상 저장소 범위를 제한하고 필요 기능에만 Contents/Issues/Pull requests 권한을 줍니다. GitHub 연결 검증은 `/user/repos` 읽기로 확인합니다. 프로젝트 정책상 코드 push와 기본 브랜치 수정은 제공하지 않습니다.

## Google

Google Cloud에서 Gmail API/Calendar API를 활성화하고 OAuth 클라이언트와 동의 구성을 생성합니다. 필요한 읽기/초안/발송/일정 범위를 최소화해 사용자 동의를 받습니다. 외부의 신뢰할 수 있는 OAuth 발급 도구로 refresh token을 발급받아 `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_REFRESH_TOKEN`에 저장합니다. 이 버전에는 OAuth 동의 UI가 없습니다. 액세스 토큰은 런타임 메모리에서 갱신합니다. 토큰 오류 시 자동 재인증하지 않고 AUTH_REQUIRED로 표시합니다.

Gmail/Calendar 각각 읽기 검증을 수행합니다. 두 API의 권한이 다를 수 있습니다. Gmail 발송 전 미리보기에서 받는 사람·제목·본문·목적을 확인합니다. 현재 첨부는 지원하지 않습니다.

## Figma

최소 file read/comment 권한을 가진 `FIGMA_TOKEN`을 설정합니다. `/v1/me`로 인증을 검증하고 fileKey를 입력해 파일 읽기를 별도 확인합니다. 댓글은 CEO 승인 후 작성합니다. REST API 기반 디자인 노드 변경은 제공하지 않습니다.

## Codex 설정

설치된 Codex `0.163.0-alpha.10.2`와 공식 standalone TOML 형식을 기준으로 `.codex/agents/`를 생성했습니다. `npm run agents:sync`는 6개 MD와 페르소나를 TOML에 동기화합니다. Codex 앱이 현재 세션에서 커스텀 역할을 다시 발견했는지는 검증하지 않았습니다. 웹서비스는 해당 발견 기능에 의존하지 않고 Agents SDK에서 독립 Agent를 구성합니다.
