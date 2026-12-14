import test from 'node:test'
import assert from 'node:assert/strict'
import {plan,review,discover,compare} from '../scripts/growth.mjs'

test('each topic appears on each weekday once',()=>{
  const slots=plan(['A','B','C'])
  assert.equal(new Set(slots.map(s=>s.topic+s.weekday)).size,9)
  assert.throws(()=>plan(['A','A','B']))
})
test('overlap in recent and top cannot create fake demand',()=>{
  const sample={id:'1',author:'x',date:'2026-01-10',topic:'AI',kind:'question'}
  const [r]=discover([sample,sample,{...sample,id:'2'}])
  assert.equal(r.authors,1)
  assert.equal(r.action,'collect more evidence')
})
test('missing data and single viral posts do not win',()=>{
  const rows=[1,1,20000,20,25,28].map((views7d,i)=>({id:String(i),views7d,topic:i<3?'A':'B'}))
  assert.equal(review(rows).priority,'B')
  assert.equal(review([...rows,{id:'z',topic:'B'}]).priority,null)
  assert.throws(()=>review([...rows,rows[0]]))
})
test('paired trial decides only whether to replicate',()=>{
  const run=(a,bs,t)=>compare(bs.map(b=>({a,b})),t).next
  assert.equal(run(100,[120,120,90]),'replicate')
  assert.equal(run(100,[100,99,10000]),'retain control')
  assert.equal(run(100,[200,null,200]),'insufficient data')
  assert.equal(run(0,[2,3,4],3),'replicate')
  assert.match(run(0,[2,3,4]),/absolute/)
})
