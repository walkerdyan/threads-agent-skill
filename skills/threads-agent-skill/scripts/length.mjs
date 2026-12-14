export function lint(text){
  if(typeof text!=='string'||!text.replace(/[\p{Cf}\s]/gu,'')) throw Error('Empty draft')
  const length=[...text].reduce((sum,c)=>sum+(/\p{Extended_Pictographic}|\p{Regional_Indicator}|\p{Emoji_Modifier}/u.test(c)?Buffer.byteLength(c):1),0)
  if(length>500) throw Error('Draft exceeds 500 units')
  return {length,warning:length>480?'Close to platform limit':null}
}
