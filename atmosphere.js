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
    record.setAttribute('aria-label', playing ? '暂停背景音乐' : '播放背景音乐');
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
    if (item.room) window.dollStudio.placeRoomModel(canvas, { bedroom: item.room, exhibit:item.layout ? item : undefined }, yaw, elevation);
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
    handle.textContent = active ? '↓ 下拉返回\n手账内页' : '↑ 上拉查看\n立体手账';
    if (active) {
      items = [...(window.journalRooms?.exhibits() || []), ...samples, ...houses];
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
