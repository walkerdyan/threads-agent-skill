import {readFileSync} from 'node:fs'
import {discover,plan,review,compare} from './growth.mjs'
const [cmd,...args]=process.argv.slice(2)
import {meta,identity,search,lint} from './meta.mjs'
import {mkdirSync} from 'node:fs'
import {resolve,join} from 'node:path'
import {homedir} from 'node:os'
const read=file=>JSON.parse(readFileSync(file,'utf8').replace(/^\uFEFF/,''))
async function run(){
  const api=()=>meta(process.env.THREADS_ACCESS_TOKEN)
  if(cmd==='whoami')return api()('me',{fields:'id,username'})
  if(cmd==='lint')return lint(readFileSync(args[0],'utf8'))
  if(cmd==='preview')return (await import('./queue.mjs')).preview(read(args[0]))
  if(cmd==='policy')return (await import('./autopilot.mjs')).policyPreview(read(args[0]))
  const account=process.env.THREADS_ACCOUNT_ID
  if(cmd==='search'){
    const client=api()
    await identity(client,account)
    return search(client,args)
  }
  if(['approve','status','cancel','pause','resume','tick','collect','report','reconcile','cycle','auto'].includes(cmd)){
    const {queue}=await import('./queue.mjs')
    const dir=resolve(process.env.THREADS_STATE_DIR||join(homedir(),'.threads-agent'))
    mkdirSync(dir,{recursive:true,mode:0o700})
    const q=queue(join(dir,'state.sqlite'),account)
    try{
      switch(cmd){
        case 'auto':{
          const {autopilot,policyPreview}=await import('./autopilot.mjs')
          const policy=read(args[0])
          if(policyPreview(policy).authorization!==args[1]||policy.account!==account)throw Error('Policy mismatch')
          const client=api()
          const collector=await q.collect(client)
          const publisher=await q.tick(client)
          return {collector,publisher,planner:await autopilot(q,client,policy,args[1])}
        }
        case 'approve':return q.approve(read(args[0]),args[1])
        case 'status':return q.status()
        case 'cancel':return q.cancel(Number(args[0]))
        case 'pause':case 'resume':return q.pause(cmd==='pause')
        case 'reconcile':return await q.reconcile(api(),Number(args[0]),args[1])
        case 'report':return q.report(args[0])
        case 'cycle':return {publisher:await q.tick(api()),collector:await q.collect(api())}
        default:return await q[cmd](api())
      }
    }finally{q.close()}
  }
  if(cmd==='plan') return plan(args)
  if(cmd==='demo') return {
    synthetic:true,
    slots:plan(['AI tools','Student projects','Debugging']),
    results:review([130,300,40,340,60,120,50,170,290].map((views7d,i)=>({
      topic:plan(['AI tools','Student projects','Debugging'])[i].topic,id:String(i),views7d
    }))),
    tagTrial:compare([{a:100,b:120},{a:110,b:150},{a:90,b:87}])
  }
  if(!['discover','review','compare'].includes(cmd)) throw Error('Use demo, plan A B C, discover FILE, review FILE or compare FILE [minimumGain]')
  const data=read(args[0])
  if(!Array.isArray(data)) throw Error('Expected a JSON array')
  return cmd==='compare'?compare(data,args[1]?Number(args[1]):null):cmd==='review'?review(data):discover(data)
}
try{console.log(JSON.stringify(await run(),null,2))}catch(e){console.error(e.message);process.exitCode=1}
