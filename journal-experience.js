(() => {
  const ownKey = key => /^(bear-journal[-:]|dear-doll[-:])/.test(key);
  const launch = document.createElement('button');
  launch.type = 'button'; launch.className = 'journal-tools-launch'; launch.textContent = '手账收纳';
  const dialog = document.createElement('dialog');
  dialog.className = 'journal-tools doll-capture'; dialog.setAttribute('aria-label','手账收纳与备份');
  dialog.innerHTML = `<header><h2>手账收纳</h2><button type="button" data-close>收起</button></header>
    <p>照片、娃娃档案、娃衣和小屋保存在当前浏览器中。换设备或清理浏览器前，请下载一份备份。</p>
    <div class="journal-backup-actions"><button type="button" data-export>下载完整备份</button><label class="backup-file">选择备份文件<input type="file" accept=".json,application/json" data-import></label></div>
    <p data-preview hidden></p><label data-confirm hidden><input type="checkbox"> 用这份备份替换当前手账，建议先下载现有备份</label>
    <button type="button" data-restore hidden disabled>恢复这份手账</button>
    <p class="storage-note">备份包含私人照片与资料，请自己妥善保管。</p>
    <label class="motion-choice"><input type="checkbox" data-motion> 减少装饰动效</label>
    <p>开启后跳过开场并减少挂件摆动，翻页、拖动等操作仍可使用。</p>
    <p role="status" aria-live="polite"></p><button type="button" data-reload hidden>重新打开恢复后的手账</button>`;
  document.body.append(launch,dialog);
  const query = selector => dialog.querySelector(selector);
  const status = query('[role="status"]');
  launch.addEventListener('click',()=>dialog.showModal());
  query('[data-close]').addEventListener('click',()=>dialog.close());
  const motion = query('[data-motion]');
  motion.checked = document.documentElement.classList.contains('motion-lite');
  motion.addEventListener('change',()=>{
    document.documentElement.classList.toggle('motion-lite',motion.checked);
    try {localStorage.setItem('dear-doll-motion',motion.checked?'reduced':'full');}catch{}
    document.dispatchEvent(new Event('journal-motion-change'));
  });
  async function encode(value) {
    if (value instanceof Blob) return {$journalBlob:await new Promise((resolve,reject)=>{
      const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=()=>reject(reader.error);reader.readAsDataURL(value);
    }),type:value.type,name:value instanceof File?value.name:null,lastModified:value instanceof File?value.lastModified:null};
    if (Array.isArray(value)) return Promise.all(value.map(encode));
    if(value&&typeof value==='object')return Object.fromEntries(await Promise.all(Object.entries(value).map(async([k,v])=>[k,await encode(v)])));
    return value;
  }
  function decode(value,depth=0) {
    if(depth>60)throw Error('备份结构过于复杂。');
    if(Array.isArray(value))return value.map(v=>decode(v,depth+1));
    if(value&&typeof value==='object'){
      if(Object.hasOwn(value,'$journalBlob')){
        if(typeof value.$journalBlob!=='string'||!/^data:[^,]*;base64,/.test(value.$journalBlob))throw Error('备份中的照片无法读取。');
        const raw=atob(value.$journalBlob.slice(value.$journalBlob.indexOf(',')+1)),bytes=Uint8Array.from(raw,c=>c.charCodeAt(0));
        return value.name!==null?new File([bytes],String(value.name),{type:value.type,lastModified:value.lastModified}):new Blob([bytes],{type:value.type});
      }
      return Object.fromEntries(Object.entries(value).map(([k,v])=>[k,decode(v,depth+1)]));
    }
    return value;
  }
  async function database() {await albumReady;if(!albumDatabase)throw Error('浏览器未开放本地数据库，请检查浏览器设置后再试。');return albumDatabase;}
  async function snapshot() {
    const db=await database(),names=Array.from(db.objectStoreNames);
    const stores=await new Promise((resolve,reject)=>{
      const tx=db.transaction(names,'readonly'),result={};
      for(const name of names){const store=tx.objectStore(name),keys=store.getAllKeys(),values=store.getAll();result[name]={};keys.onsuccess=()=>result[name].keys=keys.result;values.onsuccess=()=>result[name].values=values.result;}
      tx.oncomplete=()=>resolve(result);tx.onabort=tx.onerror=()=>reject(Error('读取本地作品失败，请重试。'));
    });
    // Include garments still in memory after a browser write failure.
    for(const record of await window.journalWardrobe?.garments() || []){
      const index=stores.garments.keys.indexOf(record.id);
      if(index<0){stores.garments.keys.push(record.id);stores.garments.values.push(record);}else stores.garments.values[index]=record;
    }
    const settings={};for(let i=0;i<localStorage.length;i++){const key=localStorage.key(i);if(ownKey(key))settings[key]=localStorage.getItem(key);}
    return {format:'dear-doll-backup',version:1,createdAt:new Date().toISOString(),settings,stores:await encode(stores)};
  }
  query('[data-export]').addEventListener('click',async event=>{
    const button=event.currentTarget;button.disabled=true;status.textContent='正在收齐照片和作品…';
    try{
      const data=await snapshot(),blob=new Blob([JSON.stringify(data)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');
      a.href=url;a.download=`Dear-Doll-备份-${new Date().toISOString().slice(0,10)}.json`;a.click();setTimeout(()=>URL.revokeObjectURL(url),60000);
      status.textContent='备份文件已准备好，请在浏览器下载中确认保存。';
    }catch(error){status.textContent=error.message;}finally{button.disabled=false;}
  });
  let pending=null,busy=false;
  query('[data-import]').addEventListener('change',async event=>{
    pending=null;query('[data-restore]').hidden=true;query('[data-confirm]').hidden=true;query('[data-preview]').hidden=true;status.textContent='';
    const file=event.target.files[0];if(!file)return;
    try{
      if(file.size>150*1024*1024)throw Error('备份超过 150 MB，请使用原设备分批整理照片后重新备份。');
      const data=JSON.parse(await file.text()),db=await database(),names=Array.from(db.objectStoreNames);
      if(data.format!=='dear-doll-backup'||data.version!==1||!data.settings||typeof data.settings!=='object'||Array.isArray(data.settings)||!data.stores||typeof data.stores!=='object'||Array.isArray(data.stores))throw Error('这不是可识别的 Dear Doll 备份。');
      if(Object.keys(data.settings).some(k=>!ownKey(k)||typeof data.settings[k]!=='string')||Object.keys(data.stores).length!==names.length||names.some(n=>!Object.hasOwn(data.stores,n)))throw Error('备份内容不完整或版本不兼容。');
      const stores=decode(data.stores);
      for(const name of names){const s=stores[name];if(!Array.isArray(s.keys)||!Array.isArray(s.values)||s.keys.length!==s.values.length)throw Error('备份记录不完整。');for(const key of s.keys)IDBKeyRange.only(key);}
      pending={settings:data.settings,stores};
      query('[data-preview]').textContent=`已找到 ${stores.photos.values.length} 张相册照片、${stores.dolls.values.length} 份娃娃档案、${stores.garments.values.length} 件娃衣。`;
      query('[data-preview]').hidden=false;query('[data-confirm]').hidden=false;query('[data-confirm] input').checked=false;query('[data-restore]').hidden=false;query('[data-restore]').disabled=true;
    }catch(error){status.textContent=error instanceof SyntaxError?'文件不是有效的备份 JSON。':error.message;}
  });
  query('[data-confirm] input').addEventListener('change',event=>{query('[data-restore]').disabled=!event.target.checked||busy;});
  query('[data-restore]').addEventListener('click',async()=>{
    if(!pending||busy||!query('[data-confirm] input').checked)return;
    busy=true;query('[data-restore]').disabled=true;query('[data-close]').disabled=true;query('[data-export]').disabled=true;query('[data-import]').disabled=true;
    status.textContent='正在恢复，请保持本页打开…';
    const previous={};let settingsChanged=false;
    try{
      const db=await database(),names=Array.from(db.objectStoreNames);
      for(let i=0;i<localStorage.length;i++){const key=localStorage.key(i);if(ownKey(key))previous[key]=localStorage.getItem(key);}
      settingsChanged=true;
      for(const key of Object.keys(previous))localStorage.removeItem(key);
      for(const [key,value]of Object.entries(pending.settings))localStorage.setItem(key,value);
      await new Promise((resolve,reject)=>{
        const tx=db.transaction(names,'readwrite');tx.oncomplete=resolve;tx.onabort=()=>reject(Error('恢复未完成，已保留原有作品。'));
        try{for(const name of names){const store=tx.objectStore(name),s=pending.stores[name];store.clear();s.values.forEach((value,i)=>store.keyPath===null?store.put(value,s.keys[i]):store.put(value));}}catch(error){tx.abort();}
      });
      status.textContent='已恢复。重新打开后，照片、衣柜和小屋会一起更新。';query('[data-reload]').hidden=false;
      query('[data-reload]').focus();pending=null;
    }catch(error){
      if(settingsChanged){try{for(const key of Object.keys(pending.settings))localStorage.removeItem(key);for(const [key,value]of Object.entries(previous))localStorage.setItem(key,value);}catch{status.textContent='本地空间不足，请保留备份文件，清理空间后重试。';}}
      status.textContent=error.message;busy=false;query('[data-close]').disabled=false;query('[data-export]').disabled=false;query('[data-import]').disabled=false;query('[data-restore]').disabled=false;
    }
  });
  dialog.addEventListener('cancel',event=>{if(busy)event.preventDefault();});
  query('[data-reload]').addEventListener('click',()=>location.reload());
  // Existing prompts remain in place, with a simpler first step for each input method.
  const hint=document.querySelector('#instruction');
  if(hint)hint.textContent=matchMedia('(pointer:coarse)').matches?'轻点封面翻开 · 按住左右拖动可滑出工牌':'点击封面翻开 · 按住左右拖动可滑出工牌';
  const pull=document.querySelector('#view-pull');
  pull?.setAttribute('aria-label','上拉或点击挂件，查看立体作品；展示中下拉返回手账');
  for(const id of ['doll-wardrobe','doll-rooms']){
    const host=document.getElementById(id);if(!host)continue;
    const note=document.createElement('p');note.className='storage-footnote';
    note.textContent='保存在当前浏览器中。换设备前，可在页面左下角“手账收纳”下载完整备份。';
    host.append(note);
  }
})();
