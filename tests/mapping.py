from playwright.sync_api import sync_playwright
import json
import os
credit='創作者：石頭哥/元智DBA博士生'

with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 a=b.new_page(viewport={'width':390,'height':844},reduced_motion='reduce',has_touch=True)
 a.on('pageerror',lambda e:print(e))
 a.add_init_script("window.calls=0;crypto.getRandomValues=a=>{a[0]=window.calls++;return a}")
 a.add_init_script("""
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
  assert num=='第'+'一二三四五'[i]+'籤'
  a.tap('#action')
  assert a.locator('#title').inner_text()==l['標題']
  assert a.locator('#verse').text_content()==l['籤詩'].replace('\n','')
  assert a.locator('#desc').text_content()==l['白話解釋']
  a.locator('#scroll').evaluate('image=>image.decode()')
  assert a.locator('#scroll').evaluate('image=>image.style.objectPosition')==f'50% {i*25}%'
  assert a.locator('#scroll').get_attribute('alt')
  assert a.evaluate('window.calls')==i+1
  assert a.locator('small a').inner_text()==credit
  assert '出處：待確認' not in a.inner_text('body')
  a.evaluate('window.lines=[]')
  with a.expect_download() as download:
   a.tap('#save')
  assert download.value.suggested_filename=='靈廟求籤-'+num+'.png'
  text=a.evaluate('window.lines')
  assert credit in text and '出處：待確認' not in text
  assert a.inner_text('#notice') in text
  print(num,l['標題'])
  a.tap('#again')
 b.close()
