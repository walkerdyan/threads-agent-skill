// Foreground scheduler. A service manager can instead call cli.mjs cycle every 10 minutes.
import {spawnSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
const cli=fileURLToPath(new URL('./cli.mjs',import.meta.url))
const args=process.argv.slice(2)
if(args.length && (args.length!==3||args[0]!=='auto'))throw Error('Expected auto POLICY_FILE AUTHORIZATION')
if(!process.env.THREADS_ACCESS_TOKEN||!process.env.THREADS_ACCOUNT_ID){
  console.error('Configure the account and token before starting the worker')
  process.exit(1)
}
function cycle(){
  console.log(new Date().toISOString())
  const child=spawnSync(process.execPath,[cli,...(args.length?args:['cycle'])],{stdio:'inherit'})
  if(child.status!==0){
    console.error('Worker stopped. Check access and pending jobs before restarting.')
    process.exitCode=1
    return
  }
  setTimeout(cycle,600000)
}
cycle()
