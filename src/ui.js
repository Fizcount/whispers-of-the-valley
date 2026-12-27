'use strict';
/* ---------- dialogue ---------- */
let dlg=null,modalOpen=false,holding=false,fading=false;
const busy=()=>!!dlg||modalOpen||fading||!running;
function say(lines,choice,done){dlg={lines:lines.slice(),choice,done,i:0,shown:0};path=[];holding=false;$('#dlg').hidden=false;showLine()}
function showLine(){const raw=dlg.lines[dlg.i],cut=raw.indexOf('|'),who=raw.slice(0,cut);dlg.text=raw.slice(cut+1);dlg.shown=settings.textfast?999:0;
 const id=who==='Wren'?'player':who.toLowerCase();$('#face').hidden=!who;if(who)$('#face').src=faces[id]||faces.player;
 $('#who').textContent=who;$('#line').className=who?'':'narr';$('#line').textContent=dlg.text.slice(0,dlg.shown);$('#choices').innerHTML='';$('#more').hidden=false}
function typeUpdate(dt){if(!dlg)return;if(dlg.shown<dlg.text.length){dlg.shown+=dt*55;$('#line').textContent=dlg.text.slice(0,dlg.shown|0)}
 else if(dlg.i===dlg.lines.length-1&&dlg.choice&&!$('#choices').children.length){const d=dlg;$('#more').hidden=true;
  if(d.choice.q){const q=document.createElement('div');q.className='q';q.textContent=d.choice.q;$('#choices').append(q)}
  for(const [label,fn] of d.choice.a){const b=document.createElement('button');b.textContent=label;b.onclick=e=>{e.stopPropagation();SFX.blip();dlg=null;$('#dlg').hidden=true;fn()};$('#choices').append(b)}}}
function nextLine(){if(!dlg)return;if(dlg.shown<dlg.text.length){dlg.shown=999;$('#line').textContent=dlg.text;return}
 if(dlg.i<dlg.lines.length-1){dlg.i++;SFX.blip();showLine()}else if(!dlg.choice){const d=dlg;dlg=null;$('#dlg').hidden=true;if(d.done)d.done()}}

/* ---------- toasts, cards, fades ---------- */
let icons={},faces={};
function toast(t,item){const d=document.createElement('div');if(item&&icons[item]){const i=new Image();i.src=icons[item];d.append(i)}d.append(t);$('#toasts').append(d);setTimeout(()=>d.remove(),3400);while($('#toasts').children.length>4)$('#toasts').firstChild.remove()}
function banner(t){const b=$('#banner');b.textContent=t;b.classList.remove('on');void b.offsetWidth;b.classList.add('on')}
function chapterCard(i){const c=CHAPTERS[i],d=$('#card');d.innerHTML=`<small>Chapter ${i+1}</small><h2>${c.t}</h2><p>${c.intro}</p>`;d.classList.remove('on');void d.offsetWidth;d.classList.add('on')}
function fade(mid){if(fading)return;fading=true;const f=$('#fade');f.style.opacity=1;setTimeout(()=>{mid();f.style.opacity=0;fading=false},380)}
function modal(html,locked){modalOpen=true;const m=$('#modal');m.hidden=false;m.dataset.locked=locked?1:'';$('#panel').innerHTML=html;$('#panel').onclick=null;$('#panel').scrollTop=0;path=[];holding=false}
function closeModal(force){if($('#modal').dataset.locked&&!force)return;modalOpen=false;$('#modal').hidden=true;$('#modal').dataset.locked=''}

function updateHud(){if(!S||!map)return;const h=S.time/60|0,m=(S.time%60/10|0)*10;
 $('#clock').textContent=`Day ${S.day} · ${SEASONS[seasonNow()]} · ${String(h%24).padStart(2,'0')}:${String(m).padStart(2,'0')} · ${S.weather}`;
 const s=curStep();let o=s?s.o:'';if(s&&s.t==='talk'){const p=npcPos(s.who);if(p.map!==S.map)o+=' — now at '+MAPS[p.map].name}
 else if(s&&s.map&&s.map!==S.map&&s.t!=='go')o+=' — '+MAPS[s.map].name;
 if(s&&s.t==='have')o+=` (${Math.min(count(s.item),s.n)}/${s.n})`;$('#obj').textContent=o;
 const hearts=$('#hearts');hearts.hidden=S.hp>=5&&!hollows.length;hearts.innerHTML='';for(let i=0;i<5;i++){const e=document.createElement('i');e.style.backgroundImage=`url(${ASSETS.img.heart})`;e.style.backgroundPosition=i<S.hp?'-128px 0':'0 0';hearts.append(e)}}

