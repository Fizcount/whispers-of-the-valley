'use strict';
const TS=16, $=s=>document.querySelector(s);
const cv=$('#world'), cx=cv.getContext('2d');
const IMG={}, SPR={}, AU={};
let S=null, map=null, scale=3, VW=0, VH=0, running=false, timeNow=0, path=[], pathGoal=null;
const settings=Object.assign({music:.6,amb:.6,sfx:.7,peaceful:false,textfast:false},load('wov_settings'));
function load(k){try{return JSON.parse(localStorage.getItem(k))}catch(e){return null}}
function store(k,v){try{localStorage.setItem(k,JSON.stringify(v));return true}catch(e){return false}}
const clamp=(v,a,b)=>v<a?a:v>b?b:v;
function rng(seed){return()=>((seed=(seed*1664525+1013904223)>>>0)/4294967296)}

/* ---------- assets ---------- */
function loadImg(src){return new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=()=>no(new Error('image failed to decode'));i.src=src})}
function canvas(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return c}
function recolor(img,table){const c=canvas(img.width,img.height),g=c.getContext('2d');g.drawImage(img,0,0);if(!table)return c;
 const d=g.getImageData(0,0,c.width,c.height),p=d.data;
 for(let i=0;i<p.length;i+=4){if(!p[i+3])continue;const t=table[(p[i]<<16)|(p[i+1]<<8)|p[i+2]];if(t!==undefined){p[i]=t>>16;p[i+1]=t>>8&255;p[i+2]=t&255}}
 g.putImageData(d,0,0);return c}
const hx=h=>parseInt(h.slice(1),16), dim=h=>{const v=hx(h);return((v>>16)*.75<<16)|((v>>8&255)*.75<<8)|((v&255)*.8)};
function charSheet(kind,pal){
 const t={};
 if(pal&&kind==='blue'){t[0x3b3643]=dim(pal.hair);t[0x4e484a]=hx(pal.hair);t[0x548789]=dim(pal.cloth);t[0x79b8ce]=hx(pal.cloth)}
 if(pal&&kind==='green'){t[0xf1c471]=hx(pal.hat);t[0xd78b4a]=dim(pal.hat);t[0x56864c]=hx(pal.cloth);t[0xa8a129]=dim(pal.cloth)}
 return recolor(IMG[kind],pal?t:null)}
/* terrain per season: [plain x,y, path block x,y] in tileset_floor */
const SEASONS=['Spring','Summer','Autumn','Winter'];
const TERR=[[11,12,11,7],[0,12,0,7],[0,5,0,0],[0,19,0,14]];
function seasonTint(){ // foliage recolour per season, from the pack's own greens
 const sets=[null,null,{0xadbc3a:0xe8913f,0x74a334:0xc8622f,0xa8a129:0xb8552c,0x56864c:0x9a4a2e,0xd1c964:0xf2b45a},
  {0xadbc3a:0xdfe6ee,0x74a334:0xb9c6d6,0xa8a129:0xc2cbd8,0x56864c:0x93a3b8,0xd1c964:0xf4f7fb}];
 SPR.village=sets.map(s=>recolor(IMG.village,s))}
async function loadAssets(progress){
 const names=Object.keys(ASSETS.img);let n=0;
 for(const k of names){IMG[k]=await loadImg(ASSETS.img[k]);progress(++n/(names.length+1))}
 seasonTint();
 SPR.player=charSheet('blue',null);
 for(const [id,p] of Object.entries(NPCS))SPR[id]=charSheet(p.sheet,p.pal);
 SPR.hollow=recolor(IMG.ninja,{0x79b8ce:0x2a2340,0xf2eaf1:0x54407a,0xf1c471:0x8a6ad0});
 // water: the pack's blue autotile with its white bank made transparent
 SPR.water=recolor(IMG.floor,null);{const g=SPR.water.getContext('2d'),d=g.getImageData(0,336,176,80),p=d.data;
  for(let i=0;i<p.length;i+=4)if(p[i]>225&&p[i+1]>220)p[i+3]=0;g.putImageData(d,0,336)}
 progress(1)}
function portrait(id){const c=canvas(64,64),g=c.getContext('2d');g.imageSmoothingEnabled=false;
 g.drawImage(SPR[id]||SPR.player,0,0,16,13,0,6,64,52);return c.toDataURL()}

