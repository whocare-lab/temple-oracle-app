import * as T from './vendor/three.module.min.js'
const vertexShader='varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}'
const header=`
varying vec2 v;
uniform sampler2D field,velocity,aux;
uniform vec4 touch;
uniform float dt,time,gather;
const float h=1./128.;
const vec2 dx=vec2(h,0.),dy=vec2(0.,h);
const vec2 tip=vec2(.5,.08);
float gaussian(vec2 p,float k){return exp(-dot(p,p)*k);}
vec2 vel(vec2 p){return texture2D(velocity,p).xy;}
float f(vec2 p){return texture2D(field,p).x;}
void main(){
`
export function smoke(renderer,{target,origin}){
  const quad=new T.Mesh(new T.PlaneGeometry(2,2)),camera=new T.Camera()
  const uniforms=Object.fromEntries(Object.entries({
    velocity:null,field:null,aux:null,still:target.texture,
    origin,dt:0,time:0,touch:new T.Vector4(),age:0,seed:0,halo:1,gather:0,zoom:0
  }).map(([k,value])=>[k,{value}]))
  const shader=(body)=>new T.ShaderMaterial({uniforms,vertexShader,fragmentShader:header+body+'}'})
  const advect=shader(`
    vec2 u=vel(v-dt*vel(v)) * exp(-dt*1.8);
    vec2 q=v-tip;
    float drift=.14*sin(time*2.+v.y*9.)+.065*sin(v.y*26.-time*3.);
    u+=dt*vec2(drift,.58)*smoothstep(.0,.09,v.y);
    u=mix(u,vec2(.043*sin(time*4.),.43),gaussian(q*vec2(1.,.55),1100.));
    u+=dt*gather*vec2(-1.65,.12)*smoothstep(.08,.21,v.y);
    u+=touch.zw*gaussian(v-touch.xy,105.);
    gl_FragColor=vec4(clamp(u,-1.4,1.4),0.,1.);`)
  const curl=shader(`
    float w=vel(v+dx).y-vel(v-dx).y-vel(v+dy).x+vel(v-dy).x;
    gl_FragColor=vec4(.5*w,0.,0.,1.);`)
  const confine=shader(`
    vec2 n=vec2(abs(f(v+dy))-abs(f(v-dy)),abs(f(v-dx))-abs(f(v+dx)));
    vec2 u=vel(v)+dt*18.*n/(length(n)+.0001)*f(v);
    gl_FragColor=vec4(u,0.,1.);`)
  const divergence=shader(`
    float d=vel(v+dx).x-vel(v-dx).x+vel(v+dy).y-vel(v-dy).y;
    gl_FragColor=vec4(.5*d,0.,0.,1.);`)
  const pressure=shader(`
    gl_FragColor=vec4(.25*(f(v-dx)+f(v+dx)+f(v-dy)+f(v+dy)-texture2D(aux,v).x),0.,0.,1.);`)
  const project=shader(`
    vec2 g=.5*vec2(f(v+dx)-f(v-dx),f(v+dy)-f(v-dy));
    gl_FragColor=vec4(vel(v)-g,0.,1.);`)
  const ink=shader(`
    vec2 q=v-tip;
    float d=f(v-dt*vel(v))*exp(-dt*.86);
    if(time<=dt){
      float x=q.x+.036*sin(q.y*13.)-.053*sin(q.y*8.);
      d=exp(-pow(abs(x)/(.009+v.y*.045),2.)-v.y*1.9)*step(0.,q.y);
    }
    d=max(d,gaussian((q-vec2(0.,.012))*vec2(1.,.32),13900.));
    gl_FragColor=vec4(d,0.,0.,1.);`)
  const mixScene=new T.ShaderMaterial({vertexShader,uniforms,fragmentShader:`
    varying vec2 v;uniform vec2 origin;uniform sampler2D field,still;
    uniform float halo,gather,zoom;
    void main(){
      vec4 base=texture2D(still,v);
      vec2 p=(v-origin+vec2(gather*.37*smoothstep(0.,.21,v.y-origin.y),0.))/.55+vec2(.5,.08);
      float a=0.;
      if(p.x>0. && p.x<1. && p.y>0. && p.y<1.){
        float d=texture2D(field,p).x;
        if(halo>.5) d+=.1*(texture2D(field,p+vec2(.009,0.)).x+texture2D(field,p-vec2(.009,0.)).x);
        a=smoothstep(.071,.10,p.y)*(1.-smoothstep(.55,.86,p.y))*smoothstep(.0,.09,min(p.x,1.-p.x))*min(.61,pow(max(d,0.),.68)*.78);
      }
      a*=1.-zoom;
      vec3 lit=mix(vec3(.88,.79,.63),vec3(.38,.39,.39),clamp(p.x,0.,1.));
      float alpha=base.a*(1.-a)+a;
      gl_FragColor=vec4((base.rgb*(1.-a)+lit*a)/max(alpha,.001),alpha);
      #include <colorspace_fragment>
      gl_FragColor.rgb*=alpha;
    }`})
  // Reuse the last advected smoke density as the ink edge on paper.
  const stain=new T.ShaderMaterial({vertexShader,uniforms,fragmentShader:`
    varying vec2 v;
    uniform sampler2D field;
    uniform float age,seed;
    void main(){
      vec2 q=v-vec2(.5,.69);
      float angle=atan(q.y,q.x)+seed;
      float r=length(q*vec2(1.,1.24));
      vec2 uv=vec2(.5+.082*sin(5.*angle+age),.14+r*.82+.09*cos(angle*4.));
      float fiber=texture2D(field,uv).x;
      float edge=r-.055*fiber-.018*sin(angle*9.+seed);
      float a=(1.-smoothstep(.0,.16,edge-.26*sqrt(age)))*(.28+fiber*.38)*(1.-smoothstep(.12,2.4,age));
      gl_FragColor=vec4(vec3(.11,.075,.045)*a,a);
    }`})
  const rt=n=>new T.WebGLRenderTarget(n,n,{type:T.HalfFloatType,depthBuffer:false})
  function pair(n){
    return {a:rt(n),b:rt(n),swap(){[this.a,this.b]=[this.b,this.a]}}
  }
  const u=pair(128),p=pair(128),dye=pair(512),temp=rt(128)
  let passes=16
  function draw(material,dest,source){
    uniforms.field.value=source?.texture
    uniforms.velocity.value=u.a.texture
    quad.material=material
    renderer.setRenderTarget(dest)
    renderer.render(quad,camera)
  }
  function update(material,pair,source){
    draw(material,pair.b,source)
    pair.swap()
  }
  return {
    canvas:renderer.domElement,
    bloom(age,seed){
      uniforms.age.value=age
      uniforms.seed.value=seed
      draw(stain,null,dye.a)
    },
    move(x,y,vx,vy){
      uniforms.touch.value.set((x-origin.x)/.55+.5,(y-origin.y)/.55+.08,vx,vy)
    },
    lower(){
      if(passes===8){uniforms.halo.value=0;return}
      passes=8
      dye.a.setSize(256,256);dye.b.setSize(256,256)
      uniforms.time.value=0
    },
    tick(dt,gather=0,zoom=0){
      uniforms.gather.value=gather
      uniforms.zoom.value=zoom
      uniforms.dt.value=dt
      uniforms.time.value+=dt
      update(advect,u)
      uniforms.touch.value.set(0,0,0,0)
      draw(curl,temp)
      update(confine,u,temp)
      draw(divergence,temp)
      uniforms.aux.value=temp.texture
      for(let i=0;i<passes;i++)update(pressure,p,p.a)
      update(project,u,p.a)
      update(ink,dye,dye.a)
      draw(mixScene,null,dye.a)
    }
  }
}