/* ---------- panels ---------- */
const tabs=(list,cur,group)=>`<nav>${list.map(t=>`<button class="${t===cur?'on':''}" data-tab="${t}" data-g="${group}">${t}</button>`).join('')}<button class="x" data-close>Close</button></nav>`;
function bindTabs(fn){$('#panel').onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.close!==undefined)return closeModal();if(b.dataset.tab)return({bag:openBag,journal:openJournal}[b.dataset.g])(b.dataset.tab);if(fn)fn(b)}}
const img=(src,cls='ic')=>`<img class="${cls}" src="${src}" alt="">`;
function openBag(tab='Bag'){if(!S)return;let h=tabs(['Bag','Craft','Wren','Bonds'],tab,'bag');
 if(tab==='Bag'){h+='<div class="grid">'+Object.entries(S.inv).map(([i,n])=>`<div class="slot">${icons[i]?img(icons[i]):''}<b>${ITEMS[i]}</b><span>×${n}</span>${i==='stew'?'<button data-eat>Eat</button>':''}</div>`).join('')+'</div>'}
 if(tab==='Craft'){h+=RECIPES.map((r,k)=>S.ch<r.at?'':`<div class="row">${icons[r.out]?img(icons[r.out]):''}<div><b>${ITEMS[r.out]}</b><br><small>${r.desc}<br>${Object.entries(r.need).map(([i,n])=>`<span class="${count(i)>=n?'ok':'no'}">${ITEMS[i]} ${count(i)}/${n}</span>`).join(' · ')}</small></div><button data-make="${k}" ${has(r.need)?'':'disabled'}>Make</button></div>`).join('')||'<p>No recipes yet. Someone will teach you.</p>';
  if(S.ch<9)h+='<p class="dim">More recipes come with the story.</p>'}
 if(tab==='Wren'){h+=img(faces.player,'face')+`<p>Home: ${['Leaking roof','Mended hearth','Reading nook','Upper room'][S.home]} · Days: ${S.day} · Fish caught: ${S.catches}</p>`+Object.keys(S.skills).map(k=>`<div class="bar"><span>${k} ${lvl(k)}</span><i style="width:${Math.min(100,(S.skills[k]-4*(lvl(k)-1)**2)/(4*(2*lvl(k)-1))*100)}%"></i></div>`).join('')+'<p class="dim">Foraging: more finds. Woodcraft and mining: bigger yields from level 3. Fishing: wider catch band. Crafting: spare planks from level 3.</p>'}
 if(tab==='Bonds')h+=people();
 modal(h);bindTabs(b=>{if(b.dataset.make){craft(RECIPES[b.dataset.make]);openBag('Craft')}if(b.dataset.eat!==undefined&&count('stew')){spend({stew:1});S.hp=5;SFX.ok();updateHud();openBag('Bag')}})}
const HISTORY={maren:['Was the last to see the Tower open.','Lost two daughters on one night and was allowed to remember neither.'],bram:['Forged the clapper of the Bell, and cannot recall doing it.','Kept an apprentice\'s tools oiled for ten years without knowing why.'],
 ilse:['Began her ledger the morning after the fever ended.','Once had a husband. The ledger says he sang.'],orrin:['Married to Sela, who went north with the first families to leave.','Threw nothing in the lake himself. He only watched a girl do it.'],
 pip:['Born the winter after the Bell rang, so nothing was ever taken.','Which is why Pip can still hear the stones.'],corvin:['Refused the Bell three hundred years ago.','Has recited the names every dawn since.'],lyra:['Climbed the stair without asking permission.','Has been awake for ten years.']};
function people(){return Object.entries(NPCS).filter(([id])=>S.flags['met_'+id]||rel(id)>0).map(([id,n])=>`<div class="row">${img(faces[id],'face')}<div><b>${n.name}</b> <small>${n.role}</small><br><div class="pips">${'♥'.repeat(Math.round(rel(id)))}<span>${'♡'.repeat(10-Math.round(rel(id)))}</span></div><small>${n.bio}${rel(id)>=3?' '+HISTORY[id][0]:''}${rel(id)>=6?' '+HISTORY[id][1]:''}<br><em>Enjoys: ${n.likes}</em></small></div></div>`).join('')||'<p>You have not met anyone yet.</p>'}
const MYSTERIES=[['Who scraped the second name off my doorframe?',0,8,'My mother, because I asked her to.'],['Why do the stones call me Keeper?',2,6,'I was the one who rang.'],['What did Orrin see go into the lake?',4,5,'Me, throwing away the key.'],['What is the warden sworn not to say?',5,7,'My own name.'],['Where is Lyra?',6,11,'On the stair, holding.'],['Is there a third way, besides ringing and breaking?',9,99,'']];
function thumb(id){const m=buildMap(id),c=canvas(m.w*3,m.h*3),g=c.getContext('2d');const win=seasonNow();g.fillStyle=id==='tower'?'#3c3644':['#74a334','#adbc3a','#ffab5e','#eee8ee'][win];g.fillRect(0,0,c.width,c.height);
 for(let y=0;y<m.h;y++)for(let x=0;x<m.w;x++){const i=y*m.w+x;if(m.path[i]||m.water[i]){g.fillStyle=m.water[i]?'#8fc8d8':'#c98a62';g.fillRect(x*3,y*3,3,3)}}
 for(const o of m.objs)g.drawImage(SPR.village[win],o.o[0]*TS,o.o[1]*TS,o.o[2]*TS,o.o[3]*TS,o.x*3,o.y*3,o.o[2]*3,o.o[3]*3);return c.toDataURL()}
