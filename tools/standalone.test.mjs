import test from 'node:test'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {mkdtempSync,writeFileSync,cpSync,rmSync,existsSync,readFileSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {fileURLToPath,pathToFileURL} from 'node:url'

for(const name of ['th-human','th-write','th-research','th-audit','th-reply']){
  test(name+' works without the publisher installed',t=>{
    const dir=mkdtempSync(join(tmpdir(),'th-isolated-'))
    t.after(()=>rmSync(dir,{recursive:true,force:true}))
    const cwd=join(dir,name)
    cpSync(fileURLToPath(new URL('../skills/'+name,import.meta.url)),cwd,{recursive:true})
    assert(readFileSync(join(cwd,'SKILL.md'),'utf8').includes('name: '+name))
    const state=join(dir,'forbidden')
    const guard=join(dir,'guard.mjs')
    writeFileSync(guard,"globalThis.fetch=()=>{throw Error('No network allowed')}")
    const run=(file,...args)=>JSON.parse(execFileSync(process.execPath,['--import',pathToFileURL(guard).href,'scripts/'+file+'.mjs',...args],{cwd,stdio:'pipe',encoding:'utf8',
      env:{...process.env,THREADS_ACCESS_TOKEN:'dummy',THREADS_ACCOUNT_ID:'1',THREADS_STATE_DIR:state}}))
    if(name==='th-human'){
      const r=run('human','examples/before.txt','examples/after.txt','examples/voice.json')
      assert.equal(r.after.stock.length,0)
      assert.equal(r.before.stock.length,1)
    }
    if(name==='th-write'){
      assert.equal(run('check','examples/chain.txt').length,2)
      for(const text of ['x\n---\nx','x\n---\n','文'.repeat(501)]){
        writeFileSync(join(cwd,'bad.txt'),text)
        assert.throws(()=>run('check','bad.txt'))
      }
    }
    if(name==='th-research')assert.equal(run('research','examples/market.json')[0].authors,3)
    if(name==='th-audit'){
      assert.equal(run('audit','review','examples/results.json').priority,'Debugging')
      assert.equal(run('audit','compare','examples/pairs.json').next,'replicate')
      assert.equal(run('audit','plan','A','B','C').length,9)
    }
    if(name==='th-reply')assert(!existsSync(join(cwd,'scripts')))
    assert(!existsSync(state))
  })
}
