import {all,get,update,config,audit,safeError} from '../lib/db';
import {runTask} from '../orchestration/engine';

/** Only explicit MOCK tasks can run inside a short serverless request. */
export async function runHostedMockTasks() {
  if(config().paused)return;
  for(const job of all('jobs').filter(j=>j.kind==='task'&&j.status==='QUEUED'&&j.payload?.mode==='mock').slice(0,10)) {
    if(get('tasks',job.taskId).dependencies.some((id:string)=>get('tasks',id).status!=='COMPLETED'))continue;
    update('jobs',job.id,{status:'RUNNING',attempts:(job.attempts||0)+1});
    try{await runTask(job,undefined,AbortSignal.timeout(10000));}
    catch(e){update('jobs',job.id,{status:'FAILED',error:safeError(e)});update('tasks',job.taskId,{status:'FAILED',error:safeError(e)});audit('hosted.mock.failed',job.id);}
  }
}
