'use strict';
const $ = id => document.getElementById(id);
const viewport=$('viewport'), scene=$('scene'), panel=$('panel'), content=$('content');
const destinations=[
 ['games','Games','games','#735bb7'],
 ['explore','Explore Garden','search','#237549'],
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
const bugs=[
 ['bee','Bee',34,47,'Look in the yellow flowers near the greenhouse.'],
 ['butterfly','Butterfly',70,28,'Look by the apple tree near the lake.'],
 ['lady','Ladybug',56,84,'Look for little spots by the orange flowers.']
];
const base=location.protocol==='file:'?'https://www.kid.garden':'';
const storageKey='kidgarden-hub-v1';
let saved={};
try { saved=JSON.parse(localStorage.getItem(storageKey))||{} } catch {}
const found=new Set(bugs.filter(([key])=>Array.isArray(saved.found)&&saved.found.includes(key)).map(b=>b[0]));
const visits=new Set(destinations.filter(([key])=>Array.isArray(saved.visits)&&saved.visits.includes(key)).map(d=>d[0]));
let paused=typeof saved.paused==='boolean'?saved.paused:matchMedia('(prefers-reduced-motion:reduce)').matches;
function save(){
 try { localStorage.setItem(storageKey,JSON.stringify({found:[...found],visits:[...visits],paused})) } catch {}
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
places.forEach(a=>route(a,a.getAttribute('href').slice(1)));
function refresh(){
 $('count').textContent=found.size+'/3';
 $('journal').setAttribute('aria-label','My finds, '+found.size+' of 3 tiny friends found');
 places.forEach(a=>a.classList.toggle('been',visits.has(a.dataset.path)));
 for(const [id,name] of bugs){
  const b=$('find-'+id);
  b.classList.toggle('found',found.has(id));
  b.setAttribute('aria-label',name+(found.has(id)?', found':''));
 }
}
function motion(){
 document.documentElement.classList.toggle('still',paused);
 const label=paused?'Play motion':'Pause motion';
 $('motion').title=label;$('motion').setAttribute('aria-label',label);
 $('motion').querySelector('path').setAttribute('d',paused?'M6 4v16l13-8Z':'M8 5v14m8-14v14');
}
$('motion').onclick=()=>{paused=!paused;motion();save()};
motion();
let timer;
function say(text){
 clearTimeout(timer);$('message').textContent=text;$('message').hidden=false;
 timer=setTimeout(()=>$('message').hidden=true,3600);
}
function bloom(x,y){
 const flower=icon('daisy',scene);flower.classList.add('bloom');
 flower.style.left=x+'px';flower.style.top=y+'px';setTimeout(()=>flower.remove(),1600);
}
for(const [id,name,x,y] of bugs){
 const b=node('button',$('friends'),'bug');b.id='find-'+id;b.dataset.bug=id;
 b.style.setProperty('--x',x+'%');b.style.setProperty('--y',y+'%');icon(id,b);
 b.onclick=()=>{
  const first=!found.has(id);
  found.add(id);save();refresh();
  const cx=b.offsetLeft,cy=b.offsetTop;
  if(!paused)for(let i=0;i<5;i++)bloom(cx+54*Math.cos(i*1.257),cy+54*Math.sin(i*1.257));
  say(first?(found.size===3?'You found all three friends!':name+' found!  ·  '+found.size+' of 3'):
   {bee:'Buzz, buzz! The bee is visiting the flowers.',lady:'Can you count the spots on my back?',butterfly:'Follow my wings to the apple tree!'}[id]);
 };
}
for(let i=0;i<19;i++){
 const mote=node('i',$('air'),'pollen');
 mote.style.left=(i*37%95)+'%';mote.style.top=(25+i*29%73)+'%';
 mote.style.animationDelay=(-i*.57)+'s';
}
for(let i=0;i<2;i++)node('i',$('air'),'ring').style.animationDelay=(-i*2)+'s';
function startPanel(title){
 $('message').hidden=true;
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
$('all').onclick=()=>{
 startPanel('All activities');
 for(const [title,items] of [['Play',destinations.slice(2,10)],['Create',destinations.slice(10,12)],['Explore',[destinations[1],...destinations.slice(12)]]]){
  node('h3',content,'',title);links(items);
 }
 openPanel();
};
$('journal').onclick=()=>{
 startPanel('My finds');
 node('p',content,'',found.size===3?'You found all three tiny friends!':'Find three tiny friends in the garden. Tap a picture for a clue.');
 const shelf=node('div',content,'finds');
 for(const [id,name,x,,hint] of bugs){
  const done=found.has(id);
  const button=node('button',shelf,'find'+(done?'':' missing'));
  icon(id,button);node('strong',button,'',name);node('small',button,'',done?'Found ✓':'Get a clue');
  button.onclick=()=>{panel.close();centerAt(x/100);say(hint)};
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
window.addEventListener('resize',()=>centerAt(.5,true));
window.addEventListener('pageshow',refresh);
centerAt(.5,true);refresh();