/* ---------- maps ---------- */
// objects from tileset_village_abandoned: [sx,sy,w,h, solid rows from bottom]
const OBJ={caveHouse:[0,0,4,3,2],home:[4,0,3,3,2],rubble:[8,0,3,3,2],greenHouse:[11,0,3,3,2],hut:[14,0,3,5,2],leanto:[17,0,3,3,1],greenHouse2:[11,3,3,3,2],
 statue:[0,3,2,2,1],pillar:[2,3,1,3,1],stub:[3,4,1,1,1],urn:[5,4,1,1,1],bush:[4,5,1,1,0],bush2:[5,5,1,1,0],flat:[7,4,1,1,0],boulder:[7,5,2,2,2],frog:[9,5,2,2,1],
 grove:[0,6,4,3,2],grove2:[0,9,4,3,2],tree:[4,6,2,2,1],tree2:[4,9,2,2,1],log:[6,6,1,2,1],stump:[6,8,1,1,1],rock:[7,7,1,1,1],rock2:[8,7,1,1,1],woodpile:[9,7,2,2,1],
 bigStump:[7,8,2,4,2],fence:[9,9,3,2,1],cabin:[12,6,4,5,3],hall:[16,5,4,5,3],arch:[17,3,3,2,1],columns:[0,5,2,1,1],menhir:[11,7,1,2,1]};
