// Titles, standings and gauges, drawn on a clear canvas above the 3D view.
const tau=Math.PI*2;
function textLine(str,x,y,size,color='#fff',weight='700',font='Arial',align='center'){
 c.save();c.textAlign=align;c.textBaseline='middle';c.font=weight+' '+size+'px '+font;
 c.fillStyle=color;c.shadowColor='#00192999';c.shadowBlur=6;c.shadowOffsetY=2;c.fillText(str,x,y);c.restore();
}
function box(x,y,w,h,r,fill){
 c.beginPath();c.roundRect(x,y,w,h,r);c.fillStyle=fill;c.fill();
}
function introText(){
 const compact=H<500,portrait=W<H*.95;
 const titleSize=Math.min(W*.112,H*.124);
 textLine('A L P I N E    L A K E',W/2,H*(compact?.135:.139),clamp(W*.012,10,16),'#ffeaac','800');
 textLine('Falcon Racing',W/2,H*.242,titleSize,'#fffdf4','italic bold','Georgia,serif');
 for(const [i,u] of [[1,.2],[0,.5],[2,.8]]){
  const h=H*(compact?.663:.687),sz=clamp(Math.min(H*.029,W*.043),14,24);
  textLine(names[i]+(i===0?'  ·  You':''),u*W,h,sz,i?'white':'#ffe297');
  textLine(species[i],u*W,h+sz*1.12,clamp(portrait?W*.025:sz*.66,9.5,16),'#f3f9ff','500');
 }
}
function courseText(){
 const p=race.birds[0];
 for(const b of race.birds){
  if(!b.i||b.d<p.d-3.5||b.d-p.d>=88)continue;
  const [x,y,s]=world.project(b.x,b.y,b.d),span=Math.min(world.span(b.i)*s,W*.43,H*.56);
  if(!s||x<=22||x>=W-22)continue;
  const v=y-span*.18-20;
  if(b.d<p.d)c.globalAlpha=clamp(1-(p.d-b.d)/3.5,0,1);
  box(x-30,v-10,60,20,10,'#062339b8');
  textLine(names[b.i],x,v,12,b.i===1?'#ffdf92':'#aeedf9');
  c.globalAlpha=1;
 }
 if(p.gate<course.length){
  const g=course[p.gate];
  if(p.gate===course.length-1){
   const [x,y,s]=world.project(g.x,g.y,g.d);
   if(s)textLine('FINISH',x,y-radius*s-16,15);
  }
  // An arrow beside Pip points to the next ring when it is off to one side.
  if(Math.hypot(g.x-p.x,g.y-p.y)>radius*.84){
   const [x,y]=world.project(p.x,p.y,p.d),[u,v]=world.project(g.x,g.y,p.d);
   c.save();c.translate(x,y);c.rotate(Math.atan2(v-y,u-x));
   c.translate(Math.min(W*.14,H*.16),0);
   c.beginPath();c.moveTo(-7,-9);c.lineTo(4,0);c.lineTo(-7,9);c.lineWidth=8;c.lineJoin='round';c.strokeStyle='#0c33487d';c.stroke();c.lineWidth=4;c.strokeStyle='#ffed91';c.stroke();c.restore();
  }
 }
 const small=W<620,sz=small?12:15;
 const orderNow=order(race),pos=orderNow.indexOf(p);
 box(14,14,small?106:138,sz*4.8+14,16,'#04233ac4');
 orderNow.forEach((b,i)=>{
  textLine((i+1)+'   '+names[b.i]+(b.i?'':' • You'),28,22+(i+.5)*sz*1.6,sz,b.i?'white':'#ffe481','700','Arial','left');
 });
 const mid=W/2;
 textLine((state==='countdown'?'Ready':['1st','2nd','3rd'][pos]+' / 3'),mid,32,small?18:25);
 textLine(clock(race.time),mid,55,sz,'white','600','monospace');
 const by=H-(touch?35:44),bw=Math.min(W*(touch?.34:.46),290);
 textLine('BOOST   '+Math.round(p.energy*100)+'%',mid,by-12,12,'#fff8d8');
 box(mid-bw*.5,by,bw,7,4,'#082739bd');if(p.energy>.01)box(mid-bw*.5,by,bw*p.energy,7,4,'#ffe28a');
 textLine('Ring '+Math.min(12,p.gate+1)+' / 12',mid,by-34,14);
 if(race.fade>0){
  c.globalAlpha=Math.min(1,race.fade*3);box(mid-103,H*.204-15,206,30,15,'#06223dc9');
  textLine(race.note,mid,H*.204,13,'#fff4b5');c.globalAlpha=1;
 }
 if(state==="countdown")textLine("Fly through the gold rings!",mid,H*.78,clamp(W*.032,15,22),"#fff8db");
 if(state==='countdown')textLine(Math.ceil(countdown),mid,H*.35,Math.min(110,H*.17),'#fff3c2','bold','Georgia');
}
