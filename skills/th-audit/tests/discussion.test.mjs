import test from 'node:test'
import assert from 'node:assert/strict'
import {discussion} from '../scripts/discussion.mjs'
const rows=Array.from({length:6},(_,i)=>({id:String(i),topic:'food',level:i%2?'L2':'L1',reply:false,
  pair:String(i>>1),arm:i%2?'b':'a',slot:'Tue 18 UTC',views7d:i%2?140:100,replies7d:1}))
test('repeat a useful contrast only with complete matched outcomes',()=>{
  assert.equal(discussion(rows).nextTest,'L2')
  assert.equal(discussion(rows,'replies').nextTest,null)
  assert.equal(discussion(rows.slice(1)).next,'insufficient data')
  assert.equal(discussion([{...rows[0],views7d:null},...rows.slice(1)]).nextTest,null)
  assert.equal(discussion(rows.map(r=>({...r,reply:true}))).nextTest,null)
})
test('do not pool incompatible trials',()=>{
  for(const patch of [{id:'1'},{topic:'different'},{level:'L4'},{slot:'Fri 18 UTC'},{arm:'b'}])
    assert.throws(()=>discussion([{...rows[0],...patch},...rows.slice(1)]))
})
