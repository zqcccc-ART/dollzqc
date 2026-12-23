(() => {
  const storeKey='dear-doll-hands-on-v1';
  let progress={};try{progress=JSON.parse(localStorage.getItem(storeKey)||'{}');}catch{}
  if(!progress||typeof progress!=='object'||Array.isArray(progress))progress={};
  const help=document.createElement('button');help.type='button';help.className='journal-guide-launch';help.textContent='新手引导';
  const invite=document.createElement('aside');invite.className='journal-guide-invite';invite.hidden=true;
  invite.innerHTML='<span>第一次来？跟着提示亲手玩一遍。</span><button type="button" data-start>带我试试</button><button type="button" data-dismiss aria-label="关闭新手提示">×</button>';
  const panel=document.createElement('section');panel.className='play-guide-tip';panel.hidden=true;panel.setAttribute('aria-label','当前操作提示');
  panel.innerHTML='<header><span class="play-guide-label"></span><button type="button" data-stop aria-label="退出新手引导">×</button></header><div aria-live="polite"><h2></h2><p></p></div><footer><span class="play-guide-count"></span><button type="button" data-skip>这张先放一边</button></footer>';
  document.body.append(help,invite,panel);
  let enabled=false,context='',state=null,highlight=null,lastTarget=null,readyAt=0,lastInput=0,missingSince=0,currentFlow=null;
  const visible=node=>Boolean(node?.isConnected&&node.getClientRects().length&&getComputedStyle(node).visibility!=='hidden');
  const find=selector=>[...document.querySelectorAll(selector)].find(visible);
  const opened=selector=>Boolean(document.querySelector(selector)?.open);
  const stored=name=>{try{return localStorage.getItem(name);}catch{return null;}};
  const phase=()=>document.querySelector('#sewing-project')?.dataset.phase||'';
  const changed=selector=>Boolean(find(selector)?.value.trim());
  const step=(target,title,copy,done,trigger)=>({target,title,copy,done,trigger});
  const clicked=state=>state.clicked;
  const bookOpen=()=>journal.classList.contains('open');
  function contextNow(){
    const modal=document.querySelector('dialog[open]');
    if(modal)return 'dialog:'+ (modal.id||modal.getAttribute('aria-label')||'other');
    if(!document.querySelector('#angle-scene').hidden)return 'exhibit';
    if(location.hash==='#workbench'){
      if(!document.querySelector('#fabric-palette').hidden)return 'fabric';
      if(!document.querySelector('#sewing-project').hidden)return 'sew:'+phase();
      return 'workbench';
    }
    return bookOpen()?'page:'+chapters[current].tab:'cover';
  }
  function flow(key){
    if(key==='cover')return [
      step('#openBook','轻轻转一转手账','按住封面左右拖动，工牌会从夹层露出。也可以跳过这一步，直接翻开本子。',()=>document.querySelector('.cover-badge-drop')?.dataset.state==='free'),
      step('.cover-hanging-badge','点一下露出的工牌','工牌可以拖到旁边，也可以拖回夹层。现在点击工牌，打开个人资料编辑。',()=>Boolean(document.querySelector('dialog[open]'))),
      step('#openBook','翻开你的小世界','点击封面打开手账，接着会出现翻页和分类的操作提示。',bookOpen)
    ];
    if(key==='workbench')return [step('[data-tool="pencil"]','先画一件小衣服','拿起画笔，写下想做的衣服，或随手画个轮廓。先从一件小背心开始也很好。',()=>opened('#garment-design'))];
    if(key==='fabric')return [
      step('#fabric-palette fieldset:first-of-type','先挑一块布','棉麻、针织，还是软软的绒布？点一下喜欢的材质。',clicked,'#fabric-palette fieldset:first-of-type button'),
      step('#fabric-palette fieldset:nth-of-type(2)','再添一点颜色','点击色块选颜色。选好后点“收起布料”，再把布料拖到裁片上。',clicked,'#fabric-palette fieldset:nth-of-type(2) button'),
      step('.confirm-fabric','把布料收起来','点这里收起面料卡，回到裁片旁继续操作。',()=>document.querySelector('#fabric-palette').hidden)
    ];
    if(key.startsWith('sew:')){
      const p=key.slice(4);
      const options={
        ready:['#sewing-output button','把裁片放到桌上','点击“把裁片放到桌上”，让这张设计进入制作步骤。'],
        placed:['[data-tool="fabric"]','给裁片选布料','点击布料选择材质和颜色。关闭面料卡后，按住布料贴纸拖到裁片上。'],
        laid:['[data-tool="scissors"]','沿着纸样裁剪','按住剪刀拖到裁片上，松开完成裁剪。裁好后会出现缝制提示。'],
        cut:['[data-tool="thread"]','把裁片缝起来','按住针线拖到裁片上，松开进行缝制。'],
        sewn:['#sewing-output','试穿做好的娃衣','在这里点击试穿，让娃娃穿上新衣服；满意后可以完成并保存。'],
        fitting:['#sewing-output','把这件衣服保存下来','先观察穿着效果，再点击完成娃衣。填好名称后保存到娃衣柜。'],
        stored:['#sewing-output','衣服已经收好了','可以打开娃衣柜查看成品，也可以继续设计下一件。']
      };
      const o=options[p];return o?[step(...o,()=>phase()!==p||Boolean(document.querySelector('dialog[open]'))||location.hash!=='#workbench')]:[];
    }
    if(key==='dialog:garment-design')return [
      step('#design-description, #design-canvas','说说你想做什么','输入一句衣服描述；也可以切换到“手绘草图”，在画布上画出轮廓。',s=>changed('#design-description')||s.dragged),
      step('.design-measures','量一量娃娃尺寸','填写实际尺寸。胸围或腰围、衣长会影响裁片，不需要为了教程随意填写。',()=>changed('#design-girth')&&changed('#design-length')),
      step('#garment-form [type="submit"]','生成这件衣服的裁片','点击生成。只有表单填写正确、设计窗口关闭后，才算完成这一步。',()=>!opened('#garment-design'))
    ];
    if(key==='dialog:doll-rooms')return [
      step('#room-objects .room-object','把小床挪到喜欢的位置','按住这件家具，慢慢拖到新位置。窗边，还是靠墙？你来决定。',s=>s.dragged&&stored('bear-journal-room-arrangements')!==s.before),
      step('#room-size','调一调物件的大小','物件选中后，拖动这个滑杆，看看比例如何变化。',s=>s.input,'#room-size'),
      step('#room-exhibit-save','把自己的小屋加入展示','如果喜欢现在的布置，点这里保存到立体展示。也可以跳过，继续慢慢布置。',s=>stored('bear-journal-room-exhibits')!==s.exhibits)
    ];
    if(key==='exhibit')return [
      step('.angle-object','转一转立体作品','按住作品左右或上下拖动，观察不同方向。',s=>s.dragged),
      step('.angle-caption','看看下一件作品','点击左右箭头浏览娃衣和小屋。',clicked,'.angle-caption button'),
      step('#view-pull','拉下挂件，回到手账','点击或向下拉这个挂件，回到手账内页。',()=>document.querySelector('#angle-scene').hidden)
    ];
    if(key.startsWith('dialog:')){
      const modal=document.querySelector('dialog[open]');
      if(modal?.querySelector('[name="id"]'))return [
        step('dialog[open] [name="id"]','写下你的昵称','在这里修改昵称。资料不会因为教程自动改变，只有你保存才生效。',s=>s.input,'dialog[open] [name="id"]'),
        step('dialog[open] [name="bio"]','留一句关于自己的话','可以写下喜欢的娃娃或手作。头像也能在左侧自行更换。',s=>s.input,'dialog[open] [name="bio"]'),
        step('dialog[open] [type="submit"]','保存你的工牌资料','确认资料后点击保存；暂时不改也可以退出这个窗口。',()=>!modal.open)
      ];
      if(modal?.querySelector('[name="coverName"]'))return [step('dialog[open] [name="coverName"]','给手账写上名字','输入封面上想显示的名字，再点击保存。',()=>!modal.open)];
      return [step('dialog[open] form, dialog[open]','在这个窗口继续操作','按窗口提示填写或选择内容。可以随时关闭窗口，回到原来的页面继续体验。',()=>!modal?.open)];
    }
    if(key==='page:娃衣')return [
      step('.paper-edge-sticker.camera-sticker, .camera-sticker:not(.edge-sticker-source)','先给娃娃建立档案','点击相机，导入或拍摄娃娃的正面、背面和侧面。暂时没有照片也可以关闭窗口继续玩。',()=>opened('#doll-capture')),
      step('.workbench-sticker','进入娃衣工作台','点击工作台贴纸，开始设计。到了工作台，提示会跟着工具继续出现。',()=>location.hash==='#workbench')
    ];
    if(key==='page:小屋')return [step('.paper-edge-sticker.room-sticker, .room-plan-sketch','打开小屋布置台','点击房子或草图，就可以摆放家具和娃娃。下一步会带你亲手移动物件。',()=>opened('#doll-rooms'))];
    if(key==='page:社区')return [
      step('.community-category-bar','找找同好的内容','点一个分类，看看不同主题的帖子。',clicked,'.community-category-bar button'),
      step('.community-filters input','试着找点什么','输入一个关键词，页面会按内容筛选帖子。',s=>s.input,'.community-filters input'),
      step('[data-community-mine]','找到我的手账','点这里进入你的个人手账，查看自己的记录。',()=>chapters[current].tab==='我的')
    ];
    if(key==='page:我的')return [step('.profile-card-edit','工牌也是编辑入口','点一下工牌，就能编辑头像、昵称和简介。',()=>Boolean(document.querySelector('dialog[open]')))];
    return [
      step('#next','亲手翻一页','点击下一页试试。手机上每次显示一页，可以慢慢翻看。',clicked,'#next'),
      step('#bookmarks','用标签直接找内容','点上方的分类标签，跳到感兴趣的章节。',clicked,'#bookmarks button'),
      step('#view-pull','向上拉，看看立体作品','点击或向上拉下方挂件，会切换到立体展示。',()=>!document.querySelector('#angle-scene').hidden)
    ];
  }
  function save(){try{localStorage.setItem(storeKey,JSON.stringify(progress));localStorage.setItem('dear-doll-guide-seen-v1','1');}catch{}}
  function clearHighlight(){highlight?.classList.remove('play-guide-target');highlight=null;}
  function stop(){enabled=false;clearInterval(timer);timer=0;state=null;context='';clearHighlight();panel.hidden=true;help.textContent='新手引导';help.setAttribute('aria-pressed','false');}
  function begin(){if(document.querySelector('.dear-opening'))return;enabled=true;if(!timer)timer=setInterval(tick,180);invite.hidden=true;context='';state=null;help.textContent='退出引导';help.setAttribute('aria-pressed','true');const k=contextNow();progress[k]=0;save();tick();}
  function advance(){if(!context)return;progress[context]=(progress[context]||0)+1;save();state=null;clearHighlight();panel.classList.add('is-complete');panel.querySelector('.play-guide-label').textContent='这一步，收好啦 ✓';readyAt=performance.now()+380;}
  help.addEventListener('click',()=>enabled?stop():begin());
  invite.querySelector('[data-start]').addEventListener('click',begin);
  invite.querySelector('[data-dismiss]').addEventListener('click',()=>{invite.hidden=true;save();});
  panel.querySelector('[data-stop]').addEventListener('click',stop);
  panel.querySelector('[data-skip]').addEventListener('click',()=>{advance();tick();});
  let pointer=null;
  document.addEventListener('pointerdown',e=>{if(enabled&&highlight?.contains(e.target))pointer={id:e.pointerId,x:e.clientX,y:e.clientY};},true);
  document.addEventListener('pointerup',e=>{if(pointer?.id===e.pointerId&&state){state.dragged=Math.hypot(e.clientX-pointer.x,e.clientY-pointer.y)>10;pointer=null;}},true);
  document.addEventListener('pointercancel',()=>{pointer=null;},true);
  document.addEventListener('click',e=>{if(enabled&&state?.step.trigger&&e.target.closest(state.step.trigger))state.clicked=true;},true);
  document.addEventListener('input',e=>{if(enabled&&state&&e.target.closest(state.step.trigger||state.step.target)){state.input=true;lastInput=performance.now();}},true);
  function position(target){
    if(pointer)return;
    const docked=innerWidth<=650&&Boolean(target.closest('#controls'));
    if(docked){
      const controls=document.querySelector('#controls');
      const fresh=panel.dataset.docked!=='true';
      panel.dataset.docked='true';
      if(panel.nextElementSibling!==controls)controls.before(panel);
      Object.assign(panel.style,{position:'relative',left:'',top:'',width:Math.min(300,innerWidth-48)+'px',margin:'-12px auto 24px'});
      if(fresh)requestAnimationFrame(()=>controls.scrollIntoView({block:'nearest',behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'instant':'smooth'}));
      return;
    }
    delete panel.dataset.docked;panel.style.position='fixed';panel.style.margin='0';
    const box=target.getBoundingClientRect(),gap=32,pad=18,w=Math.min(innerWidth>650?340:300,innerWidth-36);
    panel.style.width=w+'px';const h=panel.getBoundingClientRect().height||170;
    const paper=journal.getBoundingClientRect();
    const outsideBook=bookOpen()&&!journal.contains(target)&&!document.querySelector('dialog[open]')&&document.querySelector('#angle-scene').hidden;
    const overlap=(x,y,r,space=0)=>Math.max(0,Math.min(x+w,r.right+space)-Math.max(x,r.left-space))*Math.max(0,Math.min(y+h,r.bottom+space)-Math.max(y,r.top-space));
    const candidates=[
      [box.left+box.width/2-w/2,box.bottom+gap],
      [box.right+gap,box.top+box.height/2-h/2],
      [box.left-w-gap,box.top+box.height/2-h/2],
      [box.left+box.width/2-w/2,box.top-h-gap]
    ].map(([x,y],order)=>{
      const px=Math.max(pad,Math.min(innerWidth-w-pad,x)),py=Math.max(pad,Math.min(innerHeight-h-pad,y));
      const score=overlap(px,py,box,14)*15+(outsideBook?overlap(px,py,paper,22)*3:0)+Math.hypot(px-x,py-y)*2+order*30;
      return {x:px,y:py,score};
    });
    candidates.sort((a,b)=>a.score-b.score);
    const best=candidates[0];
    best.y=Math.max(pad,best.y-24);
    if(Math.abs((parseFloat(panel.style.left)||0)-best.x)>2)panel.style.left=best.x+'px';
    if(Math.abs((parseFloat(panel.style.top)||0)-best.y)>2)panel.style.top=best.y+'px';
  }
  function tick(){
    if(!enabled)return;
    if(document.querySelector('.dear-opening')||document.hidden){panel.hidden=true;return;}
    // Evaluate the previous page before switching context, so opening a modal counts.
    if(state&&!pointer&&(!state.input||performance.now()-lastInput>700)&&state.step.done(state))advance();
    const next=contextNow();if(next!==context){context=next;currentFlow=flow(context);state=null;clearHighlight();}
    if(performance.now()<readyAt)return;
    const list=currentFlow||flow(context),n=progress[context]||0;
    if(n>=list.length){panel.hidden=true;clearHighlight();return;}
    if(!state){state={step:list[n],clicked:false,input:false,dragged:false,before:stored('bear-journal-room-arrangements'),exhibits:stored('bear-journal-room-exhibits')};panel.querySelector('h2').textContent=state.step.title;panel.querySelector('p').textContent=state.step.copy;panel.classList.remove('is-complete');panel.classList.remove('is-fresh');void panel.offsetWidth;panel.classList.add('is-fresh');panel.querySelector('.play-guide-label').textContent=context.includes('sew:')||context==='workbench'||context==='fabric'?'工坊旁的小纸条':context.includes('rooms')?'小屋布置笔记':context==='cover'?'夹在封面的一句话':context==='exhibit'?'换个角度看看':'写在页边的小提醒';panel.querySelector('.play-guide-count').textContent='小记 '+(n+1)+' / '+list.length;}
    const target=find(state.step.target);
    if(!target){if(!missingSince)missingSince=performance.now();if(performance.now()-missingSince>600)panel.hidden=true;clearHighlight();return;}missingSince=0;
    if(highlight!==target){clearHighlight();highlight=target;highlight.classList.add('play-guide-target');const r=target.getBoundingClientRect();if(!pointer&&(r.bottom>innerHeight-24||r.top<24))target.scrollIntoView({block:'nearest',behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'instant':'smooth'});}
    const fabric=document.querySelector('#fabric-palette');const host=document.querySelector('dialog[open]')||(fabric&&!fabric.hidden&&typeof fabric.showPopover==='function'?fabric:null)||document.body;if(panel.parentElement!==host&&!(panel.dataset.docked==='true'&&innerWidth<=650&&target.closest('#controls')))host.append(panel);
    panel.hidden=false;position(target);lastTarget=target;
  }
  let timer=0;
  window.addEventListener('pageshow',event=>{if(event.persisted&&enabled)timer=setInterval(tick,180);});
  window.addEventListener('pagehide',()=>{clearInterval(timer);clearHighlight();});
  function welcome(){help.hidden=Boolean(document.querySelector('.dear-opening'));let done=false;try{done=localStorage.getItem('dear-doll-guide-seen-v1')==='1';}catch{}if(!help.hidden&&!done&&!location.hash)invite.hidden=false;}
  document.addEventListener('dear-opening-finished',welcome);welcome();
})();
