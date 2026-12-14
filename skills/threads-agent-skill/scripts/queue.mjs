import { DatabaseSync } from 'node:sqlite'
import { createHash } from 'node:crypto'
import { id,identity,insights,lint } from './meta.mjs'
import { review } from './growth.mjs'
import { inspect } from './human.mjs'

const hour=3600000
const digest=row=>createHash('sha256').update(JSON.stringify(row)).digest('hex')
const contentKey=text=>digest(text.normalize('NFKC').replace(/[\s\p{Cf}]/gu,''))
const required=(s)=>typeof s==='string'&&s.trim()

export function preview(batch){
  id(batch.account)
  if(!Array.isArray(batch.posts)||!batch.posts.length||batch.posts.length>9) throw Error('Expected 1–9 posts')
  const seen=new Set()
  let prev=-Infinity
  const posts=batch.posts.map(p=>{
    if(![p.topic,p.source,p.at].every(required)||!/(Z|[+-]\d\d:\d\d)$/.test(p.at)) throw Error('Require topic, source, at with time zone')
    const at=Date.parse(p.at)
    if(!Number.isFinite(at)||at-prev<24*hour) throw Error('Use chronological slots at least 24 hours apart')
    prev=at
    lint(p.text)
    if(seen.has(contentKey(p.text))) throw Error('Duplicate draft')
    seen.add(contentKey(p.text))
    if(p.tag!==undefined && (!required(p.tag)||/[.#\n\r]/.test(p.tag))) throw Error('Invalid topic tag')
    return {topic:p.topic,source:p.source,text:p.text,at:new Date(at).toISOString(),tag:p.tag??null}
  })
  const payload={account:batch.account,posts}
  return {...payload,approval:digest(payload),styleChecks:posts.map(p=>inspect(p.text))}
}

export function queue(file,account,clock=Date.now){
  id(account)
  const db=new DatabaseSync(file)
  db.exec(`PRAGMA busy_timeout=5000;
    CREATE TABLE IF NOT EXISTS control(account TEXT PRIMARY KEY,paused INTEGER DEFAULT 0);
    CREATE TABLE IF NOT EXISTS attempts(account TEXT,policy TEXT,slot TEXT,PRIMARY KEY(account,policy,slot));
    CREATE TABLE IF NOT EXISTS jobs(
      job INTEGER PRIMARY KEY,account TEXT,batch TEXT,draft TEXT,key TEXT,due INTEGER,
      state TEXT,container TEXT,media TEXT,sent INTEGER,failure TEXT,
      UNIQUE(account,key),UNIQUE(account,media));
    CREATE TABLE IF NOT EXISTS observations(
      job INTEGER,age INTEGER,recorded INTEGER,metrics TEXT,PRIMARY KEY(job,age));
    CREATE TABLE IF NOT EXISTS audience(account TEXT,day TEXT,followers INTEGER,PRIMARY KEY(account,day));`)
  const run=(sql,...args)=>db.prepare(sql).run(...args)
  const rows=(sql,...args)=>db.prepare(sql).all(...args)
  const get=(sql,...args)=>db.prepare(sql).get(...args)
  run('INSERT OR IGNORE INTO control(account) VALUES(?)',account)
  const paused=()=>!!get('SELECT paused FROM control WHERE account=?',account).paused
  const jobs=()=>rows('SELECT * FROM jobs WHERE account=? ORDER BY due',account)
  function transaction(fn){
    db.exec('BEGIN IMMEDIATE')
    try {const r=fn();db.exec('COMMIT');return r}
    catch(e){db.exec('ROLLBACK');throw e}
  }
  function approve(batch,hash){
    const data=preview(batch)
    if(data.account!==account||data.approval!==hash) throw Error('Preview hash or account mismatch')
    return transaction(()=>{
      for(const p of data.posts){
        const due=Date.parse(p.at)
        if(due<=clock()||due>clock()+31*24*hour) throw Error('Approve future slots within 31 days')
        if(get("SELECT job FROM jobs WHERE account=? AND state NOT IN ('cancelled','expired') AND abs(due-?)<?",account,due,24*hour)) throw Error('Slot conflict')
        run("INSERT INTO jobs(account,batch,draft,key,due,state) VALUES(?,?,?,?,?,'queued')",account,hash,JSON.stringify(p),contentKey(p.text),due)
      }
      return {approved:data.posts.length,batch:hash,paused:paused()}
    })
  }
  function cancel(job){
    const {changes}=run("UPDATE jobs SET state='cancelled' WHERE account=? AND job=? AND state IN ('queued','creating','waiting')",account,job)
    if(!changes)throw Error('Not cancellable. Check remote status.')
    return {cancelled:job}
  }
  function change(job,from,to,fields={}){
    const sets=Object.keys(fields).map(k=>k+'=?')
    return run('UPDATE jobs SET '+['state=?',...sets].join(',')+' WHERE account=? AND job=? AND state=?',to,...Object.values(fields),account,job,from).changes===1
  }
  function validJob(row){
    const posts=rows('SELECT draft FROM jobs WHERE account=? AND batch=? ORDER BY due',account,row.batch).map(r=>JSON.parse(r.draft))
    if(digest({account,posts})!==row.batch||Date.parse(JSON.parse(row.draft).at)!==row.due) throw Error('Batch changed, refusing write')
  }
  async function tick(api){
    if(paused())return {paused:true}
    await identity(api,account)
    const events=[]
    for(const row of jobs()){
      const {job,due,state,container}=row
      if(due>clock()||paused()) continue
      try{
        if(['publishing','unknown'].includes(state)){
          const result=await api(id(container),{fields:'status'})
          if(result.status==='PUBLISHED') change(job,state,'needs-id')
          events.push({job,remote:result.status,action:'No retry. Verify media ID.'})
          continue
        }
        if(!['queued','waiting'].includes(state))continue
        if(clock()-due>=hour){change(job,state,'expired');continue}
        validJob(row)
        const limits=await api(account+'/threads_publishing_limit',{fields:'quota_usage,config'})
        const quota=limits.data?.[0]
        if(!(Number.isInteger(quota?.quota_usage)&&quota.quota_usage<quota.config?.quota_total))throw Error('Quota exhausted or unknown')
        if(paused()||clock()-due>=hour)continue
        let cid=container
        if(state==='queued'){
          if(!change(job,state,'creating'))continue
          const p=JSON.parse(row.draft)
          const form={media_type:'TEXT',text:p.text}
          if(p.tag)form.topic_tag=p.tag
          cid=id((await api(account+'/threads',form,true)).id)
          if(!change(job,'creating','waiting',{container:cid,failure:null}))continue
        }
        const {status}=await api(id(cid),{fields:'status'})
        if(status==='PUBLISHED'){change(job,'waiting','needs-id');continue}
        if(['ERROR','EXPIRED'].includes(status)){change(job,'waiting','failed',{failure:status});continue}
        if(status!=='FINISHED'||paused()||clock()-due>=hour)continue
        const claimed=transaction(()=>{
          if(paused())return false
          validJob(row)
          return change(job,'waiting','publishing')
        })
        if(!claimed)continue
        const media=id((await api(account+'/threads_publish',{creation_id:cid},true)).id)
        change(job,'publishing','sent',{media,sent:clock(),failure:null})
        events.push({job,media})
      }catch(e){
        change(job,'publishing','unknown')
        run('UPDATE jobs SET failure=? WHERE account=? AND job=?',e.message,account,job)
        events.push({job,error:e.message})
      }
    }
    return {events,states:jobs().map(({job,state})=>({job,state}))}
  }
  async function reconcile(api,job,media){
    await identity(api,account)
    const row=get('SELECT * FROM jobs WHERE account=? AND job=?',account,job)
    if(!['unknown','publishing','needs-id'].includes(row?.state)) throw Error('No uncertain publish')
    const post=await api(id(media),{fields:'id,text,owner,timestamp'})
    const sent=Date.parse(post.timestamp)
    if(post.id!==media||(post.owner?.id??post.owner)!==account||post.text!==JSON.parse(row.draft).text||!Number.isFinite(sent)||Math.abs(sent-row.due)>hour) throw Error('Media mismatch')
    if(!change(job,row.state,'sent',{media,sent,failure:null})) throw Error('State changed')
    return {job,media}
  }
  async function collect(api){
    await identity(api,account)
    const errors=[]
    for(const {job,media,sent} of jobs()){
      if(!media)continue
      for(const age of [24,168]){
        const delay=clock()-sent-age*hour
        if(delay<0||delay>=hour||get('SELECT job FROM observations WHERE job=? AND age=?',job,age))continue
        try{
          const metrics=await insights(api,media)
          if(metrics.views===null)throw Error('Missing views')
          run('INSERT OR IGNORE INTO observations VALUES(?,?,?,?)',job,age,clock(),JSON.stringify(metrics))
        }catch(e){errors.push({job,error:e.message})}
      }
    }
    const day=new Date(clock()).toISOString().slice(0,10)
    if(!get('SELECT day FROM audience WHERE account=? AND day=?',account,day)){
      try{
        const {data}=await api(account+'/threads_insights',{metric:'followers_count'})
        const followers=data?.[0]?.total_value?.value??data?.[0]?.values?.[0]?.value
        if(!Number.isSafeInteger(followers)||followers<0)throw Error('Missing follower count')
        run('INSERT OR IGNORE INTO audience VALUES(?,?,?)',account,day,followers)
      }catch(e){errors.push({error:e.message})}
    }
    return {errors}
  }
  function report(batch,goal='views'){
    if(!batch)throw Error('Specify batch hash from status')
    const posts=jobs().filter(r=>r.batch===batch).map(r=>{
      const snapshots=rows('SELECT * FROM observations WHERE job=?',r.job).map(s=>({age:s.age,recorded:s.recorded,...JSON.parse(s.metrics)}))
      return {id:String(r.job),topic:JSON.parse(r.draft).topic,media:r.media,state:r.state,snapshots,
        views7d:snapshots.find(s=>s.age===168)?.views??null,replies7d:snapshots.find(s=>s.age===168)?.replies??null}
    })
    if(!posts.length)throw Error('Unknown batch')
    const audience=rows('SELECT day,followers FROM audience WHERE account=? ORDER BY day DESC LIMIT 8',account).reverse()
    const net=audience.length>=2?audience.at(-1).followers-audience[0].followers:null
    return {account,batch,posts,audience,netFollowersDuringShownDates:net,...review(posts,goal)}
  }
  return {approve,cancel,tick,reconcile,collect,report,close:()=>db.close(),
    reserve(policy,slot,max){
      return transaction(()=>{
        if(paused()||get('SELECT count(*) AS n FROM attempts WHERE account=? AND policy=?',account,policy).n>=max)return false
        return run('INSERT OR IGNORE INTO attempts VALUES(?,?,?)',account,policy,slot).changes===1
      })
    },
    status:()=>({account,paused:paused(),jobs:jobs().map(r=>({...r,draft:JSON.parse(r.draft)}))}),
    pause(value){run('UPDATE control SET paused=? WHERE account=?',Number(value),account);return {paused:paused()}}}
}
