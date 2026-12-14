import test from 'node:test'
import assert from 'node:assert/strict'
import {queue,preview} from '../scripts/queue.mjs'
import {meta,search,lint} from '../scripts/meta.mjs'
const hour=3600000
const start=Date.parse('2030-01-01T00:00Z')
function setup(t){
  let now=start
  const q=queue(':memory:','12',()=>now)
  t.after(q.close)
  const batch={account:'12',posts:[{text:'學習寫程式',topic:'學習',source:'approved note',at:'2030-01-01T01:00Z',tag:'coding'}]}
  const writes=[]
  const api=async(path,params,write)=>{
    if(write)writes.push(path)
    switch(path){
      case 'me':return {id:'12'}
      case '12/threads_publishing_limit':return {data:[{quota_usage:1,config:{quota_total:250}}]}
      case '12/threads':assert.equal(params.topic_tag,'coding');return {id:'200'}
      case '200':return {status:'FINISHED'}
      case '12/threads_publish':assert.equal(params.creation_id,'200');return {id:'300'}
      case '300':return {id:'300',owner:{id:'12'},text:batch.posts[0].text,timestamp:batch.posts[0].at}
      case '300/insights':return {data:[{name:'views',values:[{value:now===start+25*hour?30:100}]}]}
      case '12/threads_insights':return {data:[{name:'followers_count',total_value:{value:now===start+25*hour?10:12}}]}
      default:throw Error('Unexpected request '+path)
    }
  }
  const hash=preview(batch).approval
  return {q,batch,hash,writes,api,advance:h=>now=start+h*hour,ready:()=>{q.approve(batch,hash);now+=hour}}
}
test('approval binds contents and account, rejects duplicate and late jobs',t=>{
  const {q,batch,hash,advance}=setup(t)
  assert.throws(()=>q.approve(batch,'fake'))
  assert.throws(()=>preview({...batch,posts:[{...batch.posts[0],text:' '}]}))
  const other={...batch,account:'13'}
  assert.throws(()=>q.approve(other,preview(other).approval))
  batch.posts[0].text+='!'
  assert.throws(()=>q.approve(batch,hash))
  advance(2)
  assert.throws(()=>q.approve(batch,preview(batch).approval))
  assert.equal(q.status().jobs.length,0)
})
test('concurrent cycles publish once, capture true observation windows',async t=>{
  const {ready,api,q,writes,advance,hash}=setup(t)
  ready()
  await Promise.all([q.tick(api),q.tick(api)])
  assert.deepEqual(writes,['12/threads','12/threads_publish'])
  advance(25);await q.collect(api)
  assert.equal(q.report(hash).posts[0].views7d,null)
  advance(169);await q.collect(api)
  const report=q.report(hash)
  assert.equal(report.posts[0].views7d,100)
  assert.equal(report.netFollowersDuringShownDates,2)
  assert.equal(report.posts[0].snapshots.length,2)
})
test('uncertain publish stays blocked until verified against media',async t=>{
  const {ready,api,q,writes}=setup(t)
  ready()
  await q.tick(async(...args)=>{
    const r=await api(...args)
    if(args[0]==='12/threads_publish')throw Error('lost response')
    return r
  })
  assert.equal(q.status().jobs[0].state,'unknown')
  await q.tick(async(p,...args)=>p==='200'?{status:'PUBLISHED'}:api(p,...args))
  assert.equal(q.status().jobs[0].state,'needs-id')
  await q.tick(api)
  assert.equal(writes.length,2)
  await assert.rejects(q.reconcile(api,1,'301'))
  await q.reconcile(api,1,'300')
  assert.equal(q.status().jobs[0].media,'300')
})
test('pause, mismatched identity, quota and cancellation block writes',async t=>{
  const {ready,api,q,writes}=setup(t)
  ready();q.pause(true);await q.tick(api);q.pause(false)
  await assert.rejects(q.tick(async()=>({id:'99'})))
  await q.tick(async p=>p==='me'?{id:'12'}:{data:[]})
  q.cancel(1);await q.tick(api)
  assert.equal(writes.length,0)
})
test('late jobs expire and missed metrics are never backfilled',async t=>{
  const {ready,api,q,writes,advance,hash}=setup(t)
  ready();advance(3);await q.tick(api)
  assert.equal(q.status().jobs[0].state,'expired')
  assert.equal(writes.length,0)
  assert.equal(q.report(hash).posts[0].views7d,null)
})
test('no late snapshots for a sent post',async t=>{
  const {ready,api,q,advance,hash}=setup(t)
  ready();await q.tick(api);advance(172);await q.collect(api)
  assert.deepEqual(q.report(hash).posts[0].snapshots,[])
})
test('Unicode draft limits and blank content',()=>{
  assert.equal(lint('文'.repeat(500)).length,500)
  assert.throws(()=>lint('文'.repeat(501)))
  assert.throws(()=>lint('😀'.repeat(126)))
  assert.throws(()=>lint(' \u200b'))
})
test('two search windows, two sorts, credentials never enter URL or error',async()=>{
  const client=meta('secret',async(url,init)=>{
    assert.equal(url.origin,'https://graph.threads.com')
    assert(!url.href.includes('secret'))
    assert.equal(init.headers.Authorization,'Bearer secret')
    return {ok:true,json:async()=>({data:[]})}
  })
  const {result}=await search(client,['AI'])
  assert.equal(result.length,4)
  assert.equal(result[0].since,result[2].until)
  const failed=meta('secret',async()=>{throw Error('secret')})
  await assert.rejects(failed('me'),e=>!e.message.includes('secret'))
})