const MAPS={
 village:{name:'Hearthwood Village',w:40,h:30,seed:11,mood:'village',
  paths:[[0,14,40,2],[19,0,2,30],[8,10,2,4],[29,9,2,5],[10,22,9,2],[20,8,2,2]],water:[],
  obj:[['home',8,7],['cabin',28,5],['greenHouse',9,19],['hall',23,3],['greenHouse2',30,18],['leanto',25,18],['urn',17,17],['fence',3,20],['woodpile',33,9],['frog',23,17],['bush',12,9],['bush2',7,9],['bush',33,12],['grove',3,3],['tree2',34,24],['tree',13,25],['stub',24,11],['stub',15,11]],
  exits:{n:['forest',20,26],e:['lake',2,15],s:['meadow',20,2]},nodes:{herb:5,berry:3,wood:3}},
 forest:{name:'Whispering Forest',w:40,h:30,seed:23,mood:'explore',dense:58,
  paths:[[19,0,2,30],[19,9,10,2],[7,20,13,2]],water:[],
  obj:[['menhir',26,6],['menhir',30,6],['menhir',24,11],['menhir',31,11],['bigStump',5,19],['grove',8,8],['grove2',31,17],['grove',11,14],['caveHouse',33,3]],
  exits:{s:['village',20,2],n:['ruins',20,26]},nodes:{wood:8,stone:5,herb:5,flower:3,ore:4,berry:4,moth:4}},
 lake:{name:'Moonlake',w:40,h:30,seed:37,mood:'explore',
  paths:[[0,14,11,2],[8,14,2,4]],water:[[14,8,20,15]],
  obj:[['greenHouse2',4,9],['woodpile',9,11],['tree',11,6],['tree2',35,4],['grove',3,21],['boulder',34,24],['rock',12,19],['log',7,19],['bush',13,23]],
  exits:{w:['village',37,15]},nodes:{herb:3,flower:4,stone:3,wood:2,berry:3}},
 ruins:{name:'Forgotten Ruins',w:40,h:30,seed:41,mood:'ruins',stone:[[6,6,28,19]],scatter:['stub','columns','stub','bush2','menhir'],
  paths:[[19,20,2,10]],water:[],
  obj:[['pillar',9,3],['pillar',13,3],['pillar',27,3],['pillar',31,3],['arch',19,3],['statue',16,5],['statue',23,5],['menhir',8,5],['menhir',28,5],['menhir',28,18],['columns',8,16],['columns',31,18],['pillar',16,21],['pillar',23,21],['rubble',4,9],['rubble',34,19],['boulder',33,8],['urn',15,9],['urn',25,9]],
  exits:{s:['forest',20,2]},nodes:{crystal:4,stone:4,ore:3}},
 meadow:{name:'Sunfall Meadow',w:40,h:30,seed:53,mood:'explore',
  paths:[[19,0,2,16],[20,14,20,2]],water:[[4,8,7,5]],
  obj:[['tree',6,4],['tree2',12,23],['tree',29,7],['grove',31,19],['columns',19,8],['stub',14,10],['stub',26,10],['stub',14,21],['stub',26,21],['log',34,8],['hut',35,8],['bush',9,17],['bush2',27,25]],
  exits:{n:['village',20,26],e:['tower',2,15]},nodes:{sunpetal:6,flower:5,herb:4,berry:3,moth:4}},
 tower:{name:'The Old Tower',w:40,h:27,seed:67,mood:'ruins',floor:'tower',
  paths:[],water:[],
  obj:[['pillar',8,3],['pillar',31,3],['statue',13,4],['statue',26,4],['menhir',8,11],['menhir',31,11],['columns',8,18],['columns',30,18],['urn',12,7],['urn',28,7],['pillar',8,21],['pillar',31,21],['rubble',32,7]],
  exits:{w:['meadow',37,15]},nodes:{crystal:2}}
};
const EXIT_LOCK={ruins:5,tower:10};
function buildMap(id){
 const d=MAPS[id],w=d.w,h=d.h,r=rng(d.seed),m={id,d,w,h,solid:new Uint8Array(w*h),path:new Uint8Array(w*h),water:new Uint8Array(w*h),objs:[],nodes:[]};
 const fill=(a,[x,y,W,H],v=1)=>{for(let j=y;j<y+H;j++)for(let i=x;i<x+W;i++)if(i>=0&&j>=0&&i<w&&j<h)a[j*w+i]=v};
 d.paths.forEach(p=>fill(m.path,p));
 d.water.forEach(p=>{fill(m.water,p);fill(m.solid,p)});
 const add=(name,x,y)=>{const o=OBJ[name];m.objs.push({name,x,y,o});fill(m.solid,[x,y+o[3]-o[4],o[2],o[4]])};
 d.obj.forEach(([n,x,y,dy])=>add(n,x,Math.max(0,y+(dy||0))));
 const keep=[];d.paths.forEach(p=>keep.push(p));
 // border
 const isExit=(x,y)=>(d.exits.n&&y<3&&x>=18&&x<=21)||(d.exits.s&&y>h-4&&x>=18&&x<=21)||(d.exits.w&&x<3&&y>=13&&y<=16)||(d.exits.e&&x>w-4&&y>=13&&y<=16);
 const border=d.scatter||d.floor?d.scatter||['pillar','rubble']:['tree','tree2','tree','bush'];
 for(let x=0;x<w;x+=2)for(const y of [0,h-2])if(!isExit(x,y)&&!isExit(x+1,y)){if(!d.floor)add(r()<.5?'tree':'tree2',x,y);fill(m.solid,[x,y,2,2])}
 for(let y=2;y<h-2;y+=2)for(const x of [0,w-2])if(!isExit(x,y)&&!isExit(x,y+1)){if(!d.floor)add(r()<.5?'tree':'tree2',x,y);fill(m.solid,[x,y,2,2])}
 if(d.floor){for(let x=2;x<w-2;x+=4){add('pillar',x,0);add('stub',x+2,h-2)}for(let y=4;y<h-3;y+=4)for(const x of [3,w-4])if(!isExit(x<9?0:w-1,y))add('stub',x,y)}
 // keep clear around story points
 const marks=[...CHAPTERS.flatMap(c=>c.steps.filter(s=>s.map===id&&s.at).map(s=>s.at)),...SECRETS.filter(s=>s.map===id).map(s=>s.at),
  ...Object.values(PUZZLES).filter(p=>p.map===id).flatMap(p=>p.at),...Object.values(NPCS).flatMap(n=>['day','eve','night'].filter(k=>n[k][0]===id).map(k=>[n[k][1],n[k][2]]))];
 const clearSpot=(x,y,W,H)=>{if(x<2||y<2||x+W>w-2||y+H>h-2)return false;
  for(let j=y-1;j<=y+H;j++)for(let i=x-1;i<=x+W;i++)if(m.solid[j*w+i]||m.path[j*w+i]||m.water[j*w+i])return false;
  return !marks.some(([a,b])=>a>=x-2&&a<x+W+2&&b>=y-2&&b<y+H+2)};
 let placed=0;for(let t=0;t<900&&placed<(d.dense||(d.floor?0:14));t++){const x=2+r()*(w-5)|0,y=2+r()*(h-5)|0,n=border[r()*border.length|0],o=OBJ[n];
  if(clearSpot(x,y,o[2],o[3])){add(n,x,y);placed++}}
 marks.forEach(([x,y])=>{m.solid[y*w+x]=m.water[y*w+x]?1:0});
 // decor
 m.decor=[];for(let t=0;t<130;t++){const x=2+r()*(w-4)|0,y=2+r()*(h-4)|0;if(!m.solid[y*w+x]&&!m.path[y*w+x])m.decor.push([x,y,1+r()*4|0])}
 // gather nodes on reachable tiles
 const reach=flood(m,d.exits.s?20:d.exits.w?3:20,d.exits.s?h-3:d.exits.w?14:3);
 const free=[];for(let y=3;y<h-3;y++)for(let x=3;x<w-3;x++)if(reach[y*w+x]&&!m.path[y*w+x]&&!marks.some(([a,b])=>Math.abs(a-x)<2&&Math.abs(b-y)<2))free.push([x,y]);
 for(const [kind,count] of Object.entries(d.nodes))for(let i=0;i<count&&free.length;i++){const [x,y]=free.splice(r()*free.length|0,1)[0];m.nodes.push({kind,x,y,key:id+':'+x+','+y})}
 return m}
