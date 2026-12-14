import {readFileSync} from 'node:fs'
import {plan,review,compare} from './growth.mjs'
import {discussion} from './discussion.mjs'
const [cmd,...args]=process.argv.slice(2)
function audit(){
  if(cmd==='plan')return plan(args)
  if(!['review','compare','discussion'].includes(cmd))throw Error('Use plan A B C, review or discussion FILE [views|replies], or compare FILE [minimumGain]')
  const rows=JSON.parse(readFileSync(args[0],'utf8').replace(/^\uFEFF/,''))
  if(!Array.isArray(rows))throw Error('Expected a JSON array')
  if(cmd==='discussion')return discussion(rows,args[1])
  return cmd==='review'?review(rows,args[1]):compare(rows,args[1]?Number(args[1]):null)
}
try{console.log(JSON.stringify(audit(),null,2))}catch(e){console.error(e.message);process.exitCode=1}
