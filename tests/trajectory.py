"""Run against localhost:3000. Exercise the actual pose function with a real WebGL renderer."""
from pathlib import Path
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path='/usr/bin/chromium',
                                 args=['--no-sandbox','--enable-unsafe-swiftshader'])
    page = browser.new_page()
    page.route('**/scene.js', lambda route: route.fulfill(content_type='text/javascript',
        body=Path('scene.js').read_text().replace('return {target,origin,pose}',
                                                  'return {target,origin,pose,slips,drum}')))
    page.route('**/index.html', lambda route: route.fulfill(content_type='text/html',body='<body></body>'))
    page.goto('http://localhost:3000/index.html')
    print(page.evaluate("""async()=>{
      const T=await import('./vendor/three.module.min.js')
      const {still}=await import('./scene.js')
      const {pose,slips,drum}=await still(new T.WebGLRenderer())
      let frames=0
      for(let i=0;i<5;i++){
        pose(-1,0,0)
        const {stick,h}=slips[i]
        for(let frame=0;frame<=420;frame++){
          pose(i,frame/120,1/120,()=>{})
          drum.updateMatrixWorld(true)
          const corners=Array.from({length:8},(_,k)=>
            new T.Vector3(k&1?25:-25,k&2?h+2:-2,k&4?11:-2).applyMatrix4(stick.matrix))
          // Clip the entire bounding prism to the drum lip, including edge crossings.
          function below(corners,height){
              const inside=corners.filter(v=>v.y<=height)
            corners.forEach((v,k)=>{
              for(const bit of [1,2,4]){
                const w=corners[k^bit]
                if(v.y<=height&&w.y>height)inside.push(v.clone().lerp(w,(height-v.y)/(w.y-v.y)))
              }
          })
            return inside
          }
          const inside=below(corners,401)
          if(!inside.every(v=>v.z>160)&&!inside.every(v=>v.y>202&&Math.hypot(v.x,v.z)<122))
            throw Error('drum '+i+' frame '+frame)
          const world=corners.map(v=>v.applyMatrix4(drum.matrixWorld))
          const clear=(top,left,front)=>{
            const part=below(world,top)
            return part.every(v=>v.x<left)||part.every(v=>v.z>front)
          }
          if(!clear(225,40,240)||!clear(385,230,90))
            throw Error('incense '+i+' frame '+frame)
          frames++
        }
      }
      return frames
    }"""))
    browser.close()