function flood(m,sx,sy){const seen=new Uint8Array(m.w*m.h),q=[[sx,sy]];seen[sy*m.w+sx]=1;
 for(let i=0;i<q.length;i++){const [x,y]=q[i];for(const [a,b] of [[x+1,y],[x-1,y],[x,y+1],[x,y-1]])if(a>=0&&b>=0&&a<m.w&&b<m.h&&!seen[b*m.w+a]&&!m.solid[b*m.w+a]){seen[b*m.w+a]=1;q.push([a,b])}}
 return seen}
function findPath(tx,ty){
 const w=map.w,sx=S.x/TS|0,sy=S.y/TS|0,prev=new Int32Array(w*map.h).fill(-1),q=[sy*w+sx];prev[q[0]]=q[0];let best=q[0],bd=1e9;
 for(let i=0;i<q.length;i++){const c=q[i],x=c%w,y=c/w|0,dist=Math.abs(x-tx)+Math.abs(y-ty);if(dist<bd){bd=dist;best=c}if(!dist)break;
  for(const [a,b] of [[x+1,y],[x-1,y],[x,y+1],[x,y-1]]){const n=b*w+a;if(a>=0&&b>=0&&a<w&&b<map.h&&prev[n]<0&&!map.solid[n]){prev[n]=c;q.push(n)}}}
 const out=[];for(let c=best;c!==prev[c];c=prev[c])out.unshift([(c%w)*TS+8,(c/w|0)*TS+8]);return out}

/* ---------- ground pre-render ---------- */
let ground=null,groundKey='';
function tile(g,img,tx,ty,x,y){g.drawImage(img,tx*TS,ty*TS,TS,TS,x*TS,y*TS,TS,TS)}
function auto(g,img,bx,by,set,x,y){const has=(a,b)=>a<0||b<0||a>=map.w||b>=map.h||set[b*map.w+a];
 const cx_=!has(x-1,y)?0:!has(x+1,y)?2:1,cy=!has(x,y-1)?0:!has(x,y+1)?2:1;tile(g,img,bx+cx_,by+cy,x,y)}
