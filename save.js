import {art,lines} from './hexagrams.mjs'
export function save(lot,label,thought,painting){
  const canvas=document.createElement('canvas')
  canvas.width=1080;canvas.height=1700+(painting?300:0)
  const c=canvas.getContext('2d')
  c.fillStyle='#f4e6c8';c.fillRect(0,0,1080,canvas.height)
  c.strokeStyle='#865f31';c.lineWidth=4;c.strokeRect(32,32,1016,canvas.height-64)
  c.textAlign='center'
  function line(text,y,size,accent=false){
    c.fillStyle=accent?'#8a2c16':'#332115'
    c.font=size+'px "Songti TC","Noto Serif CJK TC",serif'
    c.fillText(text,540,y,928)
  }
  function wrap(text,y){
    const chars=Array.from(text)
    while(chars.length){
      const width=Math.ceil(chars.length/Math.ceil(chars.length/22))
      let end=width
      if(chars.length>22){
        const stops=chars.flatMap((ch,i)=>/[，。！？]/.test(ch)&&i>=chars.length-23&&i<22?[i+1]:[])
        if(stops.length)end=stops.sort((a,b)=>Math.abs(a-width)-Math.abs(b-width))[0]
      }
      line(chars.splice(0,end).join(''),y,40)
      y+=60
    }
  }
  line('靈廟求籤　'+label+'　上'+lot.上卦+'・下'+lot.下卦,128,42,true)
  line(lot.全名,244,84)
  if(painting){
    const tile=art(lot)
    c.drawImage(painting,tile%2*768+3,Math.floor(tile/2)*256+4,762,248,55,284,970,316)
    c.translate(0,300)
  }
  c.fillStyle='#852b17'
  ;[...lot.爻].reverse().forEach((bit,i)=>{
    const y=349+17*i
    if(bit==='1')c.fillRect(480,y,120,11)
    else{c.fillRect(480,y,49,11);c.fillRect(551,y,49,11)}
  })
  lines(lot).forEach((v,i)=>line(v,528+77*i,54))
  line('卦題',873,40,true);wrap(lot.題句,937)
  line('《周易》卦辭',1078,40,true);wrap(lot.卦辭,1140)
  line('可以怎麼想',1284,40,true);wrap(thought,1346)
  line('卦題參考王思迅《易經白話講座》目次　白話詩與提問取自石頭哥工具箱',1490,26)
  line(document.querySelector('#creator a').textContent,1560,36,true)
  line(document.querySelector('#notice').textContent,1620,28)
  const a=document.createElement('a')
  a.href=canvas.toDataURL();a.download='靈廟求籤-'+label+'.png';a.click()
}
