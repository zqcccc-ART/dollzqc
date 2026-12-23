(() => {
  const avatar=document.querySelector('.pocket-badge .pocket-avatar');
  function source(){return new URL(avatar?.querySelector('img')?.src || albumPhotos[0]?.url || 'journal-photo-bears.webp',document.baseURI).href;}
  function decorate(root){
    if(!root)return;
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
  }
  function update(){document.querySelectorAll('#openBook,.opening-front').forEach(decorate);}
  window.journalCoverPortrait={source,decorate,update};
  if(avatar)new MutationObserver(update).observe(avatar,{childList:true,subtree:true,attributes:true,attributeFilter:['src']});
  update();
})();
