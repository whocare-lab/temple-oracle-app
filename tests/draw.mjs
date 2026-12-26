import {strict as assert} from 'node:assert'
import {readFileSync} from 'node:fs'
import {draw} from '../draw.mjs'
const lots=JSON.parse(readFileSync(new URL('../lots.json',import.meta.url)))
import {validate,cast} from '../hexagrams.mjs'
assert.ok(validate(lots))
for(const [i,lot] of lots.entries()){
  assert.equal(draw(lots,a=>a[0]=i),lot)
}
assert.equal(draw(lots,a=>a[0]=0xffffffff),lots[63])
const seq=[0xffffffff,2]
assert.equal(draw(lots.slice(0,5),a=>a[0]=seq.shift()),lots[2])
assert.equal(seq.length,0)
assert.deepEqual(cast(lots,6,5),{base:lots[59],line:4,next:lots[57]})
assert.deepEqual(cast(lots,6,13),cast(lots,6,12))
const seen=new Set()
for(let n=1;n<=64;n++)for(let h=0;h<24;h++){
  const {base,line,next}=cast(lots,n,h)
  seen.add(base)
  assert.deepEqual([...base.爻].map((v,i)=>i===line-1?String(1-v):v),[...next.爻])
}
assert.equal(seen.size,64)
const totals=Object.fromEntries(lots.map(l=>[l.號碼,0]))
for(let i=0;i<10000;i++) totals[draw(lots).號碼]++
assert.equal(Object.values(totals).reduce((a,b)=>a+b),10000)
console.log(totals)
