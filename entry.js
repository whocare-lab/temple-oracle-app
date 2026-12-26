import {art, label as nameOf, cast, lines, validate} from './hexagrams.mjs'
import {draw} from './draw.mjs'
const $=id=>document.getElementById(id)
const stage=$('stage'),action=$('action'),hint=$('hint')
const motion=matchMedia('(prefers-reduced-motion: reduce)')
const paintings=['金龍騰雲','大地豐收','雷動群山','風過竹林','飛瀑入江','霞光映樓','群峰松寺','平湖白鷺']
const scrollImage=$('scroll')
scrollImage.onerror=()=>{$('painting').hidden=true}
scrollImage.onload=()=>{$('painting').hidden=false}
function loadPainting(){
  if(!scrollImage.getAttribute('src')||$('painting').hidden)scrollImage.src='nature.webp'
}
let pair
let lots,lot,phase='loading',scene,flow,active=0,frame,last=0,slow=0
let drag,prev,elapsed=0
let audio,output,enabled=true,welcomed=false,lastSound=-1
const title=document.querySelector('h1')
const label=()=>nameOf(lot)
function state(next,text,button,disabled=false){
  phase=next
  $('method').hidden=next!=='ready'
  active=performance.now()
  hint.textContent=text
  action.textContent=button
  action.disabled=disabled
}
function reset(){
  lot=pair=null
  $('method').disabled=false
  document.querySelector('main').classList.remove('reading')
  stage.removeAttribute('style')
  stage.classList.remove('landed')
  document.querySelector('.sheet canvas')?.remove()
  if(flow)stage.append(flow.canvas)
  stage.setAttribute('aria-label','十三支竹籤立在木筒裡，一縷煙從銅香爐升起。')
  document.querySelector('article').hidden=true
  title.textContent='靈廟求籤'
  elapsed=0
  scene?.pose(-1,0,0)
  state('ready','想好一個問題，點一下搖籤。','搖籤')
  wake()
}
function shake(){
  if(phase!=='ready')return
  unlockSound()
  lot=draw(lots)
  loadPainting()
  state('shaking','靜候一支籤落下。','搖籤中',true)
  elapsed=0
  impact()
  if(!flow)setTimeout(reveal,750)
}
function reveal(){
  if(phase!=='shaking')return
  impact()
  stage.classList.add('landed')
  stage.dataset.number=label()
  stage.setAttribute('aria-label','搖出一支籤，'+label())
  title.textContent=label()
  state('number','籤已落定，請開啟籤詩。','開啟籤詩')
  action.focus({preventScroll:true})
}
function read(){
  if(phase!=='number')return
  phase='reading'
  $('method').hidden=true
  cancelAnimationFrame(frame)
  if(flow){
    document.querySelector('.sheet').prepend(flow.canvas)
    last=performance.now()
    frame=requestAnimationFrame(inkFrame)
  }
  $('switch').hidden=!pair
  $('guide').hidden=!pair
  if(pair){
    $('base').textContent='本卦・'+pair.base.標題
    $('next').textContent='之卦・'+pair.next.標題
    $('line').textContent='第'+pair.line+'爻動'
    for(const key of ['base','next'])$(key).setAttribute('aria-pressed',String(lot===pair[key]))
  }
  $('rank').textContent=(pair?'第'+lot.號碼+'卦':label())+'　上'+lot.上卦+'・下'+lot.下卦
  $('symbol').replaceChildren(...[...lot.爻].reverse().map(bit=>{
    const bar=document.createElement('i')
    bar.className=bit==='1'?'yang':'yin'
    return bar
  }))
  $('title').textContent=lot.全名
  scrollImage.alt=paintings[art(lot)]
  scrollImage.style.transform='translate('+(-50*(art(lot)%2))+'%,'+(-25*Math.floor(art(lot)/2))+'%)'
  $('verse').replaceChildren(...lines(lot).map((text,i)=>{
    const line=document.createElement('div')
    line.textContent=text.trim()
    line.style.setProperty('--delay',i*.34+'s')
    return line
  }))
  $('desc').textContent=lot.題句
  $('classic').textContent=lot.卦辭
  $('thought').textContent=lot.提問
  document.querySelector('main').classList.add('reading')
  document.querySelector('article').hidden=false
  window.scrollTo(0,0)
  $('title').focus({preventScroll:true})
}
function display(g){
  lot=g
  loadPainting()
  phase='number'
  read()
}
$('method').onclick=()=>{
  $('hour').value=new Date().getHours()
  $('inputBox').showModal()
}
$('cancel').onclick=()=>$('inputBox').close()
$('castForm').onsubmit=e=>{
  e.preventDefault()
  pair=cast(lots,$('strokes').valueAsNumber,$('hour').valueAsNumber)
  $('inputBox').close()
  display(pair.base)
}
for(const key of ['base','next'])$(key).onclick=()=>display(pair[key])
$('again').onclick=()=>{
  if(location.hash.startsWith('#lot-'))history.replaceState(null,'',location.pathname+location.search)
  reset();if(!flow&&!motion.matches)start().catch(fallback);action.focus();window.scrollTo(0,0)}
