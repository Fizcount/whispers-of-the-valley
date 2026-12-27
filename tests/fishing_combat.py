import pathlib
ROOT = pathlib.Path(__file__).resolve().parents[1]
OUT = ROOT / 'tests/output'
OUT.mkdir(exist_ok=True)
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_page(); err=[]; pg.on('pageerror',lambda e:err.append(str(e)))
    pg.goto((ROOT / 'index.html').as_uri()); pg.wait_for_selector('#title:not([hidden])')
    pg.click('#new'); pg.wait_for_timeout(300)
    pg.evaluate("()=>{dlg=null;$('#dlg').hidden=true;S.inv.rod=1;travel('lake',13,15);S.dir=3}")
    pg.wait_for_timeout(600)
    # play the fishing game with the real keys: press on the bite, then hold/release to follow the band
    pg.keyboard.press('e'); wins=0
    pg.wait_for_function("fishing&&fishing.state==='bite'",timeout=9000); pg.keyboard.press('e')
    down=False
    for i in range(900):
        s=pg.evaluate("fishing?[fishing.pos+fishing.vel*.25,fishing.zone]:null")
        if not s: break
        want=s[0]<s[1]
        if want!=down: (pg.keyboard.down if want else pg.keyboard.up)('e'); down=want
        pg.wait_for_timeout(30)
    pg.keyboard.up('e')
    print('fish caught:',pg.evaluate("[S.catches,count('perch'),count('trout'),count('eel')]"))
    pg.evaluate("()=>{S.ch=10;travel('tower',5,15)}"); pg.wait_for_timeout(200)
    print('hollows',pg.evaluate('hollows.length'))
    pg.evaluate("()=>{const h=hollows[0];S.x=h.x;S.y=h.y}"); pg.wait_for_timeout(300); print('hp after touch',pg.evaluate('S.hp'))
    pg.evaluate("()=>{const h=hollows[0];strike(h);strike(h)}"); print('hollows after strikes',pg.evaluate('hollows.length'))
    print('errors',err); b.close()