function openJournal(tab='Story'){if(!S)return;const names=['Story','Quests','People','Places','Lore','Memories','Decisions','Daily','Mysteries','Endings'];let h=tabs(names,tab,'journal')+'<div class="paper">';
 const none=t=>`<p class="dim">${t}</p>`;
 if(tab==='Story'){h+=S.diary.map(d=>`<h3>${d.ch+1}. ${CHAPTERS[d.ch].t}</h3><p>${d.text}</p>`).join('');const c=CHAPTERS[S.ch];if(c)h+=`<h3>${S.ch+1}. ${c.t}</h3><p>${c.intro}</p><p class="todo">Next: ${curStep().o}</p>`}
 if(tab==='Quests')h+=Object.entries(S.quests).map(([k,v])=>{const q=QUESTS[k];return`<div class="row">${img(faces[q.who],'face')}<div><b>${q.name}</b> ${v==='done'?'✓':''}<br><small>${v==='done'?'I kept my promise to '+NPCS[q.who].name+'.':'I told '+NPCS[q.who].name+' I would bring '+Object.entries(q.need).map(([i,n])=>ITEMS[i].toLowerCase()+' ('+count(i)+'/'+n+')').join(', ')+'.'}</small></div></div>`}).join('')||none('No promises yet. People ask once they trust me a little.');
 if(tab==='People')h+=people();
 if(tab==='Places')h+=Object.keys(S.visited).map(k=>`<div class="row">${img(thumb(k),'thumb')}<b>${MAPS[k].name}</b></div>`).join('');
 if(tab==='Lore')h+=S.lore.map(t=>`<p>${t.replace(/\|/g,'')}</p>`).join('')||none('Nothing copied down yet.');
 if(tab==='Memories')h+=MEMORIES.map((t,i)=>S.mems.includes(i)?`<p>❖ ${t}</p>`:'<p class="dim">❖ ……</p>').join('');
 if(tab==='Decisions')h+=S.decisions.map(d=>`<p><b>Day ${d.day}.</b> ${d.text}</p>`).join('')||none('Nothing I cannot take back. So far.');
 if(tab==='Daily'){h+=`<h3>Today</h3><p>${composeDay()}</p>`+S.daily.slice().reverse().map(d=>`<h3>Day ${d.day}</h3><p>${d.text}</p>`).join('')}
 if(tab==='Mysteries')h+=MYSTERIES.filter(m=>S.ch>=m[1]).map(m=>S.ch>=m[2]?`<p class="dim"><s>${m[0]}</s><br>${m[3]}</p>`:`<p>${m[0]}</p>`).join('');
 if(tab==='Endings'){const seen=load('wov_endings')||{};h+=Object.entries(ENDINGS).map(([k,e])=>seen[k]?`<p><b>${e[0]}</b> <small>(${e[1]})</small><br>${e[2]}</p>`:`<p class="dim">Undiscovered ${e[1]} ending</p>`).join('')}
 modal(h+'</div>');bindTabs()}
function openMap(){if(!S)return;const at={ruins:[2,1],forest:[2,2],village:[2,3],lake:[3,3],meadow:[2,4],tower:[3,4]},s=curStep();
 const goal=s&&(s.map||s.who&&npcPos(s.who).map);
 modal('<nav><b>The Valley</b><button class="x" data-close>Close</button></nav><div class="world">'+Object.entries(at).map(([k,[x,y]])=>`<button style="grid-area:${y}/${x}" data-go="${k}" class="${S.map===k?'on':''}" ${S.visited[k]?'':'disabled'}>${S.visited[k]?img(thumb(k),'thumb'):''}<span>${S.visited[k]?MAPS[k].name:'Unexplored'}${k===goal?' ✦':''}</span></button>`).join('')+'</div><p class="dim">✦ marks your current objective. After Chapter 6 you can walk straight to places you know; it costs one hour.</p>');
 bindTabs(b=>{const k=b.dataset.go;if(k&&k!==S.map&&S.ch>=6){closeModal();const d=MAPS[k],spawn={village:[19,15],forest:[20,26],lake:[2,15],ruins:[20,26],meadow:[20,2],tower:[2,15]}[k];S.time+=60;fade(()=>travel(k,...spawn))}else if(k&&k!==S.map)toast('Walk there for now: follow the paths off the edge.')})}
function slotInfo(s){const d=load('wov_'+s);return d?`Day ${d.day} · Ch ${Math.min(d.ch+1,12)}`:'empty'}
function openMenu(){const inGame=running;
 const range=(k,l)=>`<label>${l}<input type="range" min="0" max="1" step="0.05" value="${settings[k]}" data-vol="${k}"></label>`,check=(k,l)=>`<label>${l}<input type="checkbox" data-set="${k}" ${settings[k]?'checked':''}></label>`;
 modal('<nav><b>Settings and saves</b><button class="x" data-close>Close</button></nav>'+range('music','Music')+range('amb','Ambience')+range('sfx','Sound effects')+check('peaceful','Peaceful mode (no Hollows)')+check('textfast','Instant text')+
  '<h3>Save slots</h3>'+['auto',1,2,3].map(s=>`<div class="row"><div><b>${s==='auto'?'Autosave':'Slot '+s}</b><br><small>${slotInfo(s)}</small></div>${inGame&&s!=='auto'?`<button data-save="${s}">Save</button>`:''}<button data-load="${s}" ${load('wov_'+s)?'':'disabled'}>Load</button></div>`).join('')+
  (inGame?'<button data-title>Save and return to title</button>':'')+'<h3>Credits</h3><p class="dim">Art and music: Ninja Adventure asset pack by Pixel-boy and AAA, CC0 (pixel-boy.itch.io). Recoloured in-game for the cast and seasons. Sound effects and ambience are synthesised live.</p>');
 bindTabs(b=>{if(b.dataset.save){if(save(b.dataset.save))toast('Saved to slot '+b.dataset.save);openMenu()}else if(b.dataset.load){closeModal();start(load('wov_'+b.dataset.load))}else if(b.dataset.title!==undefined){save('auto');closeModal();toTitle()}});
 $('#panel').oninput=e=>{const d=e.target.dataset;if(d.vol){setVol(d.vol,+e.target.value)}if(d.set){settings[d.set]=e.target.checked;store('wov_settings',settings);if(d.set==='peaceful'&&e.target.checked)hollows=[]}}}

