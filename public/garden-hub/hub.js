'use strict';
const $ = id => document.getElementById(id);
const viewport=$('viewport'), scene=$('scene'), panel=$('panel'), content=$('content');
let christmas=gardenSeason.active();
const destinations=[
 ['games','Games','games','#735bb7'],
 ['explore','Explore Garden','search','#237549'],
 ['wilfreds-garden','Wilfred’s Garden','sprout','#247456'],
 ['carrot-quest','Carrot Quest','carrot','#bd5b14'],
 ['falcon-racing','Falcon Racing','wing','#286caa'],
 ['garden-game','Frog Invaders','frog','#087d81'],
 ['pollinator-path','Pollinator Path','search','#a16623'],
 ['memory-match','Memory Match','games','#735bb7'],
 ['tic-tac-toe','Tic-Tac-Toe','games','#bd5744'],
 ['hawk-garden','Hawk Garden','wing','#815338'],
 ['shark-frenzy','Shark Frenzy','games','#247897'],
 ['coloring-game','Coloring','palette','#d8543c'],
 ['coloring-pages','Coloring Pages','palette','#b34d79'],
 ['guinea-pig-garden','Guinea Pig Garden','search','#a45d29'],
 ['garden-guardians','Garden Guardians','search','#237549'],
 ['garden-habitats','Garden Habitats','search','#267875']
];
// Three friends come out by day and three at night. Positions are percentages of the map.
const friends=[
 {id:'bee',name:'Bumblebee',x:36,y:46,hint:'Look in the yellow flowers near the greenhouse.',
  hello:'Buzz, buzz!',fact:'Fuzzy hairs on a bumblebee carry pollen from flower to flower.'},
 {id:'butterfly',name:'Butterfly',x:71,y:31,hint:'Look by the apple tree near the lake.',
  hello:'Flutter, flutter!',fact:'A butterfly can taste with its feet.'},
 {id:'lady',name:'Ladybug',x:57,y:84,hint:'Look for little spots by the orange flowers.',
  hello:'Tickle, tickle!',fact:'Ladybugs eat tiny insects called aphids.'},
 {id:'firefly',name:'Firefly',night:true,x:50,y:68,hint:'Look for a little light on the garden path.',
  hello:'Blink, blink!',fact:'A firefly is a beetle that makes its own light.'},
 {id:'moth',name:'Luna moth',night:true,x:35,y:44,hint:'Look by the purple flowers beside the greenhouse.',
  hello:'Shh, hello!',fact:'The long tails on a luna moth help it get away from bats.'},
 {id:'owl',name:'Owl',night:true,x:22.7,y:26.5,hint:'Who is sitting on the treehouse railing?',
  hello:'Hoo, hoo!',fact:'An owl turns its whole head to look around, because its eyes stay still.'}
];
const base=location.protocol==='file:'?'https://www.kid.garden':'';
const storageKey='kidgarden-hub-v1';
let saved={};
try { saved=JSON.parse(localStorage.getItem(storageKey))||{} } catch {}
const found=new Set(friends.map(f=>f.id).filter(id=>Array.isArray(saved.found)&&saved.found.includes(id)));
const visits=new Set(destinations.filter(([key])=>Array.isArray(saved.visits)&&saved.visits.includes(key)).map(d=>d[0]));
let paused=typeof saved.paused==='boolean'?saved.paused:matchMedia('(prefers-reduced-motion:reduce)').matches;
let tuneful=saved.music!==false;
// Follow the clock on each visit. A child's own choice lasts until the tab closes.
const hour=new Date().getHours();
let night=hour<6||hour>=19;
try { night=(sessionStorage.getItem('kidgarden-hub-time')??(night?'night':'day'))==='night' } catch {}
function save(){
 try { localStorage.setItem(storageKey,JSON.stringify({found:[...found],visits:[...visits],paused,music:tuneful})) } catch {}
}
function node(tag,parent,cls='',text=''){
 const el=document.createElement(tag);
 if(cls)el.className=cls;
 if(text)el.textContent=text;
 parent.append(el);return el;
}
function icon(id,parent){
 const ns='http://www.w3.org/2000/svg';
 const svg=document.createElementNS(ns,'svg'), use=document.createElementNS(ns,'use');
 svg.setAttribute('aria-hidden','true');use.setAttribute('href','#'+id);svg.append(use);parent.append(svg);
 return svg;
}
function route(a,id){
 a.href=base+'/'+id;
 a.target=base?'_blank':'_top';if(base)a.rel='noopener';
 a.dataset.path=id;
 a.addEventListener('click',()=>{
  visits.add(id); save();refresh();
  if(panel.open)panel.close();
 });
}
const places=[...document.querySelectorAll('.place')];
[...places,$('all')].forEach(a=>route(a,a.getAttribute('href').slice(1)));
function refresh(){
 if(christmas)decorate();
 $('count').textContent=found.size+'/'+friends.length;
 $('journal').setAttribute('aria-label','Journal, '+found.size+' of '+friends.length+' animal friends found');
 places.forEach(a=>a.classList.toggle('been',visits.has(a.dataset.path)));
 for(const {id,name,night:late} of friends){
  const b=$('find-'+id);
  b.hidden=!!late!==night;
  b.classList.toggle('found',found.has(id));
  b.setAttribute('aria-label',name+(found.has(id)?', found':''));
 }
 suggest();
}
// What Wilfred's vegetable garden needs, read from that game's own save.
// The growth needed to pick each crop matches lib/vegetable-garden.ts.
function gardenNeeds(){
 let garden;
 try { garden=JSON.parse(localStorage.getItem('kidgarden-wilfred-v1')) } catch {}
 if(!garden||!Array.isArray(garden.plots))return null;
 if(garden.basket)return ['Wilfred is hungry!','../carrot-quest/front.webp'];
 const plants=garden.plots.filter(p=>p&&p.kind);
 const ripe=plants.find(p=>p.growth>=(p.kind==='carrot'?20:12));
 if(ripe)return [ripe.kind==='carrot'?'Your carrot is ready!':'Your lettuce is ready!','../carrot-quest/'+(ripe.kind==='carrot'?'carrot':'lettuce')+'.webp'];
 if(plants.some(p=>!p.water))return ['Your plants are thirsty!','../wilfreds-garden/can.webp'];
 return null;
}
function enter(id){
 visits.add(id);save();
 window.open(base+'/'+id,base?'_blank':'_top');
}
// One gentle idea at a time: help Wilfred, then look for a friend.
function suggest(){
 const needs=gardenNeeds();
 const missing=friends.filter(f=>!found.has(f.id));
 const here=missing.find(f=>!!f.night===night);
 let idea;
 if(needs)idea=[...needs,()=>enter('wilfreds-garden')];
 else if(here)idea=['Find the '+here.name.toLowerCase(),here.id+'.webp',()=>clue(here)];
 else if(missing.length)idea=[night?'Who comes out by day?':'Who comes out at night?',missing[0].id+'.webp',()=>setTime(!night)];
 else idea=['Grow a snack for Wilfred','../carrot-quest/front.webp',()=>enter('wilfreds-garden')];
 $('quest').hidden=false;
 $('quest').querySelector('span').textContent=idea[0];
 $('quest').querySelector('img').src=idea[1];
 $('quest').onclick=idea[2];
}
function clue(friend){
 if(!!friend.night!==night)setTime(!night,true);
 centerAt(friend.x/100);
 const holidayClues={butterfly:'Look beside the Christmas tree.',lady:'Look by the orange flowers in the snow.'};
 say(christmas&&holidayClues[friend.id]||friend.hint,friend.y>60);
 const target=$('find-'+friend.id);
 target.classList.add('hinted');
 target.focus({preventScroll:true});
}
function showTime(){
 const evening=$('evening');
 // Load the night picture the first time it is needed, then fade to it.
 if(night&&!evening.getAttribute('src')){
  evening.onload=()=>document.documentElement.classList.toggle('night',night);
  evening.onerror=()=>evening.removeAttribute('src'); // Try again on the next switch.
  evening.src=christmas?'christmas-night.webp':'night.webp';
 }
 document.documentElement.classList.toggle('night',night&&evening.complete&&evening.naturalWidth>0);
 const label=night?'Switch to day':'Switch to night';
 $('time').title=label;$('time').setAttribute('aria-label',label);
 $('time').querySelector('use').setAttribute('href',night?'#sun':'#moon');
 music.time(night);
}
function setTime(value,quiet=false){
 clearMessage();
 night=value;
 try { sessionStorage.setItem('kidgarden-hub-time',night?'night':'day') } catch {}
 showTime();refresh();
 if(!quiet)say(night?'Good night, garden!':'Good morning, garden!');
}
$('time').onclick=()=>setTime(!night);
const music=createMusic(playing=>{
 $('music').classList.toggle('off',!playing);
 const label=playing?'Turn off music':'Play music';
 $('music').title=label;$('music').setAttribute('aria-label',label);
});
$('music').onclick=()=>{
 tuneful=!music.playing;save();
 if(tuneful)music.play();else music.stop();
};
// Browsers allow sound only after a tap or key press, so the first one anywhere starts the tune.
for(const name of ['pointerup','click','keydown'])window.addEventListener(name,e=>{
 if(tuneful&&!music.playing&&!(e.target instanceof Element&&e.target.closest('#music')))music.play();
},true);
document.addEventListener('visibilitychange',()=>music.hide(document.hidden));
window.addEventListener('pagehide',()=>music.hide(true));
window.addEventListener('pageshow',()=>music.hide(document.hidden));
function motion(){
 document.documentElement.classList.toggle('still',paused);
 const label=paused?'Play motion':'Pause motion';
 $('motion').title=label;$('motion').setAttribute('aria-label',label);
 $('motion').querySelector('path').setAttribute('d',paused?'M6 4v16l13-8Z':'M8 5v14m8-14v14');
}
$('motion').onclick=()=>{paused=!paused;motion();save()};
motion();
let timer;
const message=$('message');
function clearMessage(){
 clearTimeout(timer);
 message.hidden=true;
 message.replaceChildren();
 document.querySelector('.hinted')?.classList.remove('hinted');
}
function say(text,high=false,friend=null){
 clearMessage();
 message.classList.toggle('high',high);
 message.classList.toggle('discovery',!!friend);
 if(friend){
  picture(friend.id,message);
  const caption=node('span',message);
  node('strong',caption,'',text);
  node('span',caption,'',friend.fact);
 }else message.textContent=text;
 message.hidden=false;
 timer=setTimeout(clearMessage,friend?7500:4800);
}
function bloom(x,y){
 const flower=icon('daisy',scene);flower.classList.add('bloom');
 flower.style.left=x+'px';flower.style.top=y+'px';setTimeout(()=>flower.remove(),1600);
}
function picture(id,parent){
 const img=node('img',parent);img.src=id+'.webp';img.alt='';img.draggable=false;
}
for(const friend of friends){
 const {id,name,x,y,hello,fact}=friend;
 const b=node('button',$('friends'),'bug');b.id='find-'+id;b.dataset.bug=id;
 b.style.setProperty('--x',x+'%');b.style.setProperty('--y',y+'%');picture(id,b);
 b.onclick=()=>{
  const first=!found.has(id);
  found.add(id);save();refresh();music.chime();
  const cx=b.offsetLeft,cy=b.offsetTop;
  if(!paused)for(let i=0;i<5;i++)bloom(cx+54*Math.cos(i*1.257),cy+54*Math.sin(i*1.257));
  const title=!first?hello:found.size===friends.length?'You found all six friends!':name+' found!  ·  '+found.size+' of '+friends.length;
  say(title,y>60,friend);
 };
}
for(let i=0;i<48;i++){
 const flake=node('i',$('air'),'flake');
 flake.style.left=(i*37%100)+'%';
 flake.style.animationDelay=(-i*1.29)+'s';
 flake.style.animationDuration=(8+i%7)+'s';
}
for(let i=0;i<19;i++){
 const mote=node('i',$('air'),'pollen');
 mote.style.left=(i*37%95)+'%';mote.style.top=(25+i*29%73)+'%';
 mote.style.animationDelay=(-i*.57)+'s';
}
for(let i=0;i<2;i++)node('i',$('air'),'ring').style.animationDelay=(-i*2)+'s';
// Keep reflections on the lake, with smaller lights along the path after dark.
for(const [i,[x,y]] of [[84,40],[88,43],[92,39],[95,42],[76,73],[88,81]].entries()){
 const glint=node('i',$('air'),'glint');
 glint.style.left=x+'%';glint.style.top=y+'%';
 glint.style.animationDelay=(-i*.83)+'s';
}
function startPanel(title){
 clearMessage();
 $('title').textContent=title;content.replaceChildren();
}
function openPanel(){panel.showModal();panel.scrollTop=0;$('close').focus({preventScroll:true})}
function links(items){
 const list=node('div',content,'routes');
 for(const [id,label,symbol,color] of items){
  const a=node('a',list);route(a,id);
  const disc=node('i',a);disc.style.setProperty('--tint',color);icon(symbol,disc);
  node('span',a,'',label);icon(visits.has(id)?'tick':'arrow',a);
 }
}
$('journal').onclick=()=>{
 startPanel('Journal');
 const switcher=node('button',content,'season-switch',christmas?'Visit the regular garden':'Visit the Christmas garden');
 switcher.onclick=()=>{
  christmas=!christmas;
  gardenSeason.choose(christmas);
  panel.close();showSeason();showTime();refresh();
  centerAt(christmas ? .65 : .5);
 };
 if(christmas)node('button',content,'season-hunt','Decorate the Christmas tree').onclick=()=>{
  panel.close();showHunt();
 };
 node('p',content,'',found.size===friends.length?'You found all six animal friends!':'Six animal friends live in the garden. Three come out by day and three at night.');
 const shelf=node('div',content,'finds');
 for(const friend of friends){
  const done=found.has(friend.id);
  const button=node('button',shelf,'find'+(done?'':' missing'));
  picture(friend.id,button);node('strong',button,'',friend.name);
  node('small',button,'',done?friend.fact:friend.night?'Night friend. Get a clue':'Day friend. Get a clue');
  button.onclick=()=>{
   panel.close();
   if(done){if(!!friend.night!==night)setTime(!night,true);centerAt(friend.x/100);say(friend.hello)}
   else clue(friend);
  };
 }
 node('h3',content,'','Places visited');
 if(visits.size)links([...visits].reverse().map(id=>destinations.find(d=>d[0]===id)));
 else node('p',content,'','Visit a place on the map to add it here.');
 node('button',content,'back','Back to the garden').onclick=()=>panel.close();
 openPanel();
};
$('close').onclick=()=>panel.close();
panel.onclick=e=>{
 if(e.target!==panel)return;
 const b=panel.getBoundingClientRect();
 if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)panel.close();
};
function arrows(){
 $('left').hidden=viewport.scrollLeft<3;
 $('right').hidden=viewport.scrollLeft+viewport.clientWidth>=scene.offsetWidth-3;
}
function centerAt(fraction,instant=false){
 viewport.scrollTo({left:scene.offsetWidth*fraction-viewport.clientWidth/2,behavior:instant||paused?'instant':'smooth'});
 arrows();
}
function pan(sign){
 const width=viewport.clientWidth, end=scene.offsetWidth-width;
 const step=Math.min(width*.85,scene.offsetWidth*.335);
 const goal=viewport.scrollLeft+sign*step;
 const edge=sign>0?end:0;
 const left=Math.abs(edge-goal)<width*.45?edge:goal;
 viewport.scrollTo({left,behavior:paused?'instant':'smooth'});
}
$('left').onclick=()=>pan(-1);$('right').onclick=()=>pan(1);
viewport.addEventListener('scroll',arrows,{passive:true});
window.addEventListener('keydown',e=>{
 if(panel.open||e.altKey||e.metaKey||e.ctrlKey)return;
 if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();pan(e.key==='ArrowLeft'?-1:1)}
 if(e.key==='Home')centerAt(.5);
});
let drag=null,suppress=false;
viewport.addEventListener('pointerdown',e=>{
 suppress=false;
 if(e.pointerType==='mouse'&&e.button===0)drag={x:e.clientX,left:viewport.scrollLeft};
});
viewport.ondragstart=()=>false;
viewport.addEventListener('pointermove',e=>{
 if(!drag||!e.buttons||viewport.clientWidth>=scene.offsetWidth)return;
 if(Math.abs(e.clientX-drag.x)>5){
  suppress=true;viewport.setPointerCapture(e.pointerId);viewport.classList.add('moving');
  viewport.scrollLeft=drag.left+drag.x-e.clientX;
 }
});
for(const name of ['pointerup','pointercancel','blur'])window.addEventListener(name,()=>{
 drag=null;viewport.classList.remove('moving');
});
viewport.addEventListener('click',e=>{
 if(suppress&&e.detail){e.stopPropagation();e.preventDefault();suppress=false;return}
 if(e.target===scene){
  const box=scene.getBoundingClientRect();
  bloom(e.clientX-box.left,e.clientY-box.top);
 }
},true);
window.addEventListener('resize',()=>centerAt(christmas ? .55 : .5,true));
// The tree lives in the painting. The three decorations reflect visits to other games.
const fir=$('fir');
const hunts=[
 ['carrot-quest','Look on Wilfred’s cage'],
 ['wilfreds-garden','Search Wilfred’s Garden'],
 ['coloring-game','Paint the star in the Art Studio']
];
function showSeason(){
 document.documentElement.classList.toggle('christmas',christmas);
 $('morning').alt=christmas?'A snowy path leads from Wilfred’s treehouse past a greenhouse and a Christmas tree to the lake and pond.':'A path winds from the treehouse and vegetable beds past a greenhouse to a mountain lake and a lily pond.';
 $('morning').src=christmas?'christmas-day.webp':'day.webp';
 $('evening').removeAttribute('src');
 fir.hidden=!christmas;
 music.season(christmas);
}
function decorate(){
 const count=gardenSeason.colors.filter(gardenSeason.found).length;
 for(const color of gardenSeason.colors)fir.querySelector('.'+color).hidden=!gardenSeason.found(color);
 fir.querySelector('span').textContent=count===3?'★ 3/3':count+'/3';
 fir.classList.toggle('complete',count===3);
 fir.setAttribute('aria-label','Christmas tree, '+count+' of 3 ornaments. Get clues');
}
function showHunt(){
 const complete=gardenSeason.colors.every(gardenSeason.found);
 startPanel(complete?'Merry Christmas!':'Trim the tree');
 node('p',content,'',complete?'You found all three ornaments! Look for the glowing star on top.':'Find three ornaments to hang on the tree. Tap a clue to go there.');
 const list=node('div',content,'routes ornaments');
 hunts.forEach(([id,clue],i)=>{
  const color=gardenSeason.colors[i];
  const a=node('a',list);route(a,id);
  node('i',a,color);node('span',a,'',clue);
  icon(gardenSeason.found(color)?'tick':'arrow',a);
 });
 node('button',content,'back','Back to the tree').onclick=()=>{panel.close();centerAt(.65)};
 openPanel();
}
fir.onclick=()=>{music.chime();showHunt()};
function arrive(){
 // A page restored with Back may predate the latest switch in this tab.
 if(gardenSeason.active()!==christmas){
  christmas=gardenSeason.active();
  showSeason();showTime();
 }
 refresh();
 const color=christmas&&gardenSeason.homecoming();
 if(!color)return;
 centerAt(.65,true);
 say(gardenSeason.colors.every(gardenSeason.found)?'Merry Christmas! You decorated the whole tree!':'Your '+color+' ornament is on the tree!');
}
window.addEventListener('pageshow',arrive);
centerAt(christmas ? .55 : .5,true);showSeason();showTime();arrive();
if(tuneful){music.play();music.hide(document.hidden)}
