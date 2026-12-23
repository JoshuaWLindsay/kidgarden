'use strict';
// The garden's theme: an original tune played live with Web Audio, so there is
// no recording to load. Each bar has four beats. Numbers are MIDI notes; 0 rests.
const tune=[
 [76,79,84,83],[81,79,76,0],[77,81,84,81],[79,0,0,0],
 [76,79,84,86],[88,86,84,81],[79,76,77,74],[72,0,0,0],
 [81,84,88,86],[84,81,79,0],[77,81,79,76],[74,0,0,0],
 [76,79,84,83],[81,84,86,88],[86,83,84,0],[84,0,0,0]
];
const C=[48,55,60,64],Am=[45,52,60,64],F=[41,53,57,60],G=[43,50,59,62];
const chords=[C,Am,F,G, C,Am,G,C, F,C,F,G, C,F,G,C];
const pitch=note=>440*2**((note-69)/12);

function ring(ctx,out,note,at,volume,length,overtone=0){
 for(const [ratio,level] of overtone?[[1,1],[4,overtone]]:[[1,1]]){
  const tone=ctx.createOscillator(), gain=ctx.createGain();
  tone.frequency.value=pitch(note)*ratio;
  gain.gain.setValueAtTime(0,at);
  gain.gain.linearRampToValueAtTime(volume*level,at+.012);
  gain.gain.exponentialRampToValueAtTime(.0001,at+length/ratio**.5);
  tone.connect(gain).connect(out);tone.start(at);tone.stop(at+length+.05);
 }
}
// A music box over plucked chords by day, and a slower lullaby at night.
function playBar(ctx,out,index,at,night,christmas){
 const beat=night?.86:.56, step=index%tune.length, chord=chords[step];
 // Every other time round, the middle of the tune rests and the chords carry on.
 const resting=Math.floor(index/tune.length)%2===1&&step>7&&step<12;
 if(!resting)tune[step].forEach((note,i)=>{
  if(note)ring(ctx,out,note-(night?12:0),at+i*beat,night?.15:.13,night?2.6:1.7,.16);
 });
 // Two soft answering bells in the spaces between phrases.
 if(christmas && step%2===1){
  [2,3].forEach((voice,i)=>ring(ctx,out,chord[voice]+(night?12:24),at+beat*(2.5+i*.5),.048,1.8,.28));
 }
 ring(ctx,out,chord[0],at,.17,beat*3.4);
 const pattern=night?[1,2,3,2]:[1,2,3,2,1,3,2,3];
 pattern.forEach((voice,i)=>ring(ctx,out,chord[voice],at+i*beat*4/pattern.length,.05,beat*1.8));
 return beat*4;
}

// changed(playing) runs whenever the sound really starts or stops, which can be
// later than play() because browsers hold sound back until the first tap.
function createMusic(changed){
 let ctx,master,wanted=false,night=false,christmas=false,bar=0,next=0,timer,rest;
 const playing=()=>wanted&&ctx?.state==='running';
 function fill(){
  if(!playing())return;
  if(next<ctx.currentTime)next=ctx.currentTime+.08;
  while(next<ctx.currentTime+1.2)next+=playBar(ctx,master,bar++,next,night,christmas);
 }
 function level(value,time){
  const now=ctx.currentTime;
  master.gain.cancelScheduledValues(now);
  master.gain.setTargetAtTime(value,now,time);
 }
 function build(){
  ctx=new AudioContext();
  master=ctx.createGain();master.gain.value=0;
  const soft=ctx.createBiquadFilter();soft.type='lowpass';soft.frequency.value=4200;
  const echo=ctx.createDelay(1), feedback=ctx.createGain();
  echo.delayTime.value=.31;feedback.gain.value=.24;
  master.connect(soft);soft.connect(ctx.destination);
  soft.connect(echo);echo.connect(feedback);feedback.connect(echo);feedback.connect(ctx.destination);
  ctx.onstatechange=()=>{fill();changed(playing())};
 }
 return {
  get playing(){return playing()},
  play(){
   try{
    if(!ctx)build();
    clearTimeout(rest);wanted=true;level(.62,.25);
    clearInterval(timer);timer=setInterval(fill,300);
    if(ctx.state!=='running')ctx.resume().catch(()=>{});
    fill();changed(playing());
   }catch{ctx=undefined;wanted=false;changed(false)} // The map still works without Web Audio.
  },
  stop(){
   wanted=false;clearInterval(timer);
   if(ctx){level(0,.12);rest=setTimeout(()=>ctx.suspend().catch(()=>{}),700)}
   changed(false);
  },
  // Go quiet while the page is hidden without forgetting that music is on.
  hide(hidden){
   if(!ctx||!wanted)return;
   (hidden?ctx.suspend():ctx.resume()).catch(()=>{});
  },
  season(enabled){christmas=enabled},
  time(isNight){night=isNight},
  chime(){
   if(playing())(christmas?[76,79,84,88,91]:[79,84,88]).forEach((note,i)=>ring(ctx,master,note,ctx.currentTime+i*.1,.16,1.2,.2));
  }
 };
}
