(() => {
  const get = id => document.getElementById(id);
  const dialog = get('garment-design');
  const form = get('garment-form');
  const selection = get('design-doll');
  const canvas = get('design-canvas');
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  const panel = get('sewing-project');
  const output = get('sewing-output');
  const palette = get('fabric-palette');
  const colors = [
    ['鼠尾草绿', '#8b996e'], ['豆沙粉', '#b97d78'],
    ['雾蓝', '#728c9b'], ['蜂蜜棕', '#ac754a'],
    ['奶油白', '#f2e6cc'], ['燕麦米', '#cdbb98'], ['浅雾粉', '#e3b9b6'],
    ['桃杏', '#e6bb99'], ['浅天空蓝', '#b6cdda'], ['海盐蓝', '#91b4b9'],
    ['浅鼠尾草', '#b8c3a0'], ['森林绿', '#546b51'], ['淡丁香', '#c6b6cf'],
    ['奶油黄', '#e8d596'], ['砖红', '#a55e50'], ['可可棕', '#755343'],
    ['牛仔蓝', '#526f91'], ['暖灰', '#aaa197'], ['炭黑', '#45413e'], ['莓果紫', '#966d85']
  ];
  let fabric = colors[0];
  const materials = [['棉布','cotton'],['亚麻','linen'],['绒布','velvet'],['棉麻','cottonlinen'],['灯芯绒','corduroy'],['呢料','wool'],['牛仔','denim'],['针织','knit'],['毛绒','plush'],['缎面','satin']];
  let material = materials[0];
  let project = null;
  const garmentStyles = {
    vest: { name:'前开背心', note:'前片需镜像裁两片。先试穿，再微调袖窿和前襟。' },
    skirt: { name:'松紧裙', note:'裙身含接缝、松紧带通道和折边。松紧带先在娃娃腰上试围。' },
    pleated: { name:'百褶裙', note:'按虚线折出相同方向的褶，再接腰头。先固定褶量，再调整腰围。' },
    dress: { name:'无袖连衣裙', note:'先缝合上身和肩部，再把抽褶裙身接到腰线，后背留开口。' },
    pinafore: { name:'背带裙', note:'裙身抽褶接腰头，再缝胸兜和两条背带。背带长度需在娃娃身上试调。' },
    apron: { name:'口袋围裙', note:'先缝口袋，再给围裙包边。颈带与腰带留长一些，试穿后调整。' },
    cape: { name:'小披风', note:'沿领口和外缘包边，前方留开口。系带先试围，避免领口过紧。' },
    scarf: { name:'软布围巾', note:'两片正面相对缝合，留返口翻面，再藏针收口。围巾长度先试围。' },
    shirt: { name:'短袖上衣', note:'先接肩缝、装袖，再接侧缝。领口包边，后背留穿脱开口。' },
    shorts: { name:'松紧短裤', note:'裤片镜像裁四片，先接裆缝再接内侧缝，最后做松紧腰头。' },
    pants: { name:'休闲长裤', note:'裤片镜像裁四片，先接前后裆，再接内外侧缝，裤脚折边。' },
    beret: { name:'软呢贝雷帽', note:'帽顶接环形帽底，内圈接帽围。头围请绕过耳朵根部实测，先用余布试围。' },
    bucket: { name:'小渔夫帽', note:'先接帽顶和帽墙，再接双层帽檐。帽檐缝放射线定形，并给耳朵预留空间。' },
    shoes: { name:'圆头布鞋', note:'鞋底按娃娃脚掌描形微调，鞋面接后跟，再与鞋底缝合。左右脚各做一只。' },
    boots: { name:'软布短靴', note:'先接鞋面、靴筒和后缝，再缝鞋底。后侧留开口，试穿后装魔术贴。' }
  };
  let drawing = false;
  let marks = 0;
  const finishDialog = get('garment-finish');
  const finishForm = get('finish-form');
  const finishName = get('finish-name');
  const wardrobe = get('doll-wardrobe');
  const wardrobes = new Map();
  let viewedWardrobe = null;
  const wardrobeReady = albumReady.then(() => {
    if (!albumDatabase) return;
    return new Promise(resolve => {
      const request = albumDatabase.transaction('garments').objectStore('garments').getAll();
      request.onsuccess = () => {
        for (const record of request.result) wardrobes.set(record.id,record);
        if (wardrobe.open) renderWardrobe(viewedWardrobe);
        resolve();
      };
      request.onerror = () => resolve();
    });
  }).catch(() => {});

  window.journalWardrobe = {
    async garments() {
      await wardrobeReady;
      return Array.from(wardrobes.values()).reverse();
    }
  };

  function notify(message) {
    get('workbench-status').textContent = message;
  }

  function refreshDolls() {
    const selectedId = workbench.dataset.activeDoll || selection.value;
    selection.replaceChildren(...dollProfiles.map(doll => new Option(doll.name, doll.id)));
    if (dollProfiles.some(doll => doll.id === selectedId)) selection.value = selectedId;
  }

  function openDesign(fresh = false) {
    refreshDolls();
    if (!selection.value) {
      notify('先打开档案袋，选一只娃娃放到工作台。');
      return;
    }
    if (fresh) {
      form.reset();
      refreshDolls();
      ctx?.clearRect(0,0,canvas.width,canvas.height);
      marks = 0;
      get('design-drawing').hidden = true;
      get('design-words').hidden = false;
    }
    updateMeasurements();
    if (!dialog.querySelector('.design-paper-texture')) {
      const texture = document.createElement('img');
      texture.src = document.querySelector('.spread-paper-grain').src;
      texture.alt = '';
      texture.className = 'design-paper-texture';
      dialog.prepend(texture);
    }
    get('design-status').textContent = '';
    dialog.showModal();
  }

  function drawPoint(event) {
    const box = canvas.getBoundingClientRect();
    return [(event.clientX - box.left) * canvas.width / box.width,
      (event.clientY - box.top) * canvas.height / box.height];
  }
  canvas.addEventListener('pointerdown', event => {
    if (event.button !== 0 || !ctx) return;
    event.preventDefault();
    canvas.setPointerCapture(event.pointerId);
    drawing = true;
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#664532';
    ctx.beginPath();
    ctx.moveTo(...drawPoint(event));
  });
  canvas.addEventListener('pointermove', event => {
    if (!drawing || !ctx) return;
    ctx.lineTo(...drawPoint(event));
    ctx.stroke();
    marks++;
  });
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    canvas.addEventListener(type, () => { drawing = false; });
  }
  get('design-clear').addEventListener('click', () => {
    ctx?.clearRect(0, 0, canvas.width, canvas.height);
    marks = 0;
  });
  get('design-close').addEventListener('click', () => dialog.close());
  get('workbench-start-design')?.addEventListener('click', () => openDesign());
  form.addEventListener('change', () => {
    const drawingMode = new FormData(form).get('design-mode') === 'draw';
    get('design-drawing').hidden = !drawingMode;
    get('design-words').hidden = drawingMode;
  });

  function guessSketch() {
    if (!ctx || marks < 6) return '';
    const { data } = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const rows = [];
    for (let y = 0; y < canvas.height; y += 3) {
      let left = canvas.width;
      let right = -1;
      for (let x = 0; x < canvas.width; x += 2) {
        if (data[(y * canvas.width + x) * 4 + 3] > 40) {
          left = Math.min(left, x);
          right = x;
        }
      }
      if (right >= left) rows.push(right - left);
    }
    if (rows.length < 8) return '';
    const band = Math.max(2, Math.floor(rows.length * .24));
    const upper = Math.max(...rows.slice(0, band));
    const lower = Math.max(...rows.slice(-band));
    return lower > upper * 1.3 ? 'skirt' : 'vest';
  }

  function makePieces(type, girth, length, shoulder) {
    const rectangle = (name,w,h,guide='') => ({name,w,h,path:`M0 0H${w}V${h}H0Z`,guide});
    const oval = (name,w,h) => ({name,w,h,path:`M${w/2} 0C${w} 0 ${w} ${h} ${w/2} ${h}C0 ${h} 0 0 ${w/2} 0Z`,guide:''});
    if (type === 'beret' || type === 'bucket') {
      const diameter=girth/Math.PI,outer=diameter*(type==='beret'?1.35:1.32)+1;
      const hole=diameter/2,mid=outer/2;
      const ring={name:type==='beret'?'环形帽底 × 2':'环形帽檐 × 2',w:outer,h:outer,
        path:`M${mid} 0A${mid} ${mid} 0 1 1 ${mid} ${outer}A${mid} ${mid} 0 1 1 ${mid} 0Z M${mid} ${mid-hole}A${hole} ${hole} 0 1 0 ${mid} ${mid+hole}A${hole} ${hole} 0 1 0 ${mid} ${mid-hole}Z`,guide:''};
      return [oval('帽顶 × 1',type==='beret'?outer:diameter+1,type==='beret'?outer:diameter+1),ring,rectangle(type==='beret'?'帽围 × 1':'帽墙 × 2',girth+1.5,type==='beret'?3:length+1)];
    }
    if (type === 'shoes' || type === 'boots') {
      const width=Math.max(1.5,girth*.32)+1,foot=length+1;
      const upper={name:'鞋面 × 2（左右各一）',w:girth+1,h:foot,
        path:`M0 ${foot}Q0 0 ${(girth+1)/2} 0Q${girth+1} 0 ${girth+1} ${foot}H${(girth+1)*.68}Q${(girth+1)/2} ${foot*.35} ${(girth+1)*.32} ${foot}Z`,guide:''};
      const parts=[oval('鞋底 × 4（面布、里布）',width,foot),upper];
      if(type==='boots')parts.push(rectangle('靴筒 × 2',girth+1.5,length*.8+1));
      else parts.push(rectangle('鞋口包边 × 2',girth+1.5,2));
      return parts;
    }
    if (type === 'shorts' || type === 'pants') {
      const w=girth*.32+1.2,h=length+1.8,crotch=Math.min(h*.5,girth*.19+1);
      return [{name:'裤片 × 4（镜像）',w,h,path:`M${w*.15} 0H${w*.87}L${w*.91} ${crotch*.72}Q${w*.92} ${crotch} ${w} ${crotch}L${w*.84} ${h}H0L${w*.04} ${crotch}Q${w*.18} ${crotch*.92} ${w*.15} 0Z`,guide:`M0 ${h-.7}H${w}M${w*.15} 1H${w*.87}`} ,rectangle('松紧腰头 × 1',girth*1.1+1.2,3.5)];
    }
    if (type === 'shirt') return [...makePieces('vest',girth,length,shoulder),rectangle('袖片 × 2',girth*.37+1,Math.max(2,length*.35)+1)];
    if (type === 'scarf') return [rectangle('围巾 × 2',girth*1.65+1,Math.max(2,length)+1)];
    if (type === 'cape') {
      const w=girth*1.22+1,h=length+1.4,neck=girth*.13;
      return [{name:'披风 × 2（面布、里布）',w,h,
        path:`M${w/2-neck} .5Q${w/2} ${neck} ${w/2+neck} .5Q${w*.87} ${h*.15} ${w} ${h*.7}Q${w/2} ${h*1.13} 0 ${h*.7}Q${w*.13} ${h*.15} ${w/2-neck} .5Z`,guide:`M${w/2} ${neck*.6}V${h*.97}`} ,rectangle('领口系带 × 2',girth*.6+1,2)];
    }
    if (type === 'apron' || type === 'pinafore') {
      const bib=type==='pinafore',w=girth*(bib?.36:.62)+1,h=length*(bib?.42:1)+1.4;
      const parts=[{name:bib?'胸兜 × 2':'围裙身 × 2',w,h,
        path:`M${w*.25} 0H${w*.75}V${h*.27}Q${w*.76} ${h*.42} ${w} ${h*.47}V${h}H0V${h*.47}Q${w*.24} ${h*.42} ${w*.25} ${h*.27}Z`,guide:''},
        rectangle('背带 / 颈带 × 2',girth*.7+1,2.5),rectangle('腰带 × 2',girth*.75+1,2.5),rectangle('贴袋 × 1',girth*.2+1,Math.max(2,length*.22)+1)];
      if(bib) parts.push(...makePieces('skirt',girth,length*.62,shoulder));
      return parts;
    }
    if(type === 'dress') return [...makePieces('vest',girth,length*.43,shoulder).map(p=>({...p,name:'上身'+p.name})),...makePieces('skirt',girth,length*.57,shoulder)];
    if(type === 'pleated') {
      const w=girth*2.2+1.2,h=length+1.4;
      const folds=Array.from({length:12},(_,i)=>`M${.6+(i+1)*(w-1.2)/13} .6V${h-.7}`).join('');
      return [rectangle('百褶裙身 × 1',w,h,folds),rectangle('腰头 × 1',girth*1.08+1.2,3.2)];
    }
    if (type === 'skirt') {
      const w = girth * 1.55 + 1.2;
      const h = length + 2.7;
      return [{ name: '裙身 × 1', w, h, path: `M0 0H${w}V${h}H0Z`,
        guide: `M0 2H${w}M0 ${h - .7}H${w}M.6 0V${h}M${w - .6} 0V${h}` }];
    }
    // Measurements and geometry are in centimetres. Each pattern includes a
    // nominal 5 mm seam allowance plus separate hem and front-edge allowances.
    const w = (girth * 1.08) / 2 + 1;
    const h = length + 1.2;
    const center = w / 2;
    const shoulderHalf = Math.min(center - .22, shoulder / 2 + .38);
    const neck = Math.max(.65, Math.min(shoulderHalf * .45, shoulderHalf - .55));
    const arm = Math.min(h * .62, Math.max(1.3, h * .31));
    const outer = center - shoulderHalf;
    const inner = center - neck;
    const drop = Math.min(.55, h * .07);
    const back = `M0 ${arm}Q${outer + .38} ${arm * .63} ${outer} ${drop}L${inner} 0Q${center} ${drop + .95} ${center + neck} 0L${w - outer} ${drop}Q${w - outer - .38} ${arm * .63} ${w} ${arm}V${h}H0Z`;
    const frontWidth = center + .65;
    const front = `M0 ${arm}Q${outer + .38} ${arm * .63} ${outer} ${drop}L${inner} 0L${frontWidth} ${Math.min(h * .55, arm + .4)}V${h}H0Z`;
    return [
      { name: '后片 × 1', w, h, path: back, guide: `M${center} ${drop + .8}V${h - .7}` },
      { name: '前片 × 2（镜像）', w: frontWidth, h, path: front, guide: `M${frontWidth - .65} ${arm + .3}V${h - .7}` }
    ];
  }

  function shape(piece, color = '#f7e9cb') {
    return `<path d="${piece.path}" fill="${color}" stroke="#684b35" stroke-width=".055"/><path d="${piece.guide}" fill="none" stroke="#80634c" stroke-width=".035" stroke-dasharray=".2 .12"/>`;
  }

  function downloadPattern() {
    const gap = .8;
    const width = Math.max(4, ...project.pieces.map(piece => piece.w)) + 1.4;
    let y = 2.2;
    const drawings = project.pieces.map(piece => {
      const block = `<g transform="translate(.7 ${y})">${shape(piece, '#fff')}<text y="${piece.h + .8}" font-size=".48">${piece.name}</text></g>`;
      y += piece.h + 1.55 + gap;
      return block;
    }).join('');
    const file = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}cm" height="${y}cm" viewBox="0 0 ${width} ${y}"><g font-family="sans-serif" fill="#33251e"><path d="M.7 .9h1" stroke="#33251e" stroke-width=".04"/><text x="2" y="1.02" font-size=".43">1 cm 校准线</text><text x=".7" y="1.7" font-size=".42">${project.name}</text>${drawings}</g></svg>`;
    const url = URL.createObjectURL(new Blob([file], { type: 'image/svg+xml;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = `${project.name}纸样.svg`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function assembledGarment() {
    return { id:project.wearId,type: project.type, name: project.name, color: fabric[1], material: material[1], proportion: project.proportion, fit: project.fit };
  }

  function finishGarment() {
    finishName.value = project.name;
    get('finish-details').textContent = `${project.doll.name}的娃衣 · ${fabric[0]}${material[0]}`;
    get('finish-status').textContent = '';
    finishDialog.showModal();
    finishName.select();
  }

  function renderWardrobe(doll) {
    const items = get('wardrobe-items');
    const records = Array.from(wardrobes.values()).filter(record => !doll || record.dollId === doll.id).reverse();
    get('wardrobe-title').textContent = doll ? `${doll.name}的娃衣柜` : '娃衣柜';
    items.replaceChildren();
    if (!records.length) {
      const empty = document.createElement('p');
      empty.textContent = '还没有收好的娃衣。缝好后，点「完成娃衣」就能收进来。';
      items.append(empty);
      return;
    }
    for (const record of records) {
      const wearer = doll || dollProfiles.find(item => item.id === workbench.dataset.activeDoll)
        || dollProfiles.find(item => item.id === record.dollId);
      const card = document.createElement('article');
      card.className = 'wardrobe-card';
      const preview = document.createElement('canvas');
      preview.setAttribute('aria-hidden','true');
      const title = document.createElement('h3');
      title.textContent = record.name;
      const fabricLabel = document.createElement('p');
      fabricLabel.textContent = record.fabricLabel;
      const tryOn = document.createElement('button');
      tryOn.type = 'button';
      tryOn.textContent = '加入搭配';
      tryOn.disabled = !wearer;
      tryOn.setAttribute('aria-label', `取出${record.name}试穿`);
      tryOn.addEventListener('click', () => {
        wardrobe.close();
        if (wearer) window.dollStudio?.dress(wearer,record,true);
      });
      card.append(preview,title,fabricLabel,tryOn);
      items.append(card);
      window.dollStudio?.preview(preview,wearer || {id:record.dollId},record);
    }
  }

  function openWardrobe(doll) {
    viewedWardrobe = doll || null;
    if (!wardrobe.open) wardrobe.showModal();
    renderWardrobe(doll);
  }

  get('workbench-wardrobe').addEventListener('click',() => openWardrobe());

  function returnToTable() {
    if (project?.phase === 'stored') {
      project = null;
      panel.hidden = true;
      output.replaceChildren();
    }
    workbench.scrollIntoView({ block:'start' });
    get('workbench-title').focus({ preventScroll:true });
  }

  function startNextDesign() {
    if (wardrobe.open) wardrobe.close();
    returnToTable();
    openDesign(true);
  }

  function startNewDoll() {
    if (wardrobe.open) wardrobe.close();
    returnToTable();
    returnToDollClothes(true);
  }

  get('finish-close').addEventListener('click', () => finishDialog.close());
  get('wardrobe-close').addEventListener('click', () => {
    wardrobe.close();
    returnToTable();
  });
  get('wardrobe-next-design').addEventListener('click', startNextDesign);
  get('wardrobe-new-doll').addEventListener('click', startNewDoll);
  get('open-wardrobe').addEventListener('click', () => {
    openWardrobe(dollProfiles.find(doll => doll.id === workbench.dataset.activeDoll));
  });
  finishForm.addEventListener('submit', async event => {
    event.preventDefault();
    const name = finishName.value.trim();
    if (!name || !project || !['sewn','fitting'].includes(project.phase)) {
      get('finish-status').textContent = '请给这件娃衣写一个名字。';
      return;
    }
    const item = project;
    const saveButton = finishForm.querySelector('button[type="submit"]');
    saveButton.disabled = true;
    const record = {
      ...assembledGarment(), name, dollId: item.doll.id,
      fabricLabel: `${fabric[0]}${material[0]}`,
      id: crypto.randomUUID?.() || `garment-${Date.now()}-${Math.random()}`
    };
    await wardrobeReady;
    const saved = albumDatabase ? await new Promise(resolve => {
      const transaction = albumDatabase.transaction('garments','readwrite');
      transaction.objectStore('garments').put(record);
      transaction.oncomplete = () => resolve(true);
      transaction.onabort = transaction.onerror = () => resolve(false);
    }).catch(() => false) : false;
    wardrobes.set(record.id,record);
    item.persisted = saved;
    const savedNote = get('wardrobe-save-note') || document.createElement('p');
    savedNote.id='wardrobe-save-note'; savedNote.className='wardrobe-save-note'; savedNote.setAttribute('role','status');
    savedNote.textContent=saved ? `「${name}」已保存到这台设备的娃衣柜。点击“加入搭配”可以穿到娃娃身上。` : `「${name}」暂存在本次衣柜，刷新后会消失。请尝试在“手账收纳”下载备份，并确认下载成功后再离开。`;
    get('wardrobe-items').before(savedNote);
    if (item.phase === 'fitting') window.dollStudio?.undress(item.doll.id,false,item.wearId);
    item.storedName = name;
    const message = saved ? `「${name}」已收进${item.doll.name}的娃衣柜。`
      : `「${name}」已收进本次衣柜，当前浏览器无法保存，刷新后会消失。`;
    if (project === item) setPhase('stored',message);
    saveButton.disabled = false;
    if (finishDialog.open) {
      finishDialog.close();
      if (!workbench.hidden) openWardrobe(item.doll);
    }
  });

  function renderProject() {
    panel.hidden = false;
    get('sewing-project-title').textContent = project.name;
    output.replaceChildren();
    let journey = get('workbench-journey');
    if (!journey) {
      journey = document.createElement('ol');
      journey.id = 'workbench-journey';
      journey.className = 'workbench-journey';
      journey.setAttribute('aria-label','娃衣制作进度');
      output.before(journey);
    }
    const stageIndex = {ready:0,placed:1,laid:2,cut:3,sewn:4,fitting:4,stored:5}[project.phase] ?? 0;
    journey.replaceChildren(...['设计','选布','裁剪','缝制','试穿','保存'].map((label,index) => {
      const item = document.createElement('li');
      item.textContent = label;
      if (index < stageIndex || project.phase === 'stored') item.className = 'done';
      if (index === stageIndex) item.setAttribute('aria-current','step');
      return item;
    }));

    if (project.phase === 'stored') {
      const label = document.createElement('p');
      label.textContent = project.persisted ? `「${project.storedName}」已保存到这台设备的娃衣柜。` : `「${project.storedName}」仅保存在本次衣柜，请先下载备份再离开。`;
      output.append(label);
      addAction('打开娃衣柜', () => openWardrobe(project.doll));
      addAction('返回工作台', returnToTable);
      addAction('设计下一件', startNextDesign);
      addAction('拍摄新娃娃', startNewDoll);
      return;
    }
    if (project.phase === 'sewn' || project.phase === 'fitting') {
      if (!window.dollStudio) {
        output.textContent = '当前浏览器无法显示立体娃衣。';
        addAction('完成娃衣', finishGarment);
        return;
      }
      const preview = document.createElement('canvas');
      preview.className = 'garment-3d-preview';
      preview.setAttribute('aria-label',project.name+'立体预览');
      output.append(preview);
      window.dollStudio.preview(preview,project.doll,assembledGarment());
      if (project.phase === 'sewn') {
        addAction('给娃娃试穿', () => {
          setPhase('fitting', '娃衣已试穿，可以旋转娃娃观察各个角度。');
          window.dollStudio.dress(project.doll,assembledGarment(),true);
        });
      } else {
        const label = document.createElement('p');
        const wearing=['beret','bucket'].includes(project.type)?'戴着这顶': '穿着这件';
        label.textContent = `${project.doll.name}${wearing}${material[0]}${project.name}。`;
        output.append(label);
        addAction('回到 3D 娃娃', () => window.dollStudio.dress(project.doll,assembledGarment(),true));
      }
      addAction('完成娃衣', finishGarment);
      return;
    }

    const pieces = document.createElement('div');
    pieces.className = 'pattern-pieces';
    if (['placed','laid','cut'].includes(project.phase)) {
      pieces.classList.add('tool-target');
      pieces.dataset.toolTarget = { placed:'fabric', laid:'scissors', cut:'thread' }[project.phase];
    }
    if (project.phase === 'laid') {
      pieces.style.setProperty('--laid-fabric',fabric[1]);
    }
    for (const piece of project.pieces) {
      const card = document.createElement('figure');
      const fill = project.phase === 'cut' ? fabric[1] : '#fbefda';
      card.innerHTML = `<svg viewBox="-0.15 -0.15 ${piece.w + .3} ${piece.h + .3}" aria-hidden="true">${shape(piece, fill)}</svg><figcaption>${piece.name}</figcaption>`;
      pieces.append(card);
    }
    output.append(pieces);
    if (pieces.dataset.toolTarget) {
      const instruction = document.createElement('p');
      instruction.className = 'tool-drop-hint';
      instruction.textContent = {
        placed:'把布料贴纸拖到裁片上。',
        laid:'把剪刀拖到布料上裁剪。',
        cut:'把针线拖到布片上缝合。'
      }[project.phase];
      output.append(instruction);
    }
    const note = document.createElement('p');
    note.textContent = '基础纸样含约 0.5 cm 缝份，请先用余布试做。'+garmentStyles[project.type].note;
    output.append(note);
    if (project.phase === 'ready') addAction('把裁片放到桌上', () => setPhase('placed', '裁片已放好。选好材质和颜色，把布料拖到裁片上。'));
    addAction('下载纸样', downloadPattern);
    const scaleHint = document.createElement('small');
    scaleHint.textContent = '打印时选实际大小，并核对 1 cm 校准线。';
    output.append(scaleHint);
  }

  function addAction(label, action) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = label;
    button.addEventListener('click', action);
    output.append(button);
  }

  function setPhase(phase, message) {
    project.phase = phase;
    panel.dataset.phase = phase;
    renderProject();
    notify(message);
  }

  function inferDescription(description) {
    return /贝雷|beret/i.test(description) ? 'beret'
      : /渔夫|bucket|帽子/i.test(description) ? 'bucket'
      : /靴|boots?/i.test(description) ? 'boots'
      : /鞋|shoes?/i.test(description) ? 'shoes'
      : /短裤|shorts/i.test(description) ? 'shorts'
      : /长裤|裤子|pants|trousers/i.test(description) ? 'pants'
      : /短袖|T恤|上衣|shirt/i.test(description) ? 'shirt'
      : /百褶|pleat/i.test(description) ? 'pleated'
      : /背带裙|pinafore/i.test(description) ? 'pinafore'
      : /连衣裙|dress/i.test(description) ? 'dress'
      : /围裙|apron/i.test(description) ? 'apron'
      : /披风|斗篷|cape/i.test(description) ? 'cape'
      : /围巾|scarf/i.test(description) ? 'scarf'
      : /裙|skirt/i.test(description) ? 'skirt'
      : /背心|马甲|无袖|vest/i.test(description) ? 'vest' : '';
  }
  function updateMeasurements() {
    const choice=get('design-type').value;
    const type=choice==='auto'?inferDescription(get('design-description').value):choice;
    const hat=['beret','bucket'].includes(type),shoe=['shoes','boots'].includes(type);
    get('design-girth-label').textContent=hat?'头围（耳根附近绕一圈）':shoe?'脚围（脚背绕一圈）':'胸围 / 腰围（围巾填颈围）';
    get('design-length-label').textContent=hat?'帽高':shoe?'脚长（脚跟至脚尖）':'成衣长度';
    get('design-shoulder').closest('label').hidden=hat||shoe||['shorts','pants','scarf','skirt','pleated','apron','cape'].includes(type);
    get('design-shoulder').required=['vest','shirt','dress'].includes(type);
  }
  get('design-type').addEventListener('change',updateMeasurements);
  get('design-description').addEventListener('input',updateMeasurements);
  form.addEventListener('submit', event => {
    event.preventDefault();
    const doll = dollProfiles.find(item => item.id === selection.value);
    if (!doll) return;
    const status = get('design-status');
    const description = get('design-description').value.trim();
    const drawingMode = new FormData(form).get('design-mode') === 'draw';
    const choice = get('design-type').value;
    const inferred = drawingMode ? guessSketch() : inferDescription(description);
    const type = choice === 'auto' ? inferred : choice;
    if (!type) {
      status.textContent = '还无法判断款式，请在下方选择上衣、裙裤、帽子或鞋子款式。';
      return;
    }
    const girth = get('design-girth').valueAsNumber;
    const length = get('design-length').valueAsNumber;
    const shoulder = get('design-shoulder').valueAsNumber;
    if (['vest','shirt','dress'].includes(type) && (!Number.isFinite(shoulder) || shoulder > girth / 2)) {
      status.textContent = '请填写上身肩宽，肩宽应小于或等于胸围的一半。';
      return;
    }
    project = {
      doll, type, wearId:crypto.randomUUID?.() || 'wear-' + Date.now(),
      proportion: length / girth, name: garmentStyles[type].name,
      pieces: makePieces(type, girth, length, shoulder)
    };
    dialog.close();
    setPhase('ready', `已为「${doll.name}」生成${project.name}基础纸样。`);
    get('sewing-project-title').focus({ preventScroll: true });
    panel.scrollIntoView({block:'start',behavior:document.documentElement.classList.contains('motion-lite') || matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth'});
  });

  const fabricButton = document.querySelector('[data-tool="fabric"]');
  const floatingFabric = typeof palette.showPopover === 'function';
  if (floatingFabric) palette.setAttribute('popover','auto');
  function positionFabric() {
    if (palette.hidden) return;
    const view = window.visualViewport;
    const width = view?.width || innerWidth, height = view?.height || innerHeight;
    const ox=view?.offsetLeft || 0, oy=view?.offsetTop || 0;
    const box=fabricButton.getBoundingClientRect(), w=Math.min(340,width-32);
    palette.style.width=w+'px';
    palette.style.maxHeight=Math.min(480,height-32)+'px';
    const h=Math.min(palette.scrollHeight,480,height-32);
    const below=height-(box.bottom-oy)-16;
    const top=below>=Math.min(300,h) ? box.bottom+10 : box.top-oy>=h+16 ? box.top-h-10 : oy+(height-h)/2;
    palette.style.left=Math.max(ox+16,Math.min(ox+width-w-16,box.left))+'px';
    palette.style.top=Math.max(oy+16,Math.min(oy+height-h-16,top))+'px';
  }
  function showFabric(show) {
    if (show) {
      palette.hidden=false;
      if(floatingFabric && !palette.matches(':popover-open')) palette.showPopover();
      positionFabric();
    } else {
      if(floatingFabric && palette.matches(':popover-open')) palette.hidePopover();
      palette.hidden=true;
    }
    fabricButton.setAttribute('aria-expanded',String(show));
  }
  palette.addEventListener('toggle',event=>{
    if(event.newState==='closed'){palette.hidden=true;fabricButton.setAttribute('aria-expanded','false');}
  });
  window.addEventListener('resize',positionFabric);
  window.addEventListener('scroll',positionFabric,{passive:true,capture:true});
  window.visualViewport?.addEventListener('resize',positionFabric);
  window.visualViewport?.addEventListener('scroll',positionFabric);
  function fabricGroup(title, options, selected, apply, colorSwatches = false) {
    const group = document.createElement('fieldset');
    const legend = document.createElement('legend');
    legend.textContent = title;
    group.append(legend);
    for (const option of options) {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = option[0];
      if (colorSwatches) button.style.setProperty('--cloth',option[1]);
      button.setAttribute('aria-pressed', String(option === selected));
      button.addEventListener('click', () => {
        apply(option);
        for (const item of group.querySelectorAll('button')) item.setAttribute('aria-pressed',String(item === button));
        if (!project) return;
        renderProject();
        if (project.phase === 'fitting') window.dollStudio?.dress(project.doll,assembledGarment());
      });
      group.append(button);
    }
    palette.append(group);
  }
  fabricGroup('材质',materials,material, option => { material = option; });
  fabricGroup('颜色',colors,fabric, option => { fabric = option; },true);
  const closePalette = document.createElement('button');
  closePalette.type = 'button';
  closePalette.className = 'confirm-fabric';
  closePalette.textContent = '收起布料';
  closePalette.addEventListener('click', () => {
    showFabric(false);
    fabricButton.focus({ preventScroll:true });
    notify(`已选用${fabric[0]}${material[0]}。`);
  });
  palette.append(closePalette);
  palette.addEventListener('keydown', event => {
    if (event.key === 'Escape') closePalette.click();
  });
  workbench.addEventListener('doll-undressed', event => {
    if (project?.phase === 'fitting' && project.doll.id === event.detail.dollId && project.wearId === event.detail.garmentId) {
      setPhase('sewn','娃衣已放回工作台。');
    }
  });
  workbench.addEventListener('garment-fit', event => {
    if (project?.phase === 'fitting' && project.doll.id === event.detail.dollId && project.wearId === event.detail.garmentId) project.fit = event.detail.fit;
  });
  function applyTool(tool) {
    if (tool === 'fabric' && project?.phase === 'placed') {
      setPhase('laid','布料已铺在裁片下。现在把剪刀拖到布料上。');
    } else if (tool === 'scissors' && project?.phase === 'laid') {
      setPhase('cut','布片已裁好。把针线拖到布片上缝合。');
    } else if (tool === 'thread' && project?.phase === 'cut') {
      setPhase('sewn','娃衣已缝好，可以给娃娃试穿。');
    } else {
      notify('这件工具现在还用不上，请按裁片旁的提示操作。');
    }
  }

  const tools = get('sewing-tools');
  let toolDrag = null;
  let dragFrame = 0;
  let ignoreToolClick = false;
  function tickToolDrag() {
    if (!toolDrag?.ghost) { dragFrame = 0; return; }
    const { x,y,tool,ghost } = toolDrag;
    ghost.style.translate = `${x}px ${y}px`;
    if (y > innerHeight - 52) window.scrollBy(0,12);
    else if (y < 52) window.scrollBy(0,-12);
    panel.querySelectorAll('.tool-target').forEach(target => {
      const hit = target.contains(document.elementFromPoint(x,y));
      target.classList.toggle('drop-hover', hit && target.dataset.toolTarget === tool);
    });
    dragFrame = requestAnimationFrame(tickToolDrag);
  }

  tools.addEventListener('pointerdown', event => {
    const button = event.target.closest('button[data-tool]');
    if (!button || !['fabric','scissors','thread'].includes(button.dataset.tool) || event.button !== 0 || !event.isPrimary) return;
    ignoreToolClick = false;
    toolDrag = { button,tool:button.dataset.tool,id:event.pointerId,
      startX:event.clientX,startY:event.clientY,x:event.clientX,y:event.clientY,ghost:null };
    button.setPointerCapture(event.pointerId);
  });
  tools.addEventListener('pointermove', event => {
    if (toolDrag?.id !== event.pointerId) return;
    toolDrag.x = event.clientX;
    toolDrag.y = event.clientY;
    if (toolDrag.ghost || Math.hypot(toolDrag.x-toolDrag.startX,toolDrag.y-toolDrag.startY) < 6) return;
    const ghost = document.createElement('div');
    ghost.className = 'tool-drag-ghost';
    ghost.append(toolDrag.button.cloneNode(true));
    document.body.append(ghost);
    toolDrag.ghost = ghost;
    showFabric(false);
    ignoreToolClick = true;
    dragFrame = requestAnimationFrame(tickToolDrag);
  });
  function finishToolDrag(event, cancelled = false) {
    if (toolDrag?.id !== event.pointerId) return;
    const { ghost,tool } = toolDrag;
    toolDrag = null;
    if (!ghost) return;
    ghost.remove();
    cancelAnimationFrame(dragFrame);
    const target = document.elementFromPoint(event.clientX,event.clientY)?.closest('.tool-target');
    panel.querySelector('.drop-hover')?.classList.remove('drop-hover');
    if (!cancelled && target?.dataset.toolTarget === tool) applyTool(tool);
    else if (!cancelled) notify('把工具拖到裁片上再松开，裁片旁会提示下一步。');
  }
  tools.addEventListener('pointerup',finishToolDrag);
  tools.addEventListener('pointercancel',event => finishToolDrag(event,true));
  tools.addEventListener('lostpointercapture',event => finishToolDrag(event,true));
  tools.addEventListener('click', event => {
    const tool = event.target.closest('button')?.dataset.tool;
    if (!tool) return;
    if (ignoreToolClick && event.detail) { ignoreToolClick = false; return; }
    if (tool === 'pencil') openDesign();
    if (tool === 'fabric') showFabric(palette.hidden);
    if (tool === 'fabric' && event.detail === 0 && project?.phase === 'placed' && palette.hidden) applyTool(tool);
    if (tool === 'scissors' || tool === 'thread') {
      if (event.detail === 0) applyTool(tool);
      else notify('按住这枚贴纸，把它拖到裁片上。');
    }
  });
  const sprite = document.querySelector('[data-tool="pencil"] img');
  document.querySelectorAll('#sewing-tools .tool-art:empty').forEach(frame => frame.append(sprite.cloneNode()));
})();

