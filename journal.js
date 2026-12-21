const chapterPages = [
  {
    tab: '目录', label: '手账扉页', title: '给喜欢的娃娃，做一个小世界。',
    description: '收好每一次相遇。再找一块布、画一张草图，把想象中的娃衣和小屋亲手做出来。',
    heading: '目录'
  },
  {
    tab: '收藏', label: '收藏档案', title: '认识我的玩偶伙伴',
    description: '按系列整理照片、入手日期、来源和尺寸。把与这只玩偶有关的回忆留在纸页上。',
    heading: '收藏示例', entries: [
      ['蜂蜜熊熊', '蜂蜜森林系列 · 2025 年 3 月入手'],
      ['午后咖啡熊', '咖啡时光系列 · 朋友赠送'],
      ['野餐日小伙伴', '春日野餐系列 · 线上入手']
    ]
  },
  {
    tab: '出游', label: '出游日记', title: '带上熊熊去散步',
    illustration: 'outing-doodle',
    description: '把旅行照片、地点和一路上的小事记下来。',
    heading: '日记示例', entries: [
      ['和熊熊去园林晒太阳', '03.16 · 苏州'],
      ['花窗边的合照', '石板路暖暖的。我们在窗边坐了好久，拍到了最喜欢的一张合照。']
    ]
  },
  {
    tab: '娃衣', label: '原创手作构想', title: '从一张草图到一件娃衣',
    note: '按自己的娃娃尺寸来设计。下面是一件原创小背心的手作流程示例。',
    heading: '小背心制作笔记', entries: [
      ['量尺寸', '记录胸围、肩宽和衣长，考虑给穿脱留多少空间。'],
      ['拆成纸样', '从前片、后片和开合位置着手，画出裁剪轮廓。'],
      ['试做和修改', '先用余布试穿，再记录需要调整的位置。']
    ]
  },
  {
    tab: '小屋', label: '布景手作构想', title: '给娃娃留一间小屋',
    description: '从娃娃的高度出发，把家具、背景和拍摄角度安排到同一张草图上。',
    heading: '午后阅读角示例', entries: [
      ['场景比例', '以 15 cm 玩偶为参照，先用纸板搭出空间。'],
      ['材料记录', '硬卡纸做墙面，布料余料做坐垫，木片做书架。']
    ]
  },
  {
    tab: '想收', label: '心愿与交换', title: '把想遇见的伙伴记下来',
    illustration: 'wish-doodle',
    description: '记录已拥有、想收和可交换的玩偶，便于整理收藏意向。',
    heading: '清单示例', entries: [
      ['已拥有 · 蜂蜜熊熊', '蜂蜜森林系列'],
      ['想收 · 野餐配件', '补齐春日布景'],
      ['可交换 · 重复的小道具', '留下交流意向']
    ]
  },
  {
    tab: '分享', label: '灵感与主题活动', title: '把手作故事分享出去',
    illustration: 'share-doodle',
    description: '这里收录穿搭、布景、原创作品和主题征集的展示样例。',
    heading: '灵感便笺', entries: [
      ['穿搭灵感 · 雨天散步', '给小雨衣搭配一顶同色帽子。'],
      ['主题征集 · 和熊熊去散步', '挑一张最喜欢的出游照片，写一句当时想说的话。']
    ]
  },
  {
    tab: '萌工坊', label: '原创手作', title: '给娃娃做点小东西',
    illustration: 'studio-doodle',
    description: '从一件合身的娃衣，到一个能拍照的小屋。选一项，看看可以怎么动手。',
    heading: '萌工坊'
  },
  {
    tab: '我的', label: '我的手账', title: '把喜欢的日子收进手账',
    description: '在这里打开自己的收藏、出游记录和心愿清单。',
    heading: '我的记录',
    links: ['收藏','出游','想收']
  },
  {
    tab: '社区', label: '同好交流', title: '来看看大家的小世界',
    description: '晒晒喜欢的毛绒崽，分享手作教程、交流养护经验，也可以参加每月的线上主题。',
    heading: '社区灵感示例',
    entries: [
      ['本期主题 · 和娃娃去散步', '用一张照片记录娃娃走过的地方。'],
      ['手作灵感 · 小屋的一角', '用几件小家具和余布搭一个阅读角。'],
      ['今天晒娃 · 新缝的小围巾', '从余布里挑了两块喜欢的颜色，给毛绒崽做了条小围巾。'],
      ['请教 · 毛绒玩偶怎么整理浮毛？', '想了解大家平时用什么方法打理长绒玩偶。'],
      ['购买经验 · 收到货先检查接缝', '记录一次开箱经验。收到玩偶后，先看看耳朵、尾巴和手脚的接缝，再留存开箱照片。']
    ],
    links: ['收藏','出游','想收']
  }
];

const mainSections = [
  { name: '收藏', mark: 'M10 18Q1 12 3 7Q5 3 9 8Q13 2 17 5Q21 10 10 18z M5 9l1 2' },
  { name: '出游', mark: 'M14 7Q20 13 13 16Q7 18 6 12Q6 7 11 6z M11 2l1 2 M18 4l-2 2 M20 10l2 1 M18 17l1 3 M10 19l-1 2 M5 16l-3 1 M3 10l-2-1 M5 5L3 3' },
  { name: '想收', mark: 'M10 2l3 6 7-1-4 5 2 7-7-3-6 4 1-8L1 8l7 1z M9 11l3 1' },
  { name: '萌工坊', mark: 'M5 8Q1 7 3 4Q6 2 8 6Q9 9 5 8z M5 16Q1 17 3 20Q6 22 8 18Q8 15 5 16z M7 8l13 10 M7 16L20 4 M11 11l1 1' }
];
const workshopSections = ['娃衣', '小屋'];
const sideSections = ['目录', '社区'];
const chapters = ['目录', ...mainSections.map(section => section.name), ...workshopSections, '社区', '我的']
  .map(name => chapterPages.find(page => page.tab === name));

const journal = document.querySelector('#journal');
const spread = document.querySelector('#spread');
const left = document.querySelector('#leftPage');
const right = document.querySelector('#rightPage');
document.querySelector('.paper-turn').append(spread.querySelector('.spread-paper-grain').cloneNode());

