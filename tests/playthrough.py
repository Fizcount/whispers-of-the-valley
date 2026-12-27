import pathlib
ROOT = pathlib.Path(__file__).resolve().parents[1]
OUT = ROOT / 'tests/output'
OUT.mkdir(exist_ok=True)
import json, sys
from playwright.sync_api import sync_playwright
URL = (ROOT / 'index.html').as_uri()
errors = []
BOT = r"""
window.bot={
 flush(pick){let g=0;while((dlg||fading)&&g++<200){if(!dlg)break;dlg.shown=999;if(dlg.i<dlg.lines.length-1){nextLine();continue}
   if(dlg.choice){typeUpdate(1);const bs=[...document.querySelectorAll('#choices button')];const p=pick||[];let b=bs.find(b=>p.some(x=>b.textContent.includes(x)))||bs[0];b.click();continue}nextLine()}},
 go(id){travel(id,...{village:[19,15],forest:[20,26],lake:[2,15],ruins:[20,26],meadow:[20,2],tower:[2,15]}[id])},
 problems(){const out=[];for(const id in MAPS){const m=buildMap(id),sp={village:[19,15],forest:[20,26],lake:[2,15],ruins:[20,26],meadow:[20,2],tower:[2,15]}[id],r=flood(m,...sp);
   const near=(x,y)=>[[0,0],[1,0],[-1,0],[0,1],[0,-1]].some(([a,b])=>r[(y+b)*m.w+x+a]);
   CHAPTERS.forEach(c=>c.steps.forEach(s=>{if(s.map===id&&s.at&&!near(...s.at))out.push(id+' step '+s.label)}));
   SECRETS.forEach(s=>{if(s.map===id&&!near(...s.at))out.push(id+' secret '+s.id)});
   Object.values(PUZZLES).forEach(p=>{if(p.map===id)p.at.forEach(a=>{if(!near(...a))out.push(id+' puzzle '+a)})});
   for(const n in NPCS)for(const k of ['day','eve','night']){const p=NPCS[n][k];if(p[0]===id&&!near(p[1],p[2]))out.push(id+' npc '+n+' '+k)}
   for(const [side,e] of Object.entries(m.d.exits)){const t={n:[19,0],s:[20,m.h-1],w:[0,14],e:[m.w-1,14]}[side];if(!r[t[1]*m.w+t[0]])out.push(id+' exit '+side)}
   for(const [k,c] of Object.entries(m.d.nodes)){const got=m.nodes.filter(n=>n.kind===k&&r[n.y*m.w+n.x]).length;if(got<c)out.push(id+' nodes '+k+' '+got+'/'+c)}}
  return out},
 // collect through the real gather() action, sleeping when the world is picked clean
 need(item,n){let days=0;while(count(item)<n&&days<8){for(const id of ['village','forest','lake','meadow','ruins']){if(count(item)>=n)break;
    if(EXIT_LOCK[id]&&S.ch<EXIT_LOCK[id])continue;this.go(id);if(item==='moth')S.time=21*60;for(const nd of map.nodes)if(nd.kind===item&&!S.taken[nd.key]&&count(item)<n){gather(nd);this.flush()}}
    if(count(item)<n){days++;S.taken={};S.day++}}
  if(count(item)<n)throw Error('cannot get '+item)},
 make(out){const r=RECIPES.find(r=>r.out===out);for(const [i,n] of Object.entries(r.need)){if(i==='plank'){while(count('plank')<n){this.need('wood',3);craft(RECIPES[0]);this.flush()}}else if(ITEMS[i]&&!['lakekey','sunglass','perch'].includes(i))this.need(i,n)}craft(r);this.flush()},
 story(pick,upto=11){let guard=0;while(S.ch<upto&&guard++<300){this.flush(pick);const s=curStep(),key=S.ch+':'+S.step;
   if(s.t==='talk'){const p=npcPos(s.who);this.go(p.map);const t=targets().find(t=>t.label==='Talk to '+NPCS[s.who].name);if(!t)throw Error('npc missing '+s.who+' '+key);t.act();this.flush(pick)}
   else if(s.t==='spot'){this.go(s.map);const t=targets().find(t=>t.pri===3);t.act();this.flush(pick)}
   else if(s.t==='go'){this.go(s.map)}else if(s.t==='sleep'){sleep();return 'sleeping'}
   else if(s.t==='have'){this.need(s.item,s.n);checkStep()}else if(s.t==='craft'){this.make(s.item)}
   else if(s.t==='catch'){this.go('lake');for(let i=0;i<5&&!count(s.item);i++){startFishing();fishWin();this.flush()}}
   else if(s.t==='puzzle'){const p=PUZZLES[s.id];this.go(p.map);p.order.forEach(i=>puzzle(s.id,i));this.flush(pick);checkStep()}
   this.flush(pick)}
  return 'ok'}
};"""
def run(pg, pick, upto=11):
    for _ in range(8):
        r = pg.evaluate('([p,u])=>bot.story(p,u)', [pick, upto])
        if r == 'ok': return
        pg.wait_for_timeout(600); pg.evaluate('p=>bot.flush(p)', pick)
    raise Exception('story stalled ' + str(pg.evaluate('[S.ch,S.step]')))

