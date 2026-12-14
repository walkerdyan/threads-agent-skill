import {compare} from './growth.mjs'
import {fileURLToPath} from 'node:url'
import {resolve} from 'node:path'
import {readFileSync} from 'node:fs'

if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  try{
    const rows=JSON.parse(readFileSync(process.argv[2],'utf8').replace(/^\uFEFF/,''))
    console.log(JSON.stringify(discussion(rows,process.argv[3]),null,2))
  }catch(e){console.error(e.message);process.exitCode=1}
}

// The caller pre-registers matched pairs. No scores are inferred from prose.
export function discussion(rows,metric='views'){
  if(!Array.isArray(rows)||!['views','replies'].includes(metric))throw Error('Expected rows and views or replies')
  const ids=new Set(),pairs=new Map()
  const string=s=>typeof s==='string'&&s.trim()
  for(const r of rows){
    if(![r.id,r.topic].every(string)||ids.has(r.id)||!/^L[0-3]$/.test(r.level)||typeof r.reply!=='boolean')throw Error('Invalid or duplicate post')
    ids.add(r.id)
    if(r.reply||r.pair==null)continue
    if(![r.pair,r.slot].every(string)||!['a','b'].includes(r.arm))throw Error('Declare pair, matched slot and arm')
    const count=r[metric+'7d']
    if(count!==null&&(!Number.isSafeInteger(count)||count<0))throw Error('Expected seven-day count or null')
    const pair=pairs.get(r.pair)??{}
    if(pair[r.arm])throw Error('Duplicate arm')
    pair[r.arm]=r
    pairs.set(r.pair,pair)
  }
  const counts=[]
  let control=null,variant=null
  for(const {a,b} of pairs.values()){
    if(!a||!b)return {next:'insufficient data'}
    control??=a.level
    variant??=b.level
    if(a.topic!==b.topic||a.slot!==b.slot||a.level===b.level||a.level!==control||b.level!==variant)
      throw Error('Mismatched topic, slot or levels')
    counts.push({a:a[metric+'7d'],b:b[metric+'7d']})
  }
  const result=compare(counts)
  return {metric,control,variant,pairs:counts.length,...result,
    nextTest:result.next==='replicate'?variant:null}
}
