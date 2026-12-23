(() => {
  const handle = document.querySelector('#view-pull');
  const desk = handle.closest('.desk');
  const book = document.querySelector('#journal');
  const coverCharm = document.createElement('img');
  coverCharm.className = 'cover-spine-charm';
  coverCharm.src = 'journal-button-charm-small.png';
  coverCharm.alt = '';
  coverCharm.setAttribute('aria-hidden', 'true');
  book.querySelector('.cover').append(coverCharm);
  const anchor = document.createElement('span');
  anchor.className = 'cover-charm-anchor';
  anchor.setAttribute('aria-hidden', 'true');
  const directionMarker = anchor.cloneNode();
  directionMarker.classList.add('cover-charm-direction');
  book.querySelector('.cover').append(anchor, directionMarker);
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const coverSwing = { angle: 0, velocity: 0, x: null, time: 0 };
  const openSwing = { angle: 0, velocity: 0, x: null, time: 0 };
  function swing(state, x, time) {
    const elapsed = (time - state.time) / 1000;
    if (state.x === null || elapsed > .12 || reducedMotion.matches || document.documentElement.classList.contains('motion-lite')) {
      state.x = x;
      state.time = time;
      state.angle = state.velocity = 0;
      return 0;
    }
    const dt = Math.min(1 / 30, Math.max(.001, elapsed));
    const horizontalSpeed = Math.max(-1600, Math.min(1600, (x - state.x) / dt));
    const targetAngle = Math.max(-28, Math.min(28, -horizontalSpeed * .035));
    state.velocity += ((targetAngle - state.angle) * 28 - state.velocity * 5) * dt;
    state.angle += state.velocity * dt;
    state.x = x;
    state.time = time;
    return state.angle;
  }
  const reserve = document.createElement('div');
  reserve.className = 'charm-reserve';
  reserve.setAttribute('aria-hidden', 'true');
  handle.before(reserve);
  let frame=0,awakeUntil=0;
  function followSpine(time) {
    frame=0;
    if(document.hidden||desk.classList.contains('workbench-mode')||document.querySelector('.dear-opening')){coverSwing.x=openSwing.x=null;return;}
    if (!book.classList.contains('open') && !desk.classList.contains('workbench-mode')) {
      const point = anchor.getBoundingClientRect();
      const direction = directionMarker.getBoundingClientRect();
      const bookAngle = Math.atan2(direction.top - point.top, direction.left - point.left) * 180 / Math.PI;
      const worldAngle = swing(coverSwing, point.left, time);
      coverCharm.style.rotate = (worldAngle - bookAngle) + 'deg';
    } else coverSwing.x = null;
    if (!handle.hidden && !desk.classList.contains('workbench-mode')) {
      const angled = desk.classList.contains('edge-view');
      const spine = document.querySelector(angled ? '.angle-book' : '.rings');
      const cover = document.querySelector(angled ? '.angle-book' : '#journal');
      if (spine && cover) {
        const point = spine.getBoundingClientRect();
        const bounds = cover.getBoundingClientRect();
        handle.style.left = (point.left + point.width / 2) + 'px';
        handle.style.top = (bounds.bottom - 25) + 'px';
        handle.style.setProperty('--hanging-angle', swing(openSwing, point.left + point.width / 2, time) + 'deg');
      }
    } else openSwing.x = null;
    const unsettled=Math.abs(coverSwing.angle)+Math.abs(coverSwing.velocity)+Math.abs(openSwing.angle)+Math.abs(openSwing.velocity)>.04;
    if(time<awakeUntil||(!reducedMotion.matches&&unsettled))frame=requestAnimationFrame(followSpine);
  }
  function wake(){
    if(document.hidden||desk.classList.contains('workbench-mode')||document.querySelector('.dear-opening'))return;
    awakeUntil=performance.now()+1100;
    if(!frame)frame=requestAnimationFrame(followSpine);
  }
  for(const type of ['pointerdown','pointermove','pointerup','resize','scroll'])window.addEventListener(type,wake,{passive:true,capture:type==='scroll'});
  new MutationObserver(wake).observe(book,{attributes:true,attributeFilter:['class','style']});
  new MutationObserver(wake).observe(desk,{attributes:true,attributeFilter:['class']});
  document.addEventListener('dear-opening-finished',wake);
  document.addEventListener('journal-motion-change',wake);
  document.fonts?.addEventListener('loadingdone',wake);
  document.addEventListener('visibilitychange',()=>{if(document.hidden){cancelAnimationFrame(frame);frame=0;coverSwing.x=openSwing.x=null;}else wake();});
  wake();
  let context;
  window.journalPullSound = async direction => {
    try {
      const Audio = window.AudioContext || window.webkitAudioContext;
      if (!Audio) return;
      context ||= new Audio();
      await context.resume();
      const now = context.currentTime;
      const up = direction === 'up';
      const duration = up ? .23 : .29;
      const output = context.createGain();
      output.gain.value = Math.min(.22, document.querySelector('#journal-music').volume * .55);
      output.connect(context.destination);
      const buffer = context.createBuffer(1, Math.ceil(context.sampleRate * duration), context.sampleRate);
      const data = buffer.getChannelData(0);
      for (let index = 0; index < data.length; index++) data[index] = (Math.random() * 2 - 1) * Math.sin(Math.PI * index / data.length);
      const friction = context.createBufferSource();
      friction.buffer = buffer;
      const filter = context.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(up ? 1100 : 800, now);
      filter.frequency.exponentialRampToValueAtTime(up ? 1700 : 430, now + duration);
      filter.Q.value = .9;
      const softness = context.createGain();
      softness.gain.value = .2;
      friction.connect(filter).connect(softness).connect(output);
      friction.start(now);
      friction.stop(now + duration);
      for (let index = 0; index < 2; index++) {
        const oscillator = context.createOscillator();
        const envelope = context.createGain();
        const start = now + .035 + index * (up ? .08 : .105);
        oscillator.type = 'triangle';
        oscillator.frequency.setValueAtTime((up ? 690 : 530) + index * 90, start);
        oscillator.frequency.exponentialRampToValueAtTime(up ? 290 : 220, start + .045);
        envelope.gain.setValueAtTime(.0001, start);
        envelope.gain.exponentialRampToValueAtTime(.28, start + .003);
        envelope.gain.exponentialRampToValueAtTime(.0001, start + .065);
        oscillator.connect(envelope).connect(output);
        oscillator.start(start);
        oscillator.stop(start + .07);
      }
      setTimeout(() => output.disconnect(), 700);
    } catch {}
  };
})();
