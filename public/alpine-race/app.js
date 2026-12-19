const $=id=>document.getElementById(id),sky=$('sky'),hud=$('hud'),c=hud.getContext('2d');
const lake=new Image(),island=new Image(),sound=createFalconAudio();
let race=createRace(),state='intro',prior='intro',countdown=3,muted=false,loaded=false,world=null;
let W,H,focus,lift,prev=0,elapsed=0,best=Infinity;
const storage='kidgarden:alpine-lake:v1';
try{best=Number(localStorage.getItem(storage))||Infinity}catch{}
const touch=matchMedia('(pointer:coarse)').matches||navigator.maxTouchPoints>0;
document.body.classList.toggle('touch',touch);
if(touch)$('how').textContent='Drag the left stick to steer. Hold Boost to speed up.';
const keys=new Set(),stick=$('stick');
let joy={x:0,y:0},boostHeld=false;
function resize(){
 W=innerWidth;H=innerHeight;
 const dpr=Math.min(devicePixelRatio||1,1.8);
 hud.width=Math.round(W*dpr);hud.height=Math.round(H*dpr);c.setTransform(dpr,0,0,dpr,0,0);
 // The view keeps the 2D game's framing: this focal length, and Pip 12 m ahead of the camera.
 focus=Math.min(H*1.04,W*.82);lift=H*.235*12/focus;
 if(world){world.resize(W,H,dpr,focus,lift);paint()}
}
// One picture: the 3D lake, then the words over it.
function paint(){
 c.clearRect(0,0,W,H);
 world.render({intro:state==='intro',race,t:elapsed});
 if(state==='intro')introText();else courseText();
}
function resetPad(){
 keys.clear();joy={x:0,y:0};boostHeld=false;stick.firstElementChild.style.transform='';$('boost').classList.remove('held');
}
function change(s){
 state=s;document.body.dataset.view=s;
 $('veil').hidden=!['paused','finished'].includes(s);
 $('resume').hidden=s!=='paused';
 $('restart').textContent=s==='paused'?'Restart':'Race again';
 if(s==='paused'||s==='finished'||s==='intro'){sound.stop();resetPad()}
 if(s==='countdown'||s==='racing'){if(!muted)sound.play()}
 if(s==='paused'){$('title').textContent='Flight paused';$('results').textContent='Fly through the gold rings to refill boost.';$('resume').focus()}
 if(s==='finished')$('restart').focus();
}
function start(){
 if(!loaded)return;
 resetPad();race=createRace();countdown=3;change('countdown');prev=performance.now();
}
function finish(){
 const me=race.birds[0],ranking=finalStandings(race),place=ranking.findIndex(b=>b.i===0);
 const record=me.time<best;
 if(record){best=me.time;try{localStorage.setItem(storage,String(best))}catch{}}
 $('title').textContent=['You won!','Second place','Third place'][place];
 $('results').innerHTML=ranking.map((b,i)=>'<div '+(b.i?'':'style="color:#ffdc89"')+'><span>'+(i+1)+' &nbsp; '+names[b.i]+(b.i?'':' (you)')+'</span><span>'+(b.time!==null?clock(b.time):Math.ceil(lengthM-b.d)+' m left')+'</span></div>').join('')+
 '<p>'+me.hits+' / 12 rings &nbsp; · &nbsp; '+(record?'New best':'Best')+' '+clock(best)+'</p>';
 change('finished');
}
function pause(){
 if(['racing','countdown'].includes(state)){prior=state;change('paused')}
 else if(state==='paused'){prev=performance.now();change(prior)}
}
$('start').onclick=$('restart').onclick=start;
$('home').onclick=()=>{race=createRace();change('intro');$('start').focus()};
$('pause').onclick=$('resume').onclick=pause;
$('sound').onclick=()=>{
 muted=!muted;$('sound').setAttribute('aria-pressed',String(!muted));
 $('waves').setAttribute('d',muted?'M16 9l6 6M16 15l6-6':'M15 8q5 4 0 8M18 5q8 7 0 14');
 if(muted)sound.stop();else if(state==='racing'||state==='countdown')sound.play();
 $('sound').blur();
};
window.addEventListener('resize',resize);
window.addEventListener('keydown',e=>{
 if(e.altKey||e.ctrlKey||e.metaKey)return;
 if(!e.repeat&&['Escape','KeyP'].includes(e.code)){pause();return}
 if(!e.repeat&&e.code==='KeyR'){start();return}
 if(!e.repeat&&e.code==='Enter'&&state==='intro'&&e.target===document.body){start();return}
 if(!['countdown','racing'].includes(state))return;
 if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code))e.preventDefault();
 keys.add(e.code);
});
window.addEventListener('keyup',e=>keys.delete(e.code));
function leave(){if(['countdown','racing'].includes(state))pause()}
window.addEventListener('blur',leave);document.addEventListener('visibilitychange',()=>{if(document.hidden)leave()});
window.addEventListener('pagehide',()=>{leave();sound.dispose()});
function move(e){
 const r=stick.getBoundingClientRect(),x=(e.clientX-r.left-r.width/2)/(r.width*.32),y=(e.clientY-r.top-r.height/2)/(r.height*.32);
 const len=Math.max(1,Math.hypot(x,y));joy={x:x/len,y:-y/len};
 stick.firstElementChild.style.transform='translate('+joy.x*r.width*.31+'px,'+(-joy.y*r.height*.31)+'px)';
}
stick.onpointerdown=e=>{e.preventDefault();stick.setPointerCapture(e.pointerId);move(e)};
stick.onpointermove=e=>{if(stick.hasPointerCapture(e.pointerId))move(e)};
stick.onlostpointercapture=()=>{joy={x:0,y:0};stick.firstElementChild.style.transform=''};
$('boost').onpointerdown=e=>{e.preventDefault();$('boost').setPointerCapture(e.pointerId);boostHeld=true;$('boost').classList.add('held')};
$('boost').onlostpointercapture=()=>{boostHeld=false;$('boost').classList.remove('held')};
// A held finger is how you steer and boost, so it must not select text, open the
// browser's long-press menu or web search, or start a zoom.
for(const el of [stick,$('boost'),sky])el.addEventListener('touchstart',e=>e.preventDefault(),{passive:false});
document.addEventListener('contextmenu',e=>{if(!e.target.closest('a'))e.preventDefault()});
document.addEventListener('selectstart',e=>e.preventDefault());
for(const name of ['gesturestart','gesturechange','dblclick'])document.addEventListener(name,e=>e.preventDefault());
const held=(a,b)=>Number(keys.has(a)||keys.has(b));
function draw(now){
 const dt=clamp((now-prev)/1000,0,.125);prev=now;
 if(state!=='paused'&&state!=='finished'){
  elapsed+=dt;
  if(state!=='intro'){
   if(state==='countdown'){
    countdown-=dt;
    if(countdown<=0)state=document.body.dataset.view='racing';
   }else{
    const input={x:joy.x||held('ArrowRight','KeyD')-held('ArrowLeft','KeyA'),y:joy.y||held('ArrowUp','KeyW')-held('ArrowDown','KeyS'),boost:!!(boostHeld||keys.has('Space')||held('ShiftLeft','ShiftRight'))};
    const steps=Math.ceil(dt*120);
    for(let j=0;j<steps&&race.birds[0].time===null;j++)updateRace(race,input,dt/steps);
    const p=race.birds[0];sound.frame(p.boost,p.flap>.45?p.phase:null);
   }
  }
  paint();
  if(state!=='intro'&&race.birds[0].time!==null)finish();
 }
 requestAnimationFrame(draw);
}
function failed(why){$('start').textContent='Reload to retry';$('how').textContent=why}
// A lost graphics context pauses the race; the browser restores it and the picture is redrawn.
sky.addEventListener('webglcontextlost',e=>{e.preventDefault();leave()});
sky.addEventListener('webglcontextrestored',()=>{if(world)paint()});
resize();
lake.src='lake.webp';island.src='island.webp';
// scene.js calls this once three.js has loaded.
function boot(createWorld){
 Promise.all([lake.decode(),island.decode()]).then(()=>{
  try{world=createWorld(sky,lake,island)}catch(e){console.error(e);failed('This device could not start the 3D graphics.');return}
  resize();
  loaded=true;$('start').disabled=false;$('start').textContent='Start race';requestAnimationFrame(draw);
 },()=>failed('Could not open the lake images. Please reopen the game.'));
}