function renderGround(){
 const season=seasonNow(),key=map.id+season;if(key===groundKey)return;groundKey=key;
 ground=canvas(map.w*TS,map.h*TS);const g=ground.getContext('2d'),[px,py,qx,qy]=TERR[season],r=rng(map.d.seed+5);
 const stone=new Uint8Array(map.w*map.h);(map.d.stone||[]).forEach(([x,y,W,H])=>{for(let j=y;j<y+H;j++)for(let i=x;i<x+W;i++)stone[j*map.w+i]=1});
 for(let y=0;y<map.h;y++)for(let x=0;x<map.w;x++){const i=y*map.w+x;
  if(map.d.floor==='tower'){tile(g,IMG.interior,12+(r()<.5?0:1),13,x,y);continue}
  tile(g,IMG.floor,px,py,x,y);
  if(stone[i]){auto(g,IMG.interior,11,6,stone,x,y);const q=r();if(q<.1&&x>6&&x<33&&y>6&&y<24)tile(g,IMG.interior,q<.05?11:14,q<.05?10:11,x,y)}
  if(map.path[i])auto(g,IMG.floor,qx,qy,map.path,x,y);
  if(map.water[i])auto(g,SPR.water,0,21,map.water,x,y)}
 if(map.d.floor==='tower'){const rug=new Uint8Array(map.w*map.h);for(let y=3;y<24;y++)for(let x=18;x<23;x++)rug[y*map.w+x]=1;for(let y=3;y<24;y++)for(let x=18;x<23;x++)auto(g,IMG.interior,0,6,rug,x,y)}
 else for(const [x,y,v] of map.decor)if(!stone[y*map.w+x]&&!map.water[y*map.w+x])tile(g,IMG.floor,px+v,py,x,y)}
const seasonNow=()=>Math.floor((S.day-1)/5)%4;

/* ---------- audio ---------- */
let AC=null,gains={},amb={},noiseBuf=null,curMood='',moodLock=null,ambT=0;
const TRACKS={title:['dream',1],village:['plain',1],explore:['dream',1],rain:['lost',1],ruins:['swamp',1],emotional:['lost',.9],discovery:['plain',1.06],revelation:['swamp',.85]};
function initAudio(){
 if(AC){AC.resume();return}
 try{AC=new (window.AudioContext||window.webkitAudioContext)()}catch(e){return}
 for(const k of ['music','amb','sfx']){gains[k]=AC.createGain();gains[k].gain.value=settings[k];gains[k].connect(AC.destination)}
 noiseBuf=AC.createBuffer(1,AC.sampleRate*3,AC.sampleRate);const d=noiseBuf.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
 for(const [k,type,f,q] of [['wind','lowpass',420,.7],['rain','highpass',1400,.3],['water','bandpass',650,1.2]]){
  const s=AC.createBufferSource(),fl=AC.createBiquadFilter(),g=AC.createGain();s.buffer=noiseBuf;s.loop=true;fl.type=type;fl.frequency.value=f;fl.Q.value=q;g.gain.value=0;
  s.connect(fl);fl.connect(g);g.connect(gains.amb);s.start();amb[k]={g,fl}}
}
function setVol(k,v){settings[k]=v;store('wov_settings',settings);if(gains[k])gains[k].gain.value=v}
/* music plays from decoded buffers: no media elements, blob URLs or autoplay promises to be refused */
function loadTrack(name){
 if(AU[name])return;const a=AU[name]={g:AC.createGain(),src:null,buf:null};a.g.gain.value=0;a.g.connect(gains.music);
 const fail=e=>console.warn('Music track "'+name+'" could not be decoded; continuing without it.',e);
 try{const b=atob(ASSETS.music[name].split(',')[1]),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);
  AC.decodeAudioData(u.buffer,buf=>{a.buf=buf;if(curMood&&TRACKS[curMood][0]===name)playTrack(name)},fail)}catch(e){fail(e)}}
function playTrack(name){
 const a=AU[name],rate=TRACKS[curMood][1],t=AC.currentTime;if(!a.buf)return;
 if(!a.src){a.src=AC.createBufferSource();a.src.buffer=a.buf;a.src.loop=true;a.src.connect(a.g);a.src.start()}
 a.src.playbackRate.value=rate;fadeTrack(a,.55,t)}
function fadeTrack(a,to,t){a.g.gain.cancelScheduledValues(t);a.g.gain.setValueAtTime(a.g.gain.value,t);a.g.gain.linearRampToValueAtTime(to,t+2.5)}
function setMood(m){
 if(!AC||m===curMood)return;curMood=m;const name=TRACKS[m][0],t=AC.currentTime;
 for(const [k,a] of Object.entries(AU))if(k!==name&&a.src){fadeTrack(a,0,t);a.src.stop(t+2.6);a.src=null;const old=a.g;a.g=AC.createGain();a.g.gain.value=0;a.g.connect(gains.music);setTimeout(()=>old.disconnect(),3000)}
 loadTrack(name);playTrack(name)}
