(() => {
  const storage = 'bear-journal-personal';
  const photoLimit = 10;
  let profile = { id:'熊熊手账员', bio:'收藏一点可爱的日常。', avatar:'', coverName:'', posts:[], likes:[] };
  try { profile = { ...profile, ...JSON.parse(localStorage.getItem(storage)) }; } catch {}
  let tab = 'posts';
  let notice = '';
  let avatarDraft = '';
  let uploadVersion = 0;
  const monthly = '月度线上主题活动';
  const categories = ['晒娃','教程','问答','避雷',monthly];
  const oldCategories = new Map([
    ['收藏晒娃','晒娃'],['晒崽','晒娃'],['出游日记','晒娃'],['娃衣手作','教程'],
    ['小屋布置','教程'],['想收与交换','问答'],['主题活动',monthly]
  ]);
  const categoryOf = post => oldCategories.get(post.category) || post.category || '晒娃';
  const themes = [
    '给毛绒崽拍张新年照','给最喜欢的崽写封信','毛绒崽的春日穿搭','把春天放进小屋',
    '给崽做一件小配饰','毛绒崽的童年照','布置一个夏日角落','今天和哪只崽合照',
    '给毛绒崽做一张名片','用余布给崽做点东西','毛绒崽的暖色穿搭','给毛绒崽拍张冬日照片'
  ];
  function monthTheme() {
    const date = new Date();
    const month = date.getMonth();
    return { label: `${date.getFullYear()} 年 ${month + 1} 月`, title: themes[month] };
  }
  const categoryOptions = categories.map(name => `<option>${name}</option>`).join('');
  const categoryNotes = [
    '分享毛绒崽的照片、收藏和日常。',
    '收录娃衣、布景和养护步骤。',
    '向同好提问，也帮别人解答。',
    '记录选购、品控与售后经验。',
    '翻看每月的线上主题投稿。'
  ];
  let categoryFilter = '';
  let searchTerm = '';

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

  const nameplate = document.querySelector('#cover-nameplate');
  const coverEditor = makeEditor('皮标刻字','<label>刻字内容<input name="coverName" maxlength="12" placeholder="写一个简短的名字"></label><div class="engraving-preview" aria-hidden="true"><span></span></div><p class="engraving-note">皮标适合 6 个汉字或 12 个英文字母，混排按长度计算。留空恢复 Dear Doll。</p>','保存刻字');
  const coverForm = coverEditor.querySelector('form');
  const coverName = coverForm.elements.namedItem('coverName');
  const coverStatus = coverForm.querySelector('[role="status"]');
  const engravingPreview=coverForm.querySelector('.engraving-preview');
  function previewEngraving(){
    const text=coverName.value.trim() || 'Dear Doll';
    const units=[...coverName.value.trim()].reduce((n,c)=>n+(/[^\x00-\xff]/.test(c)?1:.5),0);
    const tag=document.documentElement.dataset.coverStyle==='window';
    coverName.setCustomValidity(tag&&units>6?'皮标放不下这么长的文字，请缩短到 6 个汉字或 12 个英文字母以内。':'');
    engravingPreview.querySelector('span').textContent=text;
    engravingPreview.querySelector('span').style.fontSize=Math.min(24,210/Math.max(1,[...text].reduce((n,c)=>n+(/[^\x00-\xff]/.test(c)?1:.55),0)))+'px';
  }
  coverName.addEventListener('input',previewEngraving);
  function showCoverName() {
    nameplate.textContent = profile.coverName || 'Dear Doll';
    document.dispatchEvent(new Event('journal-engraving-change'));
  }
  showCoverName();
  nameplate.addEventListener('click',() => {
    const tag=document.documentElement.dataset.coverStyle==='window';
    const title=tag?'皮标刻字':'封面刻字';
    coverEditor.querySelector('h2').textContent=title;
    coverEditor.setAttribute('aria-label',title);
    engravingPreview.hidden=!tag;
    coverName.maxLength=tag?12:18;
    coverForm.querySelector('.engraving-note').textContent=tag?'皮标适合 6 个汉字或 12 个英文字母，混排按长度计算。留空恢复 Dear Doll。':'最多 18 个字。留空恢复 Dear Doll。';
    coverName.value = profile.coverName;
    previewEngraving();
    coverStatus.textContent = '';
    coverEditor.showModal();
  });
  coverForm.addEventListener('submit',event => {
    event.preventDefault();
    previewEngraving();
    if(!coverForm.reportValidity())return;
    const previous = profile.coverName;
    profile.coverName = coverName.value.trim();
    if (!save()) {
      profile.coverName = previous;
      coverStatus.textContent = '浏览器无法保存这个名字。';
      return;
    }
    showCoverName();
    coverEditor.close();
  });

  const editor = makeEditor('编辑个人资料',
    '<div class="profile-dialog-badge"><div class="profile-badge-fields"><label class="profile-badge-photo"><span class="pocket-avatar" aria-hidden="true"></span><span>更换头像</span><input class="visually-hidden" name="avatar" type="file" accept="image/*"></label><div class="profile-badge-text"><label>ID<input name="id" maxlength="24" required></label><label>简介<textarea name="bio" maxlength="180" rows="2"></textarea></label></div></div></div>',
    '保存资料');
  editor.classList.add('pocket-profile-dialog');
  const profileForm = editor.querySelector('form');
  const badgePreview = profileForm.querySelector('.profile-dialog-badge');
  const input = profileForm.elements.namedItem('avatar');
  const id = profileForm.elements.namedItem('id');
  const bio = profileForm.elements.namedItem('bio');
  const profileStatus = profileForm.querySelector('[role="status"]');
  function updateBadgePreview() {
    const name = id.value.trim().replace(/^@+/, '');
    fillAvatar(badgePreview.querySelector('.pocket-avatar'),avatarDraft,name);
  }
  id.addEventListener('input',updateBadgePreview);
  function openEditor() {
    uploadVersion++;
    input.value = '';
    id.value = profile.id;
    bio.value = profile.bio;
    avatarDraft = profile.avatar;
    updateBadgePreview();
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
      updateBadgePreview();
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
    updatePocketBadge();
    notice = save() ? '' : '资料已更新，当前浏览器无法在刷新后保留。';
    editor.close();
    if (chapters[current].tab === '我的') render();
  });

  const composer = makeEditor('发布帖子',
    `<label>板块<select name="category">${categoryOptions}</select></label><label>标题<input name="title" maxlength="65" required></label><label>内容<textarea name="copy" maxlength="1000" rows="4" required></textarea></label><label class="post-upload">配图（最多 ${photoLimit} 张）<input name="picture" type="file" accept="image/*" multiple></label>`,
    '发布到本机社区');
  const postForm = composer.querySelector('form');
  let composerVersion = 0;
  function openComposer(category = categoryFilter) {
    composerVersion++;
    postForm.reset();
    if (categories.includes(category)) postForm.elements.namedItem('category').value = category;
    postForm.querySelector('[role="status"]').textContent = '';
    composer.showModal();
  }
  async function postPicture(file) {
    if (!file?.size) return '';
    const url = URL.createObjectURL(file);
    try {
      const image = new Image();
      image.src = url;
      await image.decode();
      const scale = Math.min(1,780/Math.max(image.naturalWidth,image.naturalHeight));
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1,Math.round(image.naturalWidth*scale));
      canvas.height = Math.max(1,Math.round(image.naturalHeight*scale));
      canvas.getContext('2d').drawImage(image,0,0,canvas.width,canvas.height);
      return canvas.toDataURL('image/jpeg',.76);
    } finally { URL.revokeObjectURL(url); }
  }
  let submitting = false;
  postForm.addEventListener('submit',async event => {
    event.preventDefault();
    if (submitting) return;
    const data = new FormData(postForm);
    const title = String(data.get('title')).trim(), copy = String(data.get('copy')).trim();
    const status = postForm.querySelector('[role="status"]');
    if (!title || !copy) {
      status.textContent = '请填写标题和内容。';
      return;
    }
    const picturesToUpload = data.getAll('picture').filter(file => file?.size);
    if (picturesToUpload.length > photoLimit) {
      status.textContent = `最多可以选 ${photoLimit} 张配图。`;
      return;
    }
    submitting = true;
    const version = composerVersion;
    const submit = postForm.querySelector('[type="submit"]');
    submit.disabled = true;
    try {
      const pictures = [];
      for (const file of picturesToUpload) {
        pictures.push(await postPicture(file));
        if (!composer.open || version !== composerVersion) return;
      }
      profile.posts.push({id:crypto.randomUUID?.() || 'post-'+Date.now(),title,copy,pictures,
        category:categories.includes(data.get('category')) ? data.get('category') : categories[0],
        date:Date.now()});
      if (!save()) {
        profile.posts.pop();
        status.textContent = '浏览器无法保存这篇帖子，可以试试去掉配图后重新发布。';
        return;
      }
    } catch {
      if (composer.open && version === composerVersion) status.textContent = '无法读取配图，请试试 JPG、PNG 或 WebP。';
      return;
    } finally {
      submitting = false;
      submit.disabled = false;
    }
    notice = '帖子已发布到本机社区。';
    categoryFilter = searchTerm = '';
    tab = 'posts';
    composer.close();
    refreshPostLists();
  });

  const community = chapterPages.find(chapter => chapter.tab === '社区');
  const [firstPhoto,secondPhoto] = albumPhotos.slice(0,2).map(photo => photo.url);
  const roomPhoto = document.querySelector('#room-new-scenes').content.querySelector('[data-scene="study"]').src;
  const sharingArt = document.querySelector('#share-doodle').content.querySelector('img').src;
  const exampleCovers = [[secondPhoto,firstPhoto],[roomPhoto],[firstPhoto,secondPhoto],[firstPhoto],[sharingArt]];
  const examples = community.entries.map(([title,copy],index) => ({
    id:'sample-'+index,title,copy,category:[monthly,'教程','晒娃','问答','避雷'][index],
    pictures:exampleCovers[index] || [],sample:true
  }));
  const allPosts = () => [...profile.posts].reverse().concat(examples);
  profile.comments ||= {};
  const commentsFor = post => profile.comments[post.id] || [];

  const detail = makeEditor('帖子详情','<label>评论<textarea name="comment" maxlength="300" rows="2" required></textarea></label>','发送评论');
  detail.classList.add('community-post-dialog');
  const detailForm = detail.querySelector('form');
  const detailHeader = detail.querySelector('header');
  const detailAuthor = document.createElement('div');
  detailAuthor.className = 'community-detail-author';
  detailAuthor.innerHTML = '<span class="pocket-avatar" aria-hidden="true"></span><strong></strong>';
  detailHeader.querySelector('h2').replaceWith(detailAuthor);
  const detailBody = document.createElement('div');
  detailBody.className = 'community-detail';
  detailForm.before(detailBody);
  let openPost;
  let photoIndex = 0;

  function postPictures(post) {
    const images = Array.isArray(post.pictures) ? post.pictures : [post.picture];
    return images.filter(src => typeof src === 'string' && (post.sample || src.startsWith('data:image/jpeg;base64,')));
  }

  function postGallery(post, expanded) {
    const pictures = postPictures(post);
    const frame = document.createElement(expanded ? 'figure' : 'button');
    frame.className = expanded ? 'post-photo post-photo-large' : 'post-photo';
    if (!expanded) {
      frame.type = 'button';
      frame.setAttribute('aria-label',`打开帖子：${post.title}`);
      frame.addEventListener('click',() => showPost(post));
    }
    if (pictures.length) {
      const picture = new Image();
      picture.src = pictures[expanded ? photoIndex : 0];
      picture.alt = expanded ? `帖子照片 ${photoIndex+1}` : '';
      if (!expanded) picture.loading = 'lazy';
      frame.append(picture);
    } else {
      const empty = document.createElement('span');
      empty.className = 'post-photo-empty';
      empty.textContent = '文字帖';
      frame.append(empty);
    }
    if (pictures.length > 1) {
      const count = document.createElement('span');
      count.className = 'post-photo-count';
      count.textContent = expanded ? `${photoIndex+1} / ${pictures.length}` : `${pictures.length} 张`;
      frame.append(count);
      if (expanded) {
        const controls = document.createElement('figcaption');
        controls.className = 'post-photo-controls';
        const move = direction => {
          photoIndex = (photoIndex+direction+pictures.length)%pictures.length;
          const picture = frame.querySelector('img');
          picture.src = pictures[photoIndex];
          picture.alt = `帖子照片 ${photoIndex+1}`;
          count.textContent = `${photoIndex+1} / ${pictures.length}`;
        };
        controls.append(button('上一张',() => move(-1)),button('下一张',() => move(1)));
        frame.append(controls);
      }
    }
    return frame;
  }

  function toggleLike(post) {
    const liked = profile.likes.includes(post.id);
    if (liked) profile.likes = profile.likes.filter(key => key !== post.id);
    else profile.likes.push(post.id);
    notice = save() ? '' : '点赞只保留到本次使用结束。';
  }

  function postCard(post, expanded = false) {
    const item = document.createElement('article');
    item.className = 'personal-post';
    item.append(postGallery(post,expanded));
    const meta = document.createElement('small');
    const author = post.sample ? '示例帖' : '@'+profile.id;
    meta.textContent = [categoryOf(post),author,post.date && new Date(post.date).toLocaleDateString('zh-CN')]
      .filter(Boolean).join(' · ');
    const heading = document.createElement('h3');
    heading.append(expanded ? post.title : button(post.title,() => showPost(post),'community-post-title'));
    const paragraph = document.createElement('p');
    paragraph.textContent = expanded ? post.copy : Array.from(post.copy).slice(0,90).join('') + (Array.from(post.copy).length > 90 ? '…' : '');
    item.append(meta,heading,paragraph);
    const footer = document.createElement('div');
    footer.className = 'community-post-actions';
    const liked = profile.likes.includes(post.id);
    const like = button(liked ? '♥ 已点赞' : '♡ 点赞', () => {
      toggleLike(post);
      refreshPostLists();
      if (expanded) refreshPost();
    },'post-like');
    like.setAttribute('aria-pressed',String(liked));
    footer.append(like);
    if (!expanded) footer.append(button(`评论 ${commentsFor(post).length}`,() => showPost(post),'post-like'));
    item.append(footer);
    return item;
  }

  function refreshPost() {
    const comments = document.createElement('section');
    comments.className = 'community-comments';
    const heading = document.createElement('h3');
    heading.textContent = `评论 ${commentsFor(openPost).length}`;
    comments.append(heading);
    for (const entry of commentsFor(openPost)) {
      const paragraph = document.createElement('p');
      const name = document.createElement('strong');
      name.textContent = '@'+entry.author+' ';
      paragraph.append(name,entry.text);
      comments.append(paragraph);
    }
    detailBody.replaceChildren(postCard(openPost,true),comments);
  }

  function showPost(post) {
    openPost = post;
    photoIndex = 0;
    const author = post.sample ? '手账示例' : profile.id;
    detailAuthor.querySelector('strong').textContent = post.sample ? author : '@'+author;
    fillAvatar(detailAuthor.querySelector('.pocket-avatar'),post.sample ? '' : profile.avatar,author);
    detailForm.reset();
    detailForm.querySelector('[role="status"]').textContent = '';
    refreshPost();
    detail.showModal();
    detail.scrollTop = 0;
  }

  detailForm.addEventListener('submit', event => {
    event.preventDefault();
    const field = detailForm.elements.namedItem('comment');
    const text = field.value.trim();
    if (!text) return;
    const comments = profile.comments[openPost.id] ||= [];
    comments.push({ author:profile.id, text });
    const status = detailForm.querySelector('[role="status"]');
    if (!save()) {
      comments.pop();
      status.textContent = '浏览器无法保存这条评论。';
      return;
    }
    field.value = '';
    status.textContent = '评论已发布。';
    refreshPost();
    refreshPostLists();
  });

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
    for (const post of posts) container.append(postCard(post));
  }

  function fillAvatar(avatar, source = profile.avatar, name = profile.id) {
    avatar.replaceChildren();
    if (source) {
      const image = new Image();
      image.src = source;
      image.alt = '';
      avatar.append(image);
    } else avatar.textContent = Array.from(name)[0] || '熊';
  }

  function updatePocketBadge() {
    fillAvatar(document.querySelector('.pocket-avatar'));
    document.querySelector('.pocket-id').textContent = '@'+profile.id;
  }
  updatePocketBadge();

  function showMine() {
    left.innerHTML = '<h1>我的手账</h1><button class="profile-card profile-card-edit" type="button" aria-label="编辑个人资料"><span class="profile-avatar" aria-hidden="true"></span><span><strong class="profile-id"></strong><span class="profile-bio"></span><small class="profile-edit-hint">点击编辑资料</small></span></button><div class="profile-shortcuts"></div>';
    const avatar = left.querySelector('.profile-avatar');
    fillAvatar(avatar);
    left.querySelector('.profile-card').addEventListener('click',openEditor);
    left.querySelector('.profile-id').textContent = '@'+profile.id;
    left.querySelector('.profile-bio').textContent = profile.bio || '还没写简介。';
    const shortcuts = left.querySelector('.profile-shortcuts');
    shortcuts.append(button('相册库',() => openAlbumView()));
    shortcuts.append(button('返回社区',() => turnTo(chapters.findIndex(item => item.tab === '社区')),'record-button'));
    right.innerHTML = '<section class="profile-paper" aria-label="我的帖子"><h2><span class="ink-marker">我的记录</span></h2><div class="profile-post-tabs"></div><div class="profile-post-list"></div></section>';
    renderMyRecords(right.querySelector('.profile-paper'));
    const recent = document.createElement('section');
    recent.className = 'profile-recent';
    recent.innerHTML = '<h2>手账近况</h2>';
    for (const name of ['收藏', '出游', '想收']) {
      const chapter = chapters.find(item => item.tab === name);
      const index = chapter.entries.findIndex((_, entryIndex) => collectionRecords[recordKey(chapter, entryIndex)]);
      const record = index >= 0 ? journalRecord(chapter, index) : null;
      const item = button(name + (record ? ' · ' + record.name : ' · 去记录'), () => turnTo(chapters.indexOf(chapter)), 'record-button');
      recent.append(item);
    }
    right.querySelector('.profile-paper').append(recent);
  }

  function refreshPostLists() {
    render();
    showLeaf('right');
  }

  function renderMyRecords(paper) {
    paper.querySelector('.profile-post-tabs')?.remove();
    paper.querySelector('.profile-post-list')?.remove();
    paper.querySelector('.record-button')?.remove();
    paper.querySelector('.personal-notice')?.remove();
    paper.insertAdjacentHTML('beforeend','<div class="profile-post-tabs"></div><div class="profile-post-list"></div>');
    const switches = paper.querySelector('.profile-post-tabs');
    for (const [key,label,count] of [['posts','已发布',profile.posts.length],['likes','点赞',profile.likes.length]]) {
      const item = button(label+' '+count,() => {
        tab=key;
        renderMyRecords(paper);
        paper.querySelector('.profile-post-tabs [aria-pressed="true"]')?.focus({preventScroll:true});
      });
      item.setAttribute('aria-pressed',String(tab === key));
      switches.append(item);
    }
    const items = tab === 'likes' ? allPosts().filter(post => profile.likes.includes(post.id)) : [...profile.posts].reverse();
    listPosts(paper.querySelector('.profile-post-list'),items,tab === 'likes' ? '还没有点过赞，可以去社区看看。' : '还没有帖子，写下第一条分享吧。');
    const publish = button('发布帖子',() => openComposer(),'record-button');
    const recentPanel = paper.querySelector('.profile-recent');
    if (recentPanel) recentPanel.before(publish);
    else paper.append(publish);
    showNotice(paper);
  }

  function showCommunity(chapter) {
    left.innerHTML = `<span class="eyeline">${chapter.label}</span><h1>${chapter.title}</h1><p class="lead">${chapter.description}</p>`;
    left.append(document.getElementById('share-doodle').content.firstElementChild.cloneNode(true));
    const theme = monthTheme();
    right.innerHTML = `<div class="community-toolbar"><h2><span class="ink-marker">毛绒社区</span></h2></div>
      <p class="community-scope">本机社区 · 内容保存在当前浏览器</p>
      <details class="community-theme">
        <summary>本月主题 · ${theme.title}</summary>
        <small>${theme.label} · 线上主题</small>
        <h3 id="community-theme-title">${theme.title}</h3>
        <p>带一张照片或写一段故事，发布到本月的主题板块。</p>
      </details>
      <nav class="community-category-bar" aria-label="帖子分类"></nav>
      <div class="community-filters"><label>搜索帖子<input type="search" placeholder="搜标题或内容"></label></div>
      <h3 class="community-results-title" tabindex="-1"></h3><div class="community-posts"></div>`;
    const mineButton=button('我的手账',() => openMine(),'record-button');
    mineButton.dataset.communityMine='';
    right.querySelector('.community-toolbar').append(mineButton,button('写一篇分享',() => openComposer(),'record-button'));
    const themeCard = right.querySelector('.community-theme');
    themeCard.append(button('发本月主题帖',() => openComposer(monthly),'record-button'));
    left.querySelector('.lead').after(themeCard);
    const results = right.querySelector('.community-posts');
    const heading = right.querySelector('.community-results-title');
    const search = right.querySelector('input');
    search.value = searchTerm;
    const allButton = button('全部帖子',() => selectCategory(''),'post-like');
    right.querySelector('.community-filters').append(allButton);
    const categoryBar = right.querySelector('.community-category-bar');
    const categoryButtons = categories.map(name => {
      const item = button(name === monthly ? '主题' : name, () => selectCategory(name), 'post-like');
      item.title = name;
      categoryBar.append(item);
      return item;
    });
    function selectCategory(category) {
      categoryFilter = category;
      refreshFeed();
      heading.focus({ preventScroll:true });
      heading.scrollIntoView({ block:'nearest' });
    }
    function refreshFeed() {
      heading.textContent = categoryFilter || '全部帖子';
      allButton.setAttribute('aria-pressed',String(!categoryFilter));
      categoryButtons.forEach((item, index) => item.setAttribute('aria-pressed', String(categoryFilter === categories[index])));
      const term = searchTerm.trim().toLocaleLowerCase();
      const posts = allPosts().filter(post =>
        (!categoryFilter || categoryOf(post) === categoryFilter) &&
        (!term || (post.title+' '+post.copy).toLocaleLowerCase().includes(term)));
      results.replaceChildren();
      listPosts(results,posts,'这个板块还没有符合条件的帖子。');
    }
    search.addEventListener('input',() => { searchTerm = search.value; refreshFeed(); });
    refreshFeed();
    showNotice(right);
  }
  function openMine(side = 'left') {
    if (moving) return;
    setPocket(false);
    const arrive = () => {
      showLeaf(side);
      const heading=(side === 'right'?right:left).querySelector('h1,h2');
      if (heading) {
        heading.tabIndex=-1;
        heading.focus({preventScroll:true});
      }
    };
    const index=chapters.findIndex(item => item.tab === '我的');
    if (current === index && editingEntry === null) arrive();
    else {
      spread.addEventListener('journal-page-rendered',() => requestAnimationFrame(arrive),{once:true});
      turnTo(index);
    }
  }
  window.personalJournal = { showMine,showCommunity,openPocketItem:openMine,openEditor };
})();