$('save').onclick=async()=>{
  const current=lot
  const {save}=await import('./save.js')
  const ready=await scrollImage.decode().then(()=>true,()=>false)
  if(current===lot&&phase==='reading')save(lot,pair?(lot===pair.base?'本卦':'之卦')+'・第'+lot.號碼+'卦':label(),$('thought').textContent,ready?scrollImage:null)
}
// One bell strike when playback is permitted. A blocked context is
// resumed from a real gesture without delaying the draw.
function welcome(){
  if(!enabled||welcomed||audio?.state!=='running')return
  welcomed=true
  const now=audio.currentTime
  for(const [hz,level,tail] of [[426,.075,2.5],[872,.033,1.8],[1197,.016,1.1],[2023,.008,.5]]){
    const tone=audio.createOscillator(),gain=audio.createGain()
    tone.frequency.value=hz
    gain.gain.setValueAtTime(0,now)
    gain.gain.linearRampToValueAtTime(level,now+.009)
    gain.gain.exponentialRampToValueAtTime(.0001,now+tail)
    tone.connect(gain).connect(output)
    tone.start(now);tone.stop(now+tail)
  }
}
function unlockSound(){
  if(!enabled)return
  try{
    if(!audio){
      const Context=window.AudioContext||window.webkitAudioContext
      if(!Context)return
      audio=new Context()
      output=audio.createGain()
      output.connect(audio.destination)
      audio.onstatechange=welcome
    }
    if(audio.state==='running')welcome()
    else audio.resume().then(welcome).catch(()=>{})
  }catch{ /* Audio is optional. */ }
}
$('sound').onclick=()=>{
  enabled=!enabled
  $('sound').setAttribute('aria-pressed',String(enabled))
  $('sound').textContent=enabled?'音效開':'音效關'
  if(output)output.gain.value=enabled?1:0
  if(enabled){
    welcomed=false
    unlockSound()
  }
}
unlockSound()
function impact(){
  if(!enabled||!output||audio.state!=='running'||audio.currentTime-lastSound<.085)return
  lastSound=audio.currentTime
  for(const freq of [730,1290,2410]){
    const tone=audio.createOscillator(),gain=audio.createGain()
    tone.frequency.value=freq+55*Math.sin(lastSound*25)
    gain.gain.setValueAtTime(.053,lastSound)
    gain.gain.exponentialRampToValueAtTime(.0001,lastSound+.075)
    tone.connect(gain).connect(output)
    tone.start();tone.stop(lastSound+.08)
  }
}
action.onclick=()=>{
  if(phase==='ready')shake()
  else if(phase==='number')read()
}
action.onkeydown=e=>{if(e.repeat)e.preventDefault()}
stage.onpointerdown=e=>{
  if(!e.isPrimary)return
  stage.setPointerCapture(e.pointerId)
  drag=e.clientX
  unlockSound()
}
stage.onpointermove=e=>{
  const r=stage.getBoundingClientRect()
  const x=(e.clientX-r.left)/r.width,y=1-(e.clientY-r.top)/r.height
  active=performance.now()
  if(drag!=null&&Math.abs(e.clientX-drag)>34){
    if(phase==='ready')shake()
    drag=null
  }
  const speed=v=>Math.max(-1,Math.min(1,v*24))
  if(prev)flow?.move(x,y,speed(x-prev.x),speed(y-prev.y))
  prev={x,y}
}
stage.onpointerup=e=>{
  if(drag!=null&&phase==='ready'){
    const rect=stage.getBoundingClientRect()
    const x=(e.clientX-rect.left)/rect.width,y=(e.clientY-rect.top)/rect.height
    if(x>.16&&x<.55&&y>.04&&y<.84)shake()
  }
  drag=null;prev=null
}
stage.onpointercancel=()=>{drag=null;prev=null}
stage.onpointerleave=()=>{prev=null}
function inkFrame(now){
  const age=(now-last)/1000
  if(!flow||phase!=='reading'||age>=2.45){
    document.querySelector('.sheet canvas')?.remove()
    return
  }
  flow.bloom(age,lot.號碼)
  frame=requestAnimationFrame(inkFrame)
}
function wake(){
  cancelAnimationFrame(frame)
  if(phase==='reading')document.querySelector('.sheet canvas')?.remove()
  if(flow&&!document.hidden&&phase!=='reading'){
    last=0
    frame=requestAnimationFrame(loop)
  }
}
function loop(now){
  frame=requestAnimationFrame(loop)
  const idle=now-active>10000&&phase!=='shaking'
  if(idle&&now-last<80)return
  const delta=last?now-last:16
  slow=!idle&&delta>25?slow+delta:0
  if(slow>=2000){flow.lower();slow=0}
  last=now
  if(phase==='number')return
  if(phase==='shaking'){
    elapsed+=delta/1000
    scene.pose(lot.號碼-1,elapsed,delta/1000,impact)
    if(elapsed>=3.5)reveal()
  }
  const gather=phase==='shaking'?Math.sin(Math.PI*Math.min(1,elapsed/1.65)):0
  if(elapsed>2.72)stage.style.setProperty('--zoom',Math.min(1,(elapsed-2.72)/.76))
  flow.tick(Math.min(delta,60)/1000,gather,Math.min(1,Math.max(0,(elapsed-2.72)/.76)))
}
document.addEventListener('visibilitychange',wake)
function fallback(){
  cancelAnimationFrame(frame)
  document.querySelector('.sheet canvas')?.remove()
  scene=flow=null
  stage.replaceChildren()
  if(phase==='shaking')reveal()
}
async function start(){
  const canvas=document.createElement('canvas')
  if(motion.matches)return
  const gl=canvas.getContext('webgl2',{alpha:true})
  if(!gl||!gl.getExtension('EXT_color_buffer_float'))return
  const [T,{still},{smoke}]=await Promise.all([import('./vendor/three.module.min.js'),import('./scene.js'),import('./fluid.js')])
  const renderer=new T.WebGLRenderer({canvas,context:gl,alpha:true})
  const size=Math.min(1920,Math.ceil(stage.offsetWidth*Math.min(2,devicePixelRatio)))
  renderer.setSize(size,size,false)
  const model=await still(renderer)
  if(phase!=='ready'||motion.matches){renderer.dispose();return}
  scene=model
  flow=smoke(renderer,scene)
  canvas.addEventListener('webglcontextlost',fallback)
  flow.tick(.016)
  stage.append(canvas)
  wake()
}
motion.addEventListener('change',()=>{if(motion.matches)fallback()})
function openLinkedLot(){
  const match=location.hash.match(/^#lot-([1-9]\d?)$/)
  const linked=match&&lots[Number(match[1])-1]
  if(!linked)return false
  $('inputBox').close()
  pair=null
  display(linked)
  return true
}
async function init(){
  try{
    lots=await fetch('./lots.json').then(r=>r.json())
    if(!validate(lots))throw Error()
  }catch{
    state('error','無法載入籤詩，請重新整理。','無法求籤',true)
    return
  }
  reset()
  window.addEventListener('hashchange',()=>{
    if(!openLinkedLot()&&phase==='reading')$('again').click()
  })
  if(openLinkedLot())return
  try{await start()}catch(error){console.error(error);fallback()}
}
init()