/* ---------- render ---------- */
function resize(){VW=cv.width=innerWidth;VH=cv.height=innerHeight;scale=clamp(Math.round(Math.min(VW/300,VH/210)),2,5);cx.imageSmoothingEnabled=false}
const light=canvas(1,1),lg=light.getContext('2d');
function sprite(sheet,x,y,dir,frame,sc=1,alpha=1,row){const w=16*sc,h=16*sc;cx.globalAlpha=.35*alpha;cx.drawImage(IMG.shadow,x-6,y-4);cx.globalAlpha=alpha;
 cx.drawImage(sheet,dir*16,(row??frame)*16,16,16,Math.round(x-w/2),Math.round(y-h+1),w,h);cx.globalAlpha=1}
const tinted={};
function tint(key,img_,sx,sy,w,h,table){if(!tinted[key]){const c=canvas(w,h);c.getContext('2d').drawImage(img_,sx,sy,w,h,0,0,w,h);tinted[key]=recolor(c,table)}return tinted[key]}
function nodeSprite(kind){const v=seasonNow(),f=(timeNow*3|0)%4;
 if(kind==='wood')return[SPR.village[v],96,128,16,16];if(kind==='stone')return[SPR.village[v],112,112,16,16];
 if(kind==='ore')return[tint('ore',IMG.village,128,112,16,16,{0xeccf9c:0x8b93a8,0xd3b07a:0x5d6478,0xc0916a:0x4a5066,0xadbc3a:0xe8913f}),0,0,16,16];
 if(kind==='crystal')return[tint('cry',IMG.village,112,112,16,16,{0xeccf9c:0xc9a8ff,0xd3b07a:0x8f6ad8,0xc0916a:0x6a4aa8,0xadbc3a:0x7ee0e8,0xd1c964:0xc8fbff}),0,0,16,16];
 if(kind==='herb')return[IMG.grass,0,0,16,16];
 if(kind==='flower')return[IMG.anim,f*16,0,16,16];
 if(kind==='sunpetal')return[tint('sun'+f,IMG.anim,f*16,0,16,16,{0xffffff:0xffb347,0xf2eaf1:0xf08a2c}),0,0,16,16];
 if(kind==='berry')return[tint('berry',IMG.village,64,80,16,16,{0xadbc3a:0x5d8c3c,0xd1c964:0xd14b34,0x74a334:0x3f6d35}),0,0,16,16];
 return[IMG.petal,(f%6)*12,0,12,7]}
function burstFx(x,y,kind){const im={wood:IMG.wood,stone:IMG.rockfx,ore:IMG.rockfx,crystal:IMG.rockfx,moth:IMG.petal}[kind]||IMG.leaf,fw=im===IMG.wood?16:im===IMG.rockfx?16:12;
 for(let i=0;i<8;i++)parts.push({x,y,vx:(Math.random()-.5)*60,vy:-20-Math.random()*40,life:.7,im,sx:(Math.random()*(im.width/fw)|0)*fw,fw})}
