'use strict';
const $=id=>document.getElementById(id);
const view=$('window'), world=$('world'), modal=$('detail'), photo=$('photo');
const svg=name=>'<svg aria-hidden="true"><use href="#'+name+'"/></svg>';
const bee='bee.webp', friends='friends.webp';
const bunny='bunny.webp', grazing='grazing.webp';
let guided=false;
// Position in the panorama as fractions of its natural size.
const snack={left:.311,top:.349,width:.106};
const pages=[
 {name:'Bumblebee',spot:[19,40],hit:[15,39,13,15],shots:[
  [bee,3,1,0,0,'A sip of nectar','A bumblebee lands on an apple blossom. It reaches deep inside for a sweet drink called nectar.','Can you find its long tongue?','Follow the bee','A bumblebee reaching into a pink apple blossom.'],
  [bee,3,1,1,0,'A dusting of pollen','The bee brushes past the flower’s pollen makers, called anthers. Tiny grains of pollen catch on its hairs.','Move the glass over its leg. See the yellow specks?','Next flower','Yellow pollen grains clinging to the hairs on a bee’s leg.'],
  [bee,3,1,2,0,'That’s pollination!','At the next apple blossom, some pollen rubs off on the sticky tip, called the stigma. Moving pollen from an anther to a stigma is pollination.','After pollination, the flower can make seeds and grow into an apple.','Back to garden','Pollen on the green sticky tip of a new blossom.']]},
 {name:'Monarch butterfly',spot:[35,24],hit:[30,25,10,13],shots:[[friends,2,2,0,0,'A curly straw','A monarch butterfly sips nectar through a long tube called a proboscis. When the butterfly is done, the tube curls up.','Can you spot the tiny spiral by its head?','Back to garden','A monarch butterfly with a coiled feeding tube.']]},
 {name:'Guinea pigs',spot:[21,62],hit:[18.5,75,32,31],shots:[[grazing,1,1,0,0,'Lunch for two','Guinea pigs have teeth that keep growing. Chewing grass and hay helps wear their teeth down.','Can you follow each blade of grass up to a tiny mouth?','Back to garden','Two guinea pigs nibbling long blades of fresh grass.']]},
 {name:'Pond frog',spot:[77,53],hit:[83,54,12,12],shots:[[friends,2,2,1,0,'Ready to leap','A frog folds its long back legs up tight. When it pushes off, those legs straighten out and launch it into the air.','Find the bend in its back leg. Can you crouch like a frog?','Back to garden','Green frog crouched on a lily pad.']]},
 {name:'Under the log',spot:[75,76],hit:[82,80,30,19],shots:[[friends,2,2,1,1,'A tiny suit of armor','Pill bugs hide in damp places under logs. When one feels threatened, it can curl into a ball to protect its soft belly.','Can you find the one curled up like a marble?','Back to garden','Two small pill bugs under a log, one rolled into a ball.']]},
 {name:'Garden bunny',spot:[43.3,40.5],hit:[36.4,44.5,12.7,22],shots:[
  [bunny,1,1,0,0,'A clover snack','Look by the bush! A little rabbit has found some clover. It nibbles a leaf while the stem is still growing in the grass.','Can you spot the curved stem under the bunny’s nose?','Back to garden','A brown bunny nibbling a clover leaf beside the bush.']]}
];
let seen=new Set(), current=0, step=0, zoom=1, magnified=null, point, bounds, drag;
const storageKey='kidgarden-explore-v1';
try{seen=new Set(JSON.parse(localStorage.getItem(storageKey)||'[]').filter(n=>pages[n]))}catch{}
const clamp=(n,a,b)=>Math.min(b,Math.max(a,n));
const spotButtons=pages.map((item,i)=>{
 const [x,y,w,h]=item.hit;
 const direct=document.createElement('button');
 direct.className='area'; direct.tabIndex=-1;direct.setAttribute('aria-hidden','true');
 direct.style.cssText='left:'+x+'%;top:'+y+'%;width:'+w+'%;height:'+h+'%';
 const pin=document.createElement('button');
 pin.className='spot'+(i===0?' bee':'');
 pin.style.cssText='left:'+item.spot[0]+'%;top:'+item.spot[1]+'%;--offset:-'+(i*.47)+'s';
 pin.innerHTML='<i></i><b>'+(i?item.name:svg('glass')+'Follow the bee')+'</b>';
 pin.onclick=direct.onclick=()=>{if(!magnified)openStory(i)};
 world.append(direct,pin);return pin;
});
function refresh(){
 spotButtons.forEach((pin,i)=>{
  pin.classList.toggle('done',seen.has(i));
  pin.querySelector('i').innerHTML=seen.has(i)?svg('check'):'';
  pin.setAttribute('aria-label',(i?pages[i].name:'Follow the bee')+(seen.has(i)?', found':''));
 });
 $('count').textContent=seen.size+' / '+pages.length;
 $('journal').setAttribute('aria-label','Discovery book, '+seen.size+' of '+pages.length+' found');
 hint();
}
function widescreen(){return view.clientWidth/view.clientHeight>=1.27}
function hint(){
 $('hint').textContent=magnified===view?'Move the glass for a 3× view':
 seen.size===pages.length?'All found! Open your book':
 guided?'Tap a glowing spot':zoom>1?'Drag to look around':'Tap to get closer';
}
function size(first=false){
 const w=view.clientWidth,h=view.clientHeight;
 const center=first?[w/h>=1.27 ? .5 : .20,.5]:[(view.scrollLeft+w/2)/world.offsetWidth,(view.scrollTop+h/2)/world.offsetHeight];
 const width=Math.max(w,h*1672/941)*zoom;
 world.style.width=width+'px';world.style.height=width*941/1672+'px';
 paint($('snack'),{url:bunny,sw:width*snack.width,sh:width*snack.width,x:width*snack.left,y:width*941/1672*snack.top});
 view.scrollLeft=center[0]*width-w/2;view.scrollTop=center[1]*world.offsetHeight-h/2;
 $('out').disabled=zoom<=1;$('in').disabled=zoom>=2.5;hint();
}
function setZoom(n){zoom=clamp(zoom+n,1,2.5);size()}
$('clues').onclick=()=>{
 guided=!guided;
 world.classList.toggle('guided',guided);
 $('clues').setAttribute('aria-pressed',String(guided));
 $('clueText').textContent=guided?'Hide clues':'Show clues';
 hint();
};
// A tap on scenery brings that spot closer. Tapping a friend opens its story.
let tapStart=null;
view.addEventListener('pointerdown',e=>{
 tapStart=magnified||e.button!==0?null:[e.clientX,e.clientY];
});
view.addEventListener('pointercancel',()=>tapStart=null);
view.addEventListener('click',e=>{
 const start=tapStart;tapStart=null;
 if(!start||magnified||modal.open||e.target!==world&&e.target!==view)return;
 if(Math.hypot(e.clientX-start[0],e.clientY-start[1])>6)return;
 const box=view.getBoundingClientRect();
 const x=(e.clientX-box.left+view.scrollLeft)/world.offsetWidth;
 const y=(e.clientY-box.top+view.scrollTop)/world.offsetHeight;
 setZoom(.5);
 view.scrollLeft=x*world.offsetWidth-view.clientWidth/2;
 view.scrollTop=y*world.offsetHeight-view.clientHeight/2;
 view.focus({preventScroll:true});
});
view.addEventListener('keydown',e=>{
 if(magnified||modal.open||e.altKey||e.ctrlKey||e.metaKey)return;
 const delta={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];
 if(delta){
  e.preventDefault();
  if(zoom===1)setZoom(.5);
  view.scrollLeft+=delta[0]*view.clientWidth*.12;
  view.scrollTop+=delta[1]*view.clientHeight*.12;
 }else if(e.key==='Home'){e.preventDefault();zoom=1;size(true)}
});
$('out').onclick=()=>setZoom(-.5);$('in').onclick=()=>setZoom(.5);
view.addEventListener('pointerdown',e=>{
 if(magnified||e.pointerType!=='mouse'||e.button!==0)return;
 drag={x:e.clientX,y:e.clientY,left:view.scrollLeft,top:view.scrollTop};
});
view.addEventListener('pointermove',e=>{
 if(!drag||!e.buttons||magnified)return;
 if(Math.hypot(drag.x-e.clientX,drag.y-e.clientY)>5){
  view.setPointerCapture(e.pointerId);view.scrollLeft=drag.left+drag.x-e.clientX;view.scrollTop=drag.top+drag.y-e.clientY;
 }
});
for(const evt of ['pointerup','pointercancel'])window.addEventListener(evt,()=>drag=null);
// Use the same coordinates in the panorama, the book and both lenses.
function paint(el,{url,sw,sh,x,y},k=1,dx=0,dy=0){
 const layers=[];
 function add(image,left,top,w,h){
  layers.push([image,(left*k+dx)+'px '+(top*k+dy)+'px',w*k+'px '+h*k+'px']);
 }
 if(url===bunny || url==='garden.webp'){
  const full=url!==bunny;
  const side=full?sw*snack.width:sw;
  const bx=full?x+sw*snack.left:x,by=full?y+sh*snack.top:y;
  add('url('+bunny+')',bx,by,side,side);
  add('radial-gradient(ellipse closest-side,rgba(23,16,3,.86),rgba(24,20,4,.52) 51%,transparent)',bx+.035*side,by+.735*side,1.09*side,.275*side);
  if(!full && el!==$('snack')){
   const panorama=side/snack.width;
   add('url(garden.webp)',bx-snack.left*panorama,by-snack.top*panorama*941/1672,panorama,panorama*941/1672);
  }
 }
 if(url!==bunny)add('url('+url+')',x,y,sw,sh);
 el.style.backgroundImage=layers.map(layer=>layer[0]).join(',');
 el.style.backgroundPosition=layers.map(layer=>layer[1]).join(',');
 el.style.backgroundSize=layers.map(layer=>layer[2]).join(',');
}
function tile(el,shot){
 const [url,cols,rows,c,r]=shot;
 const w=el.clientWidth,h=el.clientHeight;
 if(url===bunny){
  const margin=el.id==='picture'?Math.min(64,h*.18):0;
  const side=Math.min(w*.96,h-margin)*.97;
  const rect={url,sw:side,sh:side,x:(w-side)/2,y:(h-side-margin)/2};
  paint(el,rect);
  return rect;
 }
 if(url===grazing){
  const side=Math.max(w,h);
  const rect={url,sw:side,sh:side,x:clamp(w*.5-side*.57,w-side,0),y:(h-side)*.52};
  paint(el,rect);return rect;
 }
 const imageW=url===bee?1536:1254,imageH=url===bee?1024:1254;
 const s=Math.max(w/(imageW/cols-5),h/(imageH/rows-5));
 const sw=s*imageW,sh=s*imageH,x=w/2-(c+.5)*sw/cols,y=h/2-(r+.5)*sh/rows;
 const rect={url,sw,sh,x,y};
 paint(el,rect);
 return rect;
}
const lensPower=3;
const lens=document.createElement('div');lens.className='lens';lens.setAttribute('aria-hidden','true');
const label=photo.querySelector('.zoomLabel');
function endLens(){
 if(!magnified)return;
 if(magnified===view)spotButtons.forEach(b=>b.tabIndex=0);
 magnified.classList.remove('glass');magnified=null;lens.remove();
 $('loupe').setAttribute('aria-pressed','false');
 $('loupe').setAttribute('aria-label','Magnifying glass');
 photo.setAttribute('aria-pressed','false');label.innerHTML=svg('glass')+'Magnify';
 photo.setAttribute('aria-label','Magnify. '+pages[current].shots[step][9]);hint();
}
function place(x,y){
 const full=magnified===view;
 const w=magnified.clientWidth,h=magnified.clientHeight;
 const rad=lens.getBoundingClientRect().width/2;
 const [a,b]=full?[view.scrollLeft,view.scrollTop]:[0,0];
 const rect=world.getBoundingClientRect();
 const img=full?{url:'garden.webp',sw:rect.width,sh:rect.height,x:-a,y:-b}:bounds;
 // One shared center for the glass and the source sample, even near an edge.
 const inset=rad/lensPower;
 const cx=clamp(x,inset,w-inset),cy=clamp(y,inset,h-inset);
 point={x:cx,y:cy};
 lens.style.left=cx+'px';lens.style.top=cy+'px';
 paint(lens,img,lensPower,rad-cx*lensPower,rad-cy*lensPower);
}
function toggleLens(el,x,y){
 if(magnified===el){endLens();return}
 endLens();magnified=el;el.classList.add('glass');
 (el===view?$('loupe'):photo).setAttribute('aria-pressed','true');
 if(el===photo){label.innerHTML=svg('minus')+'Put away';photo.setAttribute('aria-label','Move the magnifier with arrow keys. Press again to put away.')}
 (el===view?view.parentElement:photo).append(lens);
 if(el===view){$('loupe').setAttribute('aria-label','Put away the magnifying glass');view.focus({preventScroll:true});spotButtons.forEach(b=>b.tabIndex=-1)}
 place(x??el.clientWidth/2,y??el.clientHeight/2);hint();
}
$('loupe').onclick=()=>{
 const x=world.offsetWidth*.149-view.scrollLeft,y=world.offsetHeight*.374-view.scrollTop;
 const visible=x>0&&x<view.clientWidth&&y>0&&y<view.clientHeight;
 toggleLens(view,visible?x:undefined,visible?y:undefined);
};
function moveLens(e){
 const rect=magnified.getBoundingClientRect();
 place((e.clientX-rect.left)*magnified.clientWidth/rect.width,
       (e.clientY-rect.top)*magnified.clientHeight/rect.height);
}

