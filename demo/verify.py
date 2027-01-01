"""Run from the repository root with Chrome and Python Playwright installed."""
from pathlib import Path
import json,sys
from playwright.sync_api import sync_playwright

base=Path(__file__).resolve().parents[1]
url=(base/'docs/index.html').as_uri()
orders=json.loads((base/'cases.json').read_text())
expected=json.loads((base/'expected.json').read_text())
errors=[]
with sync_playwright() as p:
    b=p.chromium.launch(channel='chrome',headless=True)
    try:
        for width in (1220,760,390,320):
            page=b.new_page(viewport={'width':width,'height':960},offline=True,reduced_motion='reduce')
            page.on('pageerror',lambda err:errors.append(str(err)))
            page.goto(url)
            def text(el):return page.locator('#'+el).inner_text(timeout=3000)
            def check_fit():
                assert page.evaluate('document.documentElement.scrollWidth <= innerWidth'),width
            assert text('ref')=='ZN-508' and text('ai')=='3'
            if len(sys.argv)>1 and width in (1220,390):
                page.screenshot(path=str(Path(sys.argv[1])/f'desk-{width}.png'),full_page=True)
            for language in ['en','pt-BR']:
                assert page.locator('html').get_attribute('lang')==language
                for i,(original,changed) in enumerate([('ZN-812','ZN-508'),('ZN-392','ZN-613'),('ZN-416','ZN-250')]):
                    page.locator('#pairs button').nth(i).click()
                    assert text('ref')==changed
                    page.locator('#flip').press('Space')
                    assert text('ref')==original and page.locator('#summary').get_attribute('class')=='ok'
                    page.locator('#flip').press('Enter')
                    assert text('ref')==changed
                assert page.locator('#batch [data-risk=yes]').count()==6
                for i,o in enumerate(orders):
                    page.locator('#batch button').nth(i).click()
                    assert text('ref')==o['id'] and text('qty')==str(o['packed'])
                    assert page.locator('#summary').get_attribute('class')==expected[o['id']]
                    assert text('reason') and 'undefined' not in text('reason')
                    assert page.locator('#chat li').count()==len(o['notes'])
                    assert page.locator('#chat small').count()==(len(o['notes']) if language=='en' else 0)
                    assert all(page.locator('#chat small').all_inner_texts())
                    check_fit()
                page.select_option('#select','ZN-392')
                assert text('ref')=='ZN-392'
                page.locator('#lang').click()
            page.goto(url+'?lang=pt#ZN-613')
            assert text('state')=='Pedir confirmação'
            page.close()
            print(width,'ok')
        assert not errors,errors
    finally:b.close()