function render(){
 if(!map)return;renderGround();cx.imageSmoothingEnabled=false;
 const W=VW/scale,H=VH/scale,mw=map.w*TS,mh=map.h*TS,camx=mw<W?(mw-W)/2:clamp(S.x-W/2,0,mw-W),camy=mh<H?(mh-H)/2:clamp(S.y-H/2,0,mh-H),season=seasonNow();
 cx.setTransform(1,0,0,1,0,0);cx.fillStyle='#141b1b';cx.fillRect(0,0,VW,VH);cx.setTransform(scale,0,0,scale,-Math.round(camx*scale),-Math.round(camy*scale));
 cx.drawImage(ground,0,0);
 if(season!==3){cx.fillStyle='rgba(255,255,255,.55)';for(const [wx,wy,W2,H2] of map.d.water)for(let j=wy+1;j<wy+H2-1;j++)for(let i=wx+1;i<wx+W2-1;i++){const k=(i*7+j*13)%9,ph=(timeNow*.5+k*.37+i*.11)%3;if(k<3&&ph<1)cx.fillRect(i*TS+k*3+ph*4,j*TS+4+k*3,3+Math.sin(ph*3.14)*4,1)}}
 const list=[],vis=(x,y)=>x>camx-90&&x<camx+W+90&&y>camy-90&&y<camy+H+110,add=(y,f)=>list.push([y,f]),lights=[];
 for(const o of map.objs){const [sx,sy,w,h]=o.o,x=o.x*TS,y=o.y*TS;if(vis(x,y))add(y+h*TS,()=>{
   const hides=S.y<y+h*TS-4&&S.x>x&&S.x<x+w*TS&&S.y>y;if(hides)cx.globalAlpha=.55;
   cx.drawImage(SPR.village[season],sx*TS,sy*TS,w*TS,h*TS,x,y,w*TS,h*TS);cx.globalAlpha=1});
  if(['home','cabin','greenHouse','greenHouse2','hall'].includes(o.name)&&(o.name!=='home'||S.home))lights.push([x+w*8,y+h*16-12,46])}
 if(S.map==='village'){if(S.flags.garden)for(let i=0;i<14;i++){const x=(3+i%7)*TS,y=(22+(i/7|0)*2)*TS;add(y+10,()=>cx.drawImage(IMG.anim,((timeNow*3+i|0)%4)*16,0,16,16,x,y,16,16))}
  if(S.projects.lamps)for(const [a,b] of [[8,13],[17,13],[22,13],[30,13],[18,21],[22,7]]){const x=a*TS,y=b*TS;add(y+14,()=>cx.drawImage(SPR.village[season],80,64,16,16,x,y,16,16));lights.push([x+8,y+4,55])}}
 for(const n of map.nodes)if(!S.taken[n.key]&&(n.kind!=='moth'||S.time>=20*60)){const x=n.x*TS,y=n.y*TS;if(vis(x,y))add(y+11,()=>{const [im,sx,sy,w,h]=nodeSprite(n.kind),bob=n.kind==='moth'?Math.sin(timeNow*4+n.x)*3:0;cx.drawImage(im,sx,sy,w,h,x+(16-w)/2,y+(16-h)/2+bob,w,h)});if(n.kind==='crystal'||n.kind==='moth')lights.push([x+8,y+8,22])}
 for(const c of SECRETS)if(c.map===S.map&&!S.found[c.id]&&(!c.quest||S.quests[c.quest]==='active')&&(c.item!=='coin'||S.quests.frogs==='active')){const x=c.at[0]*TS+8,y=c.at[1]*TS+8;add(y,()=>{if(c.item==='page')cx.drawImage(IMG.book,x-4,y-4);sparkle(x,y,.6)})}
 for(const [pid,p] of Object.entries(PUZZLES))if(p.map===S.map)p.at.forEach(([a,b],i)=>{const x=a*TS,y=b*TS,on=S.flags['p_'+pid]||(S.puz[pid]||[]).includes(i);
  add(y+15,()=>{if(pid==='bells')cx.drawImage(IMG.pot,x+1,y);else if(pid==='runes')cx.drawImage(SPR.village[season],176,112,16,32,x,y-16,16,32);else cx.drawImage(SPR.village[season],80,64,16,16,x,y,16,16);if(on&&pid==='braziers')sparkle(x+8,y+4,1.6);if(on)sparkle(x+8,y-2,1)});if(on)lights.push([x+8,y,60])});
 for(const id in NPCS)if(npcHere(id)){const p=npcDraw(id),n=NPCS[id];S.flags['met_'+id]=1;add(p.y,()=>sprite(SPR[id],p.x,p.y,p.dir,p.moving?(timeNow*7|0)%4:0,n.scale||1,n.alpha||1));if(id==='lyra')lights.push([p.x,p.y-8,60])
  const s=curStep();if(s&&s.who===id&&s.t==='talk')add(1e6,()=>sparkle(p.x,p.y-22,1))}
 const s=curStep();if(s&&s.t==='spot'&&s.map===S.map){const x=s.at[0]*TS+8,y=s.at[1]*TS+8;if(s.label==='Pip')add(y+4,()=>sprite(SPR.pip,x,y+4,0,0,.82));add(1e6,()=>sparkle(x,y-(s.label==='Pip'?18:4),1.3));lights.push([x,y,34])}
 for(const h of hollows)add(h.y,()=>sprite(SPR.hollow,h.x,h.y,h.dir,(timeNow*5|0)%4,1,h.hurt>0?.4:.8));
 add(S.y,()=>{const act=S.act>0,row=act?4:S.moving?(timeNow*8|0)%4:0;sprite(SPR.player,S.x,S.y+4,S.dir,0,1,S.inv_t>0&&(timeNow*10|0)%2?.4:1,row);if(act)cx.drawImage(IMG.axe,S.x+(S.dir===2?-13:3),S.y-7)});
 list.sort((a,b)=>a[0]-b[0]);for(const [,f] of list)f();
 if(fishing){const d=[[0,22],[0,-22],[-22,0],[22,0]][S.dir],x=S.x+d[0],y=S.y+d[1]+Math.sin(timeNow*4);cx.strokeStyle='#fff9';cx.lineWidth=.5;cx.beginPath();cx.moveTo(S.x,S.y-6);cx.lineTo(x,y);cx.stroke();cx.fillStyle='#d14b34';cx.fillRect(x-1,y-1,3,3);if(fishing.state==='bite')sparkle(x,y-8,1.4)}
 for(const p of parts)cx.drawImage(p.im,p.sx,0,p.fw,p.im.height,p.x-p.fw/2,p.y-p.im.height/2,p.fw,p.im.height);
 weatherFx(camx,camy,W,H,season);
 /* light */
 const h=S.time/60,keys=[[0,20,28,70,.62],[5,20,28,70,.58],[6.5,255,160,110,.2],[9,255,220,150,.05],[15,255,210,130,.07],[17.5,255,140,70,.2],[19.5,90,50,110,.36],[21,20,28,70,.58],[26,20,28,70,.64]];
 let i=0;while(i<keys.length-2&&h>keys[i+1][0])i++;const a=keys[i],b=keys[i+1],t=clamp((h-a[0])/(b[0]-a[0]),0,1);let [r,g,bl,al]=[1,2,3,4].map(k=>a[k]+(b[k]-a[k])*t);
 if(S.map==='tower'){r=24;g=18;bl=44;al=.66}else if(S.weather==='rain'){r=r*.6;g=g*.7;bl=bl*.8+30;al=Math.min(.66,al+.14)}
 if(light.width!==Math.ceil(W)||light.height!==Math.ceil(H)){light.width=Math.ceil(W);light.height=Math.ceil(H)}
 lg.globalCompositeOperation='source-over';lg.clearRect(0,0,light.width,light.height);lg.fillStyle=`rgba(${r|0},${g|0},${bl|0},${al})`;lg.fillRect(0,0,light.width,light.height);
 if(al>.3){lights.push([S.x,S.y-6,count('lantern')?78:30]);lg.globalCompositeOperation='destination-out';for(const [x,y,R] of lights){const px=x-camx,py=y-camy;if(px<-R||py<-R||px>W+R||py>H+R)continue;const q=lg.createRadialGradient(px,py,0,px,py,R);q.addColorStop(0,'rgba(0,0,0,.85)');q.addColorStop(1,'rgba(0,0,0,0)');lg.fillStyle=q;lg.fillRect(px-R,py-R,R*2,R*2)}
  cx.globalCompositeOperation='lighter';for(const [x,y,R] of lights.slice(0,-1)){const px=x,py=y,q=cx.createRadialGradient(px,py,0,px,py,R*.7);q.addColorStop(0,`rgba(255,150,60,${al*.22})`);q.addColorStop(1,'rgba(255,150,60,0)');cx.fillStyle=q;cx.fillRect(px-R,py-R,R*2,R*2)}cx.globalCompositeOperation='source-over'}
 cx.setTransform(scale,0,0,scale,0,0);cx.drawImage(light,0,0);
 cx.setTransform(1,0,0,1,0,0)}
