(() => {
  const get = id => document.getElementById(id);
  const dialog = get('doll-rooms');
  const stage = get('room-stage');
  const objects = get('room-objects');
  const dollChooser = get('room-doll');
  const propShelf = get('room-props');
  const sprite = get('room-prop-art').content.firstElementChild;
  const status = get('room-status');
  const turnButton = get('room-turn-doll');
  const removeButton = get('room-remove');
  const addDoll = get('room-add-doll');
  const placement = get('room-placement');
  const sizeControl = get('room-size');
  const angleControl = get('room-angle');
  const tiltControl = get('room-tilt');
  const dollActions = get('room-doll-actions');
  const leaveFurniture = get('room-leave-furniture');
  const typeKey = get('room-type-key');
  const speech = get('room-doll-speech');
  const poseButtons = [...dollActions.querySelectorAll('[data-doll-pose]')];
  const customRoom = get('custom-room-select');
  const roomBackground = get('room-custom-background');
  const presetBackground = get('room-preset-background');
  const presetImages = get('room-new-scenes').content;
  const floorControl = get('room-floor');
  const props = {
    crib: '蓝色小床',
    bed: '藤编小床',
    lamp: '床头灯',
    rug: '小地毯'
  };
  const furniture = {
    sofa: '焦糖绒布沙发',
    playmat: '彩色拼接地垫',
    hutch: '雾蓝陈列柜',
    table: '摆摊小桌',
    basket: '藤编收纳篮',
    desk: '暖木书桌',
    chair: '鼠尾草靠背椅'
  };
  const presetFloors = { playroom:68, shop:70, study:68 };
  const storageKey = 'bear-journal-room-arrangements';
  const starter = (type,x,y,scale) => ({ id:type+'-default',type,x,y,scale });
  const defaults = {
    1: [{ id:'crib-default', type:'crib',x:36,y:77 },{ id:'rug-default',type:'rug',x:57,y:88 },{ id:'lamp-default',type:'lamp',x:78,y:74 }],
    2: [{ id:'bed-default', type:'bed',x:60,y:82 },{ id:'rug-default',type:'rug',x:39,y:92 },{ id:'lamp-default',type:'lamp',x:25,y:77 }],
    playroom: [starter('sofa',49,78,150),starter('playmat',54,93,139),starter('basket',76,87,95)],
    shop: [starter('hutch',76,77,149),starter('table',48,91,133),starter('basket',68,94,90)],
    study: [starter('desk',36,80,137),starter('chair',48,89,110),starter('bed',75,86,112)]
  };
  let layouts;
  try { layouts = JSON.parse(localStorage.getItem(storageKey)); } catch {}
  if (!layouts || typeof layouts !== 'object' || Array.isArray(layouts)) layouts = {};
  for (const [id,items] of Object.entries(defaults)) {
    if (!Array.isArray(layouts[id])) layouts[id] = [...items];
  }
  let room = '1';
  let selected = null;
  let pending = null;
  let dragging = null;
  let suppressClick = false;
  let dialogue = null;
  let focusWhenDrawn = null;
  const conversationSteps = new WeakMap();
  const typingHands = new WeakMap();
  const drawnFurniture = new WeakMap();
  const assets = new Map();
  const assetsReady = albumReady.then(() => {
    if (!albumDatabase) return;
    return new Promise(resolve => {
      const request = albumDatabase.transaction('roomAssets').objectStore('roomAssets').getAll();
      request.onsuccess = () => {
        for (const asset of request.result) assets.set(asset.id,{ ...asset, url:URL.createObjectURL(asset.image) });
        if (dialog.open) {
          renderCustomOptions();
          render();
        }
        resolve();
      };
      request.onerror = () => resolve();
    });
  }).catch(() => {});

  function remember() {
    try { localStorage.setItem(storageKey,JSON.stringify(layouts)); } catch {}
  }
  const exhibitKey = 'bear-journal-room-exhibits';
  function roomExhibits() {
    try { const saved = JSON.parse(localStorage.getItem(exhibitKey) || '{}'); return saved && typeof saved === 'object' && !Array.isArray(saved) ? saved : {}; } catch { return {}; }
  }
  function updateExhibitActions() {
    get('room-exhibit-save').textContent = roomExhibits()[room] ? '更新立体展示' : '展示到立体手账';
    get('room-exhibit-remove').hidden = !roomExhibits()[room];
  }
  get('room-exhibit-save').addEventListener('click',() => {
    const saved = roomExhibits();
    const name = assets.get(room)?.name || dialog.querySelector(`[data-room="${room}"]`)?.textContent.trim() || '小屋';
    saved[room] = {room,name:'我的'+name,layout:structuredClone(layouts[room]),floor:floorStart(),revision:Date.now()};
    try { localStorage.setItem(exhibitKey,JSON.stringify(saved)); }
    catch { status.textContent = '保存空间不足，请稍后再试。'; return; }
    updateExhibitActions();
    status.textContent = '已加入立体展示，返回手账后上拉挂件即可看到。修改布置后可再次点击更新。';
  });
  get('room-exhibit-remove').addEventListener('click',() => {
    const saved = roomExhibits(); delete saved[room];
    try { localStorage.setItem(exhibitKey,JSON.stringify(saved)); }
    catch { status.textContent = '暂时无法保存更改，请稍后再试。'; return; }
    updateExhibitActions(); status.textContent = '已移出展示，小屋布置仍保留。';
  });
  window.journalRooms = {
    exhibits:() => Object.values(roomExhibits()).filter(entry => entry && Array.isArray(entry.layout)),
    async resolveExhibit(entry) {
      await Promise.all([assetsReady,profilesReady]);
      const source = assets.get(entry.room);
      const preset = presetImages.querySelector(`[data-scene="${entry.room}"]`);
      return {...entry,background:source?.url || preset?.src,
        layout:entry.layout.map(item => ({...item,doll:item.type === 'doll' ? dollFor(item) : undefined,asset:item.type === 'custom' ? assets.get(item.assetId) : undefined}))};
    }
  };
  function currentItem() { return layouts[room].find(item => item.id === selected); }
  function itemNode(id) { return Array.from(objects.children).find(node => node.dataset.id === id); }
  function dollFor(item) { return dollProfiles.find(doll => doll.id === item.dollId); }
  function supportFor(item) { return window.dollStudio?.roomSupport(item.type); }
  function hostOf(item) { return layouts[room].find(candidate => candidate.id === item.supportId && supportFor(candidate)); }
  function occupantsOf(host) {
    return layouts[room].filter(item => item.supportId === host.id && dollFor(item));
  }
  function itemName(item) {
    if (item.type === 'doll') {
      const name = dollFor(item)?.name || '娃娃';
      const duplicates = layouts[room].filter(entry => entry.dollId === item.dollId);
      return duplicates.length > 1 ? `${name} ${duplicates.indexOf(item)+1}` : name;
    }
    if (item.type === 'custom') return assets.get(item.assetId)?.name || '自定义小物';
    if (item.type === 'cottage') return '迷你小屋';
    return props[item.type] || furniture[item.type];
  }
  function floorStart() { return assets.get(room)?.floor ?? presetFloors[room] ?? 61; }
  function propImage(type) {
    const frame = document.createElement('span');
    frame.className = 'room-prop-art';
    frame.dataset.prop = type;
    const image = type === 'cottage'
      ? get('room-sticker').content.querySelector('img')
      : sprite;
    frame.append(image.cloneNode());
    return frame;
  }

  function angleOf(item) {
    const degrees = item.angle ?? ({ 0:0, 1:180, 2:90 })[item.view] ?? 0;
    return degrees < 0 ? (degrees % 360 + 360) % 360 : Math.min(degrees,360);
  }
  function drawTurn(item,node) {
    const host = hostOf(item);
    if (host) {
      const hostNode = itemNode(host.id);
      if (hostNode) drawTurn(host,hostNode);
      return;
    }
    const canvas = node.querySelector('canvas');
    if (!canvas) return;
    const subject = item.type === 'doll' ? { doll:dollFor(item) }
      : item.type === 'custom' ? { asset:assets.get(item.assetId) } : { type:item.type };
    if (Object.values(subject).some(Boolean)) {
      const occupants = supportFor(item) ? occupantsOf(item).map(doll => ({
        id:doll.id,doll:dollFor(doll),slot:doll.seat,pose:doll.pose,tilt:doll.tilt ?? 0,
        angle:angleOf(doll),scale:doll.scale ?? 100,typing:item.type === 'desk' ? typingHands.get(doll) ?? 1 : 0
      })) : [];
      window.dollStudio?.placeRoomModel(canvas,{...subject,pose:item.pose,tilt:item.tilt,occupants},angleOf(item));
    }
  }
  function addModelCanvas(item,node) {
    const canvas = document.createElement('canvas');
    canvas.setAttribute('aria-hidden','true');
    canvas.className = 'room-model';
    node.append(canvas);
    drawTurn(item,node);
  }
  function positionOccupants(host,node) {
    const drawing = drawnFurniture.get(node);
    if (!drawing) return;
    const parent = node.getBoundingClientRect(), area = stage.getBoundingClientRect();
    for (const entry of drawing.occupants) {
      const child = itemNode(entry.id);
      if (!child || child.dataset.support !== host.id) continue;
      const clamp = (value,min,max) => Math.max(min,Math.min(max,value));
      const left = clamp(entry.left,0,1), right = clamp(entry.right,0,1);
      const top = clamp(entry.top,0,1), bottom = clamp(entry.bottom,0,1);
      child.style.left = (parent.left-area.left+(left+right)*parent.width/2) + 'px';
      child.style.top = (parent.top-area.top+bottom*parent.height) + 'px';
      child.style.width = Math.max(18,(right-left)*parent.width) + 'px';
      child.style.height = Math.max(18,(bottom-top)*parent.height) + 'px';
      child.style.zIndex = Number(node.style.zIndex)+1;
      child.dataset.projected = '';
      if (focusWhenDrawn === entry.id) {
        child.focus({preventScroll:true});
        focusWhenDrawn = null;
      }
    }
    if (currentItem()?.supportId === host.id) updateDialogue();
  }
  function updatePosition(item, node) {
    const host = hostOf(item);
    if (host) {
      node.dataset.support = host.id;
      return;
    }
    node.style.left = item.x + '%';
    node.style.top = item.y + '%';
    node.style.zIndex = String(['rug','playmat'].includes(item.type) ? 1 : Math.round(item.y) + 2);
    node.style.setProperty('--near',.72+(item.y-60)*.013);
    node.style.setProperty('--object-scale',(item.scale ?? 100)/100);
    positionOccupants(item,node);
  }
  function updatePlacement(item) {
    placement.hidden = !item;
    dollActions.hidden = item?.type !== 'doll';
    if (!item) return;
    const host = hostOf(item);
    leaveFurniture.hidden = !host;
    typeKey.hidden = host?.type !== 'desk';
    get('room-placement-name').textContent = host ? `${itemName(item)} · ${itemName(host)}` : itemName(item);
    sizeControl.value = item.scale ?? 100;
    angleControl.value = angleOf(item);
    get('room-size-value').textContent = sizeControl.value + '%';
    const angle = Number(angleControl.value);
    const side = ({ 0:'正面',90:'侧面',180:'背面',270:'另一侧',360:'正面' })[angle];
    get('room-angle-value').textContent = angle + '°' + (side ? ' · '+side : '');
    tiltControl.value = item.tilt ?? 0;
    get('room-tilt-value').textContent = tiltControl.value + '°';
    for (const button of poseButtons) {
      const pose = item.pose ?? ((item.tilt ?? 0) === 0 ? 'stand' : null);
      button.setAttribute('aria-pressed',String(button.dataset.dollPose === pose));
    }
  }
  function showDialogue(item,text) {
    dialogue = {id:item.id,text};
    status.textContent = `${itemName(item)}说：${text}`;
    updateDialogue();
  }
  function updateDialogue() {
    const item = currentItem();
    speech.hidden = !item || item.id !== dialogue?.id;
    if (speech.hidden) return;
    const node = itemNode(item.id);
    const drawing = node?.querySelector('canvas');
    const stageBox = stage.getBoundingClientRect();
    const box = (drawing || node)?.getBoundingClientRect();
    const top = box && (drawing?.dataset.modelTop || node.dataset.projected !== undefined)
      ? 100*(box.top + box.height*Number(drawing?.dataset.modelTop || 0) - stageBox.top)/stageBox.height
      : item.y - (item.pose === 'lie' ? 21 : 35);
    const x = box?.width ? 100*(box.left+box.width/2-stageBox.left)/stageBox.width : item.x;
    const atDesk = hostOf(item)?.type === 'desk';
    const bubbleX = atDesk ? x+(x < 50 ? -12 : 12) : x;
    speech.style.setProperty('--speech-x',Math.max(17,Math.min(83,bubbleX))+'%');
    speech.style.setProperty('--speech-tip',atDesk ? (x < 50 ? '83%' : '17%') : '50%');
    speech.style.setProperty('--speech-y',Math.max(15,top - 1.7)+'%');
    speech.textContent = dialogue.text;
  }
  function render() {
    updateExhibitActions();
    stage.dataset.room = room;
    const scene = assets.get(room);
    const preset = presetImages.querySelector(`[data-scene="${room}"]`);
    presetBackground.hidden = !preset;
    if (preset && presetBackground.src !== preset.src) presetBackground.src = preset.src;
    roomBackground.hidden = !scene;
    stage.querySelector('.room-background').hidden = Boolean(scene || preset);
    get('room-floor-control').hidden = !scene;
    customRoom.value = scene ? room : '';
    if (scene) {
      roomBackground.src = scene.url;
      floorControl.value = floorStart();
      stage.style.setProperty('--room-floor',floorStart()+'%');
    } else stage.style.removeProperty('--room-floor');
    stage.classList.toggle('placing-object', Boolean(pending));
    for (const button of dialog.querySelectorAll('[data-room]')) {
      if (button.tagName === 'BUTTON') button.setAttribute('aria-pressed', String(button.dataset.room === room));
    }
    propShelf.querySelectorAll('button').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.type === pending)));
    const selectedItem = currentItem();
    updatePlacement(selectedItem);
    removeButton.disabled = !selectedItem;
    turnButton.disabled = selectedItem?.type !== 'doll';
    objects.replaceChildren(...layouts[room].map(item => {
      const node = document.createElement('button');
      node.type = 'button';
      node.className = 'room-object';
      node.dataset.id = item.id;
      node.dataset.type = item.type;
      node.setAttribute('aria-label', itemName(item));
      node.setAttribute('aria-pressed', String(item.id === selected));
      if (item.lit) node.dataset.lit = '';
      if (supportFor(item) && occupantsOf(item).length) node.dataset.occupied = '';
      if (hostOf(item)) {
        node.title = itemName(item);
      } else if (window.dollStudio?.placeRoomModel) {
        addModelCanvas(item,node);
      } else if (item.type === 'doll' && dollFor(item)) {
        const image = document.createElement('img');
        image.alt = '';
        image.src = dollFor(item).photos[0].url;
        node.append(image);
      } else if (item.type === 'custom') {
        const asset = assets.get(item.assetId);
        if (asset) {
          const image = new Image();
          image.alt = '';
          image.src = asset.url;
          node.append(image);
        }
      } else {
        node.append(propImage(item.type));
      }
      updatePosition(item,node);
      return node;
    }));
    updateDialogue();
  }
  function positions(x,y) {
    const box = stage.getBoundingClientRect();
    return {
      x: Math.max(8,Math.min(92,(x-box.left)/box.width*100)),
      y: Math.max(floorStart(),Math.min(99,(y-box.top)/box.height*100))
    };
  }
  function focusSelected() {
    const node = itemNode(selected);
    if (!node) return;
    if (node.dataset.support && node.dataset.projected === undefined) focusWhenDrawn = selected;
    else node.focus({preventScroll:true});
  }
  function itemId() {
    return crypto.randomUUID?.() || 'room-' + Date.now() + '-' + Math.random();
  }
  function freeSeats(host,doll) {
    const occupied = new Set(occupantsOf(host).filter(item => item !== doll).map(item => item.seat));
    return supportFor(host).slots.map((_,index) => index).filter(index => !occupied.has(index));
  }
  function furnitureAt(x,y,doll) {
    let closest = null;
    for (const host of layouts[room]) {
      if (!supportFor(host)) continue;
      const node = itemNode(host.id);
      const drawing = drawnFurniture.get(node);
      if (!drawing) continue;
      const rect = node.getBoundingClientRect();
      if (x < rect.left || x > rect.right || y < rect.top || y > rect.bottom) continue;
      const seats = freeSeats(host,doll);
      for (const [index,point] of drawing.slots.entries()) {
        if (seats.length && !seats.includes(index)) continue;
        const distance = Math.hypot(x-rect.left-point.x*rect.width,y-rect.top-point.y*rect.height);
        if (!closest || distance < closest.distance) closest = {host,seat:seats.length ? index : null,distance};
      }
    }
    return closest;
  }
  function useFurniture(doll,host,seat) {
    const support = supportFor(host);
    const available = freeSeats(host,doll);
    if (!available.length) {
      status.textContent = `${itemName(host)}没有空位了。`;
      return false;
    }
    doll.supportId = host.id;
    doll.seat = available.includes(seat) ? seat : available[0];
    doll.pose = support.pose;
    doll.tilt = support.pose === 'lie' ? -90 : 0;
    doll.angle = support.angle;
    selected = doll.id;
    const text = host.type === 'desk' ? '电脑开啦，我玩一会儿。'
      : support.pose === 'lie' ? '好舒服，我在床上躺一会儿。' : '我坐好啦！';
    remember();
    render();
    showDialogue(doll,text);
    return true;
  }
  function detachDoll(item) {
    const host = hostOf(item);
    if (!host) return;
    item.angle = (angleOf(item)+angleOf(host))%360;
    delete item.supportId;
    delete item.seat;
    item.x = Math.max(8,Math.min(92,host.x+9));
    item.y = Math.min(99,host.y+9);
  }
  function clearDropTarget() {
    objects.querySelector('.room-drop-target')?.classList.remove('room-drop-target');
  }

  stage.addEventListener('click', event => {
    if (suppressClick && event.detail > 0) {
      suppressClick = false;
      return;
    }
    const node = event.target.closest('.room-object');
    if (node) {
      const target = layouts[room].find(item => item.id === node.dataset.id);
      const doll = currentItem();
      if (!pending && doll?.type === 'doll' && supportFor(target)) {
        useFurniture(doll,target);
        focusSelected();
        return;
      }
      if (pending) pending = null;
      selected = node.dataset.id;
      const item = currentItem();
      if (item.type === 'doll') showDialogue(item,`你好，我是${itemName(item)}！`);
      else if (item.type === 'lamp') {
        item.lit = !item.lit;
        dialogue = null;
        remember();
        status.textContent = item.lit ? '床头灯亮了。' : '床头灯关掉了。';
      }
      else {
        dialogue = null;
        status.textContent = `已选中${itemName(item)}。拖动，或点地板上的新位置。`;
      }
    } else {
      if (event.clientY < stage.getBoundingClientRect().top + stage.clientHeight*(floorStart()-2)/100) return;
      const position = positions(event.clientX,event.clientY);
      if (pending) {
        const imported = assets.get(pending);
        const item = { id:itemId(),type:imported ? 'custom' : pending,assetId:imported?.id,...position };
        layouts[room].push(item);
        selected = item.id;
        pending = null;
      } else if (currentItem()) {
        detachDoll(currentItem());
        Object.assign(currentItem(),position);
      }
      else return;
      remember();
      status.textContent = `${itemName(currentItem())}已摆好。`;
    }
    render();
    focusSelected();
  });
  for (const [slider,property] of [[sizeControl,'scale'],[angleControl,'angle'],[tiltControl,'tilt']]) {
    slider.addEventListener('input',() => {
      const item = currentItem();
      if (!item) return;
      item[property] = Number(slider.value);
      if (property === 'tilt' && item.type === 'doll' && item.pose !== 'sit') {
        item.pose = item.tilt === -90 ? 'lie' : item.tilt === 0 ? 'stand' : null;
      }
      const node = itemNode(item.id);
      if (node) updatePosition(item,node);
      if (node) drawTurn(item,node);
      updatePlacement(item);
      updateDialogue();
      remember();
    });
  }

  stage.addEventListener('pointerdown', event => {
    suppressClick = false;
    const node = event.target.closest('.room-object');
    if (!node || event.button !== 0 || !event.isPrimary) return;
    const item = layouts[room].find(candidate => candidate.id === node.dataset.id);
    const box = stage.getBoundingClientRect();
    dragging = { id:event.pointerId, x:event.clientX, y:event.clientY, item,node, moved:false,
      offsetX:event.clientX-box.left-item.x*box.width/100,
      offsetY:event.clientY-box.top-item.y*box.height/100 };
    if (hostOf(item)) {
      dragging.offsetX = 0;
      dragging.offsetY = -stage.clientHeight*.1;
    }
    node.setPointerCapture(event.pointerId);
  });
  stage.addEventListener('pointermove', event => {
    if (dragging?.id !== event.pointerId) return;
    if (!dragging.moved && Math.hypot(event.clientX-dragging.x,event.clientY-dragging.y)<5) return;
    const host = hostOf(dragging.item);
    if (host) {
      detachDoll(dragging.item);
      delete dragging.node.dataset.support;
      delete dragging.node.dataset.projected;
      dragging.node.style.removeProperty('width');
      dragging.node.style.removeProperty('height');
      addModelCanvas(dragging.item,dragging.node);
      const hostNode = itemNode(host.id);
      if (!occupantsOf(host).length) delete hostNode.dataset.occupied;
      drawTurn(host,hostNode);
    }
    dragging.moved = true;
    dragging.node.classList.add('moving');
    Object.assign(dragging.item,positions(event.clientX-dragging.offsetX,event.clientY-dragging.offsetY));
    updatePosition(dragging.item,dragging.node);
    updateDialogue();
    if (dragging.item.type === 'doll') {
      const target = furnitureAt(event.clientX,event.clientY,dragging.item);
      clearDropTarget();
      if (target?.seat != null) itemNode(target.host.id)?.classList.add('room-drop-target');
    }
  });
  function endDrag(event) {
    if (dragging?.id !== event.pointerId) return;
    if (dragging.moved) {
      suppressClick = event.type === 'pointerup';
      if (suppressClick) setTimeout(() => { suppressClick = false; },0);
      const {item,node} = dragging;
      dragging = null;
      node.classList.remove('moving');
      const drop = event.type === 'pointerup' && item.type === 'doll' && furnitureAt(event.clientX,event.clientY,item);
      clearDropTarget();
      if (drop && useFurniture(item,drop.host,drop.seat)) {
        focusSelected();
        return;
      }
      selected = item.id;
      if (!drop) status.textContent = `${itemName(item)}已摆好。`;
      remember();
      render();
      return;
    }
    dragging = null;
  }
  stage.addEventListener('pointerup',endDrag);
  stage.addEventListener('pointercancel',endDrag);
  stage.addEventListener('keydown', event => {
    const node = event.target.closest('.room-object');
    if (!node) return;
    const directions = { ArrowLeft:[-2,0],ArrowRight:[2,0],ArrowUp:[0,-2],ArrowDown:[0,2] };
    const step = directions[event.key];
    if (!step) return;
    event.preventDefault();
    const item = layouts[room].find(candidate => candidate.id === node.dataset.id);
    const wasAttached = Boolean(hostOf(item));
    detachDoll(item);
    item.x = Math.max(8,Math.min(92,item.x+step[0]));
    item.y = Math.max(floorStart(),Math.min(99,item.y+step[1]));
    if (wasAttached) {
      render();
      focusSelected();
    } else updatePosition(item,node);
    updateDialogue();
    remember();
  });
  function addPropButton(type,label,image) {
    const button = document.createElement('button');
    button.type = 'button';
    button.dataset.type = type;
    button.append(image,label);
    button.addEventListener('click',() => {
      pending = pending === type ? null : type;
      selected = null;
      status.textContent = pending ? `点一下地板，把${label}放在那里。` : '';
      render();
    });
    propShelf.append(button);
  }
  for (const [type,label] of Object.entries(props)) addPropButton(type,label,propImage(type));
  for (const [type,label] of Object.entries(furniture)) {
    const thumbnail = document.createElement('canvas');
    thumbnail.className = 'room-furniture-thumb';
    thumbnail.setAttribute('aria-hidden','true');
    addPropButton(type,label,thumbnail);
  }

  function renderCustomOptions() {
    const scenes = [...assets.values()].filter(asset => asset.kind === 'scene');
    get('custom-room-picker').hidden = !scenes.length;
    customRoom.replaceChildren(new Option('选择房间',''),...scenes.map(asset => new Option(asset.name,asset.id)));
    customRoom.value = assets.has(room) ? room : '';
    propShelf.querySelectorAll('[data-imported]').forEach(button => button.remove());
    for (const asset of assets.values()) {
      if (asset.kind !== 'prop') continue;
      const image = new Image();
      image.src = asset.url;
      image.alt = '';
      image.className = 'imported-prop-thumb';
      addPropButton(asset.id,asset.name,image);
      propShelf.lastElementChild.dataset.imported = '';
    }
  }

  function activateRoom(id) {
    room = id;
    layouts[room] ||= [];
    selected = pending = null;
    status.textContent = '点击或拖动房里的物件来摆放。';
    render();
  }

  customRoom.addEventListener('change', () => {
    if (customRoom.value) activateRoom(customRoom.value);
  });
  floorControl.addEventListener('input', () => {
    const scene = assets.get(room);
    if (!scene) return;
    scene.floor = Number(floorControl.value);
    for (const item of layouts[room]) item.y = Math.max(item.y,scene.floor);
    remember();
    render();
  });
  floorControl.addEventListener('change', () => {
    const scene = assets.get(room);
    if (scene) void saveAsset(scene);
  });

  function guessFloor(image) {
    const probe = document.createElement('canvas');
    probe.width = 80;
    probe.height = 60;
    const ctx = probe.getContext('2d',{ willReadFrequently:true });
    const ratio = 1.72;
    const sourceWidth = Math.min(image.naturalWidth,image.naturalHeight*ratio);
    const sourceHeight = sourceWidth/ratio;
    ctx.drawImage(image,(image.naturalWidth-sourceWidth)/2,(image.naturalHeight-sourceHeight)/2,
      sourceWidth,sourceHeight,0,0,80,60);
    const { data } = ctx.getImageData(0,0,80,60);
    let best = 0;
    let floor = 61;
    for (let y=27;y<47;y++) {
      let score = 0;
      for (let x=10;x<70;x++) {
        const a = ((y-2)*80+x)*4;
        const b = ((y+2)*80+x)*4;
        for (let channel=0;channel<3;channel++) score += Math.abs(data[a+channel]-data[b+channel]);
      }
      score -= Math.abs(y-36)*80;
      if (score > best) { best = score; floor = Math.round(y/60*100); }
    }
    return floor;
  }

  function saveAsset(asset) {
    if (!albumDatabase) return Promise.resolve(false);
    return new Promise(resolve => {
      const transaction = albumDatabase.transaction('roomAssets','readwrite');
      transaction.objectStore('roomAssets').put({
        id:asset.id,kind:asset.kind,name:asset.name,image:asset.image,floor:asset.floor
      });
      transaction.oncomplete = () => resolve(true);
      transaction.onabort = transaction.onerror = () => resolve(false);
    }).catch(() => false);
  }

  async function importImage(file,kind) {
    let url = URL.createObjectURL(file);
    try {
      status.textContent = kind === 'scene' ? '正在准备自定义房间…' : '正在尝试分离小物和背景…';
      const image = new Image();
      image.src = url;
      await image.decode();
      await assetsReady;
      const asset = { id:itemId(), kind, name:file.name.replace(/\.[^.]+$/,'').slice(0,32) || '我的照片', image:file, url };
      let cutout = false;
      if (kind === 'scene') {
        asset.floor = guessFloor(image);
        layouts[asset.id] = [];
        remember();
      } else {
        const result = await window.photoMesh.cutoutObject(url);
        const masked = result ? await new Promise(resolve => result.image.toBlob(resolve,'image/png')) : null;
        if (masked) {
          URL.revokeObjectURL(url);
          url = URL.createObjectURL(masked);
          asset.image = masked;
          asset.url = url;
          cutout = true;
        }
      }
      assets.set(asset.id,asset);
      renderCustomOptions();
      if (kind === 'scene') activateRoom(asset.id);
      else {
        selected = null;
        pending = asset.id;
        render();
      }
      const saved = await saveAsset(asset);
      const message = kind === 'scene' ? '房间已导入，可以微调地面起点，再摆放小物。'
        : cutout ? '小物已抠出，点一下地板即可摆放。'
        : '背景未能可靠分离，已用原照片作为小物。也可以换成纯色背景重拍。';
      status.textContent = message + (saved ? '' : ' 当前浏览器无法长期保存这张图。');
    } catch {
      URL.revokeObjectURL(url);
      status.textContent = '这张照片没有读成功，请试试 JPG、PNG 或 WebP。';
    }
  }

  for (const [buttonId,inputId,kind] of [
    ['room-upload-scene','room-scene-file','scene'],['room-upload-prop','room-prop-file','prop']
  ]) {
    const input = get(inputId);
    get(buttonId).addEventListener('click', () => input.click());
    input.addEventListener('change', () => {
      const file = input.files[0];
      input.value = '';
      if (file) void importImage(file,kind);
    });
  }
  dialog.querySelectorAll('button[data-room]').forEach(button => button.addEventListener('click', () => {
    activateRoom(button.dataset.room);
  }));
  function placeDoll(dollId) {
    const positions = [55,66,44,77,33,87,23,14];
    const free = positions.find(x => layouts[room].every(item => item.type !== 'doll' ||
      item.supportId || Math.abs(item.x-x)>7 || Math.abs(item.y-91)>7));
    const item = {id:itemId(),type:'doll',dollId,x:free ?? 55,y:free === undefined ? 82 : 91,view:0};
    layouts[room].push(item);
    selected = item.id;
    pending = null;
    remember();
    render();
    focusSelected();
    status.textContent = `${itemName(item)}到房间里了。拖到家具上，或先选娃娃再点家具。`;
  }
  addDoll.addEventListener('click', () => {
    if (dollChooser.value) placeDoll(dollChooser.value);
  });
  get('room-import-doll').addEventListener('click',() => {
    openDollCapture(profile => {
      refreshDolls();
      dollChooser.value = profile.id;
      placeDoll(profile.id);
    });
  });
  leaveFurniture.addEventListener('click',() => {
    const doll = currentItem();
    if (!doll || !hostOf(doll)) return;
    detachDoll(doll);
    doll.pose = 'stand';
    doll.tilt = 0;
    remember();
    render();
    showDialogue(doll,'我回到地板上啦！');
    focusSelected();
  });
  turnButton.addEventListener('click', () => {
    const item = currentItem();
    if (item?.type !== 'doll') return;
    item.angle = (angleOf(item)+90)%360;
    remember();
    render();
  });
  get('room-talk').addEventListener('click', () => {
    const item = currentItem();
    if (item?.type !== 'doll') return;
    const lines = ['这间小屋真舒服。','今天要一起玩什么？','有你陪我，真开心。'];
    const line = conversationSteps.get(item) ?? 0;
    conversationSteps.set(item,(line+1)%lines.length);
    showDialogue(item,lines[line]);
  });
  typeKey.addEventListener('click',() => {
    const doll = currentItem();
    if (!doll || hostOf(doll)?.type !== 'desk') return;
    const hand = typingHands.get(doll) === -1 ? 1 : -1;
    typingHands.set(doll,hand);
    const node = itemNode(doll.id);
    if (node) drawTurn(doll,node);
    showDialogue(doll,hand === -1 ? '哒哒，打开小游戏啦！' : '又过了一关！');
  });
  for (const button of poseButtons) {
    button.addEventListener('click',() => {
      const item = currentItem();
      if (item?.type !== 'doll') return;
      item.pose = button.dataset.dollPose;
      item.tilt = item.pose === 'lie' ? -90 : 0;
      const lines = {stand:'我站好啦！',sit:'我们坐一会儿吧。',lie:'我躺一下，休息一会儿。'};
      remember();
      updatePlacement(item);
      const node = itemNode(item.id);
      if (node) drawTurn(item,node);
      showDialogue(item,lines[item.pose]);
    });
  }
  removeButton.addEventListener('click', () => {
    if (!selected) return;
    for (const doll of layouts[room]) {
      if (doll.supportId === selected) detachDoll(doll);
    }
    layouts[room] = layouts[room].filter(item => item.id !== selected);
    selected = null;
    remember();
    render();
    status.textContent = '已把物件移出这间房。';
  });
  function refreshDolls() {
    const preferred = dollChooser.value || workbench.dataset.activeDoll;
    dollChooser.replaceChildren(...dollProfiles.map(doll => new Option(doll.name,doll.id)));
    if (dollProfiles.some(doll => doll.id === preferred)) dollChooser.value = preferred;
    addDoll.disabled = !dollProfiles.length;
  }
  document.addEventListener('click',event => {
    if (!event.target.closest('[data-open-rooms]') || dialog.open) return;
    refreshDolls();
    renderCustomOptions();
    status.textContent = '点击或拖动房里的物件来摆放。';
    render();
    dialog.showModal();
    for (const thumbnail of propShelf.querySelectorAll('.room-furniture-thumb')) {
      window.dollStudio.placeRoomModel(thumbnail,{ type:thumbnail.parentElement.dataset.type },-24);
    }
    void profilesReady.then(() => { if (dialog.open) refreshDolls(); });
  });
  workbench.addEventListener('doll-deleted',event => {
    for (const [id,items] of Object.entries(layouts)) {
      if (Array.isArray(items)) layouts[id] = items.filter(item => item.type !== 'doll' || item.dollId !== event.detail);
    }
    remember();
    if (dialog.open) { refreshDolls(); render(); }
  });
  get('rooms-close').addEventListener('click',() => dialog.close());
  stage.addEventListener('room-model-drawn',updateDialogue);
  stage.addEventListener('room-furniture-drawn',event => {
    const node = event.target.closest('.room-object');
    const host = layouts[room].find(item => item.id === node?.dataset.id);
    if (!host) return;
    drawnFurniture.set(node,event.detail);
    positionOccupants(host,node);
  });
  dialog.addEventListener('close',() => { dialogue = null; });
  if ('ResizeObserver' in window) {
    new ResizeObserver(() => {
      if (!dialog.open) return;
      for (const node of objects.children) {
        const item = layouts[room].find(entry => entry.id === node.dataset.id);
        if (item) drawTurn(item,node);
      }
    }).observe(stage);
  }
})();

