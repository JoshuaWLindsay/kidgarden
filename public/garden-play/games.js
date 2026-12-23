'use strict';
const $ = id=>document.getElementById(id);
const christmas=gardenSeason.active();
const games = [
  ['memory-match','Memory Match','Bunny'],
  ['tic-tac-toe','Tic-Tac-Toe','Frog'],
  ['coloring-game','Coloring','Bee']
];
const rewards = [
  ['Bunny','Find a pair'], ['Chick','Finish 4 pairs'], ['Butterfly','Finish 6 pairs'],
  ['Bear','Finish 8 pairs'], ['Frog','Finish a board'], ['Fox','Win a round'],
  ['Bee','Paint 3 shapes'], ['Ladybug','Paint a whole scene']
];
const key='kidgarden-play-v1';
let persistent=true, earned=new Set(), toastTimer;
function loadBook(){
  try {
    const saved=JSON.parse(localStorage.getItem(key)||'[]');
    if(Array.isArray(saved)) rewards.forEach(([name])=>{if(saved.includes(name))earned.add(name)});
  } catch { persistent=false }
  $('total').textContent=earned.size+'/8';
  $('book').setAttribute('aria-label','My stickers, '+earned.size+' of 8');
}
function notice(message){
  $('notice').textContent=message;
  clearTimeout(toastTimer);
  toastTimer=setTimeout(()=>$('notice').textContent='',2350);
}
function award(...indices){
  loadBook();
  const added=indices.map(i=>rewards[i][0]).filter(name=>!earned.has(name));
  if(!added.length)return;
  added.forEach(name=>earned.add(name));
  try{localStorage.setItem(key,JSON.stringify([...earned]))}catch{persistent=false}
  loadBook();
  notice('New '+(added.length>1?'stickers':'sticker')+'! '+added.join(' & '));
}
loadBook();
addEventListener('storage',loadBook);
addEventListener('pageshow',loadBook);
$('book').onclick=()=>{
  loadBook();
  $('summary').textContent=earned.size===8?'You found every friend!':earned.size+' of 8 friends collected';
  $('stickers').innerHTML=rewards.map(([name,goal])=>
    '<div class="'+(earned.has(name)?'got':'locked')+'">'+art.svg(name)+'<strong>'+name+'</strong><small>'+
    (earned.has(name)?'Collected!':goal)+'</small></div>').join('');
  $('storage').textContent=persistent?'Stickers stay in this browser.':'Stickers last until this page closes.';
  $('journal').showModal();
};
$('close').onclick=()=>$('journal').close();
$('journal').onclick=e=>{if(e.target===$('journal')&&e.clientY<$('journal').getBoundingClientRect().top)$('journal').close()};
const offline=location.protocol==='file:' || new URLSearchParams(location.search).has('preview');
if(offline) { $('home').href='https://www.kid.garden/'; $('home').target='_blank'; $('home').rel='noopener' }
let cleanup=()=>{};
const mount=$('game');
function init(){
  cleanup();
  $('notice').textContent='';
  const index=Math.max(0,games.findIndex(([slug])=>location.hash==='#'+slug));
  document.title=games[index][1]+' · Kid Garden';
  $('tabs').innerHTML=games.map(([slug,title,friend],i)=>
    '<a href="'+(offline?'#':'/')+slug+'" '+(offline?'':'target="_top" ')+(index===i?'aria-current="page"':'')+'>'+
    art.svg(friend)+'<span>'+title+'</span></a>').join('');
  mount.className=games[index][0];
  mount.innerHTML='<h1>'+games[index][1]+'</h1><div id="play"></div>';
  [memory,threeInRow,color][index]();
  window.scrollTo(0,0);
}
const icon=d=>'<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+d+'"/></svg>';
const again=icon('M3 10A9 9 0 1 1 5 18M3 4v6h6');
const peek=icon('M2 12Q12 -3 22 12Q12 27 2 12M15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0');
const fresh=(name='New game')=>'<button class="pill" id="reset">'+again+name+'</button>';
function options(labels,index){
  return '<div class="options">'+labels.map((label,i)=>'<button aria-pressed="'+(i===index)+'">'+label+'</button>').join('')+'</div>';
}
function choose(i){
  document.querySelectorAll('.options button').forEach((button,n)=>button.setAttribute('aria-pressed',i===n));
}
function shuffle(items){
  for(let i=items.length-1;i>0;i--){
    const j=Math.floor(Math.random()*(i+1));
    [items[i],items[j]]=[items[j],items[i]];
  }
  return items;
}
function memory(){
  const levels=[4,6,8];
  let level=0,deck,first,found,locked,turns,timer;
  $('play').innerHTML='<p>Flip two cards to find a pair.</p>'+options(levels.map(n=>n+' pairs'),0)+
    '<div id="cards"></div><p class="status" id="count" role="status"></p>'+
    '<div class="tools"><button class="pill gold" id="peek">'+peek+'Peek once</button>'+fresh()+'</div>';
  function score(){
    const done=found===levels[level];
    $('count').textContent=(done?'All pairs found!':found+' / '+levels[level]+' pairs')+'  ·  '+turns+(turns===1?' turn':' turns');
    if(done){
      $('peek').disabled=true;
      $('reset').innerHTML=again+'Play again';
      $('reset').classList.add('gold');
      award(level+1);
    }
  }
  function show(i,visible){
    const item=$('cards').children[i];
    item.classList.toggle('up',visible);
    item.setAttribute('aria-label','Card '+(i+1)+', '+(visible?deck[i]:'face down'));
  }
  function flip(i){
    const target=$('cards').children[i];
    if(locked||target.disabled||first===i)return;
    show(i,true);
    if(first===null){first=i;return}
    const previous=first;
    first=null;
    turns++;
    if(deck[previous]===deck[i]){
      found++;
      [previous,i].forEach(j=>{
        const item=$('cards').children[j];
        item.classList.add('matched');
        item.disabled=true;
        item.setAttribute('aria-label',deck[j]+', matched');
      });
      award(0);
    }else{
      locked=true;
      const peekWasUsed=$('peek').disabled;
      $('peek').disabled=true;
      timer=setTimeout(()=>{
        show(i,false);show(previous,false);
        locked=false;
        $('peek').disabled=peekWasUsed;
      },950);
    }
    score();
  }
  function start(){
    clearTimeout(timer);
    first=null;found=turns=0;locked=false;
    $('peek').disabled=false;
    $('reset').classList.remove('gold');
    $('reset').innerHTML=again+'New game';
    const friends=shuffle([...art.names]).slice(0,levels[level]);
    deck=shuffle([...friends,...friends]);
    $('cards').dataset.size=levels[level];
    $('cards').innerHTML=deck.map((name,i)=>'<button aria-label="Card '+(i+1)+', face down"><span class="back">'+(christmas?art.svg('Tree'):art.sprout)+
      '</span><span class="front">'+art.svg(name)+'</span></button>').join('');
    Array.from($('cards').children).forEach((item,i)=>item.onclick=()=>flip(i));
    score();
  }
  $('peek').onclick=()=>{
    if(locked)return;
    locked=true;
    $('peek').disabled=true;
    deck.forEach((_,i)=>{if(!$('cards').children[i].disabled)show(i,true)});
    timer=setTimeout(()=>{
      deck.forEach((_,i)=>{if(!$('cards').children[i].disabled&&i!==first)show(i,false)});
      locked=false;
    },2000);
  };
  document.querySelectorAll('.options button').forEach((b,i)=>b.onclick=()=>{
    if(level!==i){level=i;choose(i);start()}
  });
  $('reset').onclick=start;
  cleanup=()=>clearTimeout(timer);
  start();
}
const lines=[[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
function winning(board,player){return lines.find(line=>line.every(i=>board[i]===player))}
function robot(board,level){
  const free=shuffle(board.map((v,i)=>i).filter(i=>board[i]===0));
  if(!level)return free[0];
  for(const side of [2,1]){
    const choice=free.find(i=>{
      const copy=board.slice();
      copy[i]=side;
      return winning(copy,side);
    });
    if(choice!==undefined)return choice;
  }
  return free.includes(4)?4:free.find(i=>i%2===0)??free[0];
}
function threeInRow(){
  const names=['','Frog','Fox'];
  let board,turn,busy,over,timer,mode=0;
  $('play').innerHTML='<p>Get three friends in a row.</p>'+options(['Easy','Tricky','2 players'],0)+
    '<div id="turn" role="status"></div><div id="board"></div><div class="tools">'+fresh()+'</div>';
  function say(name,message){$('turn').innerHTML=(name?art.svg(name):'')+message}
  function update(){
    const auto=turn===2&&mode!==2;
    busy=auto;
    say(names[turn],mode===2?names[turn]+'’s turn':auto?'Fox is thinking…':'Your turn · Frog');
    if(auto)timer=setTimeout(()=>move(robot(board,mode)),580);
  }
  function move(i){
    if(over||board[i])return;
    board[i]=turn;
    const item=$('board').children[i];
    item.innerHTML=art.svg(names[turn]);
    item.setAttribute('aria-label','Square '+(i+1)+', '+names[turn]);
    item.disabled=true;
    const line=winning(board,turn);
    if(line||board.every(Boolean)){
      over=true;
      if(line)line.forEach(j=>$('board').children[j].classList.add('win'));
      say(line?names[turn]:'',line?(mode!==2&&turn===1?'You win!':names[turn]+' wins!'):'A draw! Great game.');
      $('reset').innerHTML=again+'Play again';
      Array.from($('board').children).forEach(cell=>cell.disabled=true);
      $('reset').classList.add('gold');
      if(line&&(mode===2||turn===1))award(4,5);
      else award(4);
      return;
    }
    turn=3-turn;
    update();
  }
  function start(){
    clearTimeout(timer);
    turn=1;over=busy=false;
    board=Array(9).fill(0);
    $('board').innerHTML=board.map((_,i)=>'<button aria-label="Empty square '+(i+1)+'"></button>').join('');
    Array.from($('board').children).forEach((cell,i)=>cell.onclick=()=>{if(!busy)move(i)});
    $('reset').innerHTML=again+'New game';
    $('reset').classList.remove('gold');
    update();
  }
  document.querySelectorAll('.options button').forEach((b,i)=>b.onclick=()=>{
    if(mode!==i){mode=i;choose(i);start()}
  });
  $('reset').onclick=start;
  cleanup=()=>clearTimeout(timer);
  start();
}
const paints=[
  ['Red','#f04a47'],['Orange','#ff9336'],['Yellow','#ffda47'],['Lime','#91d247'],
  ['Green','#1c9d6a'],['Sky','#84dcff'],['Blue','#397be2'],['Purple','#9560d9'],
  ['Pink','#ff8bbc'],['Peach','#ffd0a3'],['Brown','#a76342'],['White','#ffffff']
];
const pages={};
function color(){
  const pictures=christmas?['Tree',...art.names]:art.names;
  let selected=0,current=0,shapes;
  $('play').innerHTML='<p>Pick a color, then tap a shape.</p>'+
    '<div id="studio"><div id="sheet"></div><div id="paintbox"><div id="picker">'+
    '<button class="pill" aria-label="Previous picture" id="prev">‹</button><b id="subject"></b>'+
    '<button class="pill" aria-label="Next picture" id="next">›</button></div><div id="colors"></div>'+
    '<div class="tools"><button class="pill" id="undo">'+icon('M9 4L3 10L9 16M3 10H14Q21 10 21 16V20')+'Undo</button>'+
    fresh('Clear')+'</div><button class="pill gold" id="save">'+icon('M12 3V15M6 9L12 15L18 9M3 16V21H21V16')+'Save picture</button></div></div>';
  $('colors').innerHTML=paints.map(([name,hex],i)=>'<button aria-label="'+name+'" aria-pressed="'+(i===0)+'" style="background:'+hex+'"></button>').join('');
  Array.from($('colors').children).forEach((btn,i)=>btn.onclick=()=>{
    $('colors').children[selected].setAttribute('aria-pressed','false');
    selected=i;
    btn.setAttribute('aria-pressed','true');
  });
  function render(){
    const page=pages[current];
    let count=0;
    shapes.forEach((s,i)=>{
      const n=page.fill[i];
      if(n!=null)count++;
      s.setAttribute('fill',n==null?'#fff':paints[n][1]);
      s.setAttribute('aria-label',(s.hasAttribute('data-star')?'Star':'Shape '+(i+1))+', '+(n==null?'unpainted':paints[n][0]));
    });
    $('undo').disabled=!page.history.length;
    $('reset').disabled=!count;
    if(count>=3)award(6);
    if(count===shapes.length)award(7);
  }
  function change(fill){
    const page=pages[current];
    page.history.push(page.fill);
    if(page.history.length>100)page.history.shift();
    page.fill=fill;
    render();
  }
  function picture(index){
    current=(index+pictures.length)%pictures.length;
    const name=pictures[current];
    $('subject').textContent=name;
    $('play').querySelector('p').textContent=name==='Tree'&&!gardenSeason.found('gold')
      ?'Paint the star to find a golden ornament!' : 'Pick a color, then tap a shape.';
    $('sheet').innerHTML=art.scene(name);
    shapes=Array.from($('sheet').querySelectorAll('[fill]:not([fill="none"])')).filter(s=>!s.closest('[pointer-events="none"]'));
    pages[current]??={fill:[],history:[]};
    shapes.forEach((s,i)=>{
      s.setAttribute('tabindex','0');s.setAttribute('role','button');
      const paint=()=>{
        const fill=pages[current].fill.slice();
        if(fill[i]===selected)return;
        fill[i]=selected;change(fill);
        if(name==='Tree'&&s.hasAttribute('data-star')&&!gardenSeason.found('gold')){
          const saved=gardenSeason.collect('gold');
          $('play').querySelector('p').textContent=saved?'A golden ornament is on your garden tree!':'You found the star! Saving is off.';
          notice('Golden ornament found!');
        }
      };
      s.onclick=paint;
      s.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();paint()}};
    });
    render();
  }
  $('next').onclick=()=>picture(current+1);
  $('prev').onclick=()=>picture(current-1);
  $('reset').onclick=()=>change([]);
  $('undo').onclick=()=>{
    const page=pages[current];
    if(page.history.length)page.fill=page.history.pop();
    render();
  };
  $('save').onclick=()=>{
    const copy=$('sheet').firstElementChild.cloneNode(true);
    copy.setAttribute('width','1400');copy.setAttribute('height','1400');
    copy.querySelectorAll('[role="button"]').forEach(s=>{
      ['role','tabindex','aria-label'].forEach(attr=>s.removeAttribute(attr));
    });
    const link=document.createElement('a');
    link.href=URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(copy)],{type:'image/svg+xml;charset=utf-8'}));
    link.download='Kid-Garden-'+pictures[current]+'.svg';
    document.body.append(link);
    link.click();link.remove();
    setTimeout(()=>URL.revokeObjectURL(link.href),30000);
  };
  picture(0);
}
addEventListener('hashchange',init);
init();