function sparkle(x,y,s){const k=(Math.sin(timeNow*4+x)+1)/2,r=(2+k*2)*s;cx.fillStyle=`rgba(255,238,170,${.55+k*.45})`;cx.fillRect(x-r,y-.5,r*2,1);cx.fillRect(x-.5,y-r,1,r*2);cx.fillRect(x-1,y-1,2,2)}
const drops=Array.from({length:110},()=>[Math.random(),Math.random(),Math.random()]);
function weatherFx(camx,camy,W,H,season){
 if(S.map==='tower')return;const w=S.weather;
 if(w==='rain'){cx.strokeStyle='rgba(200,220,255,.5)';cx.lineWidth=.6;cx.beginPath();for(const [a,b,c] of drops){const x=camx+(a*W+W-timeNow*30)%W,y=camy+(b*H+timeNow*(220+c*80))%H;cx.moveTo(x,y);cx.lineTo(x-2,y+7)}cx.stroke()}
 else if(w==='snow'){cx.fillStyle='#fffc';for(const [a,b,c] of drops)cx.fillRect(camx+(a*W+Math.sin(timeNow+c*9)*12+W)%W,camy+(b*H+timeNow*(14+c*18))%H,c>.6?2:1,c>.6?2:1)}
 else if(w==='fog'){for(let i=0;i<6;i++){const [a,b]=drops[i],x=camx+(a*W*1.6+timeNow*(5+i))%(W*1.6)-W*.3,y=camy+b*H,q=cx.createRadialGradient(x,y,0,x,y,110);q.addColorStop(0,'rgba(225,232,235,.35)');q.addColorStop(1,'rgba(225,232,235,0)');cx.fillStyle=q;cx.fillRect(x-110,y-110,220,220)}}
 if(w!=='rain'&&w!=='snow'){const n=w==='wind'?28:season===2?14:6,im=season===2||S.map==='meadow'?IMG.petal:IMG.leaf,sp=w==='wind'?60:12;
  for(let i=0;i<n;i++){const [a,b,c]=drops[i],x=camx+(a*W+timeNow*sp*(.6+c))%W,y=camy+(b*H+timeNow*(8+c*10)+Math.sin(timeNow*2+i)*6+H)%H;cx.drawImage(im,((timeNow*5+i|0)%6)*12,0,12,7,x,y,12,7)}}
 if((S.time>=20*60||S.time<5*60)&&season!==3&&w!=='rain')for(let i=0;i<14;i++){const [a,b,c]=drops[i+40];const k=Math.sin(timeNow*2+i*3);if(k>0){cx.fillStyle=`rgba(230,255,150,${k})`;cx.fillRect(camx+a*W+Math.sin(timeNow*.6+c*9)*14,camy+b*H+Math.cos(timeNow*.5+i)*10,1.5,1.5)}}}

