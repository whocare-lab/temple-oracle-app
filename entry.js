import * as T from './vendor/three.module.min.js'
import {still} from './scene.js'
import {smoke} from './fluid.js'
const stage=document.querySelector('#stage'),button=document.querySelector('button')
const motion=matchMedia('(prefers-reduced-motion: reduce)')
const fallback=()=>{
  stage.replaceChildren()
  button.hidden=true
  document.querySelector('#hint').textContent='靜下心來，想好一個問題。'
}
motion.addEventListener('change',()=>location.reload())
async function start(){
  const canvas=document.createElement('canvas')
  const gl=canvas.getContext('webgl2',{alpha:true})
  if(!gl||!gl.getExtension('EXT_color_buffer_float')||motion.matches)return fallback()
  const renderer=new T.WebGLRenderer({canvas,context:gl,alpha:true})
  const size=Math.min(1920,Math.ceil(stage.offsetWidth*Math.min(2,devicePixelRatio)))
  renderer.setSize(size,size,false)
  const scene=await still(renderer)
  const flow=smoke(renderer,scene)
  let last=0,active=performance.now(),slow=0,frame,prev
  function push(x,y,vx,vy){
    active=performance.now()
    flow.move(x,y,vx,vy)
  }
  function move(e){
    const r=stage.getBoundingClientRect()
    const x=(e.clientX-r.left)/r.width,y=1-(e.clientY-r.top)/r.height
    if(prev) push(x,y,T.MathUtils.clamp((x-prev.x)*24,-1,1),T.MathUtils.clamp((y-prev.y)*24,-1,1))
    prev={x,y}
  }
  stage.onpointermove=move
  stage.onpointerdown=move
  stage.onpointerleave=stage.onpointerup=()=>prev=null
  button.onclick=()=>push(scene.origin.x,scene.origin.y+.106,-1.25,.19)
  function loop(now){
    frame=requestAnimationFrame(loop)
    const idle=now-active>10000
    if(idle&&now-last<80)return
    const elapsed=last?now-last:16
    slow=!idle&&elapsed>25?slow+elapsed:0
    if(slow>=2000){flow.lower();slow=0}
    last=now
    flow.tick(Math.min(elapsed,60)/1000)
  }
  canvas.addEventListener('webglcontextlost',()=>{cancelAnimationFrame(frame);fallback()})
  document.addEventListener('visibilitychange',()=>{
    cancelAnimationFrame(frame)
    if(!document.hidden){last=0;active=performance.now();frame=requestAnimationFrame(loop)}
  })
  flow.tick(.016)
  stage.append(canvas)
  frame=requestAnimationFrame(loop)
}
start().catch(error=>{console.error(error);fallback()})
