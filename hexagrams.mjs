const digits='〇一二三四五六七八九'
export function numeral(n){
  return n<10?digits[n]:(n>=20?digits[Math.floor(n/10)]:'')+'十'+(n%10?digits[n%10]:'')
}
export const label=lot=>'第'+numeral(lot.號碼)+'籤'
export const themes='乾坤震巽坎離艮兌'
export const art=lot=>themes.indexOf(lot.上卦)
export const lines=lot=>lot.籤詩.match(/[^，；。]+[，；。]/gu)
export function validate(lots){
  return lots.length===64 && new Set(lots.map(g=>g.爻)).size===64 &&
    lots.every((g,i)=>g.號碼===i+1 && /^[01]{6}$/.test(g.爻) && g.標題 && g.題句 && g.卦辭 && g.提問 && lines(g)?.length===4 && art(g)>=0)
}
// Preserve the hour boundaries of 易經 程式.txt, including 13:00.
const hours=[1,2,2,3,3,4,4,5,5,6,6,7,7,7,8,8,9,9,10,10,11,11,12,12]
export function cast(lots,strokes,hour){
  if(!Number.isSafeInteger(strokes)||strokes<0||strokes>Number.MAX_SAFE_INTEGER-12||!Number.isInteger(hour)||hour<0||hour>23)throw RangeError()
  const order='坤乾兌離震巽坎艮'
  const total=strokes+hours[hour]
  const base=lots.find(g=>g.上卦===order[strokes%8]&&g.下卦===order[total%8])
  const line=total%6||6
  const bits=[...base.爻]
  bits[line-1]=bits[line-1]==='1'?'0':'1'
  return {base,line,next:lots.find(g=>g.爻===bits.join(''))}
}
