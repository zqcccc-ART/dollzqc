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
  const reserve = document.createElement('div');
  reserve.className = 'charm-reserve';
  reserve.setAttribute('aria-hidden', 'true');
  handle.before(reserve);
  function followSpine() {
    if (!handle.hidden && !desk.classList.contains('workbench-mode')) {
      const angled = desk.classList.contains('edge-view');
      const spine = document.querySelector(angled ? '.angle-book' : '.rings');
      const cover = document.querySelector(angled ? '.angle-book' : '#journal');
      if (spine && cover) {
        const point = spine.getBoundingClientRect();
        const bounds = cover.getBoundingClientRect();
        handle.style.left = (point.left + point.width / 2) + 'px';
        handle.style.top = (bounds.bottom - 25) + 'px';
      }
    }
    requestAnimationFrame(followSpine);
  }
  requestAnimationFrame(followSpine);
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
