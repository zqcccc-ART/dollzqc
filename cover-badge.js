(() => {
  const book=document.getElementById('journal');
  const face=document.getElementById('openBook');
  const cover=book.querySelector('.cover');
  const pocketBadge=document.querySelector('.pocket-badge');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const cord=`<svg class="badge-lanyard" viewBox="0 0 100 160" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="badge-snap-metal"><stop stop-color="#6f716d"/><stop offset=".28" stop-color="#e4e1d5"/><stop offset=".6" stop-color="#999c93"/><stop offset="1" stop-color="#dbd7c9"/></linearGradient></defs><path d="M56 15L87 21L85 49L58 47Z" fill="url(#badge-snap-metal)" stroke="#64665f" stroke-width="2"/><path d="M62 20L82 24V43" fill="none" stroke="#fff7e3" stroke-width="1.5"/><path d="M36 21Q35 4 50 4Q65 4 65 21L63 149Q50 157 36 149Z" fill="#443326" stroke="#281f19" stroke-width="2"/><path d="M40 24V144M59 24V144" stroke="#a88b64" stroke-width="1" stroke-dasharray="2 3"/><circle cx="50" cy="25" r="6" fill="url(#badge-snap-metal)" stroke="#8b785b" stroke-width="2"/><circle cx="50" cy="89" r="11" fill="url(#badge-snap-metal)" stroke="#e2dac5" stroke-width="2"/><circle cx="49" cy="87" r="7" fill="none" stroke="#777b73" stroke-width="1"/><path d="M37 135Q50 143 63 135V150Q50 157 37 150Z" fill="#30251d" stroke="#73614a"/></svg>`;
  const drop=document.createElement('div');
  drop.className='cover-badge-drop';drop.hidden=true;
  drop.innerHTML=cord+'<button class="cover-hanging-badge" type="button" aria-label="拖出手账里的工牌"><span class="hanging-badge-window"><span class="hanging-badge-avatar" aria-hidden="true"></span><span class="hanging-badge-copy"><b>我的</b><strong></strong></span></span></button>';
  document.body.append(drop);
  const badge=drop.querySelector('button');
  const slot=document.createElement('div');slot.className='badge-return-slot';slot.hidden=true;slot.textContent='松手放回夹层';document.body.append(slot);
  const hint=document.getElementById('instruction');
  let state='hidden',position={x:0,y:0},pulling=null,gesture=null,ignoreClick=false,suppressClick=false,navigating=false,timer=0;
  const size=()=>({w:Math.min(260,Math.max(170,innerWidth*.22)),h:Math.min(260,Math.max(170,innerWidth*.22))/2+46});
  function opening(){const r=face.getBoundingClientRect();return {x:r.left+r.width*.5,y:r.bottom-8,r};}
  function setPosition(x,y,clampToView=true){
    const {w,h}=size();
    position={x:clampToView?Math.max(10,Math.min(innerWidth-w-10,x)):x,y:clampToView?Math.max(10,Math.min(innerHeight-h-10,y)):y};
    Object.assign(drop.style,{left:position.x+'px',top:position.y+'px',width:w+'px'});
  }
  function sync(){drop.querySelector('.hanging-badge-avatar').replaceChildren(...Array.from(document.querySelector('.pocket-avatar').childNodes,n=>n.cloneNode(true)));drop.querySelector('strong').textContent=document.querySelector('.pocket-id').textContent;}
  function setState(next){state=next;drop.dataset.state=next;badge.setAttribute('aria-label',next==='peek'?'拖出手账里的工牌':'打开我的手账');}
  function peekPosition(){const a=opening(),s=size();setPosition(a.x-s.w*.5,a.y-s.h+22,false);}
  function reveal(){
    if(moving||book.classList.contains('open')||state!=='hidden')return;
    sync();setState('revealing');book.classList.add('badge-spilled');
    clearTimeout(timer);timer=setTimeout(()=>{
      if(book.classList.contains('open'))return;
      setState('peek');drop.hidden=false;peekPosition();
      hint.textContent='书页下方露出工牌一角，向下拖出；点击也可拉出。';
      if(!reduced.matches)drop.animate([{opacity:0,translate:'0 -7px'},{opacity:1,translate:'0 0'}],{duration:350,easing:'ease-out'});
    },reduced.matches?0:850);
  }
  function extract(){
    const a=opening(),s=size(),old={...position};
    setState('free');drop.style.removeProperty('--pull');
    setPosition(a.x-s.w*.5,a.y+20);
    hint.textContent='工牌可以拖到左侧空白处；拖回书页开口即可收好，点击查看我的手账。';
    if(!reduced.matches)drop.animate([{left:old.x+'px',top:old.y+'px',opacity:.7},{left:position.x+'px',top:position.y+'px',opacity:1}],{duration:350,easing:'ease-out'});
  }
  function nearOpening(x,y){const a=opening();return x>a.r.left+10&&x<a.r.right-10&&Math.abs(y-a.y)<65;}
  function showSlot(show){const a=opening(),w=Math.min(a.r.width*.7,260);slot.hidden=!show;if(show)Object.assign(slot.style,{left:(a.x-w/2)+'px',top:(a.y-19)+'px',width:w+'px'});}
  function hide(){clearTimeout(timer);drop.hidden=true;slot.hidden=true;pulling=null;setState('hidden');drop.style.removeProperty('--pull');if(book.classList.contains('badge-spilled'))book.classList.remove('badge-spilled');}
  function dock(){
    const old={...position};setState('returning');showSlot(false);peekPosition();
    const finish=()=>{hide();hint.textContent='工牌已收回手账。点击翻开，或再次左右晃动露出工牌。';};
    if(reduced.matches){finish();return;}
    drop.animate([{left:old.x+'px',top:old.y+'px',clipPath:'inset(0)',opacity:1},{left:position.x+'px',top:position.y+'px',clipPath:'inset(80% 0 0 75%)',opacity:0}],{duration:480,easing:'ease-in',fill:'forwards'}).finished.then(()=>{drop.getAnimations().forEach(a=>a.cancel());finish();});
  }
  badge.style.touchAction='none';
  badge.addEventListener('dragstart',e=>e.preventDefault());
  badge.addEventListener('pointerdown',e=>{
    if(e.button!==0||!e.isPrimary||!['peek','free'].includes(state))return;
    ignoreClick=false;pulling={id:e.pointerId,x:e.clientX,y:e.clientY,start:{...position},from:state,distance:0};badge.setPointerCapture(e.pointerId);
  });
  window.addEventListener('pointermove',e=>{
    if(!pulling||pulling.id!==e.pointerId)return;
    const dx=e.clientX-pulling.x,dy=e.clientY-pulling.y;pulling.distance=Math.hypot(dx,dy);
    if(pulling.distance<5)return;
    if(pulling.from==='peek'){
      const p=Math.max(0,Math.min(1,dy/85));drop.style.setProperty('--pull',p);setPosition(pulling.start.x+Math.max(-25,Math.min(25,dx)),pulling.start.y+Math.max(0,dy),false);
    }else{
      setPosition(pulling.start.x+dx,pulling.start.y+dy);showSlot(nearOpening(e.clientX,e.clientY));
    }
  });
  window.addEventListener('pointerup',e=>{
    if(!pulling||pulling.id!==e.pointerId)return;
    const p=pulling;pulling=null;showSlot(false);
    if(p.distance<6)return;
    ignoreClick=true;
    if(p.from==='peek'){if(e.clientY-p.y>20)extract();else{drop.style.removeProperty('--pull');peekPosition();}}
    else if(nearOpening(e.clientX,e.clientY))dock();
  });
  window.addEventListener('pointercancel',()=>{if(pulling?.from==='peek'){drop.style.removeProperty('--pull');peekPosition();}pulling=null;showSlot(false);});
  badge.addEventListener('click',e=>{
    if(ignoreClick){ignoreClick=false;if(e.detail>0)return;}
    if(state==='peek'){extract();return;}
    if(state!=='free'||moving||navigating)return;
    navigating=true;setOpen(true);const started=performance.now();
    function arrive(){if(moving&&performance.now()-started<2500){requestAnimationFrame(arrive);return;}navigating=false;if(book.classList.contains('open'))window.personalJournal.openPocketItem('left');}
    requestAnimationFrame(arrive);
  });
  badge.addEventListener('keydown',e=>{if(e.key==='Escape'&&state==='free'){e.preventDefault();dock();face.focus({preventScroll:true});}});
  face.style.touchAction='pan-y';face.addEventListener('dragstart',e=>e.preventDefault());
  face.addEventListener('pointerdown',e=>{
    if(e.button!==0||!e.isPrimary||moving||book.classList.contains('open')||zoom>1)return;
    suppressClick=false;gesture={id:e.pointerId,last:e.clientX,x:e.clientX,y:e.clientY,total:0,reach:0,sign:0,turns:0,dragged:false};
  });
  face.addEventListener('pointermove',e=>{
    if(!gesture||gesture.id!==e.pointerId)return;
    const dx=e.clientX-gesture.last;if(Math.abs(dx)<3)return;
    if(!gesture.dragged&&Math.abs(e.clientY-gesture.y)>Math.abs(e.clientX-gesture.x)*1.3)return;
    if(Math.abs(e.clientX-gesture.x)>8){gesture.dragged=true;suppressClick=true;if(!face.hasPointerCapture(e.pointerId))face.setPointerCapture(e.pointerId);if(!reduced.matches)book.style.setProperty('--shake-x',Math.max(-14,Math.min(14,(e.clientX-gesture.x)*.25))+'px');}
    const sign=Math.sign(dx);if(gesture.sign&&sign!==gesture.sign)gesture.turns++;gesture.sign=sign;gesture.total+=Math.abs(dx);gesture.last=e.clientX;gesture.reach=Math.max(gesture.reach,Math.abs(e.clientX-gesture.x));
    if(gesture.dragged&&gesture.total>140&&gesture.turns>=2&&gesture.reach>=Math.min(40,face.clientWidth*.1))reveal();
  });
  function endShake(){gesture=null;book.style.removeProperty('--shake-x');}
  face.addEventListener('pointerup',endShake);face.addEventListener('pointercancel',endShake);
  face.addEventListener('lostpointercapture',e=>{if(e.target===face&&!face.hasPointerCapture(e.pointerId))endShake();});
  face.addEventListener('click',e=>{if(suppressClick){suppressClick=false;if(e.detail>0){e.preventDefault();e.stopImmediatePropagation();}}},true);
  face.addEventListener('keydown',e=>{if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();reveal();}});
  new MutationObserver(()=>{if(book.classList.contains('open')){hide();endShake();}}).observe(book,{attributes:true,attributeFilter:['class']});
  window.addEventListener('resize',()=>{if(state==='peek')peekPosition();else if(state==='free')setPosition(position.x,position.y);});
  window.addEventListener('scroll',()=>{if(state==='peek')peekPosition();showSlot(false);},{passive:true});
  pocketBadge.insertAdjacentHTML('afterbegin',cord.replaceAll('badge-snap-metal','pocket-badge-snap-metal'));
})();
