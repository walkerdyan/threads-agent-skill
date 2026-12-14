import {readFileSync} from 'node:fs'
import {discover,plan,review,compare} from './growth.mjs'
const [cmd,...args]=process.argv.slice(2)
import {meta,identity,search,lint} from './meta.mjs'
import {mkdirSync} from 'node:fs'
import {resolve,join} from 'node:path'
import {homedir} from 'node:os'
import {writeFileSync} from 'node:fs'
import {buildPolicy,demo} from './creator.mjs'
import {inspect,compareDrafts} from './human.mjs'
const read=file=>JSON.parse(readFileSync(file,'utf8').replace(/^\uFEFF/,''))
async function run(){
  if(!cmd||['help','--help','-h'].includes(cmd))return {
    offline:['demo [PROFILE]','init NEW_PROFILE','schedule PROFILE NEW_POLICY [YYYY-MM-DD]','policy FILE','preview FILE','discover FILE','plan A B C','review FILE [views|replies]','compare FILE [minimumGain]','lint FILE'],
    editorial:['human BEFORE.txt [AFTER.txt|-] [VOICE.json]'],
    modelOnly:['rehearse POLICY (uses model credits, no Meta requests)'],
    read:['whoami','search TERM...','status','report HASH [views|replies]','collect'],
    operating:['approve FILE HASH','tick','cycle','auto FILE HASH','pause','resume','cancel JOB','reconcile JOB MEDIA_ID'],
    warning:'Only approve or run workers after owner authorization. See references/operations.md.'}
  if(cmd==='init'||cmd==='schedule'){
    const file=cmd==='init'?args[0]:args[1]
    if(!file)throw Error('Specify a new output path outside the skill folder')
    const result=cmd==='init'?read(new URL('../examples/creator.json',import.meta.url)):buildPolicy(read(args[0]),args[2])
    writeFileSync(file,JSON.stringify(result,null,2)+'\n',{flag:'wx',mode:0o600})
    return {file,slots:result.slots?.length,published:false,authorized:false,next:cmd==='init'?'Customize the profile':'Preview the policy and obtain explicit approval'}
  }
  const api=()=>meta(process.env.THREADS_ACCESS_TOKEN)
  if(cmd==='human'){
    const before=readFileSync(args[0],'utf8'),options=args[2]?read(args[2]):{}
    return args[1]&&args[1]!=='-'?compareDrafts(before,readFileSync(args[1],'utf8'),options):inspect(before,options)
  }
  if(cmd==='rehearse'){
    const {rehearse}=await import('./rehearse.mjs')
    return rehearse(read(args[0]))
  }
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
        case 'report':return q.report(args[0],args[1])
        case 'cycle':return {publisher:await q.tick(api()),collector:await q.collect(api())}
        default:return await q[cmd](api())
      }
    }finally{q.close()}
  }
  if(cmd==='plan') return plan(args)
  if(cmd==='demo') return demo(read(args[0]??new URL('../examples/creator.json',import.meta.url)))
  if(!['discover','review','compare'].includes(cmd)) throw Error('Use demo, plan A B C, discover FILE, review FILE or compare FILE [minimumGain]')
  const data=read(args[0])
  if(!Array.isArray(data)) throw Error('Expected a JSON array')
  return cmd==='compare'?compare(data,args[1]?Number(args[1]):null):cmd==='review'?review(data,args[1]):discover(data)
}
try{console.log(JSON.stringify(await run(),null,2))}catch(e){console.error(e.message);process.exitCode=1}
