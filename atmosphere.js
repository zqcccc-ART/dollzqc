(() => {
  const desk = journal.closest('.desk');
  const record = document.querySelector('#record-player');
  const volumeButton = document.querySelector('#record-volume');
  const handle = document.querySelector('#view-pull');
  const scene = document.querySelector('#angle-scene');
  const object = scene.querySelector('.angle-object');
  const label = scene.querySelector('.angle-label');
  const book = scene.querySelector('.angle-book');
  const music = document.querySelector('#journal-music');
  const flip = document.querySelector('#journal-flip');
  const levels = [30, 15, 45];
  function setVolume(level) {
    music.volume = level / 100;
    volumeButton.textContent = `音量 ${level}%`;
    volumeButton.setAttribute('aria-label', `背景音乐音量 ${level}%，点击切换`);
  }
  let volume = 30;
  try {
    const saved = Number(localStorage.getItem('bear-journal-music-volume'));
    if (levels.includes(saved)) volume = saved;
  } catch {}
  setVolume(volume);
  flip.volume = .8;
  volumeButton.addEventListener('click', () => {
    volume = levels[(levels.indexOf(volume) + 1) % levels.length];
    setVolume(volume);
    try { localStorage.setItem('bear-journal-music-volume', String(volume)); } catch {}
  });

  function pageSound() {
    flip.currentTime = 0;
    flip.play().catch(() => {});
  }

  function updateRecord(playing) {
    record.setAttribute('aria-pressed', String(playing));
    record.title = playing ? '暂停背景音乐' : '播放背景音乐';
  }

  music.addEventListener('playing', () => updateRecord(true));
  music.addEventListener('pause', () => updateRecord(false));
  record.addEventListener('click', () => {
    if (music.paused) {
      music.play().catch(() => {
        updateRecord(false);
        record.title = '背景音乐播放失败，点击重试';
      });
    } else music.pause();
  });

  for (const stack of scene.querySelectorAll('.angle-sheets')) {
    stack.append(...Array.from({ length: 5 }, (_, index) => {
      const sheet = document.createElement('i');
      sheet.style.setProperty('--sheet', index);
      return sheet;
    }));
  }

  function resetBookMotion() {
    book.classList.remove('following');
    book.style.removeProperty('--book-x');
    book.style.removeProperty('--book-y');
    book.style.removeProperty('--book-tilt');
  }
  book.addEventListener('pointermove', event => {
    if (event.pointerType !== 'mouse' || reduceMotion.matches) return;
    const bounds = book.getBoundingClientRect();
    const x = (event.clientX - bounds.left) / bounds.width - .5;
    const y = (event.clientY - bounds.top) / bounds.height - .5;
    book.style.setProperty('--book-x', `${x * 14}px`);
    book.style.setProperty('--book-y', `${y * 9}px`);
    book.style.setProperty('--book-tilt', `${x * 2.2}deg`);
    book.classList.add('following');
  });
  book.addEventListener('pointerleave', resetBookMotion);
  window.addEventListener('blur', resetBookMotion);

  const samples = [
    { name: '棉布小背心', type: 'vest', color: '#ba846e', material: 'cotton' },
    { name: '亚麻小裙', type: 'skirt', color: '#849883', material: 'linen' }
  ];
  const houses = [
    { name: '卧室 2', room: '2' },
    { name: '卧室 1', room: '1' }
  ];
  let items = [...samples, ...houses];
  let index = 0;
  let visit = 0;
  let wheelDistance = 0;
  let lastWheel = 0;
  let lastStep = -Infinity;
  let canvas;
  let yaw = 0;
  let elevation = 0;
  let rotation = null;
  let frame = 0;

  function renderExhibit() {
    const item = items[index];
    if (item.room) window.dollStudio.placeRoomModel(canvas, { bedroom: item.room }, yaw, elevation);
    else {
      const doll = dollProfiles.find(profile => profile.id === item.dollId) || dollProfiles[0] || {id:'outfit-preview'};
      window.dollStudio.preview(canvas, doll, item, yaw * Math.PI / 180, elevation, true);
    }
  }

  function queueRender() {
    if (frame) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      if (!scene.hidden && canvas) renderExhibit();
    });
  }

  function stopRotation() {
    if (!rotation) return;
    const { id } = rotation;
    rotation = null;
    object.classList.remove('rotating');
    if (object.hasPointerCapture(id)) object.releasePointerCapture(id);
  }

  function drawExhibit(animate = true) {
    const item = items[index];
    stopRotation();
    yaw = item.room ? 32 : -27.5;
    elevation = item.room ? .37 : .12;
    canvas = document.createElement('canvas');
    canvas.setAttribute('aria-hidden', 'true');
    if (animate) canvas.className = 'angle-item-enter';
    object.replaceChildren(canvas);
    label.textContent = `${item.name} · ${index + 1} / ${items.length}`;
    queueRender();
  }

  object.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0) return;
    rotation = { id: event.pointerId, x: event.clientX, y: event.clientY, yaw, elevation };
    object.setPointerCapture(event.pointerId);
    object.classList.add('rotating');
  });
  object.addEventListener('pointermove', event => {
    if (rotation?.id !== event.pointerId) return;
    yaw = rotation.yaw + (event.clientX - rotation.x) * .65;
    elevation = Math.max(-.37, Math.min(.95, rotation.elevation + (event.clientY - rotation.y) * .009));
    queueRender();
  });
  for (const type of ['pointerup','pointercancel','lostpointercapture']) {
    object.addEventListener(type, event => {
      if (rotation?.id === event.pointerId) stopRotation();
    });
  }

  function stepExhibit(direction) {
    index = (index + direction + items.length) % items.length;
    drawExhibit();
  }

  async function loadExhibits(currentVisit) {
    const saved = await window.journalWardrobe.garments();
    if (scene.hidden || currentVisit !== visit || !saved.length) return;
    const showSaved = index === 0 && !rotation && yaw === -27.5;
    if (showSaved) index = items.length;
    items = [...items, ...saved];
    if (showSaved) drawExhibit(false);
    else label.textContent = `${items[index].name} · ${index + 1} / ${items.length}`;
  }

  new ResizeObserver(() => {
    if (!scene.hidden) queueRender();
  }).observe(object);

  function setAngle(active) {
    if (active === !scene.hidden) return;
    resetJournalView();
    resetBookMotion();
    stopRotation();
    visit++;
    scene.hidden = !active;
    journal.inert = active;
    controls.inert = active;
    desk.classList.toggle('edge-view', active);
    handle.setAttribute('aria-expanded', String(active));
    handle.textContent = active ? '↓ 下拉回到手账内页' : '↑ 上拉查看立体手账';
    if (active) {
      items = [...samples, ...houses];
      index = 0;
      wheelDistance = 0;
      lastWheel = 0;
      lastStep = -Infinity;
      drawExhibit();
      loadExhibits(visit);
      window.scrollTo(0, 0);
    }
  }

  let pull = null;
  handle.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0) return;
    pull = { id: event.pointerId, start: event.clientY };
    handle.setPointerCapture(event.pointerId);
  });
  handle.addEventListener('pointermove', event => {
    if (pull?.id !== event.pointerId) return;
    const distance = event.clientY - pull.start;
    handle.style.setProperty('--pull-distance', `${Math.max(-48, Math.min(48, distance * .56))}px`);
  });
  let ignoreClick = false;
  function finishPull(event) {
    if (pull?.id !== event.pointerId) return;
    const distance = event.clientY - pull.start;
    pull = null;
    handle.style.removeProperty('--pull-distance');
    if (event.type !== 'pointerup' || Math.abs(distance) < 8) return;
    ignoreClick = true;
    setTimeout(() => { ignoreClick = false; }, 0);
    if (scene.hidden ? distance <= -34 : distance >= 34) {
      window.journalPullSound?.(scene.hidden ? 'up' : 'down');
      setAngle(scene.hidden);
    }
  }
  handle.addEventListener('pointerup', finishPull);
  handle.addEventListener('pointercancel', finishPull);
  handle.addEventListener('lostpointercapture', finishPull);
  handle.addEventListener('click', () => {
    if (ignoreClick) return;
    window.journalPullSound?.(scene.hidden ? 'up' : 'down');
    setAngle(scene.hidden);
  });
  scene.addEventListener('click', event => {
    const button = event.target.closest('[data-angle-step]');
    if (button) stepExhibit(Number(button.dataset.angleStep));
  });
  desk.addEventListener('wheel', event => {
    if (scene.hidden || event.ctrlKey || event.metaKey) return;
    const delta = event.deltaY || event.deltaX;
    if (!delta) return;
    event.preventDefault();
    const now = performance.now();
    if (now - lastWheel > 180 || Math.sign(delta) !== Math.sign(wheelDistance)) wheelDistance = 0;
    lastWheel = now;
    if (now - lastStep < 280) return;
    wheelDistance += delta * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? innerHeight : 1);
    if (Math.abs(wheelDistance) < 32) return;
    stepExhibit(Math.sign(wheelDistance));
    wheelDistance = 0;
    lastStep = now;
  }, { passive: false });
  document.addEventListener('keydown', event => {
    if (scene.hidden || document.querySelector('dialog[open]')) return;
    if (event.key === 'Escape') {
      setAngle(false);
      handle.focus({ preventScroll: true });
    }
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      stepExhibit(event.key === 'ArrowLeft' ? -1 : 1);
    }
  });
  window.journalAtmosphere = {
    pageSound,
    leaveAngle() { setAngle(false); },
    bookOpened(open) {
      if (!open) setAngle(false);
      handle.hidden = !open;
    }
  };
})();

