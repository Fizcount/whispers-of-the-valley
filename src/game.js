'use strict';
/* ---------- state ---------- */
const newState=()=>({v:1,day:1,time:18*60,map:'village',x:20*16+8,y:5*16,dir:0,inv:{axe:1},ch:0,step:0,flags:{},rel:{},quests:{},mems:[],decisions:[],daily:[],today:[],diary:[],
 lore:[],visited:{village:1},taken:{},skills:{foraging:0,fishing:0,woodcraft:0,mining:0,crafting:0},home:0,hp:5,weather:'clear',talked:{},gifted:{},found:{},catches:0,projects:{},puz:{}});
const count=i=>S.inv[i]||0;
function gain(i,n=1,quiet){S.inv[i]=count(i)+n;if(S.inv[i]<=0)delete S.inv[i];if(!quiet&&n>0)toast('+'+n+' '+ITEMS[i],i);checkStep()}
const has=need=>Object.entries(need).every(([i,n])=>count(i)>=n);
const spend=need=>Object.entries(need).forEach(([i,n])=>{S.inv[i]-=n;if(S.inv[i]<=0)delete S.inv[i]});
const lvl=k=>1+Math.floor(Math.sqrt(S.skills[k]/4));
function train(k,n=1){const a=lvl(k);S.skills[k]+=n;if(lvl(k)>a){toast(k[0].toUpperCase()+k.slice(1)+' is now level '+lvl(k));SFX.chime()}}
const rel=id=>S.rel[id]||0;
function bond(id,n){S.rel[id]=clamp(rel(id)+n,0,10)}
const note=t=>{if(!S.today.includes(t))S.today.push(t)};
function remember(i){if(S.mems.includes(i))return;S.mems.push(i);note('A memory surfaced: '+MEMORIES[i]);toast('Memory recovered ('+S.mems.length+'/12)');setTimeout(()=>SFX.chime(),300);moodFor('discovery',7)}
function moodFor(m,sec){moodLock={m,until:timeNow+sec}}

/* ---------- story ---------- */
const curStep=()=>CHAPTERS[S.ch]&&CHAPTERS[S.ch].steps[S.step];
function advance(){
 const c=CHAPTERS[S.ch];S.step++;SFX.ok();
 if(S.step>=c.steps.length){S.diary.push({ch:S.ch,day:S.day,text:c.done});note('Something ended today: "'+c.t+'."');S.ch++;S.step=0;
  if(CHAPTERS[S.ch]){chapterCard(S.ch);moodFor(S.ch>=8?'revelation':'discovery',10)}save('auto')}
 updateHud();checkStep()}
function checkStep(){const s=curStep();if(!s||!S)return;
 if(s.t==='go'&&S.map===s.map)return advance();
 if(s.t==='have'&&count(s.item)>=s.n){if(!s.keep){S.inv[s.item]-=s.n;if(!S.inv[s.item])delete S.inv[s.item]}return advance()}
 if((s.t==='craft'||s.t==='catch')&&count(s.item))return advance();
 if(s.t==='puzzle'&&S.flags['p_'+s.id])return advance();
 updateHud()}
function runStep(s,done){
 if(s.use&&!has(s.use)){say(['|You still need: '+Object.keys(s.use).map(i=>ITEMS[i]).join(', ')+'.']);return}
 const finish=()=>{if(s.use)spend(s.use);if(s.give)for(const [i,n] of Object.entries(s.give))gain(i,n);if(s.mem!==undefined)remember(s.mem);
  if(s.home){S.home=Math.max(S.home,s.home);note('I mended my own hearth.')}if(done)done();advance()};
 if(s.mem!==undefined||s.label&&/Tablet|Log/.test(s.label))moodFor('emotional',25);
 if(s.label&&/Tablet|Log/.test(s.label)&&!S.lore.includes(s.d.join(' ')))S.lore.push(s.d.join(' '));
 say(s.d,s.choice&&{q:s.choice.q,a:s.choice.a.map(([label,e])=>[label,()=>{S.flags[e.flag]=1;for(const [k,v] of Object.entries(e.rel||{}))bond(k,v);S.decisions.push({day:S.day,text:e.dec});note(e.dec);say(e.say,null,finish)}])},s.choice?null:finish)}

