import {queue} from './queue.mjs'
import {autopilot,policyPreview} from './autopilot.mjs'

// Exercise the real planner and reviewer without a live account or persistent queue.
export async function rehearse(policy,ask){
  policyPreview(policy)
  const p={...policy,account:'1',search:false}
  const clock=()=>Date.parse(p.slots[0])-3600000
  const q=queue(':memory:',p.account,clock)
  try{
    const fake=async path=>{
      if(path!=='me')throw Error('Rehearsals cannot contact Meta')
      return {id:p.account}
    }
    const result=await autopilot(q,fake,p,policyPreview(p).authorization,ask,clock)
    return {mode:'rehearsal',published:false,persisted:false,marketSearch:false,
      result:result.action==='scheduled'?'draft passed review':result.action,
      error:result.error,draft:q.status().jobs[0]?.draft}
  }finally{q.close()}
}