for (const [leaf, side] of [[left,'left'],[right,'right']]) {
  const ribbon = document.createElement('div');
  ribbon.className = `page-ribbon page-ribbon-${side}`;
  ribbon.hidden = true;
  ribbon.innerHTML = '<div class="ribbon-band" aria-hidden="true"></div><div class="ribbon-pull" role="scrollbar" tabindex="0" aria-orientation="vertical" aria-valuemin="0"></div>';
  const pull = ribbon.querySelector('.ribbon-pull');
  pull.setAttribute('aria-controls',leaf.id);
  pull.setAttribute('aria-label',side === 'left' ? '左页布艺书签，拖动浏览' : '右页布艺书签，拖动浏览');
  spread.append(ribbon);
  leaf.classList.add('ribbon-page');
  let drag = null;
  const inset = 46;
  const range = () => Math.max(0,leaf.scrollHeight-leaf.clientHeight);
  function sync() {
    const max = range();
    const nativeScroll = spread.dataset.collectionEditor === 'true';
    leaf.classList.toggle('ribbon-page',!nativeScroll);
    // Rotated stickers and rounding can extend past the page by a few pixels.
    const illustratedIntro = Boolean(leaf.querySelector('.outing-doodle'));
    ribbon.hidden = illustratedIntro || !journal.classList.contains('open') || spread.dataset.frontPage === 'true' || nativeScroll || !leaf.clientHeight || max < 24;
    const position = inset + (max ? leaf.scrollTop/max : 0) * Math.max(0,ribbon.clientHeight-2*inset);
    ribbon.style.setProperty('--ribbon-position',`${position}px`);
    pull.setAttribute('aria-valuemax',String(max));
    pull.setAttribute('aria-valuenow',String(Math.round(Math.max(0,Math.min(max,leaf.scrollTop)))));
  }
  leaf.addEventListener('scroll',sync,{passive:true});
  spread.addEventListener('journal-page-rendered',sync);
  leaf.addEventListener('load',sync,true);
  leaf.addEventListener('toggle',sync,true);
  void document.fonts?.ready.then(sync);
  new ResizeObserver(sync).observe(leaf);
  new MutationObserver(sync).observe(leaf,{subtree:true,childList:true,characterData:true});
  function move(event) {
    const bounds = ribbon.getBoundingClientRect();
    const position = (event.clientY-bounds.top)/bounds.height*ribbon.clientHeight-drag.offset;
    const fraction = (position-inset)/Math.max(1,ribbon.clientHeight-2*inset);
    leaf.scrollTop = Math.max(0,Math.min(1,fraction))*range();
    sync();
  }
  ribbon.addEventListener('pointerdown',event => {
    if (!event.isPrimary || event.button !== 0) return;
    const bounds = ribbon.getBoundingClientRect();
    const position = (event.clientY-bounds.top)/bounds.height*ribbon.clientHeight;
    const fromPull = pull.contains(event.target);
    drag = { id:event.pointerId,startScroll:leaf.scrollTop,offset:fromPull ? position-parseFloat(ribbon.style.getPropertyValue('--ribbon-position')) : 0 };
    pull.focus({preventScroll:true});
    ribbon.setPointerCapture(event.pointerId);
    if (!fromPull) move(event);
  });
  ribbon.addEventListener('pointermove',event => {
    if (drag?.id === event.pointerId) move(event);
  });
  for (const type of ['pointerup','pointercancel','lostpointercapture']) {
    ribbon.addEventListener(type,event => {
      if (drag?.id !== event.pointerId) return;
      if (type === 'pointerup' && Math.abs(leaf.scrollTop-drag.startScroll) > 8) window.journalPullSound?.(leaf.scrollTop < drag.startScroll ? 'up' : 'down');
      drag = null;
    });
  }
  ribbon.addEventListener('wheel',event => {
    if (event.ctrlKey || event.metaKey) return;
    event.preventDefault();
    event.stopPropagation();
    leaf.scrollTop += event.deltaY*(event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? leaf.clientHeight : 1);
  },{passive:false});
  pull.addEventListener('keydown',event => {
    const steps = {ArrowUp:-36,ArrowDown:36,PageUp:-leaf.clientHeight,PageDown:leaf.clientHeight,Home:-Infinity,End:Infinity};
    if (!Object.hasOwn(steps,event.key)) return;
    event.preventDefault();
    leaf.scrollTop = Math.max(0,Math.min(range(),leaf.scrollTop+steps[event.key]));
  });
}
const tabs = document.querySelector('#tabs');
const bookmarks = document.querySelector('#bookmarks');
const pocketTab = document.querySelector('#cover-pocket-tab');
const pocket = document.querySelector('#cover-pocket');
const controls = document.querySelector('#controls');
const instruction = document.querySelector('#instruction');
const leafButtons = document.querySelectorAll('[data-leaf]');
leafButtons.forEach(button => {
  button.addEventListener('click', () => showLeaf(button.dataset.leaf));
});

function showLeaf(side) {
  spread.dataset.mobileLeaf = side;
  leafButtons.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.leaf === side)));
  if (typeof updatePageNavigation === 'function') updatePageNavigation();
}
const openBook = document.querySelector('#openBook');
const collageArt = document.querySelector('#collage-art').content.firstElementChild;
const envelopeTemplate = document.querySelector('#album-envelope').content.firstElementChild;
const coverArt = openBook.querySelector('img');
const albumPhotos = Array.from(collageArt.querySelectorAll('img'), (image, index) => ({
  id: `original-${index}`, url: image.src, alt: image.alt
}));
let updateEditorPhoto = null;
const albumView = document.querySelector('#album-view');
const albumArc = albumView.querySelector('.album-arc');
const albumUse = albumView.querySelector('.album-use');
let albumIndex = 0;
let albumOrigin = null;
let albumSelection = null;

