import {numeral} from './hexagrams.mjs'
import * as T from './vendor/three.module.min.js'

// Fixed tabletop framing, in thousandths of the square viewport.
export async function still(renderer) {
  const scene=new T.Scene()
  const camera=new T.OrthographicCamera(-500,500,500,-500,1,4000)
  camera.position.set(0,710,1900)
  camera.lookAt(0,300,0)
  const loader=new T.TextureLoader()
  const [wood,metal]=await Promise.all(['cedar','bronze'].map(name=>loader.loadAsync(name+'.webp')))
  for(const map of [wood,metal]) map.colorSpace=T.SRGBColorSpace
  const surface=(color,roughness,metalness=0,map=null)=>new T.MeshStandardMaterial({
    color,roughness,metalness,map,bumpMap:map,bumpScale:map===metal?.48:.65
  })
  const bronze=surface(0xd4c4a0,.37,.78,metal)
  const gold=surface(0xf7bf67,.27,.78)
  const black=surface(0x281710,.75)
  const dark=surface(0x403223,.39,.64)
  const cedar=surface(0xe1ccbf,.46,0,wood)
  const jade=surface(0x24554b,.22,.1)
  function mesh(parent,geo,mat,x=0,y=0,z=0){
    const obj=new T.Mesh(geo,mat)
    parent.add(obj)
    obj.position.set(x,y,z)
    return obj
  }
  function lathe(parent,points,mat){
    return mesh(parent,new T.LatheGeometry(points.map(a=>new T.Vector2(...a)),128),mat)
  }
  function ring(parent,r,y,t,mat=gold){
    mesh(parent,new T.TorusGeometry(r,t,12,128),mat,0,y).rotation.x=Math.PI/2
  }
  function group(x,z){
    const obj=new T.Group()
    scene.add(obj)
    obj.position.set(x,0,z)
    return obj
  }
  const drum=group(-142,0),pot=group(244,72)
  // Warm key, cool rim and two rectangular softbox reflections.
  function light(color,intensity,x,y,z){
    const l=new T.DirectionalLight(color,intensity)
    l.position.set(x,y,z)
    scene.add(l)
  }
  light(0xffe2ba,2.45,-5,6,4)
  light(0xffeac7,3.1,3,4,-5)
  scene.add(new T.HemisphereLight(0xffe4c4,0x513020,.55))
  const env=new T.Scene()
  env.background=new T.Color(0x25221f)
  for(const [x,y,z,w,h,v] of [[-6,3,4,3,9,5],[5,2,-2,2,9,4],[0,6,0,9,6,2],[-3,1,-4,4,2,1]]){
    mesh(env,new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({color:new T.Color(v,v*.88,v*.72)}),x,y,z).lookAt(0,0,0)
  }
  const pm=new T.PMREMGenerator(renderer)
  const reflections=pm.fromScene(env,.04,.1,40)
  scene.environment=reflections.texture
  pm.dispose()
  function paint(w,h,fn){
    const canvas=document.createElement('canvas')
    canvas.width=w;canvas.height=h
    fn(canvas.getContext('2d'),w,h)
    const map=new T.CanvasTexture(canvas)
    map.colorSpace=T.SRGBColorSpace
    return new T.MeshBasicMaterial({map,transparent:true,depthWrite:false})
  }
  function shadow(o,w,h,dx,dy){
    const m=paint(256,256,c=>{
      const g=c.createRadialGradient(128,128,0,128,128,128)
      for(const [k,a] of [[0,.99],[.48,.92],[.7,.45],[1,0]])g.addColorStop(k,'rgba(5,2,1,'+a+')')
      c.fillStyle=g;c.fillRect(0,0,256,256)
    })
    mesh(o,new T.PlaneGeometry(w,h),m,dx,1,dy).rotation.x=-Math.PI/2
  }
  shadow(drum,540,510,44,0);shadow(drum,362,390,0,0)
  shadow(pot,449,360,12,0)
  lathe(drum,[[0,1],[132,1],[140,5],[142,12],[142,31],[137,36],[148,368],[153,372],[154,395],[149,400],[135,400],[133,393],[131,365]],cedar)
  lathe(drum,[[131,365],[122,202],[0,202]],black)
  for(const [r,y] of [[143,34],[151,369]]){
    lathe(drum,[[r-6,y-14],[r,y-13],[r,y+13],[r-6,y+14]],bronze)
    for(const k of [-12,12]) ring(drum,r,y+k,2)
    for(let i=0;i<32;i++){
      const a=i*Math.PI/16
      mesh(drum,new T.SphereGeometry(3,10,8),gold,r*Math.sin(a),y,r*Math.cos(a))
    }
  }
  for(const [r,y] of [[140,57],[140,62],[148,342],[148,347],[151,396]])ring(drum,r,y,1.1)
  // Hand-set narrow lacquered bamboo slips.
  // One reusable inscription for all 64 results.
  const ink=paint(256,96,()=>{})
  let shown=-1
  const width=.586
  const slips=[]
  // Thirteen distinct slips in three staggered ranks.
  const lengths=[427,532,565,505,552,458,493,519,540,468,403,449,393]
  for(let i=0;i<lengths.length;i++){
    const stick=new T.Group()
    drum.add(stick)
    stick.scale.x=width
    const j=i<6?i-2.5:i<10?i-7.5:i-11
    const z=i<6?-54:i<10?-1:54
    stick.position.set(j*(i<6?29:36),236,z)
    stick.rotation.set((i<6?-.036:i<10?.006:.041),Math.sin(i*6.76)*.16,-j*(i<6?.065:i<10?.086:.105)+.01*Math.sin(i*9))
    const h=lengths[i]-26
    const bamboo=surface([0xeec889,0xd6a965,0xe0b168,0xe6ba79][i%4],.45)
    const red=surface([0x951d0c,0x8c210e,0xa33216][i%3],.29)
    const slip=(start,end,mat)=>{
      const path=new T.Shape()
      path.moveTo(-23,start);path.lineTo(23,start);path.lineTo(23,end-4)
      path.quadraticCurveTo(23,end,19,end);path.lineTo(-19,end)
      path.quadraticCurveTo(-23,end,-23,end-4);path.closePath()
      mesh(stick,new T.ExtrudeGeometry(path,{depth:8,bevelThickness:1.6,bevelSize:1.5,bevelSegments:3}),mat)
    }
    slip(0,h-65,bamboo);slip(h-64,h,red)
    mesh(stick,new T.BoxGeometry(48,3,12),gold,0,h-69,4)
    const number=mesh(stick,new T.PlaneGeometry(120,42),ink,0,h-140,10)
    number.rotation.z=Math.PI/2
    number.visible=false
    slips.push({stick,number,h,bamboo,tint:bamboo.color.clone(),base:stick.position.clone(),rotation:stick.rotation.clone(),offset:0,speed:0})
  }
  const plaque=paint(320,640,c=>{
    c.fillStyle='#261817';c.strokeStyle='#ce9a50'
    for(const pad of [10,22]){
      c.lineWidth=pad===10?6:2
      c.beginPath();c.roundRect(pad,pad,320-pad*2,640-pad*2,64);if(pad===10)c.fill();c.stroke()
    }
    c.textAlign='center';c.fillStyle='#eaca86';c.font='bold 201px "Noto Serif CJK TC",serif'
    c.fillText('靈',160,286);c.fillText('籤',160,511)
  })
  mesh(drum,new T.CylinderGeometry(149,143,235,48,1,true,-.401,.802),plaque,0,201)
  // Cast vessel with stepped rims, loop handles and three feet.
  for(const a of [-.8,.8,Math.PI]){
    const foot=mesh(pot,new T.SphereGeometry(20,24,16),bronze,Math.sin(a)*106,27,Math.cos(a)*106)
    foot.scale.y=1.55
    shadow(pot,75,105,foot.position.x,foot.position.z)
  }
  lathe(pot,[[0,25],[85,25],[108,33],[129,48],[143,68],[150,86],[151,104],[146,120],[132,138],[123,147],[123,164],[136,169],[139,176],[134,181],[111,181],[110,162],[0,162]],bronze)
  for(const [r,y,t] of [[135,175,5],[122,157,3],[131,139,3],[151,106,2],[149,83,2],[127,47,2]])ring(pot,r,y,t)
  ring(pot,151,95,8,dark)
  for(let j=0;j<64;j++){
    const a=j*Math.PI/32
    const bead=mesh(pot,new T.BoxGeometry(8,8,4),gold,159*Math.sin(a),95,159*Math.cos(a))
    bead.rotation.y=a;bead.rotateZ(Math.PI/4)
  }
  for(const side of [-1,1]){
    const curve=new T.CatmullRomCurve3([[130,117],[181,144],[181,199],[153,208],[150,178],[128,156]].map(([x,y])=>new T.Vector3(x*side,y,0)))
    mesh(pot,new T.TubeGeometry(curve,48,9,12),bronze)
    mesh(pot,new T.SphereGeometry(12,24,16),jade,side*151,181)
  }
  mesh(pot,new T.CylinderGeometry(109,109,2,96),surface(0x4c443c,.95),0,168)
  mesh(pot,new T.CylinderGeometry(2.4,2.6,206,14),surface(0x74402a,.8),0,271)
  mesh(pot,new T.CylinderGeometry(2.5,2.5,14,14),surface(0x938c81,.8),0,370)
  mesh(pot,new T.SphereGeometry(3),new T.MeshBasicMaterial({color:0xff7735}),0,378)
  mesh(pot,new T.PlaneGeometry(42,42),paint(64,64,c=>{
    const g=c.createRadialGradient(32,32,0,32,32,32)
    g.addColorStop(0,'#ffc459');g.addColorStop(.25,'#ff4a1555');g.addColorStop(1,'#ff650000')
    c.fillStyle=g;c.fillRect(0,0,64,64)
  }),0,378,4)
  const tip=new T.Vector3(244,378,72)
  const target=new T.WebGLRenderTarget(renderer.domElement.width,renderer.domElement.height,{samples:4})
  renderer.setRenderTarget(target)
  renderer.render(scene,camera)
  renderer.setRenderTarget(null)
  tip.project(camera)
  const origin=new T.Vector2(.5+tip.x/2,.5+tip.y/2)
  const contact=group(0,380)
  shadow(contact,715,95,0,0)
  const clamp=t=>Math.max(0,Math.min(1,t))
  const smooth=t=>clamp(t)**2*(3-2*clamp(t))
  // Integrate spring motion in small steps, with impacts at the two stops.
  function pose(index,t,dt,onImpact){
    const align=smooth((t-1.36)/.21)
    const lift=smooth((t-1.57)/.36)
    const forward=smooth((t-1.93)/.27)
    const fall=clamp((t-2.2)/.54)
    const zoom=smooth((t-2.72)/.76)
    const swing=Math.sin(t*15)*.11*smooth(t*4)*(1-smooth((t-1.12)/.45))
    drum.rotation.z=swing
    drum.position.x=-142+44*swing
    const selected=index%slips.length
    if(index>=0&&shown!==index){
      const c=ink.map.image.getContext('2d')
      c.clearRect(0,0,256,96)
      c.font='bold 74px "Noto Serif CJK TC",serif'
      c.fillStyle='#492613';c.textAlign='center'
      c.fillText(numeral(index+1),128,74,246)
      ink.map.needsUpdate=true
      shown=index
    }
    contact.visible=fall>.96
    slips.forEach((s,i)=>{
      const {stick,number,base,rotation,h}=s
      stick.scale.x=width
      s.bamboo.color.copy(s.tint).multiplyScalar(1-.41*fall)
      stick.position.copy(base)
      stick.rotation.copy(rotation)
      if(number)number.visible=false
      if(index<0){s.offset=0;s.speed=0;return}
      for(let rest=Math.min(dt,.1);rest>0;rest-=.008){
        const step=Math.min(rest,.008)
        s.speed+=(swing*(85+i*7)-s.offset*156-s.speed*7)*step
        s.offset+=s.speed*step
        if(Math.abs(s.offset)>.012){
          s.offset=Math.sign(s.offset)*.012
          s.speed*=-.48
          onImpact()
        }
      }
      stick.rotation.z+=s.offset*(1-lift)+.005*Math.sin(4*t+i)*(1-lift)
      if(i!==selected)return
      // Straighten inside the bore. Move forward only after the heel clears y=400.
      stick.position.y+=206*lift-429*fall*fall
      stick.position.z+=(330-base.z)*forward+50*fall
      const turn=smooth(fall)
      stick.position.x+=(-h/2+142-base.x)*turn
      if(align<1){
        stick.rotation.x*=1-align
        stick.rotation.y*=1-align
        stick.rotation.z*=1-align
      }else{
        // Twist about local Y, then lower in the XY plane without sweeping back.
        stick.rotation.set(0,-Math.PI/2*turn,-Math.PI/2*turn,'ZYX')
      }
      stick.scale.x=width+(1.24-width)*turn
      number.visible=fall===1
    })
    camera.position.set(0,710+720*zoom,1900-620*zoom)
    camera.lookAt(0,300-290*zoom,380*zoom)
    camera.zoom=1+zoom*.58
    camera.updateProjectionMatrix()
    renderer.setRenderTarget(target)
    renderer.render(scene,camera)
    renderer.setRenderTarget(null)
  }
  return {target,origin,pose}
}
