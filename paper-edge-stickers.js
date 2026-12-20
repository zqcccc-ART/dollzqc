(() => {
  const spread = document.querySelector('#spread');
  const book = document.querySelector('#journal');
  const layer = document.createElement('div');
  layer.className = 'paper-edge-layer';
  spread.append(layer);
  let source = null;
  let sticker = null;
  function rebuild() {
    source?.classList.remove('edge-sticker-source');
    layer.replaceChildren();
    source = spread.querySelector('.camera-sticker, .room-plan-collage .room-sticker');
    sticker = null;
    if (!source) return;
    sticker = source.cloneNode(true);
    sticker.removeAttribute('id');
    sticker.classList.remove('edge-sticker-source');
    sticker.classList.add('paper-edge-sticker');
    sticker.querySelectorAll('[id]').forEach(node => node.removeAttribute('id'));
    sticker.addEventListener('click', () => source?.click());
    layer.append(sticker);
    source.classList.add('edge-sticker-source');
    position();
  }
  function position() {
    if (!source || !sticker) return;
    const leaf = source.closest('.leaf');
    const visible = book.classList.contains('open') && leaf.clientWidth > 0 && !book.classList.contains('turn');
    let y = 0;
    for (let node = source; node && node !== spread; node = node.offsetParent) {
      y += node.offsetTop;
      if (node !== source) y -= node.scrollTop;
    }
    const top = leaf.offsetTop;
    sticker.hidden = !visible || y < top + 24 || y + source.offsetHeight > top + leaf.clientHeight - 6;
    Object.assign(sticker.style, {
      left: (leaf.offsetLeft + (source.classList.contains('camera-sticker') ? 24 : 10)) + 'px',
      top: y + 'px',
      width: source.offsetWidth + 'px'
    });
  }
  spread.addEventListener('journal-page-rendered', rebuild);
  spread.addEventListener('scroll', position, true);
  spread.addEventListener('load', position, true);
  new ResizeObserver(position).observe(spread);
  new MutationObserver(position).observe(book, { attributes: true, attributeFilter: ['class'] });
  new MutationObserver(position).observe(spread, { attributes: true, attributeFilter: ['data-mobile-leaf'] });
  document.fonts.ready.then(position);
  rebuild();
})();
