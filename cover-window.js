(() => {
  const avatar=document.querySelector('.pocket-badge .pocket-avatar');
  const assets={window:'journal-cover-tag-v4.jpg',classic:'journal-cover-satin-v2.jpg'};
  let style='window';try{if(localStorage.getItem('dear-doll-cover-style')==='classic')style='classic';}catch{}
  const switcher=document.createElement('nav');switcher.className='cover-style-switch';switcher.setAttribute('aria-label','手账外观');
  switcher.innerHTML='<button type="button" data-cover-style="window">展示窗款</button><button type="button" data-cover-style="classic">复古拼贴</button>';
  document.body.append(switcher);
  function coverSource(){return assets[style];}
  function fitEngraving(node){
    if(!node)return;
    let ink=node.querySelector('.leather-engraving-ink');
    if(!ink){const text=node.textContent;ink=document.createElement('b');ink.className='leather-engraving-ink';ink.textContent=text;node.replaceChildren(ink);}
    ink.style.fontSize='';
    if(style!=='window')return;
    const available=Math.max(1,node.clientHeight-10);
    let size=parseFloat(getComputedStyle(ink).fontSize);
    for(let pass=0;pass<3&&ink.scrollHeight>available;pass++){
      size=Math.max(3,size*available/ink.scrollHeight);ink.style.fontSize=size+'px';
    }
  }
  function applyStyle(next){
    style=next;document.documentElement.dataset.coverStyle=style;
    document.querySelector('#openBook > .cover-photo').src=coverSource();
    document.querySelectorAll('.opening-front > img').forEach(image=>{image.src=coverSource();});
    const nameplate=document.querySelector('#cover-nameplate');
    nameplate.setAttribute('aria-label',style==='window'?'编辑皮标刻字':'编辑封面刻字');
    nameplate.title=style==='window'?'点击皮标编辑刻字':'点击编辑封面刻字';
    switcher.querySelectorAll('button').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.coverStyle===style)));
    try{localStorage.setItem('dear-doll-cover-style',style);}catch{}
    fitEngraving(nameplate);
  }
  switcher.addEventListener('click',event=>{const button=event.target.closest('[data-cover-style]');if(button)applyStyle(button.dataset.coverStyle);});
  function source(){return new URL(avatar?.querySelector('img')?.src || albumPhotos[0]?.url || 'journal-photo-bears.webp',document.baseURI).href;}
  function decorate(root){
    if(!root)return;
    if(!root.querySelector('.cover-deboss-brand')){
      const brand=document.createElement('i');
      brand.className='cover-deboss-brand';brand.textContent='Dear Doll';
      brand.setAttribute('aria-hidden','true');root.append(brand);
    }
    const label=root.querySelector(':scope > span:not(.cover-window-portrait)');
    if(root.classList.contains('opening-front')&&label)label.textContent=document.querySelector('#cover-nameplate').textContent;
    let frame=root.querySelector('.cover-window-portrait');
    if(!frame){
      frame=document.createElement(root.classList.contains('opening-front')?'div':'span');
      frame.className='cover-window-portrait';frame.setAttribute('aria-hidden','true');
      const image=new Image();image.alt='';image.decoding='async';image.draggable=false;
      image.addEventListener('error',()=>{
        const fallback=albumPhotos[0]?.url ? new URL(albumPhotos[0].url,document.baseURI).href : '';
        if(fallback&&image.src!==fallback)image.src=fallback;
      });
      frame.append(image);root.append(frame);
    }
    const image=frame.querySelector('img'),next=source();
    if(image.src!==next)image.src=next;
    fitEngraving(document.querySelector('#cover-nameplate'));
    if(root.classList.contains('opening-front'))fitEngraving(label);
  }
  function update(){document.querySelectorAll('#openBook,.opening-front').forEach(decorate);}
  window.journalCoverPortrait={source,decorate,update,coverSource};
  if(avatar)new MutationObserver(update).observe(avatar,{childList:true,subtree:true,attributes:true,attributeFilter:['src']});
  document.addEventListener('journal-engraving-change',update);
  window.addEventListener('resize',update);
  document.fonts?.addEventListener('loadingdone',update);
  applyStyle(style);update();
})();
