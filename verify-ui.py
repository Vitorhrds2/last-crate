from pathlib import Path
from playwright.sync_api import sync_playwright
import json
o=json.load(open('outcome.json'))
risk=o['direct']['unsafe']
total=len(o['decisions'])
review=sum(x['actual']!='ok' for x in o['decisions'])
with sync_playwright() as p:
 b=p.chromium.launch(channel="chrome",headless=True)
 try:
  for width,height in [(1120,930),(390,844),(320,690)]:
   pg=b.new_page(viewport={"width":width,"height":height},offline=True)
   pg.goto(Path("result/index.html").resolve().as_uri())
   assert pg.locator('details').count()==total
   assert pg.evaluate('document.documentElement.scrollWidth <= innerWidth')
   cuts=pg.locator('summary span,summary strong,.head div').evaluate_all('els=>els.filter(el=>el.scrollWidth>el.clientWidth+1).map(el=>el.innerText)')
   assert not cuts,cuts
   pg.get_by_role('button',name=f'Revisar · {review}').click()
   assert pg.locator('details:visible').count()==review
   target=pg.locator('details').filter(has_text="ZN-613")
   if not target.evaluate('el=>el.open'): target.locator('summary').click()
   assert 'limão' in target.locator('section').inner_text() and 'Cacau' in target.locator('summary').inner_text()
   pg.screenshot(path=f"review-{width}.png",full_page=True)
   pg.get_by_role('button',name='Todos').click()
   assert pg.locator('details:visible').count()==total
   print(width,'ok',review,'flagged',total,'checked')
   pg.close()
  for name in ['input','check','results']:
   pg=b.new_page(viewport={'width':1070,'height':720},offline=True)
   pg.goto(Path('result',name+'.html').resolve().as_uri())
   assert pg.evaluate('document.documentElement.scrollWidth <= innerWidth')
   pg.screenshot(path=name+'.png',full_page=True)
   print(name,pg.title())
   pg.close()
 finally:b.close()