for(const surface of [view,photo]){
 surface.addEventListener('pointerdown',e=>{
  if(magnified!==surface||label.contains(e.target))return;
  moveLens(e);
  if(surface.setPointerCapture && e.isTrusted)surface.setPointerCapture(e.pointerId);
 });
 surface.addEventListener('pointermove',e=>{
  if(magnified===surface&&!label.contains(e.target))moveLens(e);
 });
 surface.addEventListener('keydown',e=>{
  if(magnified!==surface)return;
  const dir={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];
  if(dir){e.preventDefault();place(point.x+dir[0]*15,point.y+dir[1]*15)}
 });
}
photo.onclick=e=>{
 if(magnified===photo){
  if(!e.detail||label.contains(e.target))endLens();
 }else{toggleLens(photo);if(e.detail&&!label.contains(e.target))moveLens(e)}

};
view.addEventListener('scroll',()=>{if(magnified===view)place(point.x,point.y)});
window.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&magnified){e.preventDefault();endLens()}
});
function show(isStory){
 endLens();
 $('entries').hidden=isStory;$('story').hidden=!isStory;
 modal.setAttribute('aria-labelledby',isStory?'heading':'bookTitle');
 if(!modal.open)modal.showModal();
 modal.scrollTop=0;
}
function openStory(i){
 current=i;step=0;show(true);render();
}
function render(){
 endLens();
 const item=pages[current],shot=item.shots[step];
 $('kicker').textContent=current===0?'Follow the bee   ·   '+(step+1)+' of 3':item.name;
 $('heading').textContent=shot[5];$('body').textContent=shot[6];$('question').textContent=shot[7];
 $('prev').hidden=step===0;$('next').textContent=shot[8];
 photo.setAttribute('aria-label','Magnify. '+shot[9]);
 bounds=tile($('picture'),shot);
 if(step===item.shots.length-1){seen.add(current);try{localStorage.setItem(storageKey,JSON.stringify([...seen]))}catch{}refresh()}
 modal.scrollTop=0;
}
$('journal').onclick=()=>{
 show(false);$('list').replaceChildren();
 $('summary').textContent=seen.size===pages.length?'You found them all! Pick a friend to visit again.':'You’ve found '+seen.size+' of '+pages.length+'. Pick a discovery to look closer.';
 pages.forEach((p,i)=>{
  const b=document.createElement('button');b.innerHTML='<span></span>'+p.name+svg(seen.has(i)?'check':'glass');
  b.setAttribute('aria-label',p.name+(seen.has(i)?', found':''));
  b.onclick=()=>{openStory(i);$('close').focus()};$('list').append(b);tile(b.firstChild,p.shots[0]);
 });
};
$('prev').onclick=()=>{step--;render();if(!step)$('next').focus()};
$('next').onclick=()=>{if(step+1<pages[current].shots.length){step++;render()}else modal.close()};
$('close').onclick=()=>modal.close();
modal.addEventListener('close',endLens);
modal.addEventListener('click',e=>{if(e.target===modal)modal.close()});
new ResizeObserver(()=>{if(modal.open&&!$('story').hidden){bounds=tile($('picture'),pages[current].shots[step]);if(magnified===photo)place(point.x,point.y)}}).observe(photo);
window.addEventListener('resize',()=>{endLens();size()});
size(true);refresh();
