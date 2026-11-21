# Vercel CEO ERP 운영 범위

Vercel 배포는 `VERCEL=1`일 때 Supabase Auth와 PostgreSQL을 사용한다. 로컬 실행은 기존 SQLite 방식을 유지한다. 비밀번호·서비스 역할 키를 프런트엔드나 Git에 저장하지 않는다. 공개 프로젝트 주소와 publishable key는 권한을 부여하지 않으며, 실제 권한은 인증과 DB의 RLS로 검사한다.

## 인증과 저장

- 비밀번호만 입력한다. ERP 전용 Auth 계정은 사전에 운영자가 준비하며 일반 제품 계정과 분리한다.
- 액세스 토큰과 갱신 토큰은 서버가 Secure·HttpOnly·SameSite=Strict 쿠키로 보관한다. 서버가 인증 서버에서 CEO 신원을 확인한다.
- 기존 로컬 파일 DB의 요청 처리 코드를 유지하기 위해 요청마다 메모리 SQLite를 생성하고, Supabase의 전용 비공개 상태 레코드에서 기록을 불러온다. 메모리는 작업 공간이며 최종 저장소가 아니다.
- 승인된 CEO 소유 레코드만 RLS를 통과한다. 공개 사용자와 다른 로그인 사용자는 접근할 수 없다.
- DB의 90초 임대와 revision을 검사한 뒤 PostgreSQL 저장이 성공해야 응답한다. 동시 수정과 저장 실패를 성공으로 표시하지 않는다. Vercel의 임시 파일에 기록을 보관하지 않는다.
- `AGENTS.md`, 임원 역할과 회사 정책 문서를 서버 번들에 포함한다.

## 한계

현재 구조는 CEO 1인의 소규모 ERP다. 상태 스냅샷의 상한은 8 MiB이며 여러 요청의 쓰기를 직렬화한다. 다중 회사 서비스나 대량 기록에는 테이블별 쿼리와 작업별 영속화 구조로 추가 이관해야 한다. 첨부파일 저장·복구는 이 변경의 검증 범위에 포함하지 않는다.

MOCK 회의와 승인된 MOCK 업무는 짧은 요청 안에서 처리하며 화면의 MOCK 표시를 유지한다. 유료 LIVE AI 회의, 외부 쓰기, 예약 실행은 별도 운영 워커와 모델·예산 설정이 필요하다. 이 배포로 해당 기능의 운영 검증이 완료된 것은 아니다. 기존 로컬 worker의 heartbeat를 클라우드 worker의 동작으로 표시하지 않는다.

## 검증

`npm run typecheck`, `npm test`, `npm run build`를 실행한다. 운영 HTTP 점검은 비공개 환경변수 `ERP_QA_PASSWORD`와 선택 변수 `ERP_QA_URL`을 설정한 뒤 `node scripts/hosted-http-smoke.mjs`로 실행한다. 전용 `qa-vercel-login` 문서만 변경·원복하며 고객 문서를 수정하지 않는다. 비밀번호, 쿠키, 토큰은 출력하지 않는다. 실제 AI 유료 호출은 수행하지 않는다.
