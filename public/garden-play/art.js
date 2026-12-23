'use strict';
// Each shape is a closed fill region. Eyes and smiles stay visible over every color.
const art = (() => {
  const ink='#373330', pink='#ff9d9c', white='#fff9e8', honey='#ffc539', leaf='#8ad65b';
  const path=(fill,d)=>'<path fill="'+fill+'" d="'+d+'"/>';
  const oval=(fill,x,y,rx,ry=rx)=>'<ellipse fill="'+fill+'" cx="'+x+'" cy="'+y+'" rx="'+rx+'" ry="'+ry+'"/>';
  // Tiny noses and antenna tips stay inked so they never gate a sticker.
  const detail=(...args)=>'<g pointer-events="none">'+oval(...args)+'</g>';
  const pair=make=>make(1)+'<g transform="translate(100 0) scale(-1 1)">'+make(-1)+'</g>';
  const lines=d=>'<path fill="none" d="'+d+'"/>';
  function face(y=55,delta=15,mouth='M45 '+(y+6)+'q5 7 10 0'){
    return '<g pointer-events="none">'+pair(()=>'<g stroke="none">'+oval(pink,50-delta-6,y+7,5,2.7)+
      oval(ink,50-delta,y,3.1,4.2)+oval('white',51-delta,y-1.5,1.1)+'</g>')+lines(mouth)+'</g>';
  }
  const draw={
    Bunny:()=>pair(()=>path(white,'M28 48C0 -3 39 -11 44 40Z')+path(pink,'M31 39Q21 13 30 16Q36 18 38 39Z'))+
      path(white,'M50 32C8 32 0 83 34 86Q50 90 66 86C100 83 92 32 50 32Z')+
      face(58,14,'M44 66Q46 70 50 66Q54 70 56 66M50 66V63')+detail('#a95d46',50,62,2,1.3),
    Frog:()=>path(leaf,'M16 47C7 16 39 12 44 32Q50 30 56 32C61 12 93 16 84 47C106 92 -6 92 16 47Z')+
      pair(()=>oval(white,30,39,11))+path('#e6f7aa','M20 69Q50 45 80 69C69 82 31 82 20 69Z')+face(40,20,'M40 53Q50 64 60 53'),
    Bee:()=>lines('M39 31Q35 12 24 14M61 31Q65 12 76 14')+pair(()=>detail(ink,24,14,3)+
      path('#adedef','M35 57C3 23 -9 77 30 67C1 72 15 98 39 70Z'))+
      oval(honey,50,56,28,34)+path('#724832','M22 56Q50 64 78 56L76 67Q50 76 24 67Z')+
      path('#724832','M29 78Q50 84 71 78Q50 101 29 78Z')+face(43,12),
    Fox:()=>path('#fa8b36','M14 48Q7 26 13 12Q33 15 40 29Q50 27 60 29Q67 15 87 12Q93 26 86 48L94 65Q78 83 50 89Q22 83 6 65Z')+
      pair(()=>path('#883e3b','M19 39L18 22L32 31Z'))+
      path(white,'M6 65Q27 51 50 69Q73 51 94 65Q78 83 50 89Q22 83 6 65Z')+face(52,17,'M45 75Q50 79 55 75')+detail(ink,50,68,5,3),
    Chick:()=>pair(()=>path('#f6a333','M40 75L28 88H45L48 76Z')+path(honey,'M24 46C-4 51 0 78 29 67Z'))+
      path('#ffde55','M47 25Q26 8 47 15Q61 1 57 25C94 28 108 83 50 83C-8 83 6 27 47 25Z')+
      face(49,15,'')+path('#ff9239','M42 56L50 51L58 56L50 62Z'),
    Ladybug:()=>lines('M43 29L31 10M57 29L69 10')+pair(()=>detail(ink,31,10,3))+
      oval('#584355',50,52,31,34)+pair(()=>path('#ff5753','M50 50Q27 28 17 48Q1 85 38 91Q52 80 50 50Z')+
        oval('#543445',29,55,5)+oval('#543445',37,74,6))+
      oval('#e4b58b',50,38,26,18)+face(35,12),
    Bear:()=>pair(()=>oval('#c88650',23,29,15)+oval('#ffb889',23,29,8))+
      path('#cf905d','M50 21C6 19 -9 89 50 86C109 89 94 19 50 21Z')+oval('#ffe3b1',50,66,15,12)+
      face(51,16,'M44 68Q47 72 50 68Q53 72 56 68M50 68V63')+detail(ink,50,61,4,2.5),
    Butterfly:()=>pair(()=>path('#ac85ed','M50 53C-2 -25 -8 53 25 58C-6 74 36 107 50 69Z')+
      oval('#f9b5ec',23,38,9,11)+oval('#ffd755',29,72,7)+lines('M48 40Q46 19 36 16')+detail('#754985',36,16,3))+
      oval('#ab76bf',50,64,10,21)+oval('#ffe1a0',50,47,18,16)+face(45,8)
  };
  const names=Object.keys(draw);
  // Keep the tree out of the animal list used by Memory Match and stickers.
  draw.Tree=()=>path('#92522d','M43 68H57V98H43Z')+
    path('#16704c','M50 35L9 85Q50 94 91 85Z')+
    path('#339352','M50 23L16 64Q50 72 84 64Z')+
    path(leaf,'M50 13L24 45Q50 52 76 45Z')+
    oval('#fc4646',41,38,4)+oval(honey,61,56,4.5)+oval('#4484dc',37,59,5)+
    oval('#ff6fb1',26,78,4.5)+oval(honey,51,75,5)+oval('#fc4646',72,78,5)+
    '<path data-star="" fill="'+honey+'" d="M50 2L54 11L64 12L56 19L59 29L50 24L41 29L44 19L36 12L46 11Z"/>';
  function svg(name, label=''){
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" '+
      (label?'role="img" aria-label="'+label+'"':'aria-hidden="true"')+
      ' stroke="'+ink+'" stroke-width="2.7" stroke-linecap="round" stroke-linejoin="round">'+draw[name]()+'</svg>';
  }
  function scene(name){
    const flower=()=>lines('M15 77V96')+path(leaf,'M15 94Q4 96 4 85Q13 85 15 94Z')+
      path(pink,'M15 66C20 56 29 67 22 72C33 78 21 87 15 79C9 87 -3 78 8 72C1 67 10 56 15 66Z')+oval(honey,15,73,4);
    return '<svg xmlns="http://www.w3.org/2000/svg" aria-label="Color the '+name+'" viewBox="0 0 100 100" stroke="'+ink+'" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">'+
      path('#c0eafa','M1 1H99V99H1Z')+oval(honey,85,15,10)+
      path('white','M9 23C-1 20 8 9 13 12C17 1 31 6 31 13C41 12 43 23 34 23Z')+
      path(leaf,'M1 84Q43 64 99 83V99H1Z')+'<g transform="translate(10 12) scale(.8)" stroke-width="2.1">'+draw[name]()+'</g>'+
      (name==='Tree'?pair(()=>path('#da253e','M4 81H24V96H4Z')+path(honey,'M11 81H17V96H11Z')+
        path('#f05052','M3 76H25V82H3Z')+path(honey,'M14 76C-3 70 9 61 14 76C17 60 30 69 14 76Z')):pair(flower))+'</svg>';
  }
  const sprout='<svg aria-hidden="true" viewBox="0 0 100 100" fill="none" stroke="#fff4bf" stroke-width="4" stroke-linejoin="round" stroke-linecap="round">'+
    path('#b3da72','M49 60Q20 62 18 33Q47 31 49 60Z')+path('#e3f49c','M51 50Q49 21 82 19Q79 48 51 50Z')+
    lines('M51 74Q45 46 68 33M51 64L31 45M29 81Q50 70 71 81')+
    '<path fill="#ffda73" stroke="none" d="M32 10l3 8 7 3-7 3-3 8-3-8-7-3 7-3ZM79 51l3 8 7 3-7 3-3 8-3-8-7-3 7-3Z"/></svg>';
  return {names,svg,scene,sprout};
})();