function openAlbumDatabase() {
  return new Promise(resolve => {
    try {
      const request = indexedDB.open('bear-journal-album', 5);
      request.onupgradeneeded = () => {
        const database = request.result;
        if (!database.objectStoreNames.contains('photos')) database.createObjectStore('photos', { autoIncrement: true });
        if (!database.objectStoreNames.contains('dolls')) database.createObjectStore('dolls', { keyPath: 'id' });
        if (!database.objectStoreNames.contains('garments')) database.createObjectStore('garments', { keyPath: 'id' });
        if (!database.objectStoreNames.contains('roomAssets')) database.createObjectStore('roomAssets', { keyPath: 'id' });
        if (!database.objectStoreNames.contains('studioStates')) database.createObjectStore('studioStates', { keyPath: 'id' });
      };
      request.onsuccess = () => {
        const database = request.result;
        database.onversionchange = () => database.close();
        resolve(database);
      };
      request.onerror = request.onblocked = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

function loadAlbumPhotos(database) {
  if (!database) return Promise.resolve([]);
  return new Promise(resolve => {
    const request = database.transaction('photos').objectStore('photos').getAll();
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => resolve([]);
  });
}

function saveAlbumPhotos(database, files) {
  if (!database) return Promise.resolve(false);
  return new Promise(resolve => {
    const transaction = database.transaction('photos', 'readwrite');
    const store = transaction.objectStore('photos');
    for (const file of files) store.add(file);
    transaction.oncomplete = () => resolve(true);
    transaction.onabort = transaction.onerror = () => resolve(false);
  }).catch(() => false);
}

function appendAlbumPhotos(files) {
  for (const file of files) {
    const id = JSON.stringify([file.name, file.lastModified, file.size, file.type]);
    if (albumPhotos.some(photo => photo.id === id)) continue;
    albumPhotos.push({ id, url: URL.createObjectURL(file), alt: file.name || '收藏照片' });
  }
  updateEditorPhoto?.();
  if (albumView.open) renderAlbumView();
}

let albumDatabase;
const albumReady = openAlbumDatabase().then(async database => {
  albumDatabase = database;
  appendAlbumPhotos(await loadAlbumPhotos(database));
}).catch(() => {});

function positionAlbum(index) {
  const total = albumPhotos.length;
  albumIndex = (index + total) % total;
  albumView.querySelector('.album-count').textContent = `${albumIndex + 1} / ${total}`;
  Array.from(albumArc.children).forEach((card, photoIndex) => {
    let step = (photoIndex - albumIndex + total) % total;
    if (step > total / 2 || (total === 2 && albumIndex === 1)) {
      if (step) step -= total;
    }
    const distance = Math.abs(step);
    card.classList.toggle('out-of-view', distance > 3);
    card.classList.toggle('in-front', distance === 0);
    card.tabIndex = distance <= 3 ? 0 : -1;
    card.style.setProperty('--arc-x', Math.sin(step * .39));
    card.style.setProperty('--arc-y', `${-Math.min(distance,4) * 23}px`);
    card.style.setProperty('--arc-depth', `${-Math.min(distance,4) * 118}px`);
    card.style.setProperty('--arc-turn', `${step * -16}deg`);
    card.style.setProperty('--arc-tilt', `${step * 5}deg`);
    card.style.zIndex = String(8 - distance);
  });
}

function renderAlbumView() {
  const cards = albumPhotos.map((photo, index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'album-card';
    const image = document.createElement('img');
    image.src = photo.url;
    image.alt = photo.alt;
    image.draggable = false;
    button.append(image);
    button.addEventListener('click', () => positionAlbum(index));
    return button;
  });
  albumArc.replaceChildren(...cards);
  positionAlbum(albumIndex);
}

albumView.querySelector('.album-close').addEventListener('click', () => albumView.close());
albumView.querySelector('.album-prev').addEventListener('click', () => positionAlbum(albumIndex - 1));
albumView.querySelector('.album-next').addEventListener('click', () => positionAlbum(albumIndex + 1));
albumUse.addEventListener('click', () => {
  albumSelection?.(albumPhotos[albumIndex]);
  albumView.close();
});
albumView.addEventListener('keydown', event => {
  if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
  event.preventDefault();
  positionAlbum(albumIndex + (event.key === 'ArrowRight' ? 1 : -1));
});
albumView.addEventListener('close', () => {
  albumOrigin?.classList.remove('unsealed');
  const toggle = albumOrigin?.querySelector('.envelope-toggle');
  toggle?.setAttribute('aria-expanded', 'false');
  toggle?.focus({ preventScroll: true });
  albumOrigin = null;
  albumSelection = null;
  albumUse.hidden = true;
});

function openAlbumView(onSelect = null) {
  if (albumView.open) return;
  albumSelection = onSelect;
  albumUse.hidden = !onSelect;
  renderAlbumView();
  albumView.showModal();
}

function makeAlbum() {
  const envelope = envelopeTemplate.cloneNode(true);
  const toggle = envelope.querySelector('.envelope-toggle');
  const image = envelope.querySelector('.envelope-print img');
  image.src = albumPhotos[0].url;
  toggle.addEventListener('click', () => {
    if (envelope.classList.contains('unsealed')) return;
    envelope.classList.add('unsealed');
    toggle.setAttribute('aria-expanded', 'true');
    setTimeout(() => {
      if (!envelope.isConnected) return;
      albumOrigin = envelope;
      openAlbumView();
    }, reduceMotion.matches ? 0 : 380);
  });
  return envelope;
}

function addCollectionPhotoControl() {
  const panel = document.createElement('div');
  panel.className = 'collection-photo-input';
  panel.innerHTML = '<button type="button">添加收藏照片</button><input type="file" accept="image/*" multiple hidden><p role="status"></p>';
  const button = panel.querySelector('button');
  const input = panel.querySelector('input');
  const status = panel.querySelector('p');
  button.addEventListener('click', () => input.click());
  input.addEventListener('change', async () => {
    const photos = Array.from(input.files).filter(file => file.type.startsWith('image/'));
    if (!photos.length) {
      status.textContent = '请选择图片文件。';
      return;
    }
    input.value = '';
    button.disabled = true;
    await albumReady;
    const saved = await saveAlbumPhotos(albumDatabase, photos);
    appendAlbumPhotos(photos);
    if (albumView.open) positionAlbum(albumPhotos.length - 1);
    status.textContent = saved ? `已将 ${photos.length} 张照片收进相册。` : '照片已加入本次相册。当前浏览器无法保存，刷新后会消失。';
    button.disabled = false;
  });
  return panel;
}

albumView.append(addCollectionPhotoControl());

function placeImage(source, parent, className) {
  const image = source.cloneNode();
  image.className = className;
  parent.prepend(image);
}

placeImage(coverArt, document.querySelector('.leather-shell'), 'leather-grain');
placeImage(coverArt, document.querySelector('.strap'), 'leather-grain');
const closeBook = document.querySelector('#closeBook');
const previous = document.querySelector('#previous');
const next = document.querySelector('#next');
const pageNumber = document.querySelector('#pageNumber');
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
const stage = journal.closest('.stage');
const leatherShell = journal.querySelector('.leather-shell');
const coverFace = journal.querySelector('.cover-face');

function clearHover() {
  stage.classList.remove('hovering');
  stage.style.removeProperty('--hover-x');
  stage.style.removeProperty('--hover-y');
}

stage.addEventListener('pointermove', (event) => {
  if (event.target.closest?.('.page-ribbon')) {
    clearHover();
    return;
  }
  if (event.pointerType !== 'mouse' || reduceMotion.matches || moving || zoom > 1 || journal.inert) return;
  const surface = journal.classList.contains('open') ? leatherShell : coverFace;
  const bounds = surface.getBoundingClientRect();
  const horizontal = (event.clientX - bounds.left) / bounds.width;
  const vertical = (event.clientY - bounds.top) / bounds.height;
  if (horizontal < 0 || horizontal > 1 || vertical < 0 || vertical > 1) {
    clearHover();
    return;
  }
  stage.style.setProperty('--hover-x', `${(0.5 - vertical) * 9}deg`);
  stage.style.setProperty('--hover-y', `${(horizontal - 0.5) * 11}deg`);
  stage.classList.add('hovering');
});
stage.addEventListener('pointerleave', clearHover);
window.addEventListener('blur', clearHover);
reduceMotion.addEventListener('change', clearHover);

let zoom = 1;
let zoomX = 0;
let zoomY = 0;
let pan = null;
let suppressPanClick = false;

function applyZoom() {
  stage.classList.toggle('zoomed', zoom > 1);
  stage.style.scale = zoom === 1 ? '' : String(zoom);
  stage.style.translate = zoom === 1 ? '' : `${zoomX}px ${zoomY}px`;
}

function resetJournalView() {
  clearHover();
  zoom = 1;
  zoomX = zoomY = 0;
  applyZoom();
}

stage.addEventListener('pointerdown', (event) => {
  if (!event.isPrimary || event.button !== 0) return;
  suppressPanClick = false;
  if (event.target.closest('.page-ribbon')) return;
  if (zoom <= 1 || event.pointerType !== 'mouse' || moving) return;
  const control = event.target.closest('button, input, textarea, label');
  if (control && control !== openBook) return;
  pan = { id: event.pointerId, x: event.clientX, y: event.clientY, bookX: zoomX, bookY: zoomY, active: false };
});

stage.addEventListener('pointermove', (event) => {
  if (!pan || pan.id !== event.pointerId) return;
  const dx = event.clientX - pan.x;
  const dy = event.clientY - pan.y;
  if (!pan.active) {
    if (Math.hypot(dx, dy) < 5) return;
    pan.active = true;
    suppressPanClick = true;
    stage.setPointerCapture(event.pointerId);
    stage.classList.add('panning');
    window.getSelection()?.removeAllRanges();
  }
  const limitX = (stage.offsetWidth * zoom + innerWidth) / 2 - 84;
  const limitY = (stage.offsetHeight * zoom + innerHeight) / 2 - 84;
  zoomX = Math.max(-limitX, Math.min(limitX, pan.bookX + dx));
  zoomY = Math.max(-limitY, Math.min(limitY, pan.bookY + dy));
  applyZoom();
});

function endPan(event) {
  if (!pan || pan.id !== event.pointerId) return;
  pan = null;
  stage.classList.remove('panning');
}
window.addEventListener('pointerup', endPan);
window.addEventListener('pointercancel', endPan);
stage.addEventListener('lostpointercapture', endPan);
stage.addEventListener('dragstart', (event) => event.preventDefault());
stage.addEventListener('click', (event) => {
  if (!suppressPanClick || event.detail === 0) return;
  suppressPanClick = false;
  event.preventDefault();
  event.stopPropagation();
}, true);

stage.addEventListener('wheel', (event) => {
  if (event.ctrlKey || event.metaKey || event.deltaY === 0 || moving || pan?.active || journal.inert) return;
  const surface = journal.classList.contains('open') ? leatherShell : coverFace;
  const bounds = surface.getBoundingClientRect();
  if (event.clientX < bounds.left || event.clientX > bounds.right ||
      event.clientY < bounds.top || event.clientY > bounds.bottom) return;

  const delta = event.deltaY * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? innerHeight : 1);
  const factor = Math.exp(-Math.max(-180, Math.min(180, delta)) * .0015);
  const nextZoom = Math.max(1, Math.min(1.65, zoom * factor));
  if (nextZoom === zoom) return;
  event.preventDefault();
  clearHover();
  const frame = stage.getBoundingClientRect();
  const ratio = nextZoom / zoom;
  zoomX += (event.clientX - frame.left - frame.width / 2) * (1 - ratio);
  zoomY += (event.clientY - frame.top - frame.height / 2) * (1 - ratio);
  zoom = nextZoom;
  if (zoom === 1) zoomX = zoomY = 0;
  applyZoom();
}, { passive: false });

let current = 0;
let moving = false;
let editingEntry = null;

const recordStorageKey = 'bear-journal-collection-records';
function loadCollectionRecords() {
  try {
    const records = JSON.parse(localStorage.getItem(recordStorageKey));
    return records && typeof records === 'object' && !Array.isArray(records) ? records : {};
  } catch {
    return {};
  }
}
const collectionRecords = loadCollectionRecords();
const collectionDrafts = new Map();
const recordSections = {
  收藏: { title: '收藏档案', name: '名称', notes: '收藏备注', save: '保存收藏' },
  出游: { title: '出游日记', name: '日记标题', notes: '地点、日期和旅途故事', save: '保存日记' },
  想收: { title: '心愿清单', name: '想收名称', notes: '想收备注', save: '保存心愿' },
  分享: { title: '分享记录', name: '分享标题', notes: '分享内容', save: '保存分享' }
};

function recordKey(chapter, index) {
  return chapter.tab === '收藏' ? String(index) : `${chapter.tab}-${index}`;
}

function journalRecord(chapter, index) {
  const [name, notes] = chapter.entries[index];
  const photoId = chapter.tab === '收藏' && index < 2 ? `original-${index}` : '';
  return { name, notes, photoId, ...collectionRecords[recordKey(chapter, index)] };
}

function renderRecordList(chapter) {
  for (let index = 0; index < chapter.entries.length; index++) {
    const record = journalRecord(chapter, index);
    const article = document.createElement('article');
    article.className = 'entry collection-entry';
    const title = document.createElement('button');
    title.type = 'button';
    title.className = 'collection-entry-link';
    title.textContent = record.name;
    title.addEventListener('click', () => {
      editingEntry = index;
      render();
      showLeaf('left');
      left.querySelector('h1').focus({ preventScroll: true });
    });
    const copy = document.createElement('p');
    copy.textContent = record.notes;
    article.append(title, copy);
    right.append(article);
  }
}

function renderRecordEditor(chapter, index) {
  const settings = recordSections[chapter.tab];
  const key = recordKey(chapter, index);
  const draft = collectionDrafts.get(key) || journalRecord(chapter, index);
  collectionDrafts.set(key, draft);
  left.innerHTML = `<span class="eyeline">${settings.title}</span><h1 tabindex="-1"></h1><figure class="record-photo"><img alt="" hidden><span>还没有照片</span></figure><button type="button" class="record-button">从相册库选照片</button>`;
  const heading = left.querySelector('h1');
  heading.textContent = draft.name;
  const image = left.querySelector('.record-photo img');
  const placeholder = left.querySelector('.record-photo span');
  updateEditorPhoto = () => {
    const photo = albumPhotos.find(item => item.id === draft.photoId);
    if (photo) {
      image.src = photo.url;
      image.alt = photo.alt;
    }
    image.hidden = !photo;
    placeholder.hidden = Boolean(photo);
    left.querySelector('.record-photo').classList.toggle('photo-empty', !photo);
    placeholder.textContent = '贴一张照片，留下这次的回忆';
  };
  updateEditorPhoto();
  left.querySelector('button').addEventListener('click', () => {
    const selectedIndex = albumPhotos.findIndex(photo => photo.id === draft.photoId);
    if (selectedIndex >= 0) albumIndex = selectedIndex;
    openAlbumView(photo => {
      draft.photoId = photo.id;
      updateEditorPhoto?.();
      right.querySelector('[role="status"]').textContent = '已选照片，保存后会更新这条记录。';
    });
  });

  right.innerHTML = `<h2><span class="ink-marker">编辑${chapter.tab}</span></h2><form class="record-form"><label>${settings.name}<input name="name" required maxlength="48"></label><label>${settings.notes}<textarea name="notes" rows="3" maxlength="800"></textarea></label><div class="record-actions"><button class="record-button" type="submit">${settings.save}</button><button class="record-button" type="button">返回${chapter.tab}</button></div><p role="status"></p></form>`;
  const form = right.querySelector('form');
  const name = form.elements.namedItem('name');
  const notes = form.elements.namedItem('notes');
  const status = form.querySelector('[role="status"]');
  name.value = draft.name;
  notes.value = draft.notes;
  name.addEventListener('input', () => {
    draft.name = name.value;
    heading.textContent = draft.name.trim() || settings.title;
    name.setCustomValidity('');
  });
  notes.addEventListener('input', () => { draft.notes = notes.value; });
  form.addEventListener('submit', event => {
    event.preventDefault();
    const title = name.value.trim();
    if (!title) {
      name.setCustomValidity(`请填写${settings.name}。`);
      name.reportValidity();
      return;
    }
    heading.textContent = name.value = draft.name = title;
    collectionRecords[key] = { ...draft };
    try {
      localStorage.setItem(recordStorageKey, JSON.stringify(collectionRecords));
      status.textContent = '记录已保存。';
    } catch {
      status.textContent = '记录已更新。当前浏览器无法保存，刷新后会恢复。';
    }
  });
  form.querySelector('button[type="button"]').addEventListener('click', () => turnTo(current));
}


function makeSectionButton(name, mark) {
  const index = chapters.findIndex(chapter => chapter.tab === name);
  const button = document.createElement('button');
  button.type = 'button';
  if (mark) {
    const ns = 'http://www.w3.org/2000/svg';
    const icon = document.createElementNS(ns, 'svg');
    const strokes = document.createElementNS(ns, 'path');
    icon.setAttribute('class', 'bookmark-cap');
    icon.setAttribute('viewBox', '0 0 23 23');
    icon.setAttribute('aria-hidden', 'true');
    strokes.setAttribute('d', mark);
    icon.append(strokes);
    button.append(icon);
  }
  const label = document.createElement('span');
  label.className = 'section-label';
  label.textContent = name;
  button.append(label);
  if (name === '萌工坊') button.classList.add('workshop-link');
  button.addEventListener('click', () => turnTo(index, button));
  return button;
}
const mainButtons = mainSections.map(({ name, mark }) => makeSectionButton(name, mark));
const sideButtons = sideSections.map(name => makeSectionButton(name));
const contentsButton = sideButtons[0];
bookmarks.append(...mainButtons);
tabs.append(...sideButtons);

function renderLinks(parent, names) {
  const list = document.createElement('ul');
  list.className = 'chapter-list';
  for (const name of names) {
    const item = document.createElement('li');
    item.append(makeSectionButton(name));
    list.append(item);
  }
  parent.append(list);
}

function updateIndexes() {
  const name = chapters[current].tab;
  const inWorkshop = name === '萌工坊' || workshopSections.includes(name);
  tabs.hidden = !journal.classList.contains('open');
  tabs.inert = tabs.hidden;
  mainButtons.forEach((button, index) => {
    const section = mainSections[index].name;
    if (section === name || (inWorkshop && section === '萌工坊')) button.setAttribute('aria-current', 'location');
    else button.removeAttribute('aria-current');
  });
  sideButtons.forEach((button, index) => {
    if (sideSections[index] === name) button.setAttribute('aria-current', 'page');
    else button.removeAttribute('aria-current');
  });
}

function render() {
  const chapter = chapters[current];
  spread.dataset.frontPage = String(chapter.tab === '目录');
  spread.dataset.collectionEditor = String(chapter.tab === '收藏' && editingEntry !== null);
  updateEditorPhoto = null;
  if (editingEntry !== null) {
    renderRecordEditor(chapter, editingEntry);
  } else if (chapter.tab === '我的' && window.personalJournal) {
    window.personalJournal.showMine();
  } else if (chapter.tab === '社区' && window.personalJournal) {
    window.personalJournal.showCommunity(chapter);
  } else {
    left.innerHTML = `<span class="eyeline">${chapter.label}</span><h1>${chapter.title}</h1>${chapter.description ? `<p class="lead">${chapter.description}</p>` : ''}`;
    if (['目录','收藏','我的'].includes(chapter.tab)) left.append(makeAlbum());
    if (chapter.illustration) {
      left.append(document.getElementById(chapter.illustration).content.firstElementChild.cloneNode(true));
    }
    if (chapter.tab === '小屋') {
      left.querySelector('.lead').textContent = '选一面墙，铺一块地毯，布置娃娃的小角落。';
      left.append(document.querySelector('#room-sticker').content.firstElementChild.cloneNode(true));
    }
    if (chapter.tab === '娃衣') {
      const stickers = document.querySelector('#workshop-stickers').content.firstElementChild.cloneNode(true);
      stickers.querySelector('.camera-sticker').addEventListener('click', () => openDollCapture());
      stickers.querySelector('.workbench-sticker').addEventListener('click', enterWorkbench);
      const sketch = stickers.querySelector('.workshop-sketch');
      sketch.tabIndex = 0;
      sketch.setAttribute('role', 'button');
      sketch.setAttribute('aria-label', '查看娃衣草稿，进入工作台');
      sketch.addEventListener('click', enterWorkbench);
      sketch.addEventListener('keydown', event => {
        if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); enterWorkbench(); }
      });
      left.append(stickers);
      window.journalWardrobe?.garments().then(records => {
        if (!stickers.isConnected || !records.length) return;
        const record = records[0];
        const preview = stickers.querySelector('.recent-garment');
        if (!window.dollStudio?.preview) return;
        stickers.querySelector('.sketch-outline').setAttribute('hidden', '');
        stickers.querySelector('figcaption').textContent = '最近做好的娃衣';
        stickers.querySelector('.sketch-caption').textContent = record.name;
        preview.hidden = false;
        window.dollStudio.preview(preview, { id: record.dollId }, record);
      }).catch(() => {});
    }
    right.innerHTML = `<h2><span class="ink-marker">${chapter.heading}</span></h2>`;
    if (chapter.note) right.insertAdjacentHTML('beforeend', `<p class="chapter-note">${chapter.note}</p>`);
    if (recordSections[chapter.tab]) {
      renderRecordList(chapter);
    } else if (chapter.entries) {
      for (const [title, copy] of chapter.entries) {
        right.insertAdjacentHTML('beforeend', `<article class="entry"><h3>${title}</h3><p>${copy}</p></article>`);
      }
    }
    if (chapter.tab === '目录') renderLinks(right, mainSections.map(section => section.name));
    else if (chapter.tab === '萌工坊') renderLinks(right, workshopSections);
    else if (chapter.links) renderLinks(right, chapter.links);
  }
  updateIndexes();
  updatePageNavigation();
  spread.dispatchEvent(new Event('journal-page-rendered'));
}

function setPocket(open) {
  const hadFocus = pocket.contains(document.activeElement);
  pocket.hidden = !open;
  pocketTab.setAttribute('aria-expanded',String(open));
  if (open) pocket.querySelector('[data-pocket-leaf="left"]').focus({preventScroll:true});
  else if (hadFocus) pocketTab.focus({preventScroll:true});
}

pocketTab.addEventListener('click', () => { if (!moving) setPocket(pocket.hidden); });
pocket.querySelector('[data-close-pocket]').addEventListener('click', () => {
  setPocket(false);
  pocketTab.focus({preventScroll:true});
});
pocket.querySelectorAll('[data-pocket-leaf]').forEach(button => {
  button.addEventListener('click', () => window.personalJournal.openPocketItem(button.dataset.pocketLeaf));
});

function turnTo(index, indexTab = null, destinationSide = null) {
  if (moving || index < 0 || index >= chapters.length) return;
  setPocket(false);
  if (index === current && editingEntry === null) {
    if (index === 0) showLeaf('right');
    return;
  }
  const duration = reduceMotion.matches ? 0 : 480;
  const lead = indexTab && duration ? 105 : 0;
  moving = true;
  window.journalAtmosphere?.pageSound();
  if (lead) indexTab.classList.add('pulling');
  journal.classList.toggle('back', index < current);
  setTimeout(() => journal.classList.add('turn'), lead);
  setTimeout(() => {
    editingEntry = null;
    current = index;
    left.scrollTop = right.scrollTop = 0;
    render();
    showLeaf(destinationSide || (index === 0 || chapters[index].tab === '社区' || recordSections[chapters[index].tab] ? 'right' : 'left'));
    requestAnimationFrame(() => { left.scrollTop = right.scrollTop = 0; });
    if (document.activeElement === document.body) {
      (bookmarks.querySelector('[aria-current]') || contentsButton).focus({ preventScroll: true });
    }
  }, lead + duration / 2);
  setTimeout(() => {
    journal.classList.remove('turn', 'back');
    indexTab?.classList.remove('pulling');
    moving = false;
    left.scrollTop = right.scrollTop = 0;
  }, lead + duration);
}

async function closeJournalNaturally() {
  moving = true;
  resetJournalView();
  window.journalAtmosphere?.pageSound();
  const box = journal.getBoundingClientRect();
  const narrow = matchMedia('(max-width:650px)').matches;
  const cover = document.createElement('div');
  cover.className = 'closing-cover';
  cover.innerHTML = journal.querySelector('.cover').innerHTML;
  cover.querySelectorAll('[id]').forEach(element => element.removeAttribute('id'));
  cover.setAttribute('aria-hidden','true');
  Object.assign(cover.style,{
    left:(box.left+(narrow?0:box.width/2))+'px',top:box.top+'px',
    width:(box.width/(narrow?1:2))+'px',height:box.height+'px'
  });
  document.body.append(cover);
  journal.classList.add('closing');
  try {
    await cover.animate([
      {transform:'perspective(1400px) rotateY(-88deg)',opacity:.18},
      {transform:'perspective(1400px) rotateY(-38deg)',opacity:1,offset:.5},
      {transform:'perspective(1400px) rotateY(0deg)',opacity:1}
    ],{duration:420,easing:'cubic-bezier(.28,.12,.35,1)',fill:'forwards'}).finished;
    // Measure the settled cover, including its user-controlled rotation and scale.
    // Keep the overlay at its original size and animate only its transform.
    const desk = journal.closest('.desk');
    desk.classList.add('closing-layout');
    journal.style.visibility='hidden';
    moving=false;
    setOpen(false,true);
    const actual=journal.querySelector('.cover');
    const anchors=[[0,0],[100,0],[0,100]].map(([x,y])=>{
      const node=document.createElement('i');
      Object.assign(node.style,{position:'absolute',left:x+'%',top:y+'%',width:'0',height:'0',pointerEvents:'none'});
      actual.append(node);return node;
    });
    const [origin,horizontal,vertical]=anchors.map(node=>node.getBoundingClientRect());
    anchors.forEach(node=>node.remove());
    const width=parseFloat(cover.style.width),height=parseFloat(cover.style.height);
    const matrix=[(horizontal.left-origin.left)/width,(horizontal.top-origin.top)/width,
      (vertical.left-origin.left)/height,(vertical.top-origin.top)/height,
      origin.left-parseFloat(cover.style.left),origin.top-parseFloat(cover.style.top)];
    cover.style.transformOrigin='0 0';
    const settle=cover.animate([
      {transform:'matrix(1,0,0,1,0,0)'},
      {transform:'matrix('+matrix.join(',')+')'}
    ],{duration:360,easing:'cubic-bezier(.2,.6,.3,1)',fill:'forwards'});
    // Cancel the completed hinge animation so it cannot override the settling transform.
    for(const animation of cover.getAnimations())if(animation!==settle)animation.cancel();
    await settle.finished;
    desk.classList.remove('closing-layout');
  } finally {
    cover.remove();
    journal.classList.remove('closing');
    journal.style.removeProperty('visibility');
    journal.style.removeProperty('transition');
    moving=false;
  }
}
function setOpen(open, closingCommit = false) {
  if (moving) return;
  if (!open && journal.classList.contains('open') && !closingCommit && !reduceMotion.matches) {
    void closeJournalNaturally();
    return;
  }
  moving = true;
  resetJournalView();
  if (!closingCommit) window.journalAtmosphere?.pageSound();
  window.journalAtmosphere?.bookOpened(open);
  journal.classList.toggle('open', open);
  spread.inert = !open;
  bookmarks.inert = !open;
  bookmarks.hidden = !open;
  setPocket(false);
  pocketTab.hidden = !open;
  updateIndexes();
  controls.hidden = !open;
  instruction.hidden = open;
  if (open) {
    (bookmarks.querySelector('[aria-current]') || contentsButton).focus({ preventScroll: true });
    openBook.inert = true;
  } else {
    openBook.inert = false;
    window.scrollTo(0, 0);
    openBook.focus({ preventScroll: true });
  }
  if (!closingCommit) setTimeout(() => {
    moving = false;
  }, reduceMotion.matches ? 0 : 800);
}

openBook.addEventListener('click', () => setOpen(true));
closeBook.addEventListener('click', () => setOpen(false));
document.querySelector('#backToContents').addEventListener('click', () => {
  if (current === 0) showLeaf('right');
  else turnTo(0);
});
function updatePageNavigation() {
  const narrow = matchMedia('(max-width:650px)').matches;
  const rightVisible = spread.dataset.mobileLeaf === 'right';
  const number = narrow ? current * 2 + (rightVisible ? 2 : 1) : current + 1;
  const total = narrow ? chapters.length * 2 : chapters.length;
  pageNumber.textContent = editingEntry === null ? `${number} / ${total}` : `${chapters[current].tab}编辑`;
  previous.disabled = current === 0 && (!narrow || !rightVisible);
  next.disabled = current === chapters.length - 1 && (!narrow || rightVisible);
}
function advancePage(direction) {
  if (moving) return;
  if (!matchMedia('(max-width:650px)').matches) return turnTo(current + direction);
  const side = spread.dataset.mobileLeaf === 'right' ? 1 : 0;
  const destination = current * 2 + side + direction;
  if (destination < 0 || destination >= chapters.length * 2) return;
  const nextChapter = Math.floor(destination / 2);
  const nextSide = destination % 2 ? 'right' : 'left';
  if (nextChapter === current) showLeaf(nextSide);
  else turnTo(nextChapter, null, nextSide);
}
previous.addEventListener('click', () => advancePage(-1));
next.addEventListener('click', () => advancePage(1));
matchMedia('(max-width:650px)').addEventListener('change', updatePageNavigation);
document.addEventListener('keydown', (event) => {
  if (event.target.closest?.('dialog[open]') || albumView.open || dollCapture.open || profileDialog.open || document.querySelector('#doll-rooms').open || !workbench.hidden ||
      !journal.classList.contains('open') || journal.inert || event.altKey || event.ctrlKey || event.metaKey) return;
  if (event.target.closest('input, textarea, [contenteditable="true"]')) return;
  if (event.key === 'Escape') {
    if (!pocket.hidden) setPocket(false);
    else setOpen(false);
  }
  if (event.key === 'ArrowLeft') turnTo(current - 1);
  if (event.key === 'ArrowRight') turnTo(current + 1);
});

const workbench = document.querySelector('#doll-workbench');
const workbenchPrints = document.querySelector('#workbench-prints');
const dollCapture = document.querySelector('#doll-capture');
const captureVideo = document.querySelector('#doll-video');
const capturePreview = document.querySelector('#capture-preview');
const captureHint = document.querySelector('#capture-hint');
const captureStatus = document.querySelector('#capture-status');
const captureInput = document.querySelector('#camera-file');
const cameraStart = document.querySelector('#camera-start');
const cameraSnap = document.querySelector('#camera-snap');
const angles = ['正面', '背面', '侧面'];
const archiveDialog = document.querySelector('#doll-archive');
const archiveItems = document.querySelector('#archive-items');
const profileDialog = document.querySelector('#doll-profile');
const profileName = document.querySelector('#profile-name');
const profilePhotos = document.querySelector('#profile-photos');
const profileStatus = document.querySelector('#profile-status');
const workbenchStatus = document.querySelector('#workbench-status');
const importedBear = {
  id: 'imported-bear-three-views',
  name: '小熊',
  photos: Array.from(document.querySelector('#imported-bear-photos').content.querySelectorAll('img'),
    image => ({ url: image.getAttribute('src') }))
};
const dollProfiles = [importedBear];
let dollPhotos = angles.map(() => null);
let viewedProfile = null;
let captureAngle = 0;
let cameraStream = null;
let cameraPending = false;
let captureSession = 0;

const profilesReady = albumReady.then(() => {
  if (!albumDatabase) return;
  return new Promise(resolve => {
    const request = albumDatabase.transaction('dolls').objectStore('dolls').getAll();
    request.onsuccess = () => {
      for (const profile of request.result) {
        const index = dollProfiles.findIndex(item => item.id === profile.id);
        if (profile.deleted) {
          if (index >= 0) dollProfiles.splice(index,1);
          continue;
        }
        const photos = profile.photos.map(source => typeof source === 'string'
          ? { url: source }
          : { blob: source, url: URL.createObjectURL(source) });
        if (index < 0) dollProfiles.push({ ...profile, photos });
        else Object.assign(dollProfiles[index], { ...profile, photos });
      }
      if (!workbench.hidden) renderWorkbench();
      resolve();
    };
    request.onerror = () => resolve();
  });
}).catch(() => {});

async function persistDoll(profile) {
  await profilesReady;
  if (!albumDatabase) return false;
  return new Promise(resolve => {
    const transaction = albumDatabase.transaction('dolls', 'readwrite');
    transaction.objectStore('dolls').put({
      id: profile.id, name: profile.name, photos: profile.photos.map(photo => photo.blob || photo.url)
    });
    transaction.oncomplete = () => resolve(true);
    transaction.onabort = transaction.onerror = () => resolve(false);
  }).catch(() => false);
}

const angleButtons = angles.map((angle, index) => {
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = angle;
  button.addEventListener('click', () => {
    captureAngle = index;
    captureStatus.textContent = '';
    updateDollCapture();
  });
  return button;
});
document.querySelector('#capture-angles').append(...angleButtons);

function updateDollCapture() {
  angleButtons.forEach((button, index) => {
    button.setAttribute('aria-pressed', String(index === captureAngle));
    button.textContent = dollPhotos[index] ? `${angles[index]} ✓` : angles[index];
  });
  const photo = dollPhotos[captureAngle];
  captureVideo.hidden = !cameraStream;
  capturePreview.hidden = Boolean(cameraStream) || !photo;
  if (photo) {
    capturePreview.src = photo.url;
    capturePreview.alt = `娃娃${angles[captureAngle]}`;
  } else {
    capturePreview.removeAttribute('src');
  }
  captureHint.hidden = Boolean(cameraStream) || Boolean(photo);
  captureHint.textContent = `拍摄${angles[captureAngle]}，把娃娃完整放进画面。`;
  cameraStart.hidden = Boolean(cameraStream);
  cameraStart.disabled = cameraPending;
  cameraSnap.hidden = !cameraStream;
  cameraSnap.disabled = !captureVideo.videoWidth;
}

let onRoomDollSaved = null;
function openDollCapture(onSaved = null) {
  onRoomDollSaved = onSaved;
  captureSession++;
  captureAngle = Math.max(0, dollPhotos.findIndex(photo => !photo));
  captureStatus.textContent = '';
  updateDollCapture();
  dollCapture.showModal();
}

function stopDollCamera() {
  captureSession++;
  cameraPending = false;
  cameraStream?.getTracks().forEach(track => track.stop());
  cameraStream = null;
  captureVideo.srcObject = null;
}

cameraStart.addEventListener('click', async () => {
  if (!navigator.mediaDevices?.getUserMedia) {
    captureStatus.textContent = '当前浏览器无法启用摄像头，可以选择已有照片。';
    return;
  }
  const session = captureSession;
  cameraPending = true;
  captureStatus.textContent = '';
  updateDollCapture();
  try {
    const stream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 } }, audio: false
    });
    if (!dollCapture.open || session !== captureSession) {
      stream.getTracks().forEach(track => track.stop());
      return;
    }
    cameraStream = stream;
    captureVideo.srcObject = stream;
    await captureVideo.play();
  } catch {
    if (session !== captureSession) return;
    cameraStream?.getTracks().forEach(track => track.stop());
    cameraStream = null;
    captureVideo.srcObject = null;
    captureStatus.textContent = '未能打开摄像头，请检查权限，或选择已有照片。';
  } finally {
    if (session === captureSession) {
      cameraPending = false;
      updateDollCapture();
    }
  }
});
captureVideo.addEventListener('loadeddata', updateDollCapture);

