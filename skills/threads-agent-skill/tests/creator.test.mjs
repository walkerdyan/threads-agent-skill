import test from 'node:test'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {tmpdir} from 'node:os'
import {mkdtempSync,rmSync,readFileSync} from 'node:fs'
import {join} from 'node:path'
import {buildPolicy,demo} from '../scripts/creator.mjs'
import {autopilot,policyPreview,summarize} from '../scripts/autopilot.mjs'
import {queue} from '../scripts/queue.mjs'
import {rehearse} from '../scripts/rehearse.mjs'
import kitchen from '../examples/creator.json' with {type:'json'}
import photo from '../examples/photography.json' with {type:'json'}
const now=Date.parse('2026-01-01T12:00Z')

test('rehearsal keeps language, skips live search and never persists approval',async()=>{
  const p=buildPolicy({...photo,search:true},undefined,now)
  const results=await rehearse(p,(_,__,context)=>{
    assert.equal(context.language,'es-MX')
    if(context.text)return {pass:true}
    assert.equal(context.goal,'replies')
    assert.equal(context.research,'disabled')
    return {topic:'Luz',text:'Prueba la luz de la ventana.',reason:'Práctica'}
  })
  assert.equal(results.draft.topic,'Luz')
  assert.equal(results.published,false)
  assert.equal(results.persisted,false)
})

test('creator samples use different audiences, goals and local dates',()=>{
  const a=demo(kitchen,now),b=demo(photo,now)
  assert.equal(a.results.priority,'Pantry ideas')
  assert.equal(b.results.priority,'Color')
  assert.equal(b.results.metric,'replies7d')
  assert.equal(b.slots[0].at,'2026-01-02T19:15:00-06:00')
  assert.equal(a.slots.length,9)
})
test('scheduled wall clock tracks London DST and Kathmandu fractional offsets',()=>{
  const p=buildPolicy(kitchen,'2026-03-23',now)
  assert.match(p.slots[0],/18:30:00\+00:00$/)
  assert.match(p.slots[3],/18:30:00\+01:00$/)
  assert.match(buildPolicy({...kitchen,timeZone:'Asia/Kathmandu'},undefined,now).slots[0],/\+05:45$/)
})
test('invalid settings and skipped or repeated hours fail closed',()=>{
  const p={...kitchen,time:'01:30',weekdays:['Sun']}
  for(const date of ['2026-03-29','2026-10-25','2026-02-30'])assert.throws(()=>buildPolicy(p,date,now))
  for(const prop of [{timeZone:'No/Place'},{language:'invalid tag'},{goal:'likes'},{onSearchDenied:'continue'}])
    assert.throws(()=>buildPolicy({...p,...prop},undefined,now))
})
test('offline setup is non-destructive and produces a previewable policy',t=>{
  const cwd=mkdtempSync(join(tmpdir(),'threads-creator-'))
  t.after(()=>rmSync(cwd,{recursive:true,force:true}))
  const cli=fileURLToPath(new URL('../scripts/cli.mjs',import.meta.url))
  const call=(...args)=>JSON.parse(execFileSync(process.execPath,[cli,...args],{cwd,encoding:'utf8',stdio:'pipe'}))
  assert.equal(call('init','my.json').authorized,false)
  assert.throws(()=>call('init','my.json'))
  assert.equal(call('schedule','my.json','policy.json').slots,9)
  const p=JSON.parse(readFileSync(join(cwd,'policy.json'),'utf8'))
  assert.equal(call('policy','policy.json').authorization,policyPreview(p).authorization)
})
test('Arabic and Spanish question cues count distinct authors',()=>{
  const [s]=summarize([{samples:[{username:'a',text:'متى؟'},{username:'b',text:'¿Dónde?'},{username:'a',text:'ماذا؟'}]}])
  assert.equal(s.questionAuthors,2)
})
for(const [mode,code,expected] of [['own-data',10,'scheduled'],['stop',10,'slot skipped'],['own-data',190,'slot skipped']]){
  test('Japanese crafts: search denial '+code+' / '+mode,async t=>{
    const p=buildPolicy({...kitchen,search:true,onSearchDenied:mode,language:'ja-JP',timeZone:'Asia/Tokyo',
      audience:'折り紙の初心者',voice:'わかりやすく',topics:[{name:'折り紙',keyword:'折り紙',evidence:'正方形の紙を半分に折ります。'}]},undefined,now)
    const clock=()=>Date.parse(p.slots[0])-600000
    const q=queue(':memory:',p.account,clock)
    t.after(q.close)
    let called=0
    const ask=(runner,instruction,data)=>{
      called++
      assert.equal(data.language,'ja-JP')
      if(called===2)return {pass:true}
      assert.match(data.research,/denied/)
      assert.deepEqual(data.market,[])
      return {topic:'折り紙',text:'正方形の紙を半分に折ってみましょう。',reason:'資料から'}
    }
    const api=async path=>{
      if(path==='me')return {id:p.account}
      throw Object.assign(Error('denied'),{code,httpStatus:403})
    }
    const result=await autopilot(q,api,p,policyPreview(p).authorization,ask,clock)
    assert.equal(result.action,expected)
    assert.equal(called,expected==='scheduled'?2:0)
  })
}
