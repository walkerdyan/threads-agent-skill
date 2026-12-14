import {readFileSync} from 'node:fs'
import {lint} from './length.mjs'
import {inspect} from './human.mjs'
try{
  const parts=readFileSync(process.argv[2],'utf8').split(/^[ \t]*---[ \t]*\r?$/m).map(s=>s.trim())
  const seen=new Set()
  const report=parts.map((part,i)=>{
    const key=part.normalize('NFKC').replace(/[\s\p{Cf}]/gu,'')
    try{
      const length=lint(part)
      if(seen.has(key))throw Error('Duplicate part')
      seen.add(key)
      return {part:i+1,opening:part.split(/\r?\n/)[0],...length,checks:inspect(part)}
    }catch(e){process.exitCode=1;return {part:i+1,error:e.message}}
  })
  console.log(JSON.stringify(report,null,2))
}catch(e){console.error(e.message);process.exitCode=1}
