(() => {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const force = new URLSearchParams(location.search).get('intro') === '1';
  const key = 'dear-doll-opening-v2';
  let seen = false;
  try { seen = sessionStorage.getItem(key) === 'seen'; } catch {}
  if (location.hash || reduced.matches || document.documentElement.classList.contains('motion-lite') || (seen && !force)) return;
  const desk = document.querySelector('.desk');
  const previousInert = desk.inert;
  const previousOverflow = document.body.style.overflow;
  const previousFocus = document.activeElement;
  const intro = document.createElement('section');
  intro.className = 'dear-opening';
  intro.setAttribute('role', 'dialog');
  intro.setAttribute('aria-modal', 'true');
  intro.setAttribute('aria-label', 'Dear Doll 开场');
  intro.innerHTML = `
    <span class="opening-edition">A LITTLE WORLD OF YOURS</span>
    <button type="button" class="opening-skip">跳过开场 ↗</button>
    <div class="opening-light" aria-hidden="true"></div>
    <div class="opening-scene" aria-hidden="true">
      <div class="opening-shadow"></div>
      <div class="opening-book">
        <div class="opening-back"></div><div class="opening-spine"></div>
        <div class="opening-fore-edge"></div><div class="opening-bottom-edge"></div>
        ${Array.from({length:5},(_,i)=>`<div class="opening-sheet" style="--sheet-depth:${-22+i*5.2}px"></div>`).join('')}
        <div class="opening-paper opening-paper-3"><div class="opening-page-face"></div><div class="opening-page-back"></div></div>
        <div class="opening-paper opening-paper-2"><div class="opening-page-face"></div><div class="opening-page-back"></div></div>
        <div class="opening-paper opening-paper-1"><div class="opening-page-face"></div><div class="opening-page-back"></div></div>
        <div class="opening-front"><img src="${window.journalCoverPortrait?.coverSource() || 'journal-cover-tag-v4.jpg'}" alt="" decoding="async"><span>Dear Doll</span></div>
        <div class="opening-charm"><img src="journal-button-charm-small.png" alt="" decoding="async"></div>
      </div>
      <span class="opening-note opening-note-one">收好每一次相遇<i></i></span>
      <span class="opening-note opening-note-two">打开你的小世界<i></i></span>
    </div>
    <div class="opening-brand"><span class="opening-brand-overline">A JOURNAL OF LITTLE THINGS</span><h1><button class="opening-rewrite" type="button" aria-label="重新书写 Dear Doll，并播放书写音效" title="点击重新书写，听笔尖落纸"><img class="opening-handwriting" src="journal-title-handwriting.svg?v=paper-ink2" alt="Dear Doll" width="440" height="150"></button></h1><p>收藏日常 · 亲手创造</p><small class="opening-write-hint">轻点标题，听笔尖落纸</small></div>
    <button type="button" class="opening-enter">翻开手账 <span>↗</span></button>
    <span class="opening-folio" aria-hidden="true">VOL. 01 — OUR LITTLE DAYS</span>`;
  document.body.append(intro);
  window.journalCoverPortrait?.decorate(intro.querySelector('.opening-front'));
  desk.inert = true;
  document.body.style.overflow = 'hidden';
  const skip = intro.querySelector('.opening-skip');
  const enter = intro.querySelector('.opening-enter');
  const rewrite = intro.querySelector('.opening-rewrite');
  const pen=new Audio('journal-writing.wav');
  pen.preload='none';pen.playbackRate=3/2.8;
  function stopPen(){pen.pause();pen.currentTime=0;}
  function playPen(){
    if(opened||ended||document.hidden)return;
    stopPen();pen.volume=Math.min(.9,(document.querySelector('#journal-music')?.volume||.3)*2);
    pen.play().then(()=>{if(opened||ended||document.hidden)stopPen();else intro.classList.remove('sound-needs-touch');}).catch(error=>{
      if(!ended&&error.name==='NotAllowedError')intro.classList.add('sound-needs-touch');
    });
  }
  function pauseHidden(){if(document.hidden)stopPen();}
  let rewriteTimer = 0;
  rewrite.addEventListener('click', () => {
    if (opened || ended) return;
    playPen();
    const image=rewrite.querySelector('img');
    image.getAnimations().forEach(animation=>animation.cancel());
    image.animate([{clipPath:'inset(0 100% 0 0)'},{clipPath:'inset(0 0 0 0)'}],{duration:2800,easing:'linear',fill:'both'});
    clearTimeout(autoOpen);
    clearTimeout(rewriteTimer);
    rewriteTimer=setTimeout(unfold,3900);
    timers.add(rewriteTimer);
  });
  let opened = false, ended = false;
  const timers = new Set();
  function later(fn, ms) { const id = setTimeout(() => { timers.delete(id); fn(); }, ms); timers.add(id); }
  function finish() {
    if (ended) return;
    ended = true;
    for (const timer of timers) clearTimeout(timer);
    stopPen();document.removeEventListener('visibilitychange',pauseHidden);
    desk.inert = previousInert;
    document.body.style.overflow = previousOverflow;
    intro.remove();
    document.removeEventListener('keydown', keys);
    window.removeEventListener('hashchange', finish);
    reduced.removeEventListener('change', finish);
    try { sessionStorage.setItem(key, 'seen'); } catch {}
    if (previousFocus?.isConnected && previousFocus !== document.body) previousFocus.focus({preventScroll:true});
    else if (!location.hash) document.querySelector('#openBook')?.focus({preventScroll:true});
    document.dispatchEvent(new Event('dear-opening-finished'));
  }
  function unfold() {
    if (opened || ended) return;
    opened = true;
    stopPen();
    intro.classList.add('is-preparing');
    later(()=>{if(!ended)intro.classList.add('is-unfolding');},520);
    later(() => {
      if (ended) return;
      desk.inert = true;
      intro.classList.add('is-returning');
      const label=intro.querySelector('.opening-front > span');
      label.textContent=document.querySelector('#cover-nameplate')?.textContent.trim() || '';
      window.journalCoverPortrait?.update();
      later(landOnCover, 1850);
    }, 3720);
  }
  function corners(element) {
    const markers=[[0,0],[100,0],[0,100]].map(([x,y])=>{
      const marker=document.createElement('i');
      Object.assign(marker.style,{position:'absolute',left:x+'%',top:y+'%',width:'0',height:'0',margin:'0',padding:'0',border:'0',transform:'none',pointerEvents:'none'});
      element.append(marker);return marker;
    });
    const points=markers.map(marker=>{const r=marker.getBoundingClientRect();return {x:r.left,y:r.top};});
    markers.forEach(marker=>marker.remove());return points;
  }
  async function landOnCover() {
    if(ended)return;
    const scene=intro.querySelector('.opening-scene');
    const [s,sx,sy]=corners(intro.querySelector('.opening-front'));
    const [t,tx,ty]=corners(document.querySelector('#journal .cover'));
    const ux=sx.x-s.x,uy=sx.y-s.y,vx=sy.x-s.x,vy=sy.y-s.y;
    const ax=tx.x-t.x,ay=tx.y-t.y,bx=ty.x-t.x,by=ty.y-t.y;
    const det=ux*vy-uy*vx;
    if(Math.abs(det)<1){finish();return;}
    const a=(ax*vy-bx*uy)/det,b=(ay*vy-by*uy)/det,c=(bx*ux-ax*vx)/det,d=(by*ux-ay*vx)/det;
    const e=t.x-a*s.x-c*s.y,f=t.y-b*s.x-d*s.y;
    intro.classList.add('is-landing');
    try{
      await scene.animate([{transform:'matrix(1,0,0,1,0,0)'},{transform:`matrix(${[a,b,c,d,e,f].join(',')})`}],{duration:850,easing:'cubic-bezier(.22,.65,.3,1)',fill:'forwards'}).finished;
      if(ended)return;
      intro.classList.add('is-leaving');
      later(finish,550);
    }catch{if(!ended)finish();}
  }
  function keys(event) {
    if (event.key === 'Escape') { event.preventDefault(); finish(); }
    if (event.key === 'Tab') {
      event.preventDefault();
      const order = [skip,rewrite,enter];
      const index=order.indexOf(document.activeElement);
      order[(index+(event.shiftKey?-1:1)+order.length)%order.length].focus({preventScroll:true});
    }
  }
  skip.addEventListener('click', finish);
  enter.addEventListener('click', unfold);
  document.addEventListener('keydown', keys);
  window.addEventListener('hashchange', finish);
  reduced.addEventListener('change', finish);
  document.addEventListener('journal-motion-change',finish,{once:true});
  skip.focus({preventScroll:true});
  document.addEventListener('visibilitychange',pauseHidden);
  later(playPen,450);
  const autoOpen = setTimeout(unfold, 4600);
  timers.add(autoOpen);
  // Always release the page even if a browser pauses an animation.
  later(finish, 15500);
})();