with sync_playwright() as p:
    b = p.chromium.launch(args=['--autoplay-policy=no-user-gesture-required'])
    pg = b.new_page(viewport={'width': 1280, 'height': 720})
    pg.on('pageerror', lambda e: errors.append(str(e)))
    pg.on('console', lambda m: m.type == 'error' and errors.append(m.text))
    pg.on('request', lambda r: r.url.startswith('http') and errors.append('network ' + r.url))
    pg.goto(URL); pg.wait_for_selector('#title:not([hidden])'); pg.screenshot(path=str(OUT / 's_title.png'))
    pg.add_script_tag(content=BOT)
    print('reachability problems:', pg.evaluate('bot.problems()'))
    pg.click('#new'); pg.wait_for_timeout(1500); pg.screenshot(path=str(OUT / 's_start.png'))
    pg.evaluate('bot.flush()')
    # real keyboard movement and collision
    a = pg.evaluate('[S.x,S.y]'); pg.keyboard.down('s'); pg.wait_for_timeout(700); pg.keyboard.up('s')
    print('keyboard moved', a, '->', pg.evaluate('[S.x,S.y]'))
    print('collision blocks house:', pg.evaluate('!free(9*16+8,8*16+8)'))
    pg.mouse.click(700, 500); pg.wait_for_timeout(900); print('click moved ->', pg.evaluate('[S.x,S.y]'))
    print('audio:', pg.evaluate('[!!AC,curMood,Object.values(AU).filter(a=>a.src).length]'))
    run(pg, ['truth'], 5)
    print('after ch5', pg.evaluate('[S.ch,S.day,S.mems.length]'))
    # save and load round trip
    pg.evaluate('save(1)'); before = pg.evaluate('[S.ch,S.step,S.day,JSON.stringify(S.inv)]')
    pg.reload(); pg.wait_for_selector('#title:not([hidden])'); pg.add_script_tag(content=BOT)
    pg.click('#opts'); pg.click('[data-load="1"]'); print('save/load equal:', before == pg.evaluate('[S.ch,S.step,S.day,JSON.stringify(S.inv)]'))
    run(pg, ['truth', 'Read it', 'secret', 'forgive'])
    print('reached final', pg.evaluate('[S.ch,S.step,S.day,S.mems.length,curStep().label]'))
    pg.evaluate('save(2)')
    # side quests, secrets, bonds, home through real menus
    pg.evaluate("""()=>{const pick=(...a)=>bot.flush(a);
     for(const [q,d] of Object.entries(QUESTS)){const p=npcPos(d.who);bot.go(p.map);talk(d.who);pick('Ask: '+d.name,'I will');
       for(const [i,n] of Object.entries(d.need)){
         if(i==='coin'||i==='page'){for(const c of SECRETS.filter(c=>c.item===i)){bot.go(c.map);const t=targets().find(t=>t.label==='Examine: '+c.label&&t.tx===c.at[0]);t.act();bot.flush()}}
         else if(i==='eel'){bot.go('lake');S.time=21*60;for(let k=0;k<200&&!count('eel');k++){startFishing();fishWin()}}
         else bot.need(i,n)}
       S.time=12*60;const at=npcPos(d.who);bot.go(at.map);talk(d.who);pick('Hand over')
       if(S.quests[q]!=='done')throw Error('quest not done '+q)}
     bot.make('lantern');for(const c of SECRETS.filter(c=>!c.item)){bot.go(c.map);secret(c);bot.flush()}
     S.time=12*60;for(let d=0;d<12;d++){S.talked={};S.gifted={};for(const n of ['maren','bram','ilse','orrin','pip','corvin']){bot.go(npcPos(n).map);talk(n);bot.flush(['Chat'])}}
     for(const [to,n] of [[2,{plank:6,stone:6}],[3,{plank:8,ore:3,crystal:2}]]){for(const [i,k] of Object.entries(n)){if(i==='plank')while(count('plank')<k){bot.need('wood',3);craft(RECIPES[0])}else bot.need(i,k)}bot.go('village');homeMenu();bot.flush([to===2?'reading nook':'upper room'])}
    }""")
    print('quests', pg.evaluate('Object.values(S.quests)'), 'mems', pg.evaluate('S.mems.length'), 'home', pg.evaluate('S.home'))
    pg.evaluate('save(3)')
    print('options full run:', pg.evaluate('endingOptions().map(o=>o[1])'))
    for name in ['Journal', 'Bag', 'Map']:
        pg.evaluate('n=>({Journal:()=>openJournal("People"),Bag:()=>openBag("Craft"),Map:openMap})[n]()', name); pg.wait_for_timeout(300)
        pg.screenshot(path=str(OUT / f's_{name}.png')); pg.evaluate('closeModal()')
    for t in ['Story','Quests','People','Places','Lore','Memories','Decisions','Daily','Mysteries','Endings']: pg.evaluate('t=>openJournal(t)', t)
    for t in ['Bag','Craft','Wren','Bonds']: pg.evaluate('t=>openBag(t)', t)
    pg.evaluate('closeModal()')
    for m, t in [('village', 10), ('forest', 12), ('lake', 18), ('ruins', 14), ('meadow', 21), ('tower', 12)]:
        pg.evaluate('([m,t])=>{S.time=t*60;S.weather="clear";S.day=(m==="lake")?11:(m==="forest"?6:2);bot.go(m);$("#card").classList.remove("on");$("#toasts").innerHTML=""}', [m, t])
        if m == 'lake': pg.evaluate('S.x=13*16;S.y=15*16')
        if m in ('ruins','tower'): pg.evaluate('S.x=20*16;S.y=13*16')
        pg.wait_for_timeout(2900); pg.screenshot(path=str(OUT / f'm_{m}.png'))
    # every ending, chosen through the real final menu from prepared states
    cases = {'quiet':(2,'Ring','{}'),'hearth':(3,'Break','{}'),'price':(2,'Break','{}'),'hush':(2,'Break','{S.flags.blamed=1;S.rel={}}'),
             'keeper':(2,'Take the clapper','{}'),'wardens':(3,'share the watch','{}'),'dawn':(3,'blue ribbon','{}'),
             'everyone':(3,'call the valley','{}'),'cold':(2,'take all of it','{S.flags.blamed=1}'),'road':(2,'walk away','{}')}
    for want,(slot,label,mod) in cases.items():
        pg.evaluate('s=>start(load("wov_"+s))', slot); pg.evaluate('()=>'+mod if mod=='{}' else '()=>'+mod); pg.wait_for_timeout(50)
        pg.evaluate('()=>{bot.go("tower");targets().find(t=>t.pri===3).act()}'); pg.evaluate('l=>bot.flush([l])', label)
        got = pg.evaluate('document.querySelector("#panel h1")?.textContent')
        exp = pg.evaluate('k=>ENDINGS[k][0]', want); print('ending', want, 'OK' if got == exp else f'FAIL got {got}')
    print('collection', pg.evaluate('Object.keys(load("wov_endings")).length'))
    # phone: joystick and action button
    ph = b.new_context(viewport={'width': 390, 'height': 780}, has_touch=True, is_mobile=True).new_page()
    ph.on('pageerror', lambda e: errors.append(str(e)))
    ph.goto(URL); ph.wait_for_selector('#title:not([hidden])'); ph.add_script_tag(content=BOT)
    ph.tap('#new'); ph.wait_for_timeout(500); ph.evaluate('bot.flush()')
    box = ph.locator('#pad').bounding_box(); a = ph.evaluate('[S.x,S.y]')
    ph.mouse.move(box['x']+64, box['y']+64); ph.mouse.down(); ph.mouse.move(box['x']+64, box['y']+125); ph.wait_for_timeout(700); ph.mouse.up()
    print('joystick moved', a, '->', ph.evaluate('[S.x,S.y]'))
    ph.evaluate('S.x=9*16+8;S.y=10*16+8;S.ch=1;S.step=0;updateHud()'); ph.wait_for_timeout(300); ph.tap('#act'); ph.wait_for_timeout(600)
    print('action button opened:', ph.evaluate('!!dlg'))
    ph.screenshot(path=str(OUT / 's_phone.png'))
    b.close()
print('errors:', errors[:10])
