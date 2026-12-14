// The API origin is fixed. Do not follow redirects with a user token.
export function meta(token, transport=fetch) {
  if (!token) throw Error('Set THREADS_ACCESS_TOKEN outside the conversation')
  return async (path,params={},write=false)=>{
    const url=new URL('https://graph.threads.com/v1.0/'+path)
    const form=new URLSearchParams(params)
    if (!write) url.search=form.toString()
    let response,body
    try {
      response=await transport(url,{
        method:write?'POST':'GET',body:write?form:undefined,redirect:'error',
        headers:{Authorization:'Bearer '+token},signal:AbortSignal.timeout(20000)
      })
      body=await response.json()
    } catch {throw Error('Threads transport or response failure')}
    if (!response.ok || body.error) {
      const code=Number(body.error?.code)||response.status
      throw Object.assign(Error('Threads HTTP '+response.status+' / code '+code+' (check authorization, fields and limits)'),{httpStatus:response.status,code})
    }
    return body
  }
}

export const id=value=>{
  if(typeof value!=='string'||!/^\d+$/.test(value)) throw Error('Expected a numeric Threads ID as a string')
  return value
}
export async function identity(api,account){
  const me=await api('me',{fields:'id,username'})
  if(id(me.id)!==id(account)) throw Error('Account mismatch. No write authorized.')
  return me
}

export async function search(api,queries,now=Date.now()){
  if(!queries.length||queries.length>9) throw Error('Supply 1–9 searches')
  const result=[]
  for(const q of new Set(queries)){
    for(const days of [0,7])for(const search_type of ['RECENT','TOP']){
      const until=Math.floor(now/1000)-days*86400
      const params={q,search_type,since:until-604800,until,limit:20,
        fields:'id,text,username,timestamp,permalink'}
      const {data}=await api('keyword_search',params)
      if(!Array.isArray(data)) throw Error('Missing search data')
      result.push({q,search_type,since:params.since,until,samples:data})
    }
  }
  return {scope:'Confirm public search approval before claiming market coverage',result}
}

export async function insights(api,postId){
  const {data}=await api(id(postId)+'/insights',{metric:'views,likes,replies,reposts,quotes'})
  return Object.fromEntries(['views','likes','replies','reposts','quotes'].map(name=>{
    const metric=data?.find(r=>r.name===name)
    const v=metric?.values?.[0]?.value??metric?.total_value?.value
    return [name,Number.isSafeInteger(v)&&v>=0?v:null]
  }))
}

export function lint(text){
  if(typeof text!=='string'||!text.replace(/[\p{Cf}\s]/gu,'')) throw Error('Empty draft')
  const length=[...text].reduce((sum,c)=>sum+(/\p{Extended_Pictographic}|\p{Regional_Indicator}|\p{Emoji_Modifier}/u.test(c)?Buffer.byteLength(c):1),0)
  if(length>500) throw Error('Draft exceeds 500 units')
  return {length,warning:length>480?'Close to platform limit':null}
}
