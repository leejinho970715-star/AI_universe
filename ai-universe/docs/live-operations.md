# LIVE 실행 운영 안내

## 왜 회의가 실행되지 않았는가

Pages는 실제 운영 서버가 아닙니다. 로컬 앱에는 독립 Agent 골격이 있었지만 조사 도구/출처/구조화된 최종 권고와 실행 연결이 없었습니다. OpenAI 키·모델·단가도 미설정 상태였습니다. 상세 원인은 runtime-audit.md에 기록했습니다.

## 수정한 실행 경로

1. 서버 로그인 → `doctor`/대시보드에서 LIVE 준비 조건과 worker heartbeat 확인.
2. CEO 안건 → 회의 예산 승인 → 비서실장 계획.
3. CSO/CPO/CTO/CMO/COO가 각각 별도 Agent/Runner 호출로 조사. opinion 단계에서 실제 호스팅 web_search가 필요하며 미실행·출처 없음은 실패 처리. LIVE 실패 시 MOCK로 대체하지 않음.
4. 같은 독립 의견 스냅샷을 바탕으로 각 임원이 타인의 특정 주장에 검토/반론을 연결.
5. 비서실장: 사업 TOP 3, 수요 URL, 판단 점수/근거, 수익모델, 통화/기간/원가 가정, 위험, 실행 전략과 명확한 권고 작성.
6. 서버가 점수와 매출/원가/이익을 계산하고 범위/가정/출처를 검증. 출처 부족 시 모델이 확정이라고 해도 잠정 결론으로 강제. 점수는 통계가 아닌 AI 판단이며 재무 수치는 가정에 따른 추정.
7. CEO 결의안 승인 → 다섯 임원 업무 배분 → 업무별 유료 실행 예산 승인. 읽기 도구는 임원별 허용 목록/서버 인증을 통과.
8. 외부 쓰기 필요 시 모델이 구체적 payload를 제안 → 서버 검증 → 별도 CEO 변경 승인 → 영속 tool job → worker → 외부 API. 승인된 payload와 hash가 달라지면 차단. 성공 기록 후 CEO 산출물 검토. 실패/결과 불명은 자동 재전송하지 않음.

## 출처 검증의 의미

`researchSources.verification=RETRIEVED`는 공급자 검색 응답/인용에 그 URL이 등장했다는 뜻입니다. 모델 JSON의 URL은 UNVERIFIED입니다. `truthVerified=false`를 유지합니다. 출처가 존재하거나 여러 도메인에 등장한다는 이유만으로 시장 주장이 사실임을 보증하지 않습니다. `assessment`는 모델의 해석이며 독립 검증 결과가 아닙니다. 검색 일시, agent/run/project, 응답 ID와 검색 호출 수를 별도 저장합니다.

## 환경 설정

`.env.example`의 서버 전용 변수를 설정합니다. 키 원문은 브라우저나 채팅에 입력하지 않습니다.

- OPENAI_API_KEY / OPENAI_MODEL
- INPUT_USD_PER_MILLION / OUTPUT_USD_PER_MILLION / USD_KRW: 공급자 단가와 적용 환율. 다중 모델은 MODEL_PRICING_JSON에 모델별 단가.
- WEB_SEARCH_USD_PER_CALL: 실제 사용 도구 단가를 공식 가격표에서 확인. 모르면 LIVE 차단 상태 유지.
- SEARCH_TOKEN_RESERVE: 기본 128000. 검색 내용 토큰 추가 비용에 대한 보수적 예약이며 공급자 청구액의 절대 상한을 보장하지 않음.
- 회사 설정: TOP 3 구조화 보고서용 최대 출력 토큰을 6000 이상으로 설정. 기존 CEO 설정은 자동으로 올리지 않음.
- APP_ORIGIN: 실제 HTTPS 도메인의 정확한 origin. 기본 미설정 시 localhost/127.0.0.1만 허용.

`npm run doctor`는 구성/worker를 확인합니다. ready여도 모델 호환성·계정 요금 한도·네트워크·실제 검색 성공을 보증하지 않습니다.

예산 예약은 검색 호출 비용·도구 루프의 최대 모델 요청 수·추가 검색 토큰·설정된 출력 상한을 포함합니다. 서버의 추정 제어이며 공급자 측 강제 지출 한도 설정도 필요합니다. 응답 불명은 예약액을 유지합니다. API 재시도 0회입니다.

## 검증

`npm run typecheck`, `npm test`, `npm run build`, `npm run build:pages`. LIVE 프로토콜 통합 테스트는 실제 Agent/Runner를 실행하지만 HTTP 공급자/검색/외부 API 응답은 대역입니다. 유료 호출을 검증한 것으로 해석하지 않습니다.

실제 검증은 `CONFIRM_LIVE_TEST=YES`, 명시적인 `LIVE_TEST_BUDGET_KRW`, API 설정 후 `npm run test:live`로 실행합니다. 안건 → 6개 독립 실행 → 5개 검색 → 검토 → TOP 3 → 결의안/업무 생성까지 수행합니다. 업무 자체/외부 쓰기는 별도 승인을 기다립니다. 현재 사용자 지시로 유료 검증은 실행하지 않습니다.

## 별도 운영 서버 준비

Docker/Compose 파일은 web과 worker를 별도 프로세스로 실행하며 영속 named volume의 SQLite를 공유합니다. `docker compose up --build -d`. 기본 포트는 호스트 127.0.0.1:3001이고 HTTPS reverse proxy를 앞에 둡니다. APP_ORIGIN과 실제 서비스 인증을 설정합니다. `.dockerignore`로 비밀/로컬 DB를 이미지에서 제외합니다. 회사 DB는 단일 호스트/단일 볼륨에 한정되며 여러 호스트에서 공유하지 않습니다.

이 환경에는 Docker가 없어 컨테이너 실행/외부 HTTPS 운영은 미검증입니다. PostgreSQL 이관과 OAuth 동의 UI는 이번 수정 범위에 포함하지 않습니다. Pages는 계속 공개 체험판이며 서버를 가동하지 않습니다.

공식 참고: [OpenAI 웹 검색](https://developers.openai.com/api/docs/guides/tools-web-search), [Agents 실행](https://developers.openai.com/api/docs/guides/agents/running-agents).
