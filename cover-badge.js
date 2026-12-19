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
  const hint=document.getElementById('instruction'),initialHint=hint.textContent;
  let state='hidden',position={x:0,y:0},pulling=null,gesture=null,ignoreClick=false,suppressClick=false,navigating=false,timer=0;
  const size=()=>({w:Math.min(260,Math.max(170,innerWidth*.22)),h:Math.min(260,Math.max(170,innerWidth*.22))/2+46});
  function setPosition(x,y,clampToView=true){
    const {w,h}=size();
    position={x:clampToView?Math.max(10,Math.min(innerWidth-w-10,x)):x,y:clampToView?Math.max(10,Math.min(innerHeight-h-10,y)):y};
    Object.assign(drop.style,{left:position.x+'px',top:position.y+'px',width:w+'px'});
  }
  function sync(){drop.querySelector('.hanging-badge-avatar').replaceChildren(...Array.from(document.querySelector('.pocket-avatar').childNodes,n=>n.cloneNode(true)));drop.querySelector('strong').textContent=document.querySelector('.pocket-id').textContent;}
  function setState(next){state=next;drop.dataset.state=next;badge.setAttribute('aria-label','打开我的手账');}
  let flight;
  let tiltTimer = 0;
  function checkTilt() {
    clearTimeout(tiltTimer);
    if (state !== 'hidden' || !suppressClick || Math.abs(angle) < 18) return;
    tiltTimer = setTimeout(() => {
      if (state === 'hidden' && Math.abs(angle) >= 18 && !book.classList.contains('open')) {
        endShake();
        reveal();
      }
    }, 180);
  }
  function opening(){
    const r=face.getBoundingClientRect();
    const degrees = state === 'hidden' ? angle : parseFloat(book.style.getPropertyValue('--spill-angle'));
    const fromRight = Math.sin((degrees - 4) * Math.PI / 180) >= 0;
    const marker = face.querySelector('.seam-point');
    marker.style.left = fromRight ? '100%' : '65%';
    marker.style.top = fromRight ? '65%' : '100%';
    const point=marker.getBoundingClientRect();
    return {x:point.left,y:point.top,r};
  }
  function pose(){
    book.style.setProperty('--shift','0px');
    book.style.setProperty('--rise',innerWidth < 700 ? '-32px' : '0px');
    const fit = parseFloat(book.style.getPropertyValue('--fit')) || 1;
    book.style.setProperty('--spill-size',fit * .84);
    book.style.setProperty('--spill-angle',angle + 'deg');
  }
  function landing(){
    const a=opening(),s=size();
    if (innerWidth < 700) return {x:a.x-s.w/2,y:a.r.bottom+14};
    const rightSide = a.x > a.r.left + a.r.width / 2;
    return {x:rightSide ? a.r.right+18 : a.r.left-s.w-18,y:a.y+30};
  }
  function path(start){
    const a=opening(),s=size(),x=a.x-s.w/2,y=a.y-s.h/2;
    const frame=(x,y,d,offset)=>({left:x+'px',top:y+'px',rotate:d+'deg',offset});
    return [
      frame(a.r.left+(a.r.width-s.w)/2,a.r.top+(a.r.height-s.h)/2,angle * .25,0),
      frame(x,y-20,angle * .18,.36),
      frame(x,y+28,angle * .1,.58),
      frame(start.x+8,start.y+4,-4,.85),
      frame(start.x-1,start.y-1,1,.94),
      frame(start.x,start.y,0,1)
    ];
  }
  function slide(back){
    drop.hidden=false;
    if(!back){const p=landing();setPosition(p.x,p.y)}
    const finish=()=>{
      if(back){hide();hint.textContent=initialHint;return}
      setState('free');
      hint.textContent='点击工牌查看我的手账 · 拖回书页边缘收好';
    };
    if(reduced.matches){finish();return}
    flight=drop.animate(path(position),{duration:back?660:1150,direction:back?'reverse':'normal',easing:'linear'});
    flight.onfinish=finish;
  }
  function reveal(){
    if(moving||book.classList.contains('open')||state!=='hidden')return;
    clearTimeout(tiltTimer);
    sync();setState('revealing');pose();book.classList.add('badge-spilled');
    timer=setTimeout(()=>slide(false),reduced.matches?0:680);
  }
  function nearOpening(x,y){
    const a=opening();return Math.hypot(x-a.x,y-a.y)<Math.max(70,a.r.width*.35);
  }
  function showSlot(show){
    slot.hidden=!show;if(!show)return;
    const a=opening(),w=Math.min(a.r.width*.7,220);
    Object.assign(slot.style,{left:(a.x-w/2)+'px',top:(a.y-19)+'px',width:w+'px'});
  }
  function hide(){
    clearTimeout(tiltTimer);
    clearTimeout(timer);if(flight){flight.onfinish=null;flight.cancel();flight=null}
    drop.hidden=slot.hidden=true;pulling=null;setState('hidden');
    if(book.classList.contains('badge-spilled'))book.classList.remove('badge-spilled');
  }
  function dock(){
    if(state!=='free')return;
    setState('returning');showSlot(false);
    angle = parseFloat(book.style.getPropertyValue('--spill-angle')) || angle;
    book.style.setProperty('--turn', angle + 'deg');
    timer=setTimeout(()=>slide(true),0);
  }
  badge.style.touchAction='none';
  badge.addEventListener('dragstart',e=>e.preventDefault());
  badge.addEventListener('pointerdown',e=>{
    if(e.button!==0||!e.isPrimary||state!=='free')return;
    ignoreClick=false;pulling={id:e.pointerId,x:e.clientX,y:e.clientY,start:{...position},distance:0};badge.setPointerCapture(e.pointerId);
  });
  window.addEventListener('pointermove',e=>{
    if(!pulling||pulling.id!==e.pointerId)return;
    const dx=e.clientX-pulling.x,dy=e.clientY-pulling.y;pulling.distance=Math.hypot(dx,dy);
    if(pulling.distance<5)return;
    {
      setPosition(pulling.start.x+dx,pulling.start.y+dy);showSlot(nearOpening(e.clientX,e.clientY));
    }
  });
  window.addEventListener('pointerup',e=>{
    if(!pulling||pulling.id!==e.pointerId)return;
    const p=pulling;pulling=null;showSlot(false);
    if(p.distance<6)return;
    ignoreClick=true;
    if(nearOpening(e.clientX,e.clientY))dock();
  });
  window.addEventListener('pointercancel',()=>{pulling=null;showSlot(false);});
  badge.addEventListener('click',e=>{
    if(ignoreClick){ignoreClick=false;if(e.detail>0)return;}
    if(state!=='free'||moving||navigating)return;
    navigating=true;setOpen(true);const started=performance.now();
    function arrive(){if(moving&&performance.now()-started<2500){requestAnimationFrame(arrive);return;}navigating=false;if(book.classList.contains('open'))window.personalJournal.openPocketItem('left');}
    requestAnimationFrame(arrive);
  });
  badge.addEventListener('keydown',e=>{if(e.key==='Escape'&&state==='free'){e.preventDefault();dock();face.focus({preventScroll:true});}});
  let angle=0;
  function rotate(degrees){
    const free=state==='free';
    if(!free)angle=degrees;
    const a=(degrees-4)*Math.PI/180,x=Math.abs(Math.cos(a)),y=Math.abs(Math.sin(a));
    const w=face.offsetWidth,h=face.offsetHeight;
    const fit=Math.min(1,(innerWidth-32)/(x*w+y*h),h/(y*w+x*h));
    book.style.setProperty(free?'--spill-angle':'--turn',degrees+'deg');
    if(!free)book.style.setProperty('--fit',fit);
  }
  face.style.touchAction='none';
  face.addEventListener('dragstart',e=>e.preventDefault());
  face.addEventListener('pointerdown',e=>{
    if(e.button!==0||!e.isPrimary||moving||book.classList.contains('open')||zoom>1||!['hidden','free'].includes(state))return;
    const r=face.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2;
    suppressClick=false;
    gesture={id:e.pointerId,cx,cy,x:e.clientX,y:e.clientY,
      from:state==='free'?parseFloat(book.style.getPropertyValue('--spill-angle')):angle,
      central:Math.hypot(e.clientX-cx,e.clientY-cy)<r.width*.15,
      prev:Math.atan2(e.clientY-cy,e.clientX-cx),delta:0};
    face.setPointerCapture(e.pointerId);
  });
  face.addEventListener('pointermove',e=>{
    const g=gesture;
    if(!g||g.id!==e.pointerId)return;
    const reach=e.clientX-g.x;
    if(!suppressClick&&Math.hypot(reach,e.clientY-g.y)<7)return;
    suppressClick=true;cover.classList.add('turning');
    const current=Math.atan2(e.clientY-g.cy,e.clientX-g.cx),diff=current-g.prev;
    g.delta+=Math.atan2(Math.sin(diff),Math.cos(diff))*180/Math.PI;g.prev=current;
    rotate(g.from+(g.central?reach*.5:g.delta));
    checkTilt();
  });
  function endShake(){gesture=null;cover.classList.remove('turning')}

  face.addEventListener('pointerup',endShake);face.addEventListener('pointercancel',endShake);
  face.addEventListener('lostpointercapture',e=>{if(e.target===face&&!face.hasPointerCapture(e.pointerId))endShake();});
  face.addEventListener('click',e=>{if(suppressClick){suppressClick=false;if(e.detail>0){e.preventDefault();e.stopImmediatePropagation();}}},true);
  face.addEventListener('keydown',e=>{if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();reveal();}});
  new MutationObserver(()=>{if(book.classList.contains('open')){hide();endShake();rotate(0);hint.textContent=initialHint;}}).observe(book,{attributes:true,attributeFilter:['class']});
  window.addEventListener('resize',()=>{if(state==='hidden')rotate(angle);if(state==='free'){const turn=book.style.getPropertyValue('--spill-angle');pose();book.style.setProperty('--spill-angle',turn);setPosition(position.x,position.y)}});
  window.addEventListener('scroll',()=>{showSlot(false);},{passive:true});
  pocketBadge.insertAdjacentHTML('afterbegin',cord.replaceAll('badge-snap-metal','pocket-badge-snap-metal'));
})();


