import {readFileSync} from 'node:fs'
import {discover} from './growth.mjs'
try{
  const rows=JSON.parse(readFileSync(process.argv[2],'utf8').replace(/^\uFEFF/,''))
  if(!Array.isArray(rows)||!rows.length||rows.some(r=>!['question','solution','other'].includes(r.kind)||
    typeof r.date!=='string'||!/^\d{4}-\d\d-\d\d$/.test(r.date)||new Date(r.date).toISOString().slice(0,10)!==r.date))throw Error('Expected dated, classified samples')
  console.log(JSON.stringify(discover(rows),null,2))
}catch(e){console.error(e.message);process.exitCode=1}