/* ---------- NPCs ---------- */
function npcPos(id){const n=NPCS[id],h=S.time/60,p=h>=17&&h<21?n.eve:h>=21||h<6?n.night:n.day;return{map:p[0],x:p[1],y:p[2]}}
function npcHere(id){
 if(id==='lyra'&&(S.ch<10||S.ch===10&&S.step<3))return false;
 if(id==='pip'&&S.ch===2&&S.step>0&&S.step<3)return false;
 return npcPos(id).map===S.map}
function npcDraw(id){const p=npcPos(id),t=(timeNow+id.length*2.3)%14,walkable=map.solid[p.y*map.w+p.x-1]===0;let off=0,dir=0,moving=false;
 if(walkable&&id!=='lyra'&&id!=='corvin'){if(t>2&&t<3){off=-(t-2)*16;dir=2;moving=true}else if(t>=3&&t<8){off=-16;dir=t<5?0:3}else if(t>=8&&t<9){off=-16+(t-8)*16;dir=3;moving=true}}
 const x=p.x*TS+8+off,y=p.y*TS+12,near=Math.hypot(S.x-x,S.y-y)<28;if(near&&!moving)dir=Math.abs(S.x-x)>Math.abs(S.y-y)?(S.x<x?2:3):(S.y<y?1:0);
 return{x,y,dir,moving}}
function talk(id){
 const n=NPCS[id],s=curStep();SFX.blip();
 if(!S.talked[id]){S.talked[id]=1;bond(id,1);note('I spent a little while with '+n.name+'.')}
 if(s&&s.t==='talk'&&s.who===id)return runStep(s);
 const name=n.name,opts=[];
 opts.push(['Chat',()=>{const pool=CHAT[id];let line=pool[(S.day+S.ch)%pool.length];
  if(S.weather==='rain'&&id==='orrin')line='Listen to that on the water.';
  if(rel(id)>=6&&S.ch>=8&&id==='maren')line=S.flags.forgave?'I laid two bowls tonight. On purpose.':'You may sit, if you like. That is all I ask.';
  else if(rel(id)>=6&&id!=='lyra')line+=' ...I am glad you came here, Wren.';
  say([name+'|'+line])}]);
 opts.push(['Give a gift',()=>giftMenu(id)]);
 for(const [qid,q] of Object.entries(QUESTS))if(q.who===id&&S.ch>=q.from){
  if(!S.quests[qid])opts.push(['Ask: '+q.name,()=>say([q.offer],{q:'Help?',a:[['I will.',()=>{S.quests[qid]='active';note('I promised to help '+name+': '+q.name+'.');toast('Side quest: '+q.name)}],['Not now.',()=>{}]]})]);
  else if(S.quests[qid]==='active')opts.push([(has(q.need)?'Hand over: ':'About: ')+q.name,()=>{if(!has(q.need))return say([q.offer,'|Still needed: '+Object.entries(q.need).map(([i,k])=>ITEMS[i]+' '+count(i)+'/'+k).join(', ')]);
    spend(q.need);S.quests[qid]='done';bond(id,q.rel);for(const [i,k] of Object.entries(q.reward))gain(i,k);if(q.perk)S.flags[q.perk]=1;note('I finished "'+q.name+'" for '+name+'.');say([q.done]);SFX.chime();updateHud()}])}
 opts.push(['Goodbye',()=>{}]);
 say([name+'|'+(rel(id)>=5?'There you are.':'Yes?')],{q:'',a:opts})}
function giftMenu(id){
 if(S.gifted[id])return say([NPCS[id].name+'|One present a day is plenty.']);
 const list=Object.keys(S.inv).filter(i=>!['axe','pick','rod','lantern','keyglass','lakekey','sunglass','ribbon','coin','page','kit'].includes(i));
 if(!list.length)return say(['|You have nothing to give just now. Gather something first.']);
 say(['|What will you give?'],{q:'',a:[...list.map(i=>[ITEMS[i]+' ('+count(i)+')',()=>{const like=NPCS[id].likes,good=i===like||like==='fish'&&['perch','trout','eel'].includes(i);
  spend({[i]:1});S.gifted[id]=1;bond(id,good?2:1);note('I gave '+NPCS[id].name+' some '+ITEMS[i].toLowerCase()+'.');say([NPCS[id].name+'|'+(good?'Oh. How did you know?':'That is kind of you.')])}]),['Never mind',()=>{}]]})}

