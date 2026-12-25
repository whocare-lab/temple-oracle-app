export function save(lot,label,thought){
  const canvas=document.createElement('canvas')
  canvas.width=1080;canvas.height=1500
  const c=canvas.getContext('2d')
  c.fillStyle='#f4e6c8';c.fillRect(0,0,1080,1500)
  c.strokeStyle='#865f31';c.lineWidth=4;c.strokeRect(32,32,1016,1436)
  c.textAlign='center'
  function line(text,y,size,accent=false){
    c.fillStyle=accent?'#8a2c16':'#332115'
    c.font=size+'px "Songti TC","Noto Serif CJK TC",serif'
    c.fillText(text,540,y,928)
  }
  function wrap(text,y){
    const chars=Array.from(text)
    while(chars.length){line(chars.splice(0,22).join(''),y,40);y+=60}
  }
  line('靈廟求籤　'+label+'　'+lot.籤等,135,45,true)
  line(lot.標題,255,84)
  lot.籤詩.split(/(?<=[，。])/).forEach((v,i)=>line(v.trim(),390+90*i,57))
  line('白話解釋',800,44,true);wrap(lot.白話解釋,875)
  line('可以怎麼想',1060,44,true);wrap(thought,1135)
  line(document.querySelector('small').textContent,1305,32)
  line(document.querySelector('footer span').textContent,1400,28)
  const a=document.createElement('a')
  a.href=canvas.toDataURL();a.download='靈廟求籤-'+label+'.png';a.click()
}
