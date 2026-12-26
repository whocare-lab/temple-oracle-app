from playwright.sync_api import sync_playwright
import json
import os
credit='創作者：石頭哥/元智DBA博士生'

with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 a=b.new_page(viewport={'width':390,'height':844},reduced_motion='reduce',has_touch=True)
 errors=[]
 a.on('pageerror',lambda e:errors.append(str(e)))
 a.add_init_script("window.calls=0;crypto.getRandomValues=a=>{a[0]=window.calls++;return a}")
 a.add_init_script("""
 const delay=window.setTimeout
 window.setTimeout=(f,t,...args)=>delay(f,t===750?0:t,...args)
 window.lines=[]
 const fill=CanvasRenderingContext2D.prototype.fillText
 CanvasRenderingContext2D.prototype.fillText=function(...args){
   if(this.canvas.width===1080)window.lines.push(args[0])
   return fill.apply(this,args)
 }
 """)
 a.goto(os.getenv('ORACLE_URL','http://localhost:3000/'))
 a.wait_for_function('!document.querySelector("#action").disabled')
 for i,l in enumerate(json.load(open('lots.json'))):
  assert a.locator('#action').inner_text()=='搖籤'
  assert a.locator('footer a').inner_text()==credit
  if i==0:
   assert a.locator('#sound').inner_text()=='音效開'
   a.tap('#sound')
   assert a.locator('#sound').inner_text()=='音效關'
  if i==1:
   a.locator('#action').press('Enter')
  elif i==2:
   a.locator('#stage').tap(position={'x':140,'y':200})
  else:
   a.tap('#action')
  a.wait_for_function('document.querySelector("#action").textContent==="開啟籤詩"')
  num=a.locator('h1').inner_text()
  n=i+1
  digits='〇一二三四五六七八九'
  number=digits[n] if n<10 else (digits[n//10] if n>=20 else '')+'十'+(digits[n%10] if n%10 else '')
  assert num=='第'+number+'籤'
  a.tap('#action')
  assert a.locator('#switch').is_hidden()
  assert a.locator('#title').inner_text()==l['全名']
  assert a.locator('#verse').text_content()==l['籤詩'].replace('\n','')
  assert a.locator('#desc').text_content()==l['題句']
  assert a.inner_text('#classic')==l['卦辭']
  assert a.inner_text('#thought')==l['提問']
  a.locator('#scroll').evaluate('image=>image.decode()')
  assert a.locator('#symbol i').count()==6
  assert a.locator('#scroll').get_attribute('alt')
  assert a.evaluate('window.calls')==i+1
  assert a.locator('#creator a').inner_text()==credit
  assert '出處：待確認' not in a.inner_text('body')
  if n not in [1,60,64]:
   a.tap('#again')
   continue
  a.evaluate('window.lines=[]')
  with a.expect_download() as download:
   a.tap('#save')
  assert download.value.suggested_filename=='靈廟求籤-'+num+'.png'
  text=a.evaluate('window.lines')
  assert credit in text and '出處：待確認' not in text
  assert a.inner_text('#notice') in text
  print(num,l['全名'])
  a.tap('#again')
 a.tap('#method')
 a.fill('#strokes','6')
 a.fill('#hour','5')
 a.tap('#castForm button:last-child')
 assert a.locator('#switch').is_visible()
 assert a.inner_text('#base')=='本卦・節卦'
 a.tap('#next')
 assert a.inner_text('#title')=='兌為澤'
 # Consecutive links in the same tab must update the reading and leave cast mode.
 for lot in json.load(open('lots.json')):
  a.evaluate("n=>location.hash='lot-'+n",lot['號碼'])
  a.wait_for_function("name=>document.querySelector('#title').textContent===name",arg=lot['全名'],timeout=3000)
  assert a.locator('#switch').is_hidden()
  assert a.inner_text('#desc')==lot['題句']
  assert a.eval_on_selector_all('#symbol i',"bars=>bars.map(b=>b.className==='yin'?0:1).reverse().join('')")==lot['爻']
 a.go_back()
 a.wait_for_function("document.querySelector('#title').textContent==='水火既濟'",timeout=3000)
 assert not errors,errors
 print('64/64 OK')
 b.close()
