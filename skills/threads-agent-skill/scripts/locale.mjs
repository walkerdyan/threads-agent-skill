export function localClock(timeZone){
  if(typeof timeZone!=='string'||!timeZone.trim())throw Error('Specify an IANA time zone, e.g. Europe/Paris')
  const fmt=new Intl.DateTimeFormat('en-GB',{timeZone,year:'numeric',month:'2-digit',day:'2-digit',
    hour:'2-digit',minute:'2-digit',hourCycle:'h23'})
  return t=>{
    const parts=Object.fromEntries(fmt.formatToParts(t).map(x=>[x.type,x.value]))
    return parts.year+'-'+parts.month+'-'+parts.day+'T'+parts.hour+':'+parts.minute
  }
}

export function validateLocale(p){
  if(typeof p.language!=='string'||!p.language.trim()||p.language==='und')throw Error('Use a language tag, e.g. es-MX')
  Intl.getCanonicalLocales(p.language)
  if(!['views','replies'].includes(p.goal))throw Error('Choose views or replies')
  if(!['stop','own-data'].includes(p.onSearchDenied))throw Error('Choose stop or own-data for onSearchDenied')
  return localClock(p.timeZone)
}