/* ---------- world actions ---------- */
function targets(){
 const out=[],add=(x,y,label,act,pri)=>out.push({x:x*TS+8,y:y*TS+8,label,act,pri,tx:x,ty:y});
 const s=curStep();if(s&&s.t==='spot'&&s.map===S.map)add(s.at[0],s.at[1],s.final?'Touch the Heart':'Examine: '+s.label,()=>s.final?theChoice():runStep(s),3);
 for(const id in NPCS)if(npcHere(id)){const p=npcDraw(id);out.push({x:p.x,y:p.y-4,label:'Talk to '+NPCS[id].name,act:()=>talk(id),pri:2,tx:p.x/TS|0,ty:p.y/TS|0})}
 if(S.map==='village'){add(9,10,'Your house',homeMenu,1);add(17,17,'Village well',()=>{S.hp=5;updateHud();say(['|Cold, clear water. You feel restored.'])},0)}
 for(const n of map.nodes)if(!S.taken[n.key]&&(n.kind!=='moth'||S.time>=20*60))add(n.x,n.y,{wood:'Chop wood',stone:'Take stone',ore:'Gather ore',crystal:'Mine crystal',herb:'Pick herbs',flower:'Pick moonflower',berry:'Pick berries',sunpetal:'Gather sunpetal',moth:'Catch moth'}[n.kind],()=>gather(n),0);
 for(const c of SECRETS)if(c.map===S.map&&!S.found[c.id]&&(!c.quest||S.quests[c.quest]==='active')&&(c.item!=='coin'||S.quests.frogs==='active'))add(c.at[0],c.at[1],'Examine: '+c.label,()=>secret(c),1);
 for(const [pid,p] of Object.entries(PUZZLES))if(p.map===S.map)p.at.forEach(([x,y],i)=>add(x,y,p.names[i],()=>puzzle(pid,i),1));
 if(count('rod')){const tx=S.x/TS|0,ty=S.y/TS|0;for(const [a,b] of [[0,1],[0,-1],[-1,0],[1,0]])if(map.water[(ty+b)*map.w+tx+a]){out.push({x:S.x,y:S.y,label:'Cast your line',act:startFishing,pri:-1,tx,ty});break}}
 for(const h of hollows)out.push({x:h.x,y:h.y,label:'Swing at the Hollow',act:()=>strike(h),pri:4,tx:h.x/TS|0,ty:h.y/TS|0});
 return out}
function nearest(){let best=null,score=1e9;for(const t of targets()){const d=Math.hypot(t.x-S.x,t.y-S.y);if(d<27){const v=d-t.pri*9;if(v<score){score=v;best=t}}}return best}
function interact(){if(fishing)return fishPress();const t=nearest();if(t){path=[];S.act=.35;t.act()}}
function gather(n){
 if(n.kind==='crystal'&&!count('pick'))return say(['|The crystal will not come free by hand. You need a pickaxe.']);
 S.taken[n.key]=1;let q=1,k=n.kind;
 if(k==='wood'){SFX.chop();q=2+(S.flags['axe+']?1:0)+(lvl('woodcraft')>2?1:0);train('woodcraft')}
 else if(k==='stone'||k==='ore'||k==='crystal'){SFX.mine();q=1+(count('pick')&&k!=='crystal'?1:0)+(lvl('mining')>2?1:0);if(k==='ore'&&!count('pick'))q=1;train('mining')}
 else{SFX.pick();q=1+(Math.random()<lvl('foraging')*.15?1:0);train('foraging')}
 burstFx(n.x*TS+8,n.y*TS+8,k);note('I gathered '+ITEMS[k].toLowerCase()+' in '+MAPS[S.map].name+'.');gain(k,q)}
