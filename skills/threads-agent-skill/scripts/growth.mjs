const median = xs => {
  if (!xs.length) return null
  const a = [...xs].sort((x,y)=>x-y)
  return (a[Math.floor((a.length-1)/2)] + a[Math.floor(a.length/2)])/2
}
const valid = n => Number.isSafeInteger(n) && n >= 0
const group = (rows,key) => {
  const m = new Map()
  for (const row of rows) {
    if (!m.has(row[key])) m.set(row[key],[])
    m.get(row[key]).push(row)
  }
  return [...m]
}

export function discover(rows) {
  return group(rows,'topic').map(([topic,items])=>{
    const unique = new Map()
    for (const row of items) {
      if (!row.id || !row.author || !row.date || !topic) throw Error('Expected topic, id, author, date')
      unique.set(row.id,row)
    }
    const samples=[...unique.values()]
    const asks=samples.filter(r=>r.kind==='question')
    const authors=new Set(asks.map(r=>r.author)).size
    const days=new Set(asks.map(r=>r.date.slice(0,10))).size
    const solutions=samples.filter(r=>r.kind==='solution').length
    const dominant=group(asks,'author').sort((a,b)=>b[1].length-a[1].length)[0]?.[0]
    const remaining=asks.filter(r=>r.author!==dominant)
    const withoutTopAuthor={authors:new Set(remaining.map(r=>r.author)).size,days:new Set(remaining.map(r=>r.date.slice(0,10))).size}
    const action = authors<3 || days<2 ? 'collect more evidence' :
      withoutTopAuthor.authors<3 || withoutTopAuthor.days<2 ? 'fragile signal: sample more authors' :
      solutions>=authors ? 'find a distinct angle' : 'test with approved material'
    return {topic,authors,days,solutions,withoutTopAuthor,action,sampleIds:[...unique.keys()]}
  }).sort((a,b)=>b.authors-a.authors)
}

export function plan(topics) {
  if (new Set(topics).size!==3 || topics.length!==3 || topics.some(t=>!t?.trim())) throw Error('Provide three distinct topics')
  return Array.from({length:9},(_,i)=>({
    week:Math.floor(i/3)+1,weekday:['Tue','Thu','Sat'][i%3],
    topic:topics[(Math.floor(i/3)+i)%3]
  }))
}

export function review(rows,goal='views') {
  if(!['views','replies'].includes(goal))throw Error('Unknown metric')
  const metric=goal+'7d'
  const ids=new Set()
  for (const r of rows) {
    if (!r.id || ids.has(r.id) || !r.topic || (r[metric]!=null && !valid(r[metric]))) throw Error('Check post IDs, topics and seven-day '+goal)
    ids.add(r.id)
  }
  const results=group(rows.filter(r=>!r.reply),'topic').map(([topic,items])=>{
    const views=items.map(r=>r[metric]).filter(valid)
    const total=views.reduce((s,n)=>s+n,0)
    const peak=Math.max(0,...views)
    const trimmed=views.slice()
    if (trimmed.length) trimmed.splice(trimmed.indexOf(peak),1)
    return {topic,n:views.length,missing:items.length-views.length,total:views.length?total:null,
      median:median(views),withoutPeak:median(trimmed),peakShare:total?peak/total:null}
  }).sort((a,b)=>(b.median??-1)-(a.median??-1))
  const [best,next]=results
  const eligible=results.length>=2 && results.every(r=>r.n>=3 && !r.missing)
  const stable=eligible && best.median>next.median && results.slice(1).every(r=>best.withoutPeak>r.withoutPeak)
  return {metric,results,priority:stable?best.topic:null,
    next:stable?'pair test one relevant tag vs none':eligible?'repeat topic rotation':'collect complete seven-day observations'}
}

export function compare(pairs,absolute=null) {
  if (absolute!==null && (!valid(absolute)||!absolute)) throw Error('Absolute lift must be a positive integer')
  if (pairs.length<3 || pairs.some(p=>!valid(p.a)||!valid(p.b))) return {next:'insufficient data'}
  const a=median(pairs.map(p=>p.a)),b=median(pairs.map(p=>p.b))
  const wins=pairs.filter(p=>p.b>p.a).length
  const pass=absolute===null?a>0 && b*5>=a*6:b-a>=absolute
  return {a,b,wins,n:pairs.length,lift:a?b/a-1:null,next:!a&&absolute===null?'set absolute threshold before next trial':pass&&wins*3>=pairs.length*2?'replicate':'retain control'}
}
