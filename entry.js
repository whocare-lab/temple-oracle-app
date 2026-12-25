import {draw} from './draw.mjs'
const $=id=>document.getElementById(id)
const stage=$('stage'),action=$('action'),hint=$('hint')
const motion=matchMedia('(prefers-reduced-motion: reduce)')
const names=['一','二','三','四','五']
const thoughts=[
  '眼前的機會裡，你最想先踏出哪一步？',
  '什麼事情值得你再試一次？',
  '等待的這段時間，你可以先準備什麼？',
  '維持目前的步調時，有哪個細節值得再確認？',
  '現在可以先放下什麼，讓自己多一點餘裕？'
]
let lots,lot,phase='loading',scene,flow,active=0,frame,last=0,slow=0
let holdTimer,holdStart,holdFrame,drag,prev,elapsed=0
let audio,enabled=false,lastSound=-1
const title=document.querySelector('h1')
const label=()=> '第'+names[lot.號碼-1]+'籤'
function state(next,text,button,disabled=false){
  phase=next
  active=performance.now()
  hint.textContent=text
  action.textContent=button
  action.disabled=disabled
  action.style.removeProperty('--progress')
}
function reset(){
  lot=null
  document.querySelector('main').classList.remove('reading')
  stage.removeAttribute('style')
  stage.classList.remove('landed')
  document.querySelector('.sheet canvas')?.remove()
  if(flow)stage.append(flow.canvas)
  stage.setAttribute('aria-label','五支竹籤立在木筒裡，一縷煙從銅香爐升起。')
  document.querySelector('article').hidden=true
  title.textContent='靈廟求籤'
  elapsed=0
  scene?.pose(-1,0,0)
  state('entry','想好一個問題，長按兩秒後搖籤。','長按默念')
  wake()
}
function hold(){
  if(phase!=='entry')return
  state('holding','慢慢呼吸，心裡默念問題。','默念中')
  holdStart=performance.now()
  holdTimer=setTimeout(()=>{
    cancelAnimationFrame(holdFrame)
    state('ready','左右拖曳籤筒，或按「搖籤」。','搖籤')
  },2000)
  function update(now){
    const progress=Math.max(0,(now-holdStart)/2000)
    action.style.setProperty('--progress',progress*100+'%')
    holdFrame=requestAnimationFrame(update)
  }
  holdFrame=requestAnimationFrame(update)
}
function cancel(){
  if(phase==='holding'){
    clearTimeout(holdTimer)
    cancelAnimationFrame(holdFrame)
    state('entry','請持續按住兩秒，直到提示改變。','長按默念')
  }
}
function shake(){
  if(phase!=='ready')return
  lot=draw(lots)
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
  cancelAnimationFrame(frame)
  if(flow){
    document.querySelector('.sheet').prepend(flow.canvas)
    last=performance.now()
    frame=requestAnimationFrame(inkFrame)
  }
  $('rank').textContent=label()+'　'+lot.籤等
  $('title').textContent=lot.標題
  $('verse').replaceChildren(...lot.籤詩.split(/(?<=[，。])/).map((text,i)=>{
    const line=document.createElement('div')
    line.textContent=text.trim()
    line.style.setProperty('--delay',i*.34+'s')
    return line
  }))
  document.querySelector('small').textContent='出處：'+lot.出處
  $('desc').textContent=lot.白話解釋
  $('thought').textContent=thoughts[lot.號碼-1]
  document.querySelector('main').classList.add('reading')
  document.querySelector('article').hidden=false
  window.scrollTo(0,0)
  $('title').focus({preventScroll:true})
}
$('again').onclick=()=>{reset();action.focus();window.scrollTo(0,0)}
$('save').onclick=async()=>{
  const {save}=await import('./save.js')
  save(lot,label(),$('thought').textContent)
}
$('sound').onclick=()=>{
  audio??=new AudioContext()
  audio.resume()
  enabled=!enabled
  $('sound').setAttribute('aria-pressed',String(enabled))
  $('sound').textContent=enabled?'音效開':'音效關'
  impact()
}
function impact(){
  if(!enabled||audio.currentTime-lastSound<.085)return
  lastSound=audio.currentTime
  for(const freq of [730,1290,2410]){
    const tone=audio.createOscillator(),gain=audio.createGain()
    tone.frequency.value=freq+55*Math.sin(lastSound*25)
    gain.gain.setValueAtTime(.053,lastSound)
    gain.gain.exponentialRampToValueAtTime(.0001,lastSound+.075)
    tone.connect(gain).connect(audio.destination)
    tone.start();tone.stop(lastSound+.08)
  }
}
// Bind activation to the state at press time. Releasing a completed
// hold must never also trigger a draw or open the reading.
let pressed
action.onpointerdown=e=>{
  if(!e.isPrimary||e.button!==0)return
  pressed=phase
  action.setPointerCapture(e.pointerId)
  hold()
}
action.onpointerup=action.onpointercancel=cancel
action.onkeydown=e=>{
  if(!['Enter',' '].includes(e.key))return
  e.preventDefault()
  if(!e.repeat){pressed=phase;hold()}
}
function activate(from){
  if(from!==phase)return
  if(phase==='ready')shake()
  else if(phase==='number')read()
}
action.onkeyup=e=>{
  if(!['Enter',' '].includes(e.key))return
  e.preventDefault()
  cancel();activate(pressed)
}
action.onblur=cancel
action.onclick=e=>{
  if(e.detail===0&&phase==='entry'){hold();return}
  activate(e.detail?pressed:phase)
}
stage.onpointerdown=e=>{
  if(!e.isPrimary)return
  stage.setPointerCapture(e.pointerId)
  drag=e.clientX
  if(phase==='entry')hold()
}
stage.onpointermove=e=>{
  const r=stage.getBoundingClientRect()
  const x=(e.clientX-r.left)/r.width,y=1-(e.clientY-r.top)/r.height
  active=performance.now()
  if(drag!=null&&Math.abs(e.clientX-drag)>34){
    cancel()
    if(phase==='ready')shake()
    drag=null
  }
  const speed=v=>Math.max(-1,Math.min(1,v*24))
  if(prev)flow?.move(x,y,speed(x-prev.x),speed(y-prev.y))
  prev={x,y}
}
stage.onpointerup=stage.onpointercancel=()=>{drag=null;prev=null;cancel()}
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
  const gather=phase==='holding'?Math.min(1,(now-holdStart)/2000):phase==='ready'?1:0
  if(elapsed>2.72)stage.style.setProperty('--zoom',Math.min(1,(elapsed-2.72)/.76))
  flow.tick(Math.min(delta,60)/1000,gather,Math.min(1,Math.max(0,(elapsed-2.72)/.76)))
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)cancel();wake()})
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
  scene=await still(renderer)
  flow=smoke(renderer,scene)
  canvas.addEventListener('webglcontextlost',fallback)
  flow.tick(.016)
  stage.append(canvas)
}
motion.addEventListener('change',()=>{if(motion.matches)fallback()})
async function init(){
  try{
    lots=await fetch('./lots.json').then(r=>r.json())
    if(lots.length!==5||!lots.every((l,i)=>l.號碼===i+1&&l.籤詩))throw Error()
  }catch{
    state('error','無法載入籤詩，請重新整理。','無法求籤',true)
    return
  }
  try{await start()}catch(error){console.error(error);fallback()}
  reset()
}
init()