function saveDollPhoto(blob, url, index, session) {
  if (session !== captureSession || !dollCapture.open) {
    URL.revokeObjectURL(url);
    return;
  }
  const previousPhoto = dollPhotos[index];
  if (previousPhoto) URL.revokeObjectURL(previousPhoto.url);
  dollPhotos[index] = { blob, url };
  const nextAngle = dollPhotos.findIndex(photo => !photo);
  if (nextAngle === -1) {
    const profile = {
      id: crypto.randomUUID?.() || `doll-${Date.now()}-${Math.random()}`,
      name: `娃娃 ${dollProfiles.length + 1}`,
      photos: [...dollPhotos]
    };
    dollProfiles.push(profile);
    const onSaved = onRoomDollSaved;
    if (!onSaved) delete workbench.dataset.activeDoll;
    dollPhotos = angles.map(() => null);
    stopDollCamera();
    workbenchStatus.textContent = `已为「${profile.name}」收齐三视图。`;
    void persistDoll(profile).then(saved => {
      if (!saved) workbenchStatus.textContent = '三视图已收进本次档案。当前浏览器无法保存，刷新后会消失。';
    });
    if (onSaved) {
      dollCapture.close();
      onSaved(profile);
    } else enterWorkbench();
    return;
  }
  captureAngle = nextAngle;
  captureStatus.textContent = `已收下${angles[index]}，接着拍${angles[nextAngle]}。`;
  updateDollCapture();
}

