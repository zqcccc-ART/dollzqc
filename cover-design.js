(()=>{
  const face=document.querySelector('#openBook'),book=document.querySelector('#journal');
  const key='doll-cover-design-1',defaults={color:'#e7c0bc',ink:'#744344',title:'My Diary',art:'bear',image:''};
  let saved={...defaults};
  try{Object.assign(saved,JSON.parse(localStorage.getItem(key)))}catch{}
  const cat='<path d="M19 44 Q13 35 17 26 L15 9 Q16 4 30 16 Q40 12 50 16 Q63 3 64 10 L63 26 Q71 46 49 49 Q28 53 19 44 Z M7 32l14 2 M9 42l12-3 M59 34l14-3 M60 39l12 3 M30 30v2 M50 30v2 M36 36q2 4 4 0q2 4 4 0"/>';
  const bear = '<path d="M21 23C9 22 11 9 19 7c6-2 10 1 13 6 5-2 12-2 18 0 3-6 9-7 14-4 6 4 6 13-3 16 4 5 6 13 1 18-7 8-32 9-43 2-7-5-5-15 2-22Z" fill="#a36d51"/><path d="M29 15q-8-10-13 1m37-1q8-8 13 1" stroke="#d8ad8d" stroke-width="1.4"/><path d="M29 39c0-7 8-11 15-9 7 1 10 8 6 12-4 5-20 4-21-3Z" fill="#e8ccb0" stroke="none"/><path d="M29 28v1m21-2v1m-13 8q3-2 6 0l-3 2zm3 2q-1 3-4 3m4-3q1 3 4 3" stroke="#53332b" stroke-width="2"/><path d="M22 35l3 1m31-2 3-1" stroke="#d3a38f" stroke-width="2"/>';
  const patch=document.createElement('button');
  patch.type='button';patch.className='cloth-patch';patch.title='定制布标与封面';patch.setAttribute('aria-label',patch.title);
  patch.innerHTML='<svg viewBox="0 0 80 56" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"></svg><img hidden alt=""><b></b><i>✿</i><i>✿</i>';
  face.after(patch);
  face.insertAdjacentHTML('beforeend','<span class="cover-elastic"></span><span class="seam-point"></span>');
  // Only the saved profile photo is used. Keep the original avatar untouched.
  document.body.insertAdjacentHTML('beforeend',`<svg aria-hidden="true" width="0" height="0" style="position:absolute"><defs>
    <filter id="portrait-enamel" color-interpolation-filters="sRGB">
      <feGaussianBlur stdDeviation=".55" result="smooth"/>
      <feColorMatrix type="saturate" values="1.22"/>
      <feComponentTransfer result="glaze">
        <feFuncR type="discrete" tableValues=".12 .24 .36 .48 .59 .71 .83 .94 1"/>
        <feFuncG type="discrete" tableValues=".08 .19 .3 .43 .55 .67 .78 .89 .98"/>
        <feFuncB type="discrete" tableValues=".07 .18 .29 .4 .51 .63 .74 .85 .96"/>
      </feComponentTransfer>
      <feColorMatrix in="smooth" type="luminanceToAlpha" result="luma"/>
      <feMorphology in="luma" operator="dilate" radius=".55" result="outer"/>
      <feMorphology in="luma" operator="erode" radius=".55" result="inner"/>
      <feComposite in="outer" in2="inner" operator="arithmetic" k2="1.9" k3="-1.9" k4="-.19" result="lines"/>
      <feFlood flood-color="#ffdb87"/>
      <feComposite in2="lines" operator="in"/>
      <feComposite in2="glaze" operator="over"/>
    </filter></defs></svg>`);
  face.insertAdjacentHTML('beforeend','<span class="enamel-drop" aria-hidden="true"><i></i><i></i><i></i><span class="enamel-disc"><span></span></span></span>');
  const avatar=document.querySelector('.pocket-badge .pocket-avatar');
  function updatePendant(){
    const photo=avatar.querySelector('img'),disc=face.querySelector('.enamel-disc span');
    disc.replaceChildren();
    if(photo)disc.append(photo.cloneNode());
  }
  new MutationObserver(updatePendant).observe(avatar,{childList:true,subtree:true,attributes:true,attributeFilter:['src']});
  updatePendant();
  const dialog=document.createElement('dialog');dialog.className='cover-editor';
  dialog.innerHTML=`<form><h2>我的布标</h2><div class="sample"></div>
    <label>封皮与工牌 <input type="color" name="color"></label>
    <div class="swatches"></div><label>绣线颜色 <input type="color" name="ink"></label>
    <label>布标文字 <input name="title" maxlength="16"></label>
    <label>图案 <select name="art"><option value="cat">小猫</option><option value="bear">小熊</option><option value="photo">自选图片</option></select></label>
    <input type="file" accept="image/png,image/jpeg,image/webp" hidden aria-label="上传布标图案"><p role="status"></p>
    <footer><button type="button">取消</button><button>保存封面</button></footer></form>`;
  document.body.append(dialog);
  const form=dialog.querySelector('form'),fields=form.elements,file=dialog.querySelector('[type=file]'),msg=dialog.querySelector('p'),sample=dialog.querySelector('.sample');
  let draft;
  function paint(data){
    const root=document.documentElement.style;
    root.setProperty('--hide-color',data.color);root.setProperty('--thread-color',data.ink);
    const pic=patch.querySelector('img'),svg=patch.querySelector('svg');
    pic.hidden=data.art!=='photo'||!data.image;
    if(!pic.hidden)pic.src=data.image;
    svg.style.display=pic.hidden?'':'none';svg.innerHTML=data.art==='bear'?bear:cat;
    const word=patch.querySelector('b');word.textContent=data.title;word.style.fontSize=data.title.length>9?'9cqw':'13cqw';
    sample.replaceChildren(patch.cloneNode(true));sample.firstChild.disabled=true;
  }
  function update(){
    for(const k of ['color','ink','art','title'])draft[k]=fields.namedItem(k).value;
    file.hidden=draft.art!=='photo';paint(draft);
  }
  for(const color of ['#e7c0bc','#aec2a2','#9eb8d4','#c5aed0','#efd3a1','#60403b']){
    const btn=document.createElement('button');btn.type='button';btn.style.background=color;btn.setAttribute('aria-label','封皮 '+color);
    btn.onclick=()=>{fields.color.value=color;update()};dialog.querySelector('.swatches').append(btn);
  }
  patch.onclick=()=>{
    draft={...saved};for(const k of ['color','ink','art','title'])fields.namedItem(k).value=draft[k];
    file.value='';msg.textContent='';update();dialog.showModal();
  };
  form.oninput=update;
  file.onchange=async()=>{
    const f=file.files[0],current=draft;if(!f)return;
    try{
      const img=await createImageBitmap(f),c=document.createElement('canvas'),scale=Math.min(1,420/Math.max(img.width,img.height));
      c.width=Math.max(1,img.width*scale);c.height=Math.max(1,img.height*scale);
      c.getContext('2d').drawImage(img,0,0,c.width,c.height);img.close();
      if(current!==draft||file.files[0]!==f||!dialog.open)return;
      draft.image=c.toDataURL('image/webp',.88);msg.textContent='';update();
    }catch{msg.textContent='图片读取失败，请换一张。'}
  };
  dialog.querySelector('footer button').onclick=()=>dialog.close();
  dialog.onclose=()=>paint(saved);
  form.onsubmit=e=>{
    e.preventDefault();update();
    if(draft.art==='photo'&&!draft.image){msg.textContent='请先选择图片。';return}
    try{localStorage.setItem(key,JSON.stringify(draft));saved={...draft};dialog.close()}
    catch{msg.textContent='本机存储空间不足，暂时无法保存。'}
  };
  paint(saved);
})();