function secret(c){
 if(c.need&&!count(c.need))return say(['|'+(c.need==='lantern'?'It is pitch dark inside. A lantern would help.':'Something is buried under packed stone. A pickaxe would clear it.')]);
 S.found[c.id]=1;SFX.pick();
 if(c.item){gain(c.item,1);return}
 S.lore.push(c.text.slice(1));if(c.flag)S.flags[c.flag]=1;note('I found something: '+c.label.toLowerCase()+'.');say([c.text],null,()=>{if(c.mem!==undefined)remember(c.mem)})}
function puzzle(pid,i){
 const p=PUZZLES[pid];SFX.note(i);
 if(S.flags['p_'+pid])return toast('It hums contentedly.');
 const s=curStep();if(!(s&&s.id===pid))return say(['|'+p.names[i]+'. It answers with a single note, then waits. Not yet.']);
 const seq=S.puz[pid]||(S.puz[pid]=[]);
 if(p.order[seq.length]!==i){seq.length=0;toast('The notes fall apart. Hint: '+p.hint);return}
 seq.push(i);toast(p.names[i]+' ('+seq.length+'/'+p.order.length+')');
 if(seq.length===p.order.length){S.flags['p_'+pid]=1;SFX.swell();moodFor('discovery',12);note('I solved the '+pid+'.');say([p.reward],null,checkStep)}}

/* ---------- home, craft, sleep ---------- */
function homeMenu(){
 const a=[['Sleep until morning',()=>sleep()],['Write in your journal',()=>openJournal('Daily')]];
 if(S.home===1)a.push(['Add a reading nook (6 plank, 6 stone)',()=>improve({plank:6,stone:6},2,'The house has a corner that is warm and mine.')]);
 if(S.home===2)a.push(['Build the upper room (8 plank, 3 ore, 2 crystal)',()=>improve({plank:8,ore:3,crystal:2},3,'Upstairs there is room for two.')]);
 if(!S.projects.lamps&&S.ch>=3)a.push(['Village project: lane lamps (4 plank, 2 ore)',()=>{const n={plank:4,ore:2};if(!has(n))return say(['|You need 4 planks and 2 iron ore.']);spend(n);S.projects.lamps=1;['maren','bram','ilse','pip'].forEach(k=>bond(k,1));note('The lanes of Hearthwood have lamps now.');SFX.chime();say(['|By evening there are lamps along the lanes. People come out just to look.'])}]);
 a.push(['Step back outside',()=>{}]);
 say([S.home?'|Your house. The hearth is lit.':'|Your house. The roof leaks and the hearth is cold.'],{q:'',a})}
function improve(n,to,text){if(!has(n))return say(['|You do not have the materials yet.']);spend(n);S.home=to;SFX.craft();note('I improved my house.');say(['|'+text]);updateHud()}
function craft(r){if(!has(r.need)||S.ch<r.at)return;spend(r.need);SFX.craft();train('crafting');const extra=r.out==='plank'&&lvl('crafting')>2?1:0;note('I made '+ITEMS[r.out].toLowerCase()+' with my own hands.');gain(r.out,1+extra)}
function composeDay(){
 const w={clear:'The light was clear.',rain:'It rained and the roofs talked all day.',fog:'Fog sat in the lanes until noon.',wind:'The wind would not leave my hair alone.',snow:'Snow, and every footstep squeaked.'}[S.weather];
 const mood=S.ch<3?'I still do not know why this place feels like a held breath.':S.ch<8?'Pieces are coming back. I am not sure I chose to lose them for no reason.':'I know who I am now. That was the easy part.';
 return w+' '+(S.today.length?S.today.slice(0,7).join(' '):'I walked and did very little, and that was allowed.')+' '+mood}
function sleep(forced){
 fade(()=>{S.daily.push({day:S.day,text:composeDay()});if(S.daily.length>60)S.daily.shift();
  S.day++;S.time=6*60+30;S.today=[];S.taken={};S.talked={};S.gifted={};S.hp=5;hollows=[];
  const r=rng(S.day*977)();S.weather=seasonNow()===3?(r<.55?'snow':'clear'):r<.55?'clear':r<.75?'rain':r<.87?'fog':'wind';
  travel('village',9,11);if(S.home>=3&&S.day%2)gain('stew',1);
  if(forced)toast('You dozed off and woke in your own bed.');toast('Day '+S.day+' · '+SEASONS[seasonNow()]);
  const s=curStep();if(s&&s.t==='sleep')advance();save('auto')})}