cameraSnap.addEventListener('click', () => {
  if (!cameraStream || !captureVideo.videoWidth || !captureVideo.videoHeight) return;
  const canvas = document.createElement('canvas');
  const scale = Math.min(1, 1440 / Math.max(captureVideo.videoWidth, captureVideo.videoHeight));
  canvas.width = Math.round(captureVideo.videoWidth * scale);
  canvas.height = Math.round(captureVideo.videoHeight * scale);
  const context = canvas.getContext('2d');
  if (!context) return;
  context.drawImage(captureVideo, 0, 0, canvas.width, canvas.height);
  const session = captureSession;
  const angle = captureAngle;
  canvas.toBlob(blob => {
    if (blob) saveDollPhoto(blob, URL.createObjectURL(blob), angle, session);
    else if (dollCapture.open && session === captureSession) captureStatus.textContent = '没能保存这张照片，请再试一次。';
  }, 'image/jpeg', .9);
});

document.querySelector('#camera-file-button').addEventListener('click', () => captureInput.click());
captureInput.addEventListener('change', async () => {
  const file = captureInput.files[0];
  captureInput.value = '';
  if (!file) return;
  const session = captureSession;
  const angle = captureAngle;
  const url = URL.createObjectURL(file);
  const image = new Image();
  image.src = url;
  try {
    await image.decode();
    saveDollPhoto(file, url, angle, session);
  } catch {
    URL.revokeObjectURL(url);
    if (dollCapture.open && session === captureSession) captureStatus.textContent = '图片无法读取，请选择 JPG、PNG 或 WebP。';
  }
});

