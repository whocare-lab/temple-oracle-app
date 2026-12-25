from playwright.sync_api import sync_playwright
import json
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 a=b.new_page(viewport={'width':390,'height':844},reduced_motion='reduce',has_touch=True)
 a.on('pageerror',lambda e:print(e))
 a.add_init_script("window.calls=0;crypto.getRandomValues=a=>{a[0]=window.calls++;return a}")
 a.goto('http://localhost:3000/')
 for i,l in enumerate(json.load(open('lots.json'))):
  a.tap('#action')
  a.wait_for_timeout(250)
  assert a.locator('#action').inner_text()=='長按默念'
  a.locator('#action').focus()
  a.keyboard.down('Enter');a.wait_for_timeout(2100);a.keyboard.up('Enter')
  assert a.locator('#action').inner_text()=='搖籤'
  a.tap('#action')
  a.wait_for_function('document.querySelector("#action").textContent==="開啟籤詩"')
  num=a.locator('h1').inner_text()
  assert num=='第'+'一二三四五'[i]+'籤'
  a.tap('#action')
  assert a.locator('#title').inner_text()==l['標題']
  assert a.locator('#verse').text_content()==l['籤詩'].replace('\n','')
  assert a.locator('#desc').text_content()==l['白話解釋']
  assert a.evaluate('window.calls')==i+1
  print(num,l['標題'])
  a.tap('#again')
 b.close()