/* ---------- travel ---------- */
let hollows=[],parts=[];
function travel(id,tx,ty){
 S.map=id;map=buildMap(id);S.x=tx*TS+8;S.y=ty*TS+8;path=[];pathGoal=null;groundKey='';
 if(!S.visited[id]){S.visited[id]=1;note('I saw '+MAPS[id].name+' for the first time.')}
 hollows=[];if(!settings.peaceful&&S.ch>=5&&(id==='tower'||id==='ruins'&&(S.time>=20*60||S.time<6*60))){const r=rng(S.day+id.length);
  for(let i=0;i<60&&hollows.length<3;i++){const x=4+r()*(map.w-8)|0,y=4+r()*(map.h-8)|0;if(!map.solid[y*map.w+x]&&Math.hypot(x-tx,y-ty)>12)hollows.push({x:x*TS+8,y:y*TS+8,hp:2,dir:0,hurt:0})}}
 updateHud();banner(MAPS[id].name);checkStep()}
function tryExit(){
 for(const [side,[to,tx,ty]] of Object.entries(map.d.exits)){
  const hit=side==='n'?S.y<10:side==='s'?S.y>map.h*TS-6:side==='w'?S.x<8:S.x>map.w*TS-8;if(!hit)continue;
  if(EXIT_LOCK[to]&&S.ch<EXIT_LOCK[to]){S.y+=side==='n'?8:side==='s'?-8:0;S.x+=side==='w'?8:side==='e'?-8:0;path=[];
   say(['|'+(to==='ruins'?'Brambles knit the path shut. You are not ready to go there.':'The road to the Tower turns you gently around. Not yet.')]);return}
  fade(()=>travel(to,tx,ty));return}}
function strike(h){SFX.chop();h.hp--;h.hurt=.4;const dx=h.x-S.x,dy=h.y-S.y,l=Math.hypot(dx,dy)||1,nx=h.x+dx/l*14,ny=h.y+dy/l*14;if(free(nx,ny)){h.x=nx;h.y=ny}
 if(h.hp<=0){hollows=hollows.filter(e=>e!==h);burstFx(h.x,h.y,'moth');toast('The Hollow loosens into quiet.');if(Math.random()<.5)gain('crystal',1)}}
const free=(x,y)=>{for(const [a,b] of [[-4,0],[4,0],[-4,5],[4,5]]){const i=(x+a)/TS|0,j=(y+b)/TS|0;if(i<0||j<0||i>=map.w||j>=map.h)continue;if(map.solid[j*map.w+i])return false}return true};

/* ---------- fishing ---------- */
let fishing=null;
function startFishing(){fishing={state:'wait',t:2+Math.random()*3,pos:.3,vel:0,zone:.5,prog:.35};SFX.splash();$('#fish').hidden=false;$('#fishmsg').textContent='Waiting... (press to reel in early)'}
function endFishing(msg){fishing=null;holding=false;$('#fish').hidden=true;if(msg)toast(msg)}
function fishPress(){if(!fishing)return;if(fishing.state==='wait')endFishing('You pull up the line.');else if(fishing.state==='bite'){fishing.state='reel';fishing.t=0;$('#fishmsg').textContent='Hold to raise the float into the light band'}}
function fishWin(){const s=curStep();S.catches++;train('fishing');SFX.chime();
 if(s&&s.t==='catch'){S.flags.casts=(S.flags.casts||0)+1;if(S.flags.casts>=3){endFishing('Something heavy and iron!');gain('lakekey',1);return}}
 const night=S.time>=20*60,r=Math.random(),eel=(night||S.weather==='rain')&&r<(S.flags['fish+']?.45:.3),f=eel?'eel':r<.65?'perch':'trout';endFishing();note('I caught a '+ITEMS[f].toLowerCase()+'.');gain(f,1)}
