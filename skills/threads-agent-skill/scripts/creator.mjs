import {validateLocale} from './locale.mjs'
import {policyPreview} from './autopilot.mjs'
import {review} from './growth.mjs'

const day=86400000
const names=['Sun','Mon','Tue','Wed','Thu','Fri','Sat']
const pad=n=>String(n).padStart(2,'0')

// Resolve by observed offsets on both sides of a transition. Never silently shift or repeat a slot.
function resolveLocal(local,when){
  const target=Date.parse(when+'Z')
  const offsets=new Set([-day,0,day].map(d=>Date.parse(local(target+d)+'Z')-(target+d)))
  const candidates=[...offsets].map(offset=>target-offset).filter(t=>local(t)===when)
  if(candidates.length!==1)throw Error('Ambiguous or nonexistent local time '+when+'. Choose another hour.')
  const delta=(target-candidates[0])/60000
  return when+':00'+(delta<0?'-':'+')+pad(Math.floor(Math.abs(delta)/60))+':'+pad(Math.abs(delta)%60)
}

export function buildPolicy(profile,start,now=Date.now()){
  const {weekdays,time,weeks,...p}=profile
  const local=validateLocale(p)
  if(!Number.isInteger(weeks)||weeks<1||weeks>12||!Array.isArray(weekdays)||
     !weekdays.length||new Set(weekdays).size!==weekdays.length||weekdays.some(d=>!names.includes(d))||
     !/^([01]\d|2[0-3]):[0-5]\d$/.test(time))throw Error('Set unique weekdays, HH:mm and 1–12 weeks')
  const first=start??new Date(Date.parse(local(now).slice(0,10)+'T00:00Z')+day).toISOString().slice(0,10)
  const midnight=Date.parse(first+'T00:00Z')
  if(!Number.isFinite(midnight)||new Date(midnight).toISOString().slice(0,10)!==first)throw Error('Invalid local start date')
  const slots=[]
  for(let i=0;i<7*weeks;i++){
    const d=new Date(midnight+i*day)
    if(weekdays.includes(names[d.getUTCDay()]))slots.push(resolveLocal(local,d.toISOString().slice(0,10)+'T'+time))
  }
  if(Date.parse(slots[0])<=now)throw Error('Choose a future start date')
  const policy={...p,slots}
  policyPreview(policy)
  return policy
}

export function demo(profile,now=Date.now()){
  const p=buildPolicy(profile,undefined,now)
  const topics=p.topics.map(t=>t.name)
  const slots=p.slots.map((at,i)=>({at,topic:topics[(i+Math.floor(i/profile.weekdays.length))%topics.length]}))
  const rows=slots.map(({topic},i)=>({id:String(i),topic,views7d:100+10*i+150*(topic===topics[1]),replies7d:1+i+12*(topic===topics[2])}))
  return {synthetic:true,language:p.language,timeZone:p.timeZone,audience:p.audience,slots,
    results:review(rows,p.goal),note:'Illustration only. Published posts: 0. No access token used.'}
}
