import {strict as assert} from 'node:assert'
import {readFileSync} from 'node:fs'
import {draw} from '../draw.mjs'
const lots=JSON.parse(readFileSync(new URL('../lots.json',import.meta.url)))
assert.deepEqual(lots.map(l=>l.號碼),[1,2,3,4,5])
for(const [i,lot] of lots.entries()){
  const seq=[0xffffffff,i]
  assert.equal(draw(lots,a=>a[0]=seq.shift()),lot)
  assert.equal(seq.length,0)
}
const totals=Object.fromEntries(lots.map(l=>[l.號碼,0]))
for(let i=0;i<10000;i++) totals[draw(lots).號碼]++
assert.equal(Object.values(totals).reduce((a,b)=>a+b),10000)
console.log(totals)