function tone(f,dur,vol=.2,type='sine',bus='sfx',delay=0,slide=0){if(!AC)return;const o=AC.createOscillator(),g=AC.createGain(),t=AC.currentTime+delay;
 o.type=type;o.frequency.setValueAtTime(f,t);if(slide)o.frequency.exponentialRampToValueAtTime(f*slide,t+dur);
 g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol,t+Math.min(.02,dur/3));g.gain.exponentialRampToValueAtTime(.001,t+dur);o.connect(g);g.connect(gains[bus]);o.start(t);o.stop(t+dur+.05)}
function burst(f,dur,vol,type='lowpass',bus='sfx'){if(!AC)return;const s=AC.createBufferSource(),fl=AC.createBiquadFilter(),g=AC.createGain(),t=AC.currentTime;
 s.buffer=noiseBuf;fl.type=type;fl.frequency.value=f;g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.001,t+dur);s.connect(fl);fl.connect(g);g.connect(gains[bus]);s.start(t,Math.random()*2,dur+.02)}
const SFX={step:t=>burst(t==='stone'?2200:t==='path'?900:t==='snow'?3500:500,.09,.25),blip:()=>tone(660,.07,.08,'triangle'),ok:()=>{tone(523,.15,.15);tone(784,.25,.15,'sine','sfx',.09)},
 chop:()=>{burst(700,.15,.7);tone(150,.12,.25,'square')},mine:()=>{tone(1900,.2,.15,'triangle');burst(2500,.08,.4)},pick:()=>tone(880,.12,.15,'sine','sfx',0,1.5),
 splash:()=>burst(1100,.5,.5,'bandpass'),bite:()=>{tone(990,.1,.25);tone(990,.1,.25,'sine','sfx',.15)},hurt:()=>tone(180,.3,.3,'sawtooth','sfx',0,.5),
 chime:()=>[523,659,784,1047].forEach((f,i)=>tone(f,1.2,.12,'sine','sfx',i*.14)),swell:()=>[196,247,294,392].forEach((f,i)=>tone(f,3.5,.09,'triangle','music',i*.25)),
 note:i=>tone([262,392,330,523][i]||440,.9,.25,'triangle'),craft:()=>{burst(900,.1,.5);setTimeout(()=>burst(1200,.1,.5),180);tone(700,.3,.12,'sine','sfx',.35)}};
function ambience(dt){
 if(!AC||!S||!running)return;const m=map.id,h=S.time/60,night=h>=20||h<5,rain=S.weather==='rain',t=AC.currentTime;
 const set=(k,v)=>amb[k].g.gain.setTargetAtTime(v,t,.8);
 set('wind',(S.weather==='wind'?.45:m==='tower'?.3:.1)*(1+.4*Math.sin(timeNow/3)));set('rain',rain&&m!=='tower'?.28:0);
 let wd=99;if(m==='lake'||m==='meadow')for(const [x,y,W,H] of MAPS[m].water)wd=Math.min(wd,Math.hypot(clamp(S.x/TS,x,x+W)-S.x/TS,clamp(S.y/TS,y,y+H)-S.y/TS));
 set('water',wd<12?.25*(1-wd/12)*(1+.3*Math.sin(timeNow*1.7)):0);
 ambT-=dt;if(ambT<=0){ambT=.25;const r=Math.random();
  if(!night&&!rain&&m!=='tower'&&m!=='ruins'&&r<(m==='forest'?.16:.08)){const f=2200+Math.random()*1800;for(let i=0;i<2+Math.random()*3;i++)tone(f*(1+Math.random()*.2),.08,.05,'sine','amb',i*.11,.8+Math.random()*.5)}
  if(night&&!rain&&m!=='tower'&&S.weather!=='snow'&&r<.55)for(let i=0;i<3;i++)tone(4300,.035,.018,'sine','amb',i*.06);
  if(m==='village'&&!night&&r>.985){tone(1500,.3,.05,'triangle','amb');tone(1500,.3,.04,'triangle','amb',.4)}
  if(m==='village'&&r>.6&&r<.66&&S.home>0)burst(1800,.03,.1,'bandpass','amb');
  if((m==='meadow'&&S.flags.p_braziers||night&&m==='village')&&r<.5)burst(1200+Math.random()*2000,.02,.12,'bandpass','amb');
  if((m==='ruins'||m==='tower')&&r>.97)tone(110+Math.random()*60,3,.06,'sine','amb')}}