/* ---------- loop and input ---------- */
const keys={};let joy=null,last=0,hudT=0,stepT=0;
function update(dt){
 if(S.act>0)S.act-=dt;if(S.inv_t>0)S.inv_t-=dt;S.moving=false;typeUpdate(dt);
 for(const p of parts){p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=120*dt;p.life-=dt}parts=parts.filter(p=>p.life>0);
 ambience(dt);
 if(AC){const s=moodLock&&timeNow<moodLock.until?moodLock.m:!running?'title':S.weather==='rain'&&S.map!=='ruins'&&S.map!=='tower'?'rain':MAPS[S.map].mood;setMood(s)}
 if(busy())return;
 S.time+=dt*1.2;if(S.time>=26*60)return sleep(true);
 fishUpdate(dt);if(fishing)return;
 let dx=(keys.arrowright||keys.d?1:0)-(keys.arrowleft||keys.a?1:0),dy=(keys.arrowdown||keys.s?1:0)-(keys.arrowup||keys.w?1:0);
 if(joy&&Math.hypot(joy.x,joy.y)>.2){dx=joy.x;dy=joy.y}
 if(dx||dy){path=[];pathGoal=null}else if(path.length){const [tx,ty]=path[0],a=tx-S.x,b=ty-S.y;if(Math.hypot(a,b)<2.5){path.shift();if(!path.length&&pathGoal){const g=pathGoal;pathGoal=null;const t=targets().find(t=>t.label===g.label&&Math.hypot(t.x-g.x,t.y-g.y)<20&&Math.hypot(t.x-S.x,t.y-S.y)<34);if(t){S.act=.35;t.act()}}}else{const l=Math.hypot(a,b);dx=a/l;dy=b/l}}
 if(dx||dy){const l=Math.max(1,Math.hypot(dx,dy)),sp=72*dt;dx=dx/l*sp;dy=dy/l*sp;S.dir=Math.abs(dx)>Math.abs(dy)?(dx<0?2:3):(dy<0?1:0);
  if(free(S.x+dx,S.y)){S.x+=dx;S.moving=true}if(free(S.x,S.y+dy)){S.y+=dy;S.moving=true}
  if(S.moving&&(stepT-=dt)<=0){stepT=.27;const i=(S.y/TS|0)*map.w+(S.x/TS|0);SFX.step(S.map==='tower'||S.map==='ruins'?'stone':map.path[i]?'path':seasonNow()===3?'snow':'grass')}
  tryExit()}
 for(const h of hollows){h.hurt-=dt;const a=S.x-h.x,b=S.y-h.y,l=Math.hypot(a,b);if(l<90&&l>6&&h.hurt<=0){const nx=h.x+a/l*26*dt,ny=h.y+b/l*26*dt;if(free(nx,ny)){h.x=nx;h.y=ny}h.dir=Math.abs(a)>Math.abs(b)?(a<0?2:3):(b<0?1:0)}
  if(l<10&&!(S.inv_t>0)){S.hp--;S.inv_t=2;SFX.hurt();updateHud();if(S.hp<=0){toast('The quiet closes over you, and then lets go.');sleep();return}}}
 const t=nearest(),btn=$('#act');btn.classList.toggle('on',!!t);const lbl=t?t.label:'';if($('#actlbl').textContent!==lbl){$('#actlbl').textContent=lbl;$('#actlbl').hidden=!t}
 if((hudT-=dt)<=0){hudT=.5;updateHud()}}
function frame(ts){const dt=Math.min(.05,(ts-last)/1000||0);last=ts;timeNow+=dt;
 try{if(S){update(dt);render()}}catch(e){fail(e)}requestAnimationFrame(frame)}
let failed=false;function fail(e){if(failed)return;failed=true;console.error(e);$('#error').hidden=false;$('#error').textContent='Something went wrong: '+e.message+'. Your autosave is safe; reload the page to continue.'}

function toTitle(){running=false;fishing=null;$('#fish').hidden=true;dlg=null;$('#dlg').hidden=true;moodLock=null;$('#hud').hidden=true;$('#title').hidden=false;$('#cont').disabled=!load('wov_auto');
 S=Object.assign(newState(),{time:18*60,x:19*16,y:13*16});map=buildMap('village');groundKey='';parts=[];hollows=[]}

