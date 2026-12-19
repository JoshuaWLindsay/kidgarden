'use strict';
const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v)),mix=(a,b,t)=>a+(b-a)*t;
const course=[[0,21],[8,19],[13,15],[4,10],[-8,9],[-15,14],[-9,22],[2,25],[13,19],[9,11],[-4,8],[-1,13]]
 .map(([x,y],i)=>({x,y,d:54*(i+1)}));
const lengthM=course.at(-1).d,radius=5.45;
const names=['Pip','Ember','Jet'],species=['Peregrine falcon','Golden eagle','Common swift'];
const racers=()=>[0,1,2].map(i=>({i,x:[0,-4.6,4.6][i],y:i?22:21,d:0,v:0,dx:0,dy:0,bank:0,phase:i/3,flap:0,tuck:0,energy:1,boost:false,spent:false,gate:0,hits:0,hold:0,time:null}));
function createRace(seed=Math.random()){
 const birds=racers();
 birds[1].paceBias=(seed-.5)*1.2;
 birds[2].paceBias=-birds[1].paceBias;
 return {birds,time:0,note:'',fade:0};
}
function gatePoint(n){
 return n<0?{x:0,y:21,d:0}:course[Math.min(n,course.length-1)];
}
function rival(b,dt,time){
 const swift=b.i===2, side=swift?1:-1;
 const a=gatePoint(b.gate-1),g=gatePoint(b.gate),f=clamp((b.d-a.d)/54,0,1);
 const descent=(a.y-g.y)/6;
 // Independent pacing. The swift gains on flats and climbs, the eagle on dives.
 const pace=swift?23.7-1.85*descent+1.15*Math.sin(time*.95):23.1+3.25*descent-.9*Math.sin(time*.83);
 b.v=mix(b.v,pace+b.paceBias,1-Math.exp(-dt*3.8));
 b.d+=dt*b.v;
 const u=clamp((b.d-a.d)/54,0,1),s=u*u*(3-2*u);
 const nx=mix(a.x,g.x,s)+side*(2.55+.5*Math.cos(time*1.27)+1.55*Math.max(0,1-b.d/50));
 const ny=mix(a.y,g.y,s)+.68+.34*Math.sin(time*2+b.i)+Math.sin(f*Math.PI)*(swift?-.42:1.1);
 b.dx=mix(b.dx,(nx-b.x)/dt,dt*8);b.dy=mix(b.dy,(ny-b.y)/dt,dt*8);
 b.x=nx;b.y=ny;
 b.boost=descent>.65;
}
function updateRace(r,input,dt){
 r.time+=dt;r.fade=Math.max(0,r.fade-dt);
 for(const b of r.birds){
  if(b.time!==null)continue;
  const g=course[b.gate],x=b.x,y=b.y,d=b.d;
  if(b.i)rival(b,dt,r.time);
  else {
   const stalled=b.hold>0;
   b.hold=Math.max(0,b.hold-dt);
   if(!input.boost||b.energy>.31)b.spent=false;
   b.boost=input.boost&&!b.spent&&!stalled;
   b.energy=clamp(b.energy+dt*(b.boost?-.285:.163),0,1);
   if(!b.energy)b.spent=true;
   // A light directional assist makes small steering corrections easier.
   const assist=(delta,axis)=>axis?axis*14:clamp(delta*.29,-3.4,3.4);
   b.dx=mix(b.dx,assist(g.x-b.x,input.x),1-Math.exp(-dt*5.4));
   b.dy=mix(b.dy,assist(g.y-b.y,input.y),1-Math.exp(-dt*5.4));
   b.x=clamp(x+b.dx*dt,-23,23);b.y=clamp(y+b.dy*dt,4.5,32);
   b.v=mix(b.v,(stalled?7:b.boost?34:21)-.19*b.dy,1-Math.exp(-dt*3.3));
   b.d+=dt*b.v;
  }
  b.bank=mix(b.bank,clamp(b.dx*.044,-.61,.61),1-Math.exp(-dt*6.2));
  b.tuck=mix(b.tuck,b.boost?1:0,1-Math.exp(-dt*6));
  const beating=!b.boost&&(b.dy>1.25||Math.sin(r.time*2.4+b.i*2)>(b.i===2?-.2:.38));
  b.flap=mix(b.flap,beating?1:0,1-Math.exp(-dt*10));
  b.phase=(b.phase+dt*[3.15,1.85,5.5][b.i])%1;
  if(b.d>=g.d){
   const frac=(g.d-d)/(b.d-d),dist=Math.hypot(mix(x,b.x,frac)-g.x,mix(y,b.y,frac)-g.y);
   const hit=dist<=radius;
   b.gate++;if(hit)b.hits++;
   if(!b.i){
    r.fade=1.12;
    if(hit){b.energy=Math.min(1,b.energy+.105);r.note='Ring cleared  ·  + boost'}
    else {r.note='Missed ring  ·  slowing down';b.hold=1.47;}
   }
   if(b.gate===course.length){
    b.time=r.time-dt*(1-frac);b.d=lengthM;
   }
  }
 }
}
function order(r){
 return r.birds.slice().sort((a,b)=>a.time!==null||b.time!==null?(a.time??Infinity)-(b.time??Infinity):b.d-a.d);
}
function clock(t){return Math.floor(t/60)+':'+(t%60).toFixed(2).padStart(5,'0')}

// Finish the independent rivals on a copy so the finish frame stays frozen.
function finalStandings(r){
 const copy={...r,birds:r.birds.map(b=>({...b}))};
 while(copy.birds.some(b=>b.time===null)&&copy.time<100){
  updateRace(copy,{x:0,y:0,boost:false},1/120);
 }
 return order(copy);
}