function fishUpdate(dt){const f=fishing;if(!f)return;
 if(f.state==='wait'){f.t-=dt;if(f.t<=0){f.state='bite';f.t=1.3+(rel('orrin')>=5?.6:0);SFX.bite();$('#fishmsg').textContent='A bite! Press now!'}}
 else if(f.state==='bite'){f.t-=dt;if(f.t<=0)endFishing('It slipped away. No matter.')}
 else{f.t+=dt;f.vel+=(holding?1.6:-1.3)*dt;f.vel*=.94;f.pos=clamp(f.pos+f.vel*dt*2.2,0,1);if(f.pos===0||f.pos===1)f.vel=0;
  f.zone=.5+.3*Math.sin(f.t*1.3)+.08*Math.sin(f.t*3.1);const hw=.13+lvl('fishing')*.015,inz=Math.abs(f.pos-f.zone)<hw;f.prog+=(inz?.3:-.12)*dt;
  $('#zone').style.cssText=`bottom:${(f.zone-hw)*100}%;height:${hw*200}%`;$('#float').style.bottom=f.pos*94+'%';$('#prog').style.height=clamp(f.prog,0,1)*100+'%';
  if(f.prog>=1)fishWin();else if(f.prog<=0)endFishing('The line goes slack. Try again.')}}

/* ---------- endings ---------- */
const bonds=n=>['maren','bram','ilse','orrin','pip','corvin'].filter(k=>rel(k)>=n).length;
function endingOptions(){
 const a=[['Ring the Bell, gently, and let the valley stay calm','quiet'],
  ['Break the clapper and let everything return',S.flags.blamed&&bonds(5)<2?'hush':!S.flags.blamed&&bonds(5)>=3&&S.home>=2?'hearth':'price'],
  ['Take the clapper from Lyra\'s hands','keeper']];
 if(S.flags.trust_corvin&&rel('corvin')>=6)a.push(['Ask the warden to share the watch','wardens']);
 if(count('ribbon')&&S.mems.length>=9)a.push(['Tie the blue ribbon on and give the Bell your memories','dawn']);
 if(S.mems.length>=12&&S.flags.song&&Object.keys(QUESTS).every(q=>S.quests[q]==='done')&&bonds(6)>=4)a.push(['Open the doors and call the valley up to sing','everyone']);
 if(S.flags.blamed||S.flags.told_on_corvin||S.flags.hid_letter)a.push(['Tell the Bell to take all of it','cold']);
 a.push(['Leave the key on the stair and walk away','road']);return a}
function theChoice(){save('eve');moodFor('revelation',600);
 say(['|The Heart of the Bell is warm. Lyra\'s hands are wrapped around the clapper.','Lyra|Whatever you choose, choose it awake.'],{q:'What do you do?',a:[...endingOptions().map(([l,id])=>[l,()=>finale(id)]),['Not yet. Climb back down.',()=>{moodLock=null}]]})}
function finale(id){const [title,kind,text]=ENDINGS[id],seen=load('wov_endings')||{};seen[id]=1;store('wov_endings',seen);SFX.swell();moodFor('emotional',600);running=false;
 modal(`<div class="ending"><small>${kind} ending</small><h1>${title}</h1><p>${text}</p><p class="dim">Days in the valley: ${S.day} · Memories: ${S.mems.length}/12 · Endings found: ${Object.keys(seen).length}/10</p>
 <button data-a="eve">Return to the eve of the choice</button><button data-a="title">Title screen</button></div>`,true);
 $('#panel').onclick=e=>{const a=e.target.dataset.a;if(a==='eve'){closeModal(true);start(load('wov_eve'))}else if(a==='title'){closeModal(true);toTitle()}}}

/* ---------- saves ---------- */
function save(slot){if(!S)return false;const ok=store('wov_'+slot,S);if(!ok)toast('This browser is blocking saves.');return ok}
function start(data){
 if(!data){toast('That save is empty.');return}
 S=Object.assign(newState(),data);moodLock=null;running=true;fishing=null;$('#fish').hidden=true;$('#title').hidden=true;$('#hud').hidden=false;closeModal(true);dlg=null;$('#dlg').hidden=true;
 travel(S.map,S.x/TS|0,S.y/TS|0)}
function newGame(){start(newState());save('auto');chapterCard(0);
 say(['|Dusk. A valley you do not remember walking into.','Wren|There was a bell. I am sure there was a bell.','|Move with WASD, arrows, tapping the ground or the stick. Press E or the round button to act.'])}