(() => {
  const intro = document.getElementById('yarn-intro');
  const title = document.getElementById('yarn-intro-title');
  const canvas = document.getElementById('yarn-intro-thread');
  const skip = document.getElementById('yarn-intro-skip');
  const desk = document.querySelector('.desk');
  const anchor = document.querySelector('.cover-yarn-anchor');
  const cover = document.querySelector('.cover-photo');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const seenKey = 'doll-journal-yarn-intro-v2';
  let seen = false;
  try { seen = sessionStorage.getItem(seenKey) === 'done'; } catch {}
  if (seen || motion.matches || location.hash || !anchor) return;
  let running = false;
  let frame = 0;
  let start = 0;
  let previousFocus;
  let deadline = 0;
  const ease = value => {
    const t = Math.max(0,Math.min(1,value));
    return t*t*(3-2*t);
  };
  const mix = (a,b,t) => a+(b-a)*t;
  function markSeen() {
    try { sessionStorage.setItem(seenKey,'done'); } catch {}
  }
  function finish(restoreFocus = false) {
    if (!running) return;
    running = false;
    cancelAnimationFrame(frame);
    clearTimeout(deadline);
    intro.hidden = true;
    desk.inert = false;
    document.body.classList.remove('intro-running');
    markSeen();
    if (restoreFocus) {
      const target = previousFocus && previousFocus !== document.body ? previousFocus : document.getElementById('openBook');
      target?.focus({preventScroll:true});
    }
  }
  skip.addEventListener('click',() => finish(true));
  intro.addEventListener('keydown',event => {
    if (event.key === 'Escape') {
      event.preventDefault();
      finish(true);
    }
  });
  window.addEventListener('hashchange',() => { if (location.hash) finish(); });
  window.addEventListener('pagehide',() => finish());
  motion.addEventListener('change',() => { if (motion.matches) finish(); });

  function thread(context,points,opacity = 1) {
    if (points.length < 2 || opacity <= 0) return;
    context.save();
    context.globalAlpha = opacity;
    context.lineCap = context.lineJoin = 'round';
    const path = new Path2D();
    path.moveTo(...points[0]);
    for (const point of points.slice(1)) path.lineTo(...point);
    context.shadowColor = '#483c2d33';
    context.shadowBlur = 1.5;
    context.shadowOffsetY = 1;
    context.strokeStyle = '#a49272';
    context.lineWidth = 4.3;
    context.stroke(path);
    context.shadowColor = 'transparent';
    let distance = 0;
    const samples = points.map(([x,y],index) => {
      const previous = points[Math.max(0,index-1)];
      const next = points[Math.min(points.length-1,index+1)];
      const dx = next[0]-previous[0],dy = next[1]-previous[1];
      const length = Math.max(.01,Math.hypot(dx,dy));
      if (index) distance += Math.hypot(x-previous[0],y-previous[1]);
      return {x,y,nx:-dy/length,ny:dx/length,distance};
    });
    for (let strand=0;strand<3;strand++) {
      const plait = new Path2D();
      samples.forEach((point,index) => {
        const offset = Math.sin(point.distance*.58+strand*Math.PI*2/3)*1.25;
        const x = point.x+point.nx*offset,y = point.y+point.ny*offset;
        if (!index) plait.moveTo(x,y);
        else plait.lineTo(x,y);
      });
      context.strokeStyle = ['#c5b48f','#dbc9a3','#b19d79'][strand];
      context.lineWidth = 1.5;
      context.stroke(plait);
    }
    const fibers = new Path2D();
    samples.forEach((point,index) => {
      if (index%3) return;
      const direction = index%2 ? -1 : 1;
      const reach = 2.2+Math.sin(index*4.7)*1.3;
      fibers.moveTo(point.x+point.nx*direction,point.y+point.ny*direction);
      fibers.quadraticCurveTo(point.x+point.nx*direction*reach-1,point.y+point.ny*direction*reach,
        point.x+point.nx*direction*(reach+1.6)-1.5,point.y+point.ny*direction*(reach+1.6)-1);
    });
    context.strokeStyle = '#d8cbb08c';
    context.lineWidth = .45;
    context.stroke(fibers);
    context.restore();
  }
  function curve(a,b,c,d,t) {
    const inv = 1-t;
    return [0,1].map(axis => inv**3*a[axis]+3*inv*inv*t*b[axis]+3*inv*t*t*c[axis]+t**3*d[axis]);
  }
  function animate(now) {
    if (!running) return;
    const time = now-start;
    if (time >= 5200) { finish(true); return; }
    const width = innerWidth, height = innerHeight;
    const density = Math.min(devicePixelRatio || 1,2);
    if (canvas.width !== Math.round(width*density) || canvas.height !== Math.round(height*density)) {
      canvas.width = Math.round(width*density);
      canvas.height = Math.round(height*density);
    }
    const context = canvas.getContext('2d');
    if (!context) { finish(true); return; }
    context.setTransform(density,0,0,density,0,0);
    context.clearRect(0,0,width,height);
    const reveal = ease(time/1800);
    const unwind = ease((time-2200)/900);
    const travel = ease((time-3000)/1450);
    title.style.opacity = String(ease(time/350)*(1-ease((time-2780)/250)));
    title.style.clipPath = 'inset(0 '+((1-reveal)*100)+'% 0 '+unwind*100+'%)';
    const wash = 1-ease((time-2600)/1800);
    intro.style.setProperty('--intro-wash',wash);
    const box = title.getBoundingClientRect();
    const knot = anchor.getBoundingClientRect();
    const book = cover.getBoundingClientRect();
    const target = [knot.left,knot.top];
    if (time < 3000) {
      intro.dataset.phase = time < 2200 ? 'lettering' : 'unwinding';
      if (time > 2200) {
        const tail = [box.right-box.width*.015,box.top+box.height*.70];
        const length = 25*ease((time-2200)/700);
        const points = Array.from({length:45},(_,i) => {
          const p = i/44;
          return [tail[0]+Math.sin(p*Math.PI*.8)*length*.55,tail[1]+length*p];
        });
        thread(context,points,ease((time-2200)/650));
      }
    } else {
      intro.dataset.phase = travel < .95 ? 'travelling' : 'tying';
      const source = [box.right-box.width*.015,box.top+box.height*.70+25];
      const controlA = [Math.min(width-20,source[0]+35),Math.min(height*.83,source[1]+height*.24)];
      const controlB = [Math.max(20,book.left+book.width*.25),Math.min(height*.82,book.top+book.height*.64)];
      const head = Math.min(1,travel*1.25);
      const tail = Math.max(0,head-.48*(1-ease((time-4000)/700)));
      const rope = Array.from({length:100},(_,i)=>curve(source,controlA,controlB,target,mix(tail,head,i/99)));
      thread(context,rope,1-ease((time-4480)/500));
    }
    if (time > 4200) {
      intro.dataset.phase = 'tying';
      const tying = ease((time-4200)/650);
      const size = book.width*.15;
      const loopHeight = book.height*.085;
      const loops = [];
      const bow = [
        [target,[target[0]-size*1.8,target[1]-loopHeight*1.9],[target[0]-size*2,target[1]+loopHeight*.35],target],
        [target,[target[0]+size*1.65,target[1]-loopHeight*1.5],[target[0]+size*1.8,target[1]+loopHeight*.65],target]
      ];
      for (let i=0;i<=Math.round(160*tying);i++) {
        const half = Math.min(1,Math.floor(i/80));
        loops.push(curve(...bow[half],Math.min(1,(i-half*80)/80)));
      }
      const fade = 1-ease((time-4900)/300);
      thread(context,loops,fade);
      if (tying > .7) {
        for (const side of [-1,1]) {
          const points = Array.from({length:30},(_,i)=>{
            const p=i/29;
            return [target[0]+side*size*.43*p+Math.sin(p*4)*size*.12,target[1]+loopHeight*2.3*p];
          });
          thread(context,points,ease((tying-.7)/.3)*fade);
        }
      }
    }
    frame = requestAnimationFrame(animate);
  }

  async function begin() {
    title.src = title.dataset.src;
    try {
      await Promise.race([Promise.all([title.decode(),cover.decode()]),
        new Promise((_,reject)=>setTimeout(()=>reject(Error('Intro image unavailable')),4500))]);
    } catch { return; }
    if (motion.matches || location.hash || journal.classList.contains('open')) return;
    previousFocus = document.activeElement;
    running = true;
    start = performance.now();
    intro.hidden = false;
    desk.inert = true;
    document.body.classList.add('intro-running');
    skip.focus({preventScroll:true});
    deadline = setTimeout(() => finish(true),6000);
    frame = requestAnimationFrame(animate);
  }
  void begin();
})();
