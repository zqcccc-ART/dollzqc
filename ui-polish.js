(() => {
  const primaryLabels = new Set(['发布帖子', '写一篇分享', '保存资料', '完成娃衣', '保存状态']);
  function styleButtons(root) {
    if (root.nodeType !== Node.ELEMENT_NODE) return;
    const buttons = root.matches('button') ? [root] : root.querySelectorAll('button');
    for (const button of buttons) {
      if (primaryLabels.has(button.textContent.trim())) button.classList.add('ui-primary');
    }
  }
  styleButtons(document.body);
  new MutationObserver(changes => {
    for (const change of changes) for (const node of change.addedNodes) styleButtons(node);
  }).observe(document.body, { childList: true, subtree: true });

  const tools = document.querySelector('#sewing-tools');
  const table = tools.closest('.wood-table');
  const hint = document.createElement('p');
  hint.className = 'tool-tap-hint';
  hint.hidden = true;
  hint.setAttribute('role', 'status');
  table.append(hint);
  const tips = {
    pencil: '画笔 · 画草图或描述娃衣，再点一次开始设计。',
    fabric: '布料 · 选择颜色和材质，再点一次打开布料。',
    scissors: '剪刀 · 裁剪铺好的布料，再点一次裁剪。',
    thread: '针线 · 缝合已裁好的布片，再点一次缝制。'
  };
  let selected = null;
  let touchInput = false;
  let start = null;
  let dragged = false;
  function dismiss() {
    selected?.classList.remove('tap-selected');
    selected = null;
    hint.hidden = true;
  }
  tools.addEventListener('pointerdown', event => {
    touchInput = event.pointerType === 'touch';
    start = { x: event.clientX, y: event.clientY };
    dragged = false;
  }, true);
  tools.addEventListener('pointermove', event => {
    if (start && Math.hypot(event.clientX-start.x,event.clientY-start.y) > 6) dragged = true;
  }, true);
  tools.addEventListener('click', event => {
    const button = event.target.closest('button[data-tool]');
    if (!button || !touchInput || event.detail === 0 || dragged) return;
    if (selected === button) {
      event.preventDefault();
      event.stopImmediatePropagation();
      dismiss();
      button.click();
      return;
    }
    event.preventDefault();
    event.stopImmediatePropagation();
    dismiss();
    selected = button;
    button.classList.add('tap-selected');
    hint.textContent = tips[button.dataset.tool];
    hint.hidden = false;
  }, true);
  document.addEventListener('pointerdown', event => {
    if (!tools.contains(event.target)) dismiss();
  }, true);
  function markReady() {
    const target = table.querySelector('[data-tool-target]')?.dataset.toolTarget || 'pencil';
    for (const button of tools.querySelectorAll('[data-tool]')) {
      button.classList.toggle('tool-ready', button.dataset.tool === target);
    }
  }
  new MutationObserver(markReady).observe(table, { childList: true, subtree: true, attributes: true, attributeFilter: ['data-tool-target'] });
  markReady();
})();
