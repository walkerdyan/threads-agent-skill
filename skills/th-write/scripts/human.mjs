import {readFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {fileURLToPath} from 'node:url'

// Mark these for an editor. Never replace a creator's words without context.
const phrases=[
  ['in today’s fast-paced world','Open with what actually changed.'],
  ["in today's fast-paced world",'Open with what actually changed.'],
  ['a game changer','Name the outcome.'],['game-changer','Name the outcome.'],
  ['it is important to note that','Try starting with the claim.'],
  ['unlock the power of','Name the action and result.'],
  ["let’s dive in",'Try leading with the example.'],
  ['在這個瞬息萬變的時代','直接寫出哪件事改變了。'],
  ['在這個快速變化的世界','先寫出讀者正在面對的事。'],
  ['值得一提的是','試著從後面的事實開始。'],
  ['顛覆性的','具體說明哪一步變了。'],
  ['值得注意的是','保留原來的事實和數字。'],
  ['在这个瞬息万变的时代','直接写出哪件事改变了。'],
  ['让我们一探究竟','先给一个例子。'],
  ['en el mundo acelerado de hoy','Empieza con el cambio concreto.'],
  ['cabe destacar que','Prueba empezar con el dato.'],
  ['dans un monde en constante évolution','Commencez par le changement précis.'],
  ['no mundo acelerado de hoje','Comece pela situação real.'],
  ['昨今の目まぐるしく変化する世界で','具体的な場面から始めてください。'],
  ['いかがでしたでしょうか','具体的な問いかけに変えてみてください。']
]
const lines=s=>s.split(/\r?\n/).map(x=>x.trim()).filter(Boolean)
const count=(s,pattern)=>s.match(pattern)?.length??0
export function style(text){
  const parts=lines(text)
  return {lines:parts.length,meanLineLength:Math.round(parts.reduce((n,x)=>n+[...x].length,0)/Math.max(parts.length,1)),
    questions:count(text,/[?？؟]/gu),exclamations:count(text,/[!！]/gu),
    emoji:count(text,/\p{Extended_Pictographic}/gu)}
}

export function inspect(text,{keep=[],samples=[]}={}){
  if(typeof text!=='string'||!text.replace(/[\s\p{Cf}]/gu,''))throw Error('Supply a nonempty draft')
  for(const list of [keep,samples])if(!Array.isArray(list)||list.some(x=>typeof x!=='string'||!x.trim()))throw Error('Expected nonempty strings in keep and samples')
  const folded=text.toLowerCase()
  const stock=phrases.filter(([phrase])=>folded.includes(phrase)&&!keep.some(x=>x.toLowerCase().includes(phrase)))
    .map(([phrase,suggestion])=>({phrase,suggestion}))
  const parts=lines(text)
  const openings=parts.map(s=>[...s].slice(0,6).join('')).filter(s=>[...s].length===6)
  const checks={
    stock,
    hidden:count(text,/[\u200B\uFEFF\u00AD\u2060]/gu),
    repeatedOpenings:[...new Set(openings.filter((x,i)=>openings.indexOf(x)!==i))],
    punctuationRuns:count(text,/[!！?？]{3,}/gu),
    voice:{draft:style(text),examples:samples.slice(0,5).map(style)}
  }
  return checks
}

const anchors=s=>s.match(/https?:\/\/[^\s]+|[@#][\p{L}\p{N}_.]+|\p{N}+(?:[.,:/-]\p{N}+)*[%％]?|「[^」]*」|“[^”]*”|"[^"]*"|`[^`]*`/gu)??[]
export function compareDrafts(before,after,options={}){
  const a=inspect(before,options),b=inspect(after,options)
  return {before:a,after:b,anchorsChanged:JSON.stringify(anchors(before).sort())!==JSON.stringify(anchors(after).sort()),
    missingKeep:(options.keep??[]).filter(x=>before.includes(x)&&!after.includes(x))}
}

// Only remove a leading BOM automatically. Interior controls may be meaningful in some scripts.
export function clean(text){
  inspect(text)
  return text.replace(/^\uFEFF/u,'')
}

if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  try{
    const [before,after,profile]=process.argv.slice(2)
    if(!before)throw Error('Usage: node human.mjs BEFORE.txt [AFTER.txt|-] [VOICE.json]')
    const read=f=>readFileSync(f,'utf8')
    const text=read(before)
    const options=profile?JSON.parse(read(profile).replace(/^\uFEFF/,'')):{}
    const result=after&&after!=='-'?compareDrafts(text,read(after),options):{cleaned:clean(text),checks:inspect(text,options)}
    console.log(JSON.stringify(result,null,2))
  }catch(e){console.error(e.message);process.exitCode=1}
}
