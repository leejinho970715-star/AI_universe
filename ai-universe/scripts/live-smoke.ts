import {seed} from '../src/agents/registry';
import {all,get} from '../src/lib/db';
import {createMeeting,runMeeting,queueTasks} from '../src/orchestration/engine';
import {decide,consumeApproval} from '../src/approvals/service';
seed();
if(process.env.CONFIRM_LIVE_TEST!=='YES'||!process.env.OPENAI_API_KEY||!process.env.OPENAI_MODEL){console.log('SKIPPED: 실제 모델 통합 검증 미수행. 키/모델 설정과 CONFIRM_LIVE_TEST=YES가 필요합니다. 이 명령은 유료 모델·검색을 호출합니다.');process.exit(0);}
const limit=Number(process.env.LIVE_TEST_BUDGET_KRW);if(!Number.isFinite(limit)||limit<=0)throw new Error('LIVE_TEST_BUDGET_KRW로 승인할 한도를 명시하세요');
const job=createMeeting('한국 중소기업을 위한 신사업 후보 3개를 실제 출처로 조사하고 사업성·원가 가정·위험·실행 전략을 비교하라.','live',limit,'live-smoke:'+Date.now());
const a=all('approvals').find(a=>a.kind==='ai_budget'&&a.target===job.id)!;decide(a.id,'APPROVED','운영자가 명시적으로 실행한 예산 한도 통합 검증');
await runMeeting(get('jobs',job.id));
const decision=all('decisions').find(d=>d.meetingId===job.meetingId)!;
if(!decision.report||decision.report.opportunities.length!==3)throw new Error('TOP 3 보고서 누락');
if(new Set(all('runs').filter(r=>r.jobId===job.id&&r.mode==='live').map(r=>r.agentId)).size!==6)throw new Error('6개 독립 에이전트 실행 누락');
const approval=all('approvals').find(a=>a.kind==='decision'&&a.target===decision.id)!;decide(approval.id,'APPROVED','회의 결론/업무 생성 통합 검증');consumeApproval(approval.id,'decision',approval.target,approval.payload,approval.agentId);queueTasks(decision.id);
console.log(JSON.stringify({status:'LIVE_MEETING_VERIFIED',meetingId:job.meetingId,reportStatus:decision.report.status,agentRuns:all('runs').filter(r=>r.jobId===job.id).length,tasks:all('tasks').filter(t=>t.projectId===job.projectId).length,note:'개별 업무 AI 호출·외부 쓰기는 별도 예산/변경 승인 대기이며 이 명령에서 실행하지 않습니다.'},null,2));
