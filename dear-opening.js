(() => {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const force = new URLSearchParams(location.search).get('intro') === '1';
  const key = 'dear-doll-opening-v1';
  let seen = false;
  try { seen = sessionStorage.getItem(key) === 'seen'; } catch {}
  if (location.hash || reduced.matches || (seen && !force)) return;
  const desk = document.querySelector('.desk');
  const previousInert = desk.inert;
  const previousOverflow = document.body.style.overflow;
  const previousFocus = document.activeElement;
  const intro = document.createElement('section');
  intro.className = 'dear-opening';
  intro.setAttribute('role', 'dialog');
  intro.setAttribute('aria-modal', 'true');
  intro.setAttribute('aria-label', 'Dear Doll 开场');
  intro.innerHTML = `
    <span class="opening-edition">A LITTLE WORLD OF YOURS</span>
    <button type="button" class="opening-skip">跳过开场 ↗</button>
    <div class="opening-light" aria-hidden="true"></div>
    <div class="opening-scene" aria-hidden="true">
      <div class="opening-shadow"></div>
      <div class="opening-book">
        <div class="opening-back"></div><div class="opening-spine"></div>
        <div class="opening-paper opening-paper-3"><span>小屋</span><i>留一间小屋</i></div>
        <div class="opening-paper opening-paper-2"><span>手作</span><i>缝一件小衣服</i></div>
        <div class="opening-paper opening-paper-1"><span>出游</span><i>一起去散步</i></div>
        <div class="opening-front"><img src="journal-cover-satin-v2.jpg" alt="" decoding="async"><span>Dear Doll</span></div>
        <div class="opening-charm"><img src="journal-button-charm-small.png" alt="" decoding="async"></div>
      </div>
      <span class="opening-note opening-note-one">收好每一次相遇<i></i></span>
      <span class="opening-note opening-note-two">打开你的小世界<i></i></span>
    </div>
    <div class="opening-brand"><h1>Dear <em>Doll</em></h1><p>收藏日常 · 亲手创造</p></div>
    <button type="button" class="opening-enter">翻开手账 <span>↗</span></button>
    <span class="opening-folio" aria-hidden="true">VOL. 01 — OUR LITTLE DAYS</span>`;
  document.body.append(intro);
  desk.inert = true;
  document.body.style.overflow = 'hidden';
  const skip = intro.querySelector('.opening-skip');
  const enter = intro.querySelector('.opening-enter');
  let opened = false, ended = false;
  const timers = new Set();
  function later(fn, ms) { const id = setTimeout(() => { timers.delete(id); fn(); }, ms); timers.add(id); }
  function finish() {
    if (ended) return;
    ended = true;
    for (const timer of timers) clearTimeout(timer);
    desk.inert = previousInert;
    document.body.style.overflow = previousOverflow;
    intro.remove();
    document.removeEventListener('keydown', keys);
    window.removeEventListener('hashchange', finish);
    reduced.removeEventListener('change', finish);
    try { sessionStorage.setItem(key, 'seen'); } catch {}
    if (!location.hash && !document.querySelector('#journal').classList.contains('open')) setOpen(true);
    else if (previousFocus?.isConnected && previousFocus !== document.body) previousFocus.focus({preventScroll:true});
    else if (!location.hash) document.querySelector('#bookmarks button[aria-current], #bookmarks button')?.focus({preventScroll:true});
  }
  function unfold() {
    if (opened || ended) return;
    opened = true;
    intro.classList.add('is-unfolding');
    later(() => {
      if (ended) return;
      if (!document.querySelector('#journal').classList.contains('open')) setOpen(true);
      // The real journal stays inert until the short transition has finished.
      desk.inert = true;
      intro.classList.add('is-leaving');
      later(finish, 650);
    }, 1550);
  }
  function keys(event) {
    if (event.key === 'Escape') { event.preventDefault(); finish(); }
    if (event.key === 'Tab') {
      event.preventDefault();
      (document.activeElement === skip ? enter : skip).focus({preventScroll:true});
    }
  }
  skip.addEventListener('click', finish);
  enter.addEventListener('click', unfold);
  document.addEventListener('keydown', keys);
  window.addEventListener('hashchange', finish);
  reduced.addEventListener('change', finish);
  skip.focus({preventScroll:true});
  later(unfold, 2100);
  // Always release the page even if a browser pauses an animation.
  later(finish, 6000);
})();
