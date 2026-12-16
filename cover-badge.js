(() => {
  const book=document.getElementById('journal');
  const face=document.getElementById('openBook');
  const cover=book.querySelector('.cover');
  const pocketBadge=document.querySelector('.pocket-badge');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const cord=`<svg class="badge-lanyard" viewBox="0 0 100 160" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="badge-snap-metal"><stop stop-color="#6f716d"/><stop offset=".28" stop-color="#e4e1d5"/><stop offset=".6" stop-color="#999c93"/><stop offset="1" stop-color="#dbd7c9"/></linearGradient></defs><path d="M56 15L87 21L85 49L58 47Z" fill="url(#badge-snap-metal)" stroke="#64665f" stroke-width="2"/><path d="M62 20L82 24V43" fill="none" stroke="#fff7e3" stroke-width="1.5"/><path d="M36 21Q35 4 50 4Q65 4 65 21L63 149Q50 157 36 149Z" fill="#443326" stroke="#281f19" stroke-width="2"/><path d="M40 24V144M59 24V144" stroke="#a88b64" stroke-width="1" stroke-dasharray="2 3"/><circle cx="50" cy="25" r="6" fill="url(#badge-snap-metal)" stroke="#8b785b" stroke-width="2"/><circle cx="50" cy="89" r="11" fill="url(#badge-snap-metal)" stroke="#e2dac5" stroke-width="2"/><circle cx="49" cy="87" r="7" fill="none" stroke="#777b73" stroke-width="1"/><path d="M37 135Q50 143 63 135V150Q50 157 37 150Z" fill="#30251d" stroke="#73614a"/></svg>`;
  const drop=document.createElement('div');
  drop.className='cover-badge-drop';
  drop.hidden=true;
  drop.innerHTML=cord+'<button class="cover-hanging-badge" type="button" aria-label="拖出夹层里的工牌"><span class="hanging-badge-window"><span class="hanging-badge-avatar" aria-hidden="true"></span><span class="hanging-badge-copy"><b>我的</b><strong></strong></span></span></button>';
  cover.append(drop);
  const badge=drop.querySelector('button');
  function syncBadge() {
    const avatar=drop.querySelector('.hanging-badge-avatar');
    avatar.replaceChildren(...Array.from(document.querySelector('.pocket-avatar').childNodes,node=>node.cloneNode(true)));
    drop.querySelector('strong').textContent=document.querySelector('.pocket-id').textContent;
  }
  function reveal() {
    if (book.classList.contains('open') || moving) return;
    syncBadge();
    if (!drop.hidden) return;
    book.classList.add('badge-spilled');
    drop.hidden=false;
    drop.classList.add('badge-peeking');
    badge.setAttribute('aria-label','拖出夹层里的工牌');
    document.getElementById('instruction').textContent='工牌露出一角了，拖住小角向下拉；也可以点击拉出。';
    if (!reduced.matches) drop.animate([
      {opacity:0,translate:'8px -7px'},
      {opacity:1,translate:'0 0'}
    ],{duration:420,delay:250,easing:'ease-out',fill:'backwards'});
  }
  let pulling=null,extracted=false,ignoreBadgeClick=false;
  function pullProgress(progress,dx=0,dy=0) {
    drop.style.setProperty('--badge-pull',Math.max(0,Math.min(1,progress)));
    drop.style.setProperty('--badge-pull-x',Math.max(-12,Math.min(42,dx))+'px');
    drop.style.setProperty('--badge-pull-y',Math.max(0,Math.min(85,dy))+'px');
  }
  function finishPull() {
    extracted=true;
    drop.classList.remove('badge-peeking','badge-pulling');
    drop.classList.add('badge-extracted');
    drop.style.removeProperty('--badge-pull');
    drop.style.removeProperty('--badge-pull-x');
    drop.style.removeProperty('--badge-pull-y');
    badge.setAttribute('aria-label','打开我的手账');
    document.getElementById('instruction').textContent='点击工牌查看我的手账，或点击封面翻开手账。';
    if(!reduced.matches)badge.animate([{rotate:'-5deg'},{rotate:'4deg',offset:.5},{rotate:'0deg'}],{duration:550,easing:'ease-out'});
  }
  badge.style.touchAction='none';
  badge.addEventListener('pointerdown',event=>{
    if(extracted){ignoreBadgeClick=false;return;}
    if(event.button!==0 || !event.isPrimary)return;
    pulling={id:event.pointerId,x:event.clientX,y:event.clientY,distance:0};
    badge.setPointerCapture(event.pointerId);
  });
  window.addEventListener('pointermove',event=>{
    if(!pulling || pulling.id!==event.pointerId)return;
    const dx=event.clientX-pulling.x,dy=event.clientY-pulling.y;
    pulling.distance=Math.hypot(dx,dy);
    if(pulling.distance<5)return;
    drop.classList.add('badge-pulling');
    const limit=innerWidth<650?65:95;
    pullProgress(pulling.distance/limit,dx,dy);
  });
  window.addEventListener('pointerup',event=>{
    if(!pulling || pulling.id!==event.pointerId)return;
    const distance=pulling.distance;pulling=null;
    if(distance>20){ignoreBadgeClick=true;finishPull();}
    else {drop.classList.remove('badge-pulling');pullProgress(0);}
  });
  window.addEventListener('pointercancel',()=>{
    pulling=null;drop.classList.remove('badge-pulling');if(!extracted)pullProgress(0);
  });
  let gesture=null,suppressClick=false,navigating=false;
  face.style.touchAction='pan-y';
  face.addEventListener('dragstart',event=>event.preventDefault());
  face.addEventListener('pointerdown',event=>{
    if(event.button!==0 || !event.isPrimary || moving || book.classList.contains('open') || zoom>1)return;
    suppressClick=false;
    gesture={id:event.pointerId,last:event.clientX,start:event.clientX,startY:event.clientY,total:0,reach:0,sign:0,turns:0,dragged:false};
  });
  face.addEventListener('pointermove',event=>{
    if(!gesture || gesture.id!==event.pointerId)return;
    const dx=event.clientX-gesture.last;
    if(Math.abs(dx)<3)return;
    if(!gesture.dragged && Math.abs(event.clientY-gesture.startY)>Math.abs(event.clientX-gesture.start)*1.3)return;
    if(Math.abs(event.clientX-gesture.start)>8){
      gesture.dragged=true;suppressClick=true;
      if(!face.hasPointerCapture(event.pointerId))face.setPointerCapture(event.pointerId);
      if(!reduced.matches){
        book.style.setProperty('--shake-x',Math.max(-14,Math.min(14,(event.clientX-gesture.start)*.25))+'px');
        book.style.setProperty('--shake-angle',Math.max(-2.5,Math.min(2.5,(event.clientX-gesture.start)*.04))+'deg');
      }
    }
    const sign=Math.sign(dx);
    if(gesture.sign && sign!==gesture.sign)gesture.turns++;
    gesture.sign=sign;gesture.total+=Math.abs(dx);gesture.last=event.clientX;
    gesture.reach=Math.max(gesture.reach,Math.abs(event.clientX-gesture.start));
    if(gesture.dragged && gesture.total>140 && gesture.turns>=2 && gesture.reach>=Math.min(40,face.clientWidth*.1))reveal();
  });
  function endGesture(){gesture=null;book.style.removeProperty('--shake-x');book.style.removeProperty('--shake-angle');}
  face.addEventListener('pointerup',endGesture);
  face.addEventListener('pointercancel',endGesture);
  face.addEventListener('lostpointercapture',event=>{
    if(event.target===face && !face.hasPointerCapture(event.pointerId))endGesture();
  });
  face.addEventListener('click',event=>{
    if(suppressClick){
      suppressClick=false;
      if(event.detail>0){event.preventDefault();event.stopImmediatePropagation();}
    }
  },true);
  face.addEventListener('keydown',event=>{
    if(['ArrowLeft','ArrowRight'].includes(event.key)){event.preventDefault();reveal();badge.focus({preventScroll:true});}
  });
  badge.addEventListener('click',event=>{
    if(ignoreBadgeClick){ignoreBadgeClick=false;if(event.detail>0)return;}
    if(!extracted){finishPull();return;}
    if(navigating || moving)return;
    navigating=true;
    setOpen(true);
    const started=performance.now();
    function arrive(){
      if(moving && performance.now()-started<2500){requestAnimationFrame(arrive);return;}
      navigating=false;
      if(book.classList.contains('open'))window.personalJournal.openPocketItem('left');
    }
    requestAnimationFrame(arrive);
  });
  new MutationObserver(()=>{if(book.classList.contains('open')){
    drop.hidden=true;pulling=null;extracted=false;ignoreBadgeClick=false;
    drop.classList.remove('badge-peeking','badge-pulling','badge-extracted');pullProgress(0);
    if(book.classList.contains('badge-spilled'))book.classList.remove('badge-spilled');endGesture();
    document.getElementById('instruction').textContent='点击封面翻开手账 · 按住封面，明显左右晃动几下，露出工牌';
  }}).observe(book,{attributes:true,attributeFilter:['class']});
  pocketBadge.insertAdjacentHTML('afterbegin',cord.replaceAll('badge-snap-metal','pocket-badge-snap-metal'));
})();