function renderArchive() {
  const cards = dollProfiles.map(profile => {
    const record = document.createElement('article');
    const card = document.createElement('button');
    card.type = 'button';
    card.className = 'archive-card';
    const image = document.createElement('img');
    image.alt = '';
    image.src = profile.photos[0].url;
    const caption = document.createElement('button');
    caption.type = 'button';
    caption.className = 'archive-name';
    caption.textContent = profile.name;
    caption.title = '双击编辑名字';
    function open(edit = false) {
      archiveDialog.close();
      openDollProfile(profile);
      if (edit) editProfileName();
    }
    card.setAttribute('aria-label',`打开${profile.name}的档案`);
    card.append(image);
    card.addEventListener('click', () => open());
    caption.addEventListener('dblclick', () => open(true));
    caption.addEventListener('click', event => { if (!event.detail) open(true); });
    record.append(card,caption);
    return record;
  });
  archiveItems.replaceChildren(...cards);
  if (!cards.length) {
    const empty = document.createElement('p');
    empty.textContent = '还没有档案。拍齐三视图后，娃娃就会收在这里。';
    archiveItems.append(empty);
  }
}

function openDollArchive() {
  renderArchive();
  archiveDialog.showModal();
}

function renderWorkbench() {
  let pouch = workbenchPrints.querySelector('.doll-file-add');
  if (!pouch) {
    pouch = document.createElement('button');
    pouch.type = 'button';
    pouch.className = 'doll-file-add';
    pouch.innerHTML = '<span class="doll-pouch-seal" aria-hidden="true"></span><span class="doll-pouch-label" aria-hidden="true">娃娃档案袋</span>';
    pouch.addEventListener('click', openDollArchive);
    workbenchPrints.replaceChildren(pouch);
  }
  pouch.setAttribute('aria-label', `打开娃娃档案袋，共 ${dollProfiles.length} 份`);
  if (archiveDialog.open) renderArchive();
  workbench.dispatchEvent(new Event('dolls-updated'));
}