function bindInput(){
 addEventListener('resize',resize);
 addEventListener('keydown',e=>{const k=e.key.toLowerCase();keys[k]=true;if(k.startsWith('arrow')||k===' ')e.preventDefault();if(!running||e.repeat)return;
  if(k==='escape'){modalOpen?closeModal():dlg?null:openMenu();return}
  if(dlg){if(k==='e'||k===' '||k==='enter'){e.preventDefault();nextLine()}return}
  if(modalOpen){if('ijmc'.includes(k))closeModal();return}
  if(fishing&&(k==='e'||k===' ')){holding=true;fishPress();return}
  if(k==='e'||k===' '||k==='enter'){e.preventDefault();interact()}else if(k==='i')openBag();else if(k==='j')openJournal();else if(k==='m')openMap();else if(k==='c')openBag('Craft')});
 addEventListener('keyup',e=>{keys[e.key.toLowerCase()]=false;if(e.key===' '||e.key.toLowerCase()==='e')holding=false});
 addEventListener('blur',()=>{for(const k in keys)keys[k]=false;holding=false;joy=null});
 document.addEventListener('visibilitychange',()=>{if(AC)document.hidden?AC.suspend():AC.resume();if(document.hidden&&running&&!dlg)save('auto')});
 cv.addEventListener('pointerdown',e=>{if(!running)return;if(dlg)return nextLine();if(busy())return;if(fishing){holding=true;return fishPress()}
  const W=VW/scale,H=VH/scale,mw=map.w*TS,mh=map.h*TS,camx=mw<W?(mw-W)/2:clamp(S.x-W/2,0,mw-W),camy=mh<H?(mh-H)/2:clamp(S.y-H/2,0,mh-H),x=e.clientX/scale+camx,y=e.clientY/scale+camy;
  const t=targets().filter(t=>Math.hypot(t.x-x,t.y-y)<14).sort((a,b)=>b.pri-a.pri)[0];
  if(t&&Math.hypot(t.x-S.x,t.y-S.y)<30){S.act=.35;return t.act()}
  pathGoal=t||null;path=findPath(clamp((t?t.x:x)/TS|0,0,map.w-1),clamp((t?t.y:y)/TS|0,0,map.h-1))});
 addEventListener('pointerup',()=>holding=false);addEventListener('pointercancel',()=>holding=false);
 $('#dlg').onclick=nextLine;$('#fish').addEventListener('pointerdown',()=>{holding=true;fishPress()});
 $('#act').addEventListener('pointerdown',e=>{e.preventDefault();if(dlg)return nextLine();if(busy())return;holding=true;interact()});
 const pad=$('#pad'),knob=$('#knob');let pid=null;
 const move=e=>{const r=pad.getBoundingClientRect(),R=r.width/2;let x=(e.clientX-r.left-R)/R,y=(e.clientY-r.top-R)/R;const l=Math.hypot(x,y);if(l>1){x/=l;y/=l}joy={x,y};knob.style.transform=`translate(${x*R*.55}px,${y*R*.55}px)`};
 const stop=e=>{if(e.pointerId!==pid)return;pid=null;joy=null;knob.style.transform=''};
 pad.addEventListener('pointerdown',e=>{pid=e.pointerId;pad.setPointerCapture(pid);move(e)});pad.addEventListener('pointermove',e=>{if(e.pointerId===pid)move(e)});pad.addEventListener('pointerup',stop);pad.addEventListener('pointercancel',stop);
 $('#bBag').onclick=()=>!dlg&&openBag();$('#bJou').onclick=()=>!dlg&&openJournal();$('#bMap').onclick=()=>!dlg&&openMap();$('#bCraft').onclick=()=>!dlg&&openBag('Craft');$('#bMenu').onclick=()=>!dlg&&openMenu();
 $('#modal').onclick=e=>{if(e.target.id==='modal')closeModal()};
 $('#cont').onclick=()=>{initAudio();start(load('wov_auto'))};
 $('#new').onclick=()=>{initAudio();if(!load('wov_auto'))return newGame();modal('<p>Start a new journey? The autosave will be replaced. Manual slots are kept.</p><button data-yes>Begin anew</button><button data-close>Keep my journey</button>');bindTabs(b=>{if(b.dataset.yes!==undefined){closeModal();newGame()}})};
 $('#opts').onclick=()=>{initAudio();openMenu()};
 $('#ends').onclick=()=>{initAudio();const seen=load('wov_endings')||{};modal('<nav><b>Ending collection</b><button class="x" data-close>Close</button></nav>'+Object.entries(ENDINGS).map(([k,e])=>seen[k]?`<p><b>${e[0]}</b> <small>(${e[1]})</small><br>${e[2]}</p>`:`<p class="dim">Undiscovered ${e[1]} ending</p>`).join(''));bindTabs()}}

function makeIcons(){
 const make=(im,sx,sy,w,h)=>{const c=canvas(32,32),g=c.getContext('2d');g.imageSmoothingEnabled=false;const s=Math.min(32/w,32/h);g.drawImage(im,sx,sy,w,h,(32-w*s)/2,(32-h*s)/2,w*s,h*s);return c.toDataURL()};
 const at=(tx,ty)=>[IMG.village,tx*16,ty*16,16,16],fish=c=>[tint('fi'+c,IMG.village,160,176,16,16,c?{0xe8913f:c,0xffab5e:c}:null),0,0,16,16];
 const S0={day:S.day};const src={wood:at(6,8),stone:at(7,7),ore:at(8,7),crystal:at(7,7),herb:[IMG.grass,0,0,16,16],flower:[IMG.anim,0,0,16,16],berry:at(4,5),sunpetal:[IMG.anim,16,0,16,16],moth:[IMG.petal,0,0,12,7],
  perch:fish(0),trout:fish(0x79b8ce),eel:fish(0x56864c),plank:[IMG.wood,0,0,16,16],kit:[IMG.crate,0,0,14,15],tea:[IMG.pot,0,0,14,16],stew:[IMG.pot,0,0,14,16],lantern:at(5,4),rod:[IMG.bone,0,0,7,12],pick:[IMG.axe2,0,0,11,13],axe:[IMG.axe2,0,0,11,13],
  lakekey:[IMG.sword,0,0,7,16],sunglass:[IMG.rockfx,0,0,16,16],keyglass:[IMG.sword,0,0,7,16],coin:at(14,11),seed:[IMG.leaf,0,0,12,7],page:[IMG.book,0,0,9,9],ribbon:[IMG.petal,12,0,12,7]};
 for(const [k,a] of Object.entries(src))icons[k]=make(...a);
 for(const [k,kind] of [['crystal','crystal'],['ore','ore'],['sunpetal','sunpetal'],['berry','berry']]){const [im,sx,sy,w,h]=nodeSprite(kind);icons[k]=make(im,sx,sy,w,h)}}

(async()=>{try{
 resize();await loadAssets(p=>$('#load i').style.width=p*100+'%');
 S=newState();makeIcons();for(const id of ['player',...Object.keys(NPCS)])faces[id]=portrait(id);
 bindInput();toTitle();$('#load').hidden=true;requestAnimationFrame(frame);
}catch(e){fail(e)}})();
