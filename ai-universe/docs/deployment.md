# GitHub 배포

## 저장소

https://github.com/leejinho970715-star/AI_universe

실제 서버 앱은 ai-universe/에 있습니다. CEO 비밀번호·세션 키·API 키·OAuth 토큰·로컬 DB·보고서·실행 로그는 Git과 Pages 빌드에서 제외합니다.

## GitHub Pages

https://leejinho970715-star.github.io/AI_universe/

Pages는 정적 호스팅이므로 Next.js 서버 API, 로그인 보안, SQLite/PostgreSQL, AI worker, OAuth 서버, 예약 실행을 운영할 수 없습니다. 배포된 화면은 고정 예시 대화와 브라우저 localStorage를 사용하는 공개 체험판입니다. 실제 AI가 임원 역할을 수행한 결과로 표시하지 않습니다. 외부 API와 유료 AI 호출은 차단하며 비밀정보를 입력받지 않습니다. 각 사용자의 체험 데이터는 해당 브라우저에만 저장되고 회사 서버와 동기화되지 않습니다.

실제 앱의 CEO 비밀번호는 공개 데모에 사용하지 않습니다. 데모에는 로그인 없이 접속할 수 있습니다.

## 자동 배포

main push → GitHub Actions → Node 24 / npm ci → 타입 검사 → 테스트 → 정적 빌드 → Pages artifact → 배포.

빌드 명령: `cd ai-universe` 후 `npm run build:pages`. 출력: `out-pages/`. 배포 artifact에는 HTML/CSS/JS와 생성한 임원 프로필 이미지만 포함됩니다. `.env`, 회사 DB, 런타임 파일은 읽거나 포함하지 않습니다. UI/공개 예시 코드를 공유하며 실제 Next.js 서버 빌드와는 분리합니다.

## 실제 운영 배포

실제 AI 기업 운영을 외부 URL에서 사용하려면 Node.js 24, 영속 디스크 또는 PostgreSQL, 별도 장기 실행 worker, HTTPS를 제공하는 서버가 필요합니다. GitHub Pages 배포가 실제 AI 운영 서버 배포를 대신하지 않습니다. 호스팅 계정과 공개 운영 도메인을 정한 뒤 서버 인증·DB·worker·외부 OAuth를 배포해야 합니다. 현재는 로컬 앱을 유지합니다.

공식 지원 범위: https://docs.github.com/en/pages/getting-started-with-github-pages/creating-a-github-pages-site
