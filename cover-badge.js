(() => {
  const book=document.getElementById('journal');
  const face=document.getElementById('openBook');
  const cover=book.querySelector('.cover');
  const pocketBadge=document.querySelector('.pocket-badge');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const cord=`<svg class="badge-lanyard" viewBox="0 0 100 160" preserveAspectRatio="none" aria-hidden="true"><path d="M45 -5C14 24 19 90 48 143M55 -5C86 24 81 90 52 143" fill="none" stroke="#524434" stroke-width="9"/><path d="M45 -5C14 24 19 90 48 143M55 -5C86 24 81 90 52 143" fill="none" stroke="#a69b7b" stroke-width="6"/><path d="M45 -5C14 24 19 90 48 143M55 -5C86 24 81 90 52 143" fill="none" stroke="#e5d6b4" stroke-width="1" stroke-dasharray="2 3"/><rect x="44" y="135" width="12" height="19" rx="4" fill="none" stroke="#9b917b" stroke-width="3"/><path d="M47 137V150" stroke="#f7eddb" stroke-width="1"/></svg>`;
  const drop=document.createElement('div');
  drop.className='cover-badge-drop';
  drop.hidden=true;
  drop.innerHTML=cord+'<button class="cover-hanging-badge" type="button" aria-label="打开我的手账"><span class="hanging-badge-avatar" aria-hidden="true"></span><span class="hanging-badge-copy"><strong></strong><small>我的手账 · 点击查看</small></span></button>';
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
    drop.hidden=false;
    if (!reduced.matches) drop.animate([
      {opacity:0,transform:'translateY(-65px) rotate(-14deg)'},
      {opacity:1,transform:'translateY(10px) rotate(10deg)',offset:.48},
      {transform:'translateY(-3px) rotate(-6deg)',offset:.73},
      {transform:'translateY(0) rotate(2deg)',offset:.9},
      {transform:'translateY(0) rotate(0deg)'}
    ],{duration:1050,easing:'ease-out'});
  }
  let gesture=null,suppressClick=false,navigating=false;
  face.style.touchAction='pan-y';
  face.addEventListener('dragstart',event=>event.preventDefault());
  face.addEventListener('pointerdown',event=>{
    if(event.button!==0 || !event.isPrimary || moving || book.classList.contains('open') || zoom>1)return;
    suppressClick=false;
    gesture={id:event.pointerId,last:event.clientX,start:event.clientX,startY:event.clientY,total:0,sign:0,turns:0,dragged:false};
  });
  face.addEventListener('pointermove',event=>{
    if(!gesture || gesture.id!==event.pointerId)return;
    const dx=event.clientX-gesture.last;
    if(Math.abs(dx)<3)return;
    if(!gesture.dragged && Math.abs(event.clientY-gesture.startY)>Math.abs(event.clientX-gesture.start)*1.3)return;
    if(Math.abs(event.clientX-gesture.start)>8){
      gesture.dragged=true;suppressClick=true;
      if(!face.hasPointerCapture(event.pointerId))face.setPointerCapture(event.pointerId);
      if(!reduced.matches)cover.style.translate=Math.max(-12,Math.min(12,(event.clientX-gesture.start)*.2))+'px 0';
    }
    const sign=Math.sign(dx);
    if(gesture.sign && sign!==gesture.sign)gesture.turns++;
    gesture.sign=sign;gesture.total+=Math.abs(dx);gesture.last=event.clientX;
    if(gesture.dragged && gesture.total>48 && gesture.turns>=1)reveal();
  });
  function endGesture(){gesture=null;cover.style.removeProperty('translate');}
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
  badge.addEventListener('click',()=>{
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
  new MutationObserver(()=>{if(book.classList.contains('open')){drop.hidden=true;endGesture();}}).observe(book,{attributes:true,attributeFilter:['class']});
  pocketBadge.insertAdjacentHTML('afterbegin',cord+`<svg class="pocket-journal-clip" viewBox="0 0 160 120" aria-hidden="true"><defs><linearGradient id="journal-clip-metal"><stop stop-color="#79776c"/><stop offset=".22" stop-color="#e1ddcb"/><stop offset=".48" stop-color="#a4a18f"/><stop offset=".7" stop-color="#e9e4d1"/><stop offset="1" stop-color="#7b796b"/></linearGradient></defs><path d="M25 75L52 70Q64 68 63 53L57 25Q55 7 77 5Q99 4 101 25L98 53Q96 69 111 70L139 75Q149 78 148 90L146 106Q84 116 15 106L13 90Q12 79 25 75Z" fill="url(#journal-clip-metal)" stroke="#6c695c" stroke-width="2"/><path d="M20 99Q81 107 141 99M66 21Q76 10 88 20" fill="none" stroke="#fff8df" stroke-opacity=".7" stroke-width="2"/><path d="M25 80Q80 72 135 80" fill="none" stroke="#777568" stroke-opacity=".5"/></svg>`);
})();
