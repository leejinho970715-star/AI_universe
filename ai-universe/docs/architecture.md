# 아키텍처

브라우저 → Next.js API → SQLite WAL → 별도 worker → OpenAI Agents SDK. 외부 서비스 쓰기는 CEO API → 승인 게이트웨이 → 고정 REST 호스트 경로를 사용합니다. 모델은 자격증명이나 임의 도구 접근 권한을 갖지 않습니다.

## 실행

Chief of Staff는 계획/종합을 담당합니다. 각 전문 임원은 개별 Agent 객체와 별도 시스템 지침·호출·출력을 갖습니다. 동일 라운드의 모든 임원에게 이전 라운드의 동일한 메시지 스냅샷을 전달하여 순서 편향을 줄입니다. 단일 LLM이 여러 역할의 대사를 만드는 구현이 아닙니다. Mock 모드만 테스트 fixture를 사용하며 UI에서 구분합니다.

업무는 목표/담당자/인수 조건/의존성/산출물을 갖습니다. 중복 제목·존재하지 않는 의존성·자기 의존성·순환을 거부합니다. 결의안 승인 후 READY → IN_PROGRESS → REVIEW → CEO 검토 → COMPLETED로 이동합니다. 외부 쓰기는 별도 승인 요청입니다.

## 데이터 모델

`src/lib/db.ts`가 21개 SQLite 테이블을 초기화합니다. 각 레코드는 고유 ID와 생성/수정 시각, 버전, JSON 데이터를 저장합니다. 관계 ID는 서비스 레이어가 검증합니다. DB 외래키 강제 관계형 스키마/Prisma는 미적용입니다.

| 테이블 | 책임 |
| --- | --- |
| users / agents / departments | CEO, 임원, 소속/상급자/모델/예산 |
| projects / tasks | 목표, 예산, 담당자, 상태, 의존 업무 ID 배열 |
| meetings / messages / decisions | 안건, 참석자, 단계별 발언, 이견, 결의안 |
| approvals / executions | 범위 해시, 만료, CEO 결정, 단회 소비, 외부 결과 |
| runs / usage | 독립 호출, 캐시 키, 실패, 토큰, 비용 예약/정산 |
| integrations / credentialsMetadata | 연결 검증 상태; 비밀 원문은 저장하지 않음 |
| documents | 공유 지식, 산출물, 낙관적 버전 잠금 |
| jobs / schedules | 영속 실행 큐, lease, 재시작 복구, 반복 일정 |
| settings / audit | 실행 통제, 회사 예산, 결정/실행 감사 |

## 승인 경계

정규화 JSON에 대한 SHA-256이 작업 종류, 대상, payload, 실행자에 묶입니다. 소비와 실행 레코드 생성은 단일 BEGIN IMMEDIATE 트랜잭션입니다. 소비 이후 작업 내용 변경이나 재사용을 거부합니다. 결과 불명은 UNKNOWN으로 남기며 재전송하지 않습니다. LEVEL 3 작업은 엔드포인트/작업 목록 자체가 없습니다.

## 비용

모델 호출 전 시스템 지침·입력 UTF-8 byte 수 + 구조화 스키마 여유분으로 보수적 입력 상한을 계산하고 최대 출력 토큰과 함께 예약합니다. 공급자 응답 토큰으로 추정치 정산합니다. 캐시 할인/부가 도구 요금·실청구 조회는 지원하지 않습니다. 실패 시 예약액을 유지합니다. 단가와 환율 미설정 시 실제 실행을 거부합니다. SDK/API 자동 재시도는 0회입니다.

## 복구

작업 claim과 스케줄 회차 등록은 DB 트랜잭션입니다. 완료 단계는 고유 run key로 캐시합니다. 작업 lease는 최대 작업 시간보다 길게 설정합니다. 만료된 실행은 자동 재호출하지 않고 NEEDS_REVIEW로 전환합니다. 운영자는 외부 결과/예약 비용을 검토하고 새 요청을 생성합니다.

## 공식 참고

- [OpenAI SDK 실행](https://developers.openai.com/api/docs/guides/agents/running-agents)
- [Codex standalone 커스텀 에이전트](https://learn.chatgpt.com/docs/agent-configuration/subagents)
- [GitHub Issues](https://docs.github.com/en/rest/issues/issues)
- [Gmail REST](https://developers.google.com/workspace/gmail/api/reference/rest)
- [Calendar 일정 생성](https://developers.google.com/workspace/calendar/api/v3/reference/events/insert)
- [Figma 댓글](https://developers.figma.com/docs/rest-api/comments-endpoints/)
