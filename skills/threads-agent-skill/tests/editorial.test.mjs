import test from 'node:test'
import assert from 'node:assert/strict'
import {inspect,compareDrafts,clean} from '../scripts/human.mjs'
import {preview} from '../scripts/queue.mjs'
import {rehearse} from '../scripts/rehearse.mjs'
import policy from '../examples/policy.json' with {type:'json'}
import batch from '../examples/batch.json' with {type:'json'}

test('five checks, author examples and preserved words',()=>{
  const options={keep:['先講喔'],samples:['先講喔，我有話要說。']}
  const r=compareDrafts('先講喔，值得注意的是，花 3 天。','先講喔，花 3 天。',options)
  assert.equal(Object.keys(r.before).length,5)
  assert.equal(r.before.stock.length,1)
  assert.equal(r.after.stock.length,0)
  assert.equal(r.before.voice.examples.length,1)
  assert.deepEqual(r.missingKeep,[])
  assert.equal(r.anchorsChanged,false)
  assert.equal(inspect('Cabe destacar que llueve.').stock.length,1)
  assert.equal(inspect('A game-changer',{keep:['game-changer']}).stock.length,0)
  assert.throws(()=>inspect('text',{keep:'oops'}))
})
test('preserve meaningful controls and flag lost anchors',()=>{
  const text='👩‍💻 فارسی می‌روم\u200b'
  assert.equal(clean('\uFEFF'+text),text)
  assert.equal(inspect(text).hidden,1)
  const r=compareDrafts('先講喔「原話」3% https://example.org','「原話」5% https://example.org',{keep:['先講喔']})
  assert.equal(r.anchorsChanged,true)
  assert.deepEqual(r.missingKeep,['先講喔'])
  assert.throws(()=>inspect('  \u200b'))
})
test('style checks cannot mutate already approved text or hashes',()=>{
  const output=preview(batch)
  assert.equal(output.posts[0].text,batch.posts[0].text)
  assert.equal(output.approval,'afe3a8e92c81d710fcee3b6c260dbf87487edb1bb537b29da4687f8a99ba226e')
  assert.equal(output.styleChecks.length,1)
})
test('independent reviewer sees style flags and can reject without an extra call',async()=>{
  let calls=0
  const result=await rehearse({...policy,keep:['先講喔'],samples:['先講喔。']},(_,__,data)=>{
    if(++calls===1)return {topic:policy.topics[0].name,text:'值得一提的是，先跑測試。',reason:'test'}
    assert.equal(data.styleChecks.stock.length,1)
    assert.equal(data.styleChecks.voice.examples.length,1)
    return {pass:false}
  })
  assert.equal(calls,2)
  assert.equal(result.result,'review rejected')
})
