export function save(lot,label,thought,painting){
  const canvas=document.createElement('canvas')
  canvas.width=1080;canvas.height=1500+(painting?300:0)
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
  line('靈廟求籤　'+label+'　'+lot.籤等,135,45,true)
  line(lot.標題,255,84)
  if(painting){
    const band=painting.naturalHeight/5
    c.drawImage(painting,0,band*(lot.號碼-1)+3,painting.naturalWidth,band-6,55,304,970,286)
    c.translate(0,300)
  }
  lot.籤詩.split(/(?<=[，。])/).forEach((v,i)=>line(v.trim(),390+90*i,57))
  line('白話解釋',800,44,true);wrap(lot.白話解釋,875)
  line('可以怎麼想',1060,44,true);wrap(thought,1135)
  line(document.querySelector('small a').textContent,1305,36,true)
  line(document.querySelector('#notice').textContent,1400,28)
  const a=document.createElement('a')
  a.href=canvas.toDataURL();a.download='靈廟求籤-'+label+'.png';a.click()
}