function openDollProfile(profile) {
  viewedProfile = profile;
  profileName.value = profile.name;
  document.querySelector('#profile-title').textContent = profile.name;
  profileStatus.textContent = '';
  profilePhotos.replaceChildren(...angles.map((angle, index) => {
    const card = document.createElement('figure');
    const image = document.createElement('img');
    image.src = profile.photos[index].url;
    image.alt = '';
    const label = document.createElement('figcaption');
    label.textContent = angle;
    card.append(image, label);
    return card;
  }));
  profileDialog.returnValue = '';
  profileDialog.showModal();
}

function editProfileName() {
  profileName.focus();
  profileName.select();
}
document.querySelector('#profile-title').addEventListener('dblclick',editProfileName);
document.querySelector('#profile-close').addEventListener('click', () => profileDialog.close());
document.querySelector('#archive-close').addEventListener('click', () => archiveDialog.close());
profileDialog.addEventListener('close', () => {
  if (profileDialog.returnValue === 'use') return;
  if (!workbench.hidden && !archiveDialog.open) openDollArchive();
});
document.querySelector('#profile-use').addEventListener('click', () => {
  if (!viewedProfile) return;
  workbench.dataset.activeDoll = viewedProfile.id;
  profileDialog.close('use');
  workbench.dispatchEvent(new Event('dolls-updated'));
  document.querySelector('#doll-studio').scrollIntoView({ block: 'nearest' });
  document.querySelector('#doll-studio-title').focus({ preventScroll: true });
});
document.querySelector('#profile-name-form').addEventListener('submit', async event => {
  event.preventDefault();
  const name = profileName.value.trim();
  if (!name) {
    profileStatus.textContent = '请填写娃娃的名字。';
    return;
  }
  const profile = viewedProfile;
  if (!profile) return;
  const saveButton = event.currentTarget.querySelector('[type="submit"]');
  const remove = document.querySelector('#profile-delete');
  saveButton.disabled = remove.disabled = true;
  profile.name = name;
  renderWorkbench();
  const saved = await persistDoll(profile);
  saveButton.disabled = remove.disabled = false;
  if (profileDialog.open && viewedProfile === profile) {
    document.querySelector('#profile-title').textContent = profile.name;
    profileStatus.textContent = saved ? '名字已保存。' : '名字已更新，刷新后会恢复。';
  }
});
document.querySelector('#profile-delete').addEventListener('click',async event => {
  const profile = viewedProfile;
  if (!profile || !confirm(`删除「${profile.name}」的档案和试穿历史？已收纳的娃衣会保留。`)) return;
  const remove = event.currentTarget;
  remove.disabled = true;
  await profilesReady;
  const saved = albumDatabase ? await new Promise(resolve => {
    const tx = albumDatabase.transaction(['dolls','studioStates'],'readwrite');
    const dolls = tx.objectStore('dolls');
    if (profile.id === importedBear.id) dolls.put({id:profile.id,deleted:true});
    else dolls.delete(profile.id);
    const cursor = tx.objectStore('studioStates').openCursor();
    cursor.onsuccess = () => {
      const entry = cursor.result;
      if (!entry) return;
      if (entry.value.dollId === profile.id) entry.delete();
      entry.continue();
    };
    tx.oncomplete = () => resolve(true);
    tx.onabort = tx.onerror = () => resolve(false);
  }).catch(() => false) : true;
  remove.disabled = false;
  if (!saved) {
    profileStatus.textContent = '无法删除档案，请重试。';
    return;
  }
  const index = dollProfiles.indexOf(profile);
  if (index >= 0) dollProfiles.splice(index,1);
  if (workbench.dataset.activeDoll === profile.id) delete workbench.dataset.activeDoll;
  workbench.dispatchEvent(new CustomEvent('doll-deleted',{detail:profile.id}));
  viewedProfile = null;
  if (profileDialog.open) profileDialog.close();
  renderWorkbench();
});
function showWorkbenchRoute() {
  const active = location.hash === '#workbench';
  workbench.hidden = !active;
  workbench.closest('.desk').classList.toggle('workbench-mode', active);
  if (active) {
    window.journalAtmosphere?.leaveAngle();
    renderWorkbench();
    window.scrollTo(0, 0);
    if (dollCapture.open) dollCapture.close();
    document.querySelector('#workbench-title').focus({ preventScroll: true });
  } else {
    if (archiveDialog.open) archiveDialog.close();
    if (profileDialog.open) profileDialog.close();
  }
}

