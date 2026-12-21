(() => {
  const key = 'dear-doll-guide-seen-v1';
  const steps = [
    {title:'先认识这本手账',tag:'封面与工牌',copy:'拖动封面左右轻轻摆动，工牌会从夹层露出。你可以拖出工牌，点击它编辑资料；点击本子则翻开手账。',note:'手机上用手指拖动，电脑上按住鼠标拖动。',action:'回到封面试试',kind:'cover'},
    {title:'像翻手账一样浏览',tag:'翻页与目录',copy:'用下方的上一页、下一页翻阅，或点击上方分类和右侧目录，直接找到想看的内容。',note:'手机每次展示一页。内容较多的页面可以上下浏览。',action:'打开目录',kind:'page',page:'目录',side:'right'},
    {title:'收好你的娃娃伙伴',tag:'收藏与记录',copy:'在收藏页新增记录，放入照片、名字和入手信息。出游页可以记录一起去过的地方，想收页用来记下心愿。',note:'资料保存在当前浏览器中，换设备不会自动同步。',action:'去收藏页看看',kind:'page',page:'收藏',side:'left'},
    {title:'从一块布开始做娃衣',tag:'萌工坊工作台',copy:'先建立或选择娃娃档案，再用画笔设计衣服。选择颜色和材质，接着裁剪、缝制、试穿，完成后保存到娃衣柜。',note:'画笔、布料、剪刀、针线和衣架都是可以点击的工具。',action:'进入工作台',kind:'workbench'},
    {title:'给娃娃布置一个家',tag:'小屋与展示',copy:'打开布置小屋，选择房间，加入家具或娃娃。拖动物件调整位置，选中后还能改变大小和方向。',note:'想在立体展示里看到它，点击窗口顶部的“展示到立体手账”。修改布置后再点“更新立体展示”。',action:'打开小屋布置',kind:'rooms'},
    {title:'拉起挂件，看立体作品',tag:'立体展示',copy:'手账下方的挂件是切换入口。向上拉或点击它进入立体展示，再用左右箭头浏览，按住作品拖动即可旋转。',note:'已保存的娃衣和你主动加入展示的小屋会出现在这里。下拉挂件返回手账。',action:'看看立体展示',kind:'exhibit'},
    {title:'把这里变成你的小世界',tag:'我的资料与社区',copy:'点击工牌编辑头像、昵称和简介。“我的手账”在社区中，可以查看个人记录；想分享时，点击“写一篇分享”。',note:'右下角的“新手指南”一直都在，随时可以回来继续看。',action:'编辑我的资料',kind:'profile'}
  ];
  const help = document.createElement('button');
  help.type='button';help.className='journal-guide-launch';help.textContent='新手指南';
  help.setAttribute('aria-haspopup','dialog');help.setAttribute('aria-controls','journal-guide');
  const invite=document.createElement('aside');invite.className='journal-guide-invite';invite.hidden=true;
  invite.innerHTML='<span>第一次来？花一分钟认识 Dear Doll。</span><button type="button" data-guide-start>看看怎么玩</button><button type="button" data-guide-dismiss aria-label="关闭新手提示">×</button>';
  const dialog=document.createElement('dialog');dialog.id='journal-guide';dialog.className='journal-guide';
  dialog.setAttribute('aria-labelledby','guide-title');
  dialog.innerHTML='<header><span class="guide-eyeline">DEAR DOLL · FIRST LITTLE STEPS</span><button type="button" data-guide-close aria-label="关闭新手指南">×</button></header><nav class="guide-progress" aria-label="教程步骤"></nav><section class="guide-content" aria-live="polite"></section><footer><button type="button" data-guide-prev>上一步</button><span class="guide-count"></span><button type="button" data-guide-next>下一步 →</button></footer><button type="button" class="guide-later" data-guide-close>先自己逛逛，稍后再看</button>';
  document.body.append(help,invite,dialog);
  let index=0,returnFocus=help,busy=false;
  function seen(){try{localStorage.setItem(key,'1');}catch{}invite.hidden=true;}
  function render(){
    const step=steps[index];
    dialog.querySelector('.guide-content').innerHTML=`<span class="guide-step-label">${String(index+1).padStart(2,'0')} / ${step.tag}</span><h2 id="guide-title" tabindex="-1">${step.title}</h2><p>${step.copy}</p><p class="guide-note">${step.note}</p><button type="button" class="guide-try">${step.action} ↗</button>`;
    dialog.querySelector('.guide-count').textContent=`${index+1} / ${steps.length}`;
    dialog.querySelector('[data-guide-prev]').disabled=index===0;
    dialog.querySelector('[data-guide-next]').textContent=index===steps.length-1?'开始我的手账 ✓':'下一步 →';
    dialog.querySelectorAll('[data-guide-index]').forEach((node,i)=>node.setAttribute('aria-current',i===index?'step':'false'));
    dialog.querySelector('.guide-try').addEventListener('click',()=>{void tryStep(step);});
  }
  for(const [i,step] of steps.entries()){
    const node=document.createElement('button');node.type='button';node.dataset.guideIndex=i;
    node.setAttribute('aria-label',`第${i+1}步，${step.tag}`);node.addEventListener('click',()=>{index=i;render();dialog.querySelector('h2').focus();});
    dialog.querySelector('.guide-progress').append(node);
  }
  function show(){
    if(document.querySelector('.dear-opening')||dialog.open||document.querySelector('dialog[open]'))return;
    returnFocus=document.activeElement;seen();render();dialog.showModal();dialog.querySelector('h2').focus();
  }
  function close(){dialog.close();}
  dialog.addEventListener('close',()=>{seen();if(returnFocus?.isConnected)returnFocus.focus({preventScroll:true});});
  dialog.querySelectorAll('[data-guide-close]').forEach(node=>node.addEventListener('click',close));
  dialog.querySelector('[data-guide-prev]').addEventListener('click',()=>{if(index>0){index--;render();dialog.querySelector('h2').focus();}});
  dialog.querySelector('[data-guide-next]').addEventListener('click',()=>{if(index===steps.length-1){seen();close();return;}index++;render();dialog.querySelector('h2').focus();});
  help.addEventListener('click',show);
  invite.querySelector('[data-guide-start]').addEventListener('click',show);
  invite.querySelector('[data-guide-dismiss]').addEventListener('click',seen);
  const pause=ms=>new Promise(resolve=>setTimeout(resolve,ms));
  async function settle(){for(let i=0;i<30&&moving;i++)await pause(80);}
  async function tryStep(step){
    if(busy)return;busy=true;close();help.disabled=true;
    try{
      window.journalAtmosphere?.leaveAngle();await settle();
      if(step.kind==='workbench'){enterWorkbench();return;}
      if(step.kind==='rooms'){document.querySelector('[data-open-rooms]').click();return;}
      if(step.kind==='profile'){window.personalJournal.openEditor();return;}
      if(location.hash==='#workbench'){
        history.replaceState(history.state,'',location.href.split('#')[0]);showWorkbenchRoute();
      }
      if(step.kind==='cover'){
        if(journal.classList.contains('open')){setOpen(false);await settle();}
        document.querySelector('#openBook').focus({preventScroll:true});window.scrollTo(0,0);return;
      }
      if(!journal.classList.contains('open')){setOpen(true);await settle();}
      if(step.kind==='exhibit'){document.querySelector('#view-pull').click();return;}
      turnTo(chapters.findIndex(chapter=>chapter.tab===step.page),null,step.side);await settle();
      (step.side==='right'?right:left).querySelector('h1,h2')?.focus({preventScroll:true});
    }finally{busy=false;help.disabled=false;}
  }
  function welcome(){
    help.hidden=Boolean(document.querySelector('.dear-opening'));
    let done=false;try{done=localStorage.getItem(key)==='1';}catch{}
    if(!help.hidden&&!done&&!location.hash)invite.hidden=false;
  }
  document.addEventListener('dear-opening-finished',welcome);
  welcome();
})();
