// GitHub CLI installs one skill directory at a time. Ship copies, maintain one source.
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import {dirname,resolve} from 'node:path'
import {fileURLToPath} from 'node:url'
const root=resolve(dirname(fileURLToPath(import.meta.url)),'../skills')
function bundle(source,targets,file){
  const read=path=>readFileSync(path,'utf8').replaceAll('\r\n','\n')
  const original=read(resolve(root,source,file))
  for(const target of targets){
    const path=resolve(root,target,file)
    if(process.argv.includes('--check')){
      if(read(path)!==original)throw Error('Run node tools/sync.mjs to refresh '+path)
    }else{
      mkdirSync(dirname(path),{recursive:true})
      writeFileSync(path,original)
    }
  }
}
const main='threads-agent-skill'
bundle('th-human',[main,'th-write'],'scripts/human.mjs')
bundle(main,['th-write'],'scripts/length.mjs')
bundle(main,['th-audit','th-research'],'scripts/growth.mjs')
bundle(main,['th-research'],'examples/market.json')
for(const name of ['results','pairs'])bundle(main,['th-audit'],'examples/'+name+'.json')
bundle('th-audit',[main],'scripts/discussion.mjs')