function enterWorkbench() {
  if (location.hash !== '#workbench') location.hash = 'workbench';
  showWorkbenchRoute();
}

document.querySelector('#capture-close').addEventListener('click', () => dollCapture.close());
dollCapture.addEventListener('close', () => {
  onRoomDollSaved = null;
  stopDollCamera();
});
window.addEventListener('pagehide', stopDollCamera);
window.addEventListener('hashchange', () => {
  if ((location.hash === '#workbench') === !workbench.hidden) return;
  showWorkbenchRoute();
});
function returnToDollClothes(openCamera = false) {
  history.replaceState(history.state, '', location.href.split('#')[0]);
  showWorkbenchRoute();
  if (chapters[current].tab !== '娃衣') {
    current = chapters.findIndex(chapter => chapter.tab === '娃衣');
    editingEntry = null;
    render();
  }
  showLeaf('left');
  if (!journal.classList.contains('open')) setOpen(true);
  if (openCamera) {
    dollPhotos.forEach(photo => { if (photo) URL.revokeObjectURL(photo.url); });
    dollPhotos = angles.map(() => null);
    openDollCapture();
    return;
  }
  left.querySelector('.camera-sticker')?.focus({ preventScroll: true });
}
document.querySelector('#workbench-back').addEventListener('click', () => returnToDollClothes());
render();
showWorkbenchRoute();



