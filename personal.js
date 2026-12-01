(() => {
  const storage = 'bear-journal-personal';
  let profile = { id:'熊熊手账员', bio:'收藏一点可爱的日常。', avatar:'', posts:[], likes:[] };
  try { profile = { ...profile, ...JSON.parse(localStorage.getItem(storage)) }; } catch {}
  let tab = 'posts';
  let notice = '';
  let avatarDraft = '';
  let uploadVersion = 0;

  function save() {
    try { localStorage.setItem(storage,JSON.stringify(profile)); return true; }
    catch { return false; }
  }

  function button(text, action, className = '') {
    const item = document.createElement('button');
    item.type = 'button';
    item.textContent = text;
    item.className = className;
    item.addEventListener('click',action);
    return item;
  }

  function makeEditor(title,body,submit) {
    const dialog = document.createElement('dialog');
    dialog.className = 'doll-capture profile-editor';
    dialog.setAttribute('aria-label',title);
    dialog.innerHTML = `<header><h2>${title}</h2></header><form class="record-form">${body}<button type="submit">${submit}</button><p role="status"></p></form>`;
    dialog.querySelector('header').append(button('返回',() => dialog.close()));
    document.body.append(dialog);
    return dialog;
  }

  const editor = makeEditor('编辑资料',
    '<label>头像<input name="avatar" type="file" accept="image/*"></label><label>ID<input name="id" maxlength="24" required></label><label>简介<textarea name="bio" maxlength="180" rows="3"></textarea></label>',
    '保存资料');
  const profileForm = editor.querySelector('form');
  const input = profileForm.elements.namedItem('avatar');
  const id = profileForm.elements.namedItem('id');
  const bio = profileForm.elements.namedItem('bio');
  const profileStatus = profileForm.querySelector('[role="status"]');
  function openEditor() {
    uploadVersion++;
    input.value = '';
    id.value = profile.id;
    bio.value = profile.bio;
    avatarDraft = profile.avatar;
    profileStatus.textContent = '';
    profileForm.querySelector('[type="submit"]').disabled = false;
    editor.showModal();
  }
  editor.addEventListener('close',() => { uploadVersion++; });
  input.addEventListener('change', async () => {
    const file = input.files[0];
    if (!file) return;
    const version = ++uploadVersion;
    const submit = profileForm.querySelector('[type="submit"]');
    submit.disabled = true;
    const url = URL.createObjectURL(file);
    try {
      const image = new Image();
      image.src = url;
      await image.decode();
      if (!editor.open || version !== uploadVersion) return;
      const size = Math.min(image.naturalWidth,image.naturalHeight);
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = 256;
      canvas.getContext('2d').drawImage(image,(image.naturalWidth-size)/2,(image.naturalHeight-size)/2,size,size,0,0,256,256);
      avatarDraft = canvas.toDataURL('image/jpeg',.88);
      profileStatus.textContent = '头像已选好，保存后会更新。';
    } catch {
      if (version === uploadVersion) profileStatus.textContent = '无法读取这张图片，请试试 JPG、PNG 或 WebP。';
    } finally {
      URL.revokeObjectURL(url);
      if (version === uploadVersion) submit.disabled = false;
    }
  });
  profileForm.addEventListener('submit',event => {
    event.preventDefault();
    const name = id.value.trim().replace(/^@+/, '').trim();
    if (!name) { profileStatus.textContent = '请填写 ID。'; return; }
    Object.assign(profile,{id:name,bio:bio.value.trim(),avatar:avatarDraft});
    notice = save() ? '' : '资料已更新，当前浏览器无法在刷新后保留。';
    editor.close();
    render();
  });

  const composer = makeEditor('发布帖子',
    '<label>标题<input name="title" maxlength="65" required></label><label>内容<textarea name="copy" maxlength="1000" rows="4" required></textarea></label>',
    '发布到本机社区');
  const postForm = composer.querySelector('form');
  function openComposer() {
    postForm.reset();
    postForm.querySelector('[role="status"]').textContent = '';
    composer.showModal();
  }
  postForm.addEventListener('submit',event => {
    event.preventDefault();
    const data = new FormData(postForm);
    const title = String(data.get('title')).trim(), copy = String(data.get('copy')).trim();
    if (!title || !copy) {
      postForm.querySelector('[role="status"]').textContent = '请填写标题和内容。';
      return;
    }
    profile.posts.push({id:crypto.randomUUID?.() || 'post-'+Date.now(),title,copy});
    notice = save() ? '帖子已发布到本机社区。' : '帖子已加入本次社区，刷新后会消失。';
    tab = 'posts';
    composer.close();
    render();
    showLeaf('right');
  });

  const community = chapterPages.find(chapter => chapter.tab === '社区');
  const examples = community.entries.map(([title,copy],index) => ({id:'sample-'+index,title,copy}));
  const allPosts = () => [...profile.posts].reverse().concat(examples);

  function showNotice(parent) {
    if (!notice) return;
    const message = document.createElement('p');
    message.className = 'personal-notice';
    message.setAttribute('role','status');
    message.textContent = notice;
    parent.append(message);
    notice = '';
  }

  function listPosts(container, posts, empty) {
    if (!posts.length) {
      const paragraph = document.createElement('p');
      paragraph.textContent = empty;
      container.append(paragraph);
    }
    for (const post of posts) {
      const item = document.createElement('article');
      item.className = 'personal-post';
      const heading = document.createElement('h3');
      heading.textContent = post.title;
      const paragraph = document.createElement('p');
      paragraph.textContent = post.copy;
      const liked = profile.likes.includes(post.id);
      const like = button(liked ? '♥ 已点赞' : '♡ 点赞', () => {
        if (liked) profile.likes = profile.likes.filter(key => key !== post.id);
        else profile.likes.push(post.id);
        notice = save() ? '' : '点赞只保留到本次使用结束。';
        render();
        showLeaf('right');
      },'post-like');
      like.setAttribute('aria-pressed',String(liked));
      item.append(heading,paragraph,like);
      container.append(item);
    }
  }

  function showMine() {
    left.innerHTML = '<h1>我的手账</h1><div class="profile-holder"><div class="profile-card"><button class="profile-avatar" type="button" aria-label="更换头像"></button><div><strong class="profile-id"></strong><p class="profile-bio"></p></div></div></div><div class="profile-shortcuts"></div>';
    const avatar = left.querySelector('.profile-avatar');
    if (profile.avatar) {
      const image = new Image();
      image.src = profile.avatar;
      image.alt = '';
      avatar.append(image);
    } else avatar.textContent = Array.from(profile.id)[0] || '熊';
    avatar.addEventListener('click',openEditor);
    left.querySelector('.profile-id').textContent = '@'+profile.id;
    left.querySelector('.profile-bio').textContent = profile.bio || '还没写简介。';
    const shortcuts = left.querySelector('.profile-shortcuts');
    shortcuts.append(button('编辑资料',openEditor,'record-button'));
    for (const name of ['收藏','出游','想收']) shortcuts.append(makeSectionButton(name));
    shortcuts.append(button('相册库',() => openAlbumView()));
    right.innerHTML = '<section class="profile-paper" aria-label="我的帖子"><h2><span class="ink-marker">我的记录</span></h2><div class="profile-post-tabs"></div><div class="profile-post-list"></div></section>';
    const paper = right.querySelector('.profile-paper');
    const switches = paper.querySelector('.profile-post-tabs');
    for (const [key,label,count] of [['posts','已发布',profile.posts.length],['likes','点赞',profile.likes.length]]) {
      const item = button(label+' '+count,() => {
        tab=key;
        render();
        showLeaf('right');
        right.querySelector('.profile-post-tabs [aria-pressed="true"]')?.focus({preventScroll:true});
      });
      item.setAttribute('aria-pressed',String(tab === key));
      switches.append(item);
    }
    const items = tab === 'likes' ? allPosts().filter(post => profile.likes.includes(post.id)) : [...profile.posts].reverse();
    listPosts(paper.querySelector('.profile-post-list'),items,tab === 'likes' ? '还没有点过赞，可以去社区看看。' : '还没有帖子，写下第一条分享吧。');
    paper.append(button('发布帖子',openComposer,'record-button'));
    showNotice(paper);
  }

  function showCommunity(chapter) {
    left.innerHTML = `<span class="eyeline">${chapter.label}</span><h1>${chapter.title}</h1><p class="lead">${chapter.description}</p>`;
    left.append(document.getElementById('share-doodle').content.firstElementChild.cloneNode(true));
    right.innerHTML = '<h2><span class="ink-marker">社区灵感</span></h2><div class="community-posts"></div>';
    listPosts(right.querySelector('.community-posts'),allPosts(),'还没有帖子。');
    right.append(button('发布帖子',openComposer,'record-button'));
    showNotice(right);
  }
  window.personalJournal = { showMine,showCommunity };
})();

