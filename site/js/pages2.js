// Pages: hub, posts, profiles, friends, messages, play, admin.
(function () {
  const A = window.PSB_APP, { h, api, C, state: S } = A;
  const R = A.routes;
  const CATS = [['all', 'All'], ['general', 'General'], ['questions', 'Questions'], ['patches', 'Patches & tips'], ['gospel', 'Styles & genres'], ['showtell', 'Show & tell']];
  const catName = k => (CATS.find(c => c[0] === k) || [0, k])[1];
  const meId = () => S.profile && S.profile.id;
  const ask = (title, text, label, fn) => A.modal(h('div', null, h('h2', null, title), h('p', { class: 'muted' }, text), h('div', { class: 'row' }, h('button', { class: 'btn danger', onclick: async () => { try { await fn(); A.closeModal(); } catch (e) { A.fail(e); } } }, label), h('button', { class: 'btn', onclick: A.closeModal }, 'Cancel'))));
  const reportDlg = (type, id) => A.modal(h('div', null, h('h2', null, 'Report'), h('p', { class: 'muted small' }, 'Tell the admins what is wrong. They will take a look.'), A.form([{ name: 'reason', label: 'What is the problem?', type: 'textarea', max: 500 }], 'Send report', async v => { await api.report(type, id, v.reason); A.closeModal(); A.toast('Thanks, the admins will take a look'); })));

  /* ---------- hub ---------- */
  const linkOnly = b => { const m = /^\s*(https?:\/\/\S+)\s*$/.exec(b || ''); if (!m) return null; const base = location.origin + location.pathname; return m[1].startsWith(base) ? { href: m[1].slice(base.length) || '#/', ext: false } : { href: m[1], ext: true }; };
  function postCard(p) {
    const lo = linkOnly(p.body);
    return h('a', Object.assign({ class: 'post' + (p.pinned ? ' pinned' : ''), href: lo ? lo.href : '#/hub/post/' + p.id }, lo && lo.ext ? { target: '_blank', rel: 'noopener noreferrer' } : {}),
      h('div', { class: 'meta' }, p.pinned ? h('span', { class: 'pill pin' }, 'Pinned') : null, h('span', { class: 'pill' }, catName(p.category)), h('span', null, p.author.display_name || p.author.username, A.badge(p.author)), h('span', null, A.ago(p.created_at))),
      h('h3', null, p.title), h('p', null, p.body),
      (lo && lo.href === '#/jedzenti' && A.state.profile && A.state.profile.is_admin) ? h('button', { class: 'btn primary small', style: 'margin:6px 0', onclick: async e => {
        e.preventDefault(); e.stopPropagation(); const btn = e.currentTarget; const o = {}; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k.startsWith('psb.') && k !== 'psb.did') o[k] = localStorage.getItem(k); }
        try { const txt = JSON.stringify(o); await api.setSetlist(txt); await api.setNamedSetlist('jedzenti', txt); const n = (() => { try { return JSON.parse(o['psb.songs'] || '[]').length; } catch (x) { return 0; } })(); btn.textContent = 'Published \u2713'; try { localStorage.setItem('site.pubdone', '1'); } catch (x) {} A.toast('Published to all members (' + n + ' songs)'); } catch (er) { A.fail(er); } } }, (() => { try { return localStorage.getItem('site.pubdone') ? 'Published \u2713' : 'Publish to members'; } catch (x) { return 'Publish to members'; } })()) : null,
      h('div', { class: 'meta', style: 'margin-top:8px' }, h('span', null, '♥ ' + p.like_count), h('span', null, '💬 ' + p.comment_count)));
  }
  async function videoGallery(box) {
    try {
      const r = await fetch('videos/videos.json'); if (!r.ok) return; const v = await r.json();
      const groups = [...new Set(v.map(x => x.group))];
      box.append(h('h2', { style: 'font-size:22px;margin:4px 0 4px' }, 'Purple SoundBank videos'), h('p', { class: 'muted small' }, '50 short videos on how to get the most from the instrument.'));
      groups.forEach(g => box.append(h('h3', { style: 'margin:18px 0 8px' }, g), h('div', { class: 'grid g3' }, v.filter(x => x.group === g).map(x => h('div', { class: 'card' },
        h('video', { controls: true, preload: 'none', playsinline: true, poster: 'videos/' + x.file + '.jpg', src: 'videos/' + x.file + '.mp4', style: 'width:100%;border-radius:10px;background:#000;aspect-ratio:9/16;object-fit:contain' }),
        h('div', { style: 'margin-top:8px;font-weight:600' }, x.n + '. ' + x.title))))));
      box.append(h('hr', { style: 'margin:22px 0;border:0;border-top:1px solid var(--line)' }), h('h2', { style: 'font-size:22px;margin:0 0 8px' }, 'Member posts'));
    } catch (e) { /* gallery is optional */ }
  }
  R.hub = async segs => {
    if (segs[0] === 'new') return newPost();
    if (segs[0] === 'post') return postPage(segs[1]);
    A.setTitle('Hub');
    const cat = A.query.get('c') || 'all';
    const list = h('div'); const moreWrap = h('div', { class: 'center' }); const vids = h('div'); if (cat === 'showtell') videoGallery(vids);
    const patchBox = h('div');   // "N new patches" strip
    const annBox = h('div');   // newest pinned post shows here once, as an announcement
    A.render(patchBox, annBox, h('div', { class: 'row', style: 'justify-content:space-between;margin-bottom:12px' }, h('h1', { style: 'font-size:30px;margin:0' }, 'The hub'), h('span', null, h('a', { class: 'btn', href: '#/play', style: 'margin-right:8px' }, 'Open the instrument'), h('a', { class: 'btn', href: '#/mysongs', style: 'margin-right:8px' }, 'My set lists'), h('a', { class: 'btn primary', href: '#/hub/new' }, 'New post'))),
      h('div', { class: 'tabs', role: 'tablist' }, CATS.map(c => h('a', { class: 'tab' + (c[0] === cat ? ' on' : ''), href: '#/hub' + (c[0] === 'all' ? '' : '?c=' + c[0]), role: 'tab' }, c[1]))), vids, list, moreWrap);
    const checkPatches = () => fetch('../sounds.json?t=' + Date.now(), { cache: 'no-store' }).then(r => r.json()).then(list => {   // "N new patches": sounds this device has not seen yet
      let seen = null; try { seen = JSON.parse(localStorage.getItem('site.sounds.seen') || 'null'); } catch (e) {}
      const ids = list.map(x => x.id), mark = () => { try { localStorage.setItem('site.sounds.seen', JSON.stringify(ids)); } catch (e) {} };
      if (!Array.isArray(seen)) { mark(); return; }   // first visit on this device: nothing is "new" yet
      const fresh = list.filter(x => !seen.includes(x.id)); if (!fresh.length) return;
      patchBox.replaceChildren(h('div', { class: 'card', style: 'margin-bottom:14px;border-color:var(--glow);background:rgba(var(--glow-rgb),.18)' },
        h('div', { class: 'row', style: 'justify-content:space-between;align-items:center;gap:12px' },
          h('div', null, h('div', { style: 'font-weight:700;font-size:18px' }, '\u2728 ' + fresh.length + ' new patch' + (fresh.length === 1 ? '' : 'es')), h('div', { class: 'muted small' }, fresh.map(x => x.name).join(' \u2022 '))),
          h('span', null, h('a', { class: 'btn primary small', href: '#/play', style: 'margin-right:8px', onclick: mark }, 'Try them'), h('button', { class: 'btn small', onclick: () => { mark(); patchBox.replaceChildren(); } }, 'Dismiss')))));
    }).catch(() => {});
    const checkAnn = () => api.listPosts({ category: null }).then(r => {   // announcement banner: the newest pinned text post, shown in full, until they close it
      const top = (r.pinned || []).find(x => !linkOnly(x.body)); if (!top) return;
      let seen = null; try { seen = localStorage.getItem('site.ann'); } catch (e) {}
      if (String(seen) === String(top.id)) return;
      annBox.replaceChildren(h('div', { class: 'card', style: 'margin-bottom:14px;border-color:var(--glow)' },
        h('div', { class: 'row', style: 'justify-content:space-between;align-items:flex-start;gap:12px' },
          h('div', null, h('div', { style: 'font-weight:700;font-size:18px;margin-bottom:4px' }, top.title), h('div', { style: 'white-space:pre-wrap' }, String(top.body || ''))),
          h('button', { class: 'btn small', onclick: () => { try { localStorage.setItem('site.ann', String(top.id)); } catch (e) {} annBox.replaceChildren(); } }, 'Dismiss'))));
    }).catch(() => {});
    checkPatches(); checkAnn(); A.every(() => { checkPatches(); checkAnn(); }, 30000);   // new patches / announcements appear on their own while the hub is open
    let before = null;
    const load = async () => {
      const r = await api.listPosts({ category: cat === 'all' ? null : cat, before });
      if (!before) { (r.pinned || []).forEach(p => list.append(postCard(p))); if (!r.posts.length && !(r.pinned || []).length) list.append(h('div', { class: 'empty' }, 'No posts here yet. Be the first!')); }
      r.posts.forEach(p => list.append(postCard(p)));
      if (r.posts.length) before = r.posts[r.posts.length - 1].created_at;
      moreWrap.replaceChildren(...(r.more ? [h('button', { class: 'btn', onclick: () => load().catch(A.fail) }, 'Load more')] : []));
    };
    await load();
  };
  function newPost() {
    A.setTitle('New post');
    const f = A.form([{ name: 'category', label: 'Where does it belong?', type: 'select', options: CATS.slice(1), value: A.query.get('c') || 'general' }, { name: 'title', label: 'Title', max: 120 }, { name: 'body', label: 'What do you want to say?', type: 'textarea', max: 5000 }], 'Post', async v => {
      if (!v.title.trim() || !v.body.trim()) throw new Error('Add a title and some text');
      const p = await api.createPost(v); A.go('#/hub/post/' + p.id); });
    A.render(h('div', { class: 'card mid' }, h('a', { href: '#/hub', class: 'small' }, '← Back to the hub'), h('h2', null, 'New post'), f));
  }
  async function postPage(id) {
    const p = await api.getPost(id);
    if (!p) return A.render(h('div', { class: 'empty' }, h('h2', null, 'That post is gone'), h('a', { class: 'btn', href: '#/hub' }, 'Back to the hub')));
    A.setTitle(p.title);
    const isAdmin = S.profile && S.profile.is_admin, mine = p.author.id === meId();
    const likeBtn = h('button', { class: 'like' + (p.liked ? ' on' : ''), onclick: async () => { try { const r = await api.toggleLike(p.id); p.liked = r.liked; p.like_count = r.count; paint(); } catch (e) { A.fail(e); } } });
    const paint = () => { likeBtn.className = 'like' + (p.liked ? ' on' : ''); likeBtn.textContent = (p.liked ? '♥ ' : '♡ ') + p.like_count; }; paint();
    const cbox = h('div'); const cform = h('div');
    const draw = async () => {
      const cs = await api.listComments(p.id);
      const tops = cs.filter(c => !c.parent_id), kids = pid => cs.filter(c => c.parent_id === pid);
      const one = (c, reply) => h('div', { class: 'comment' + (reply ? ' reply' : '') },
        h('div', { class: 'meta' }, A.who(c.author), h('span', null, A.ago(c.created_at))), h('div', { class: 'body', style: 'margin:6px 0' }, c.body),
        h('div', null, !reply ? h('button', { class: 'linkbtn', onclick: () => replyTo(c) }, 'Reply') : null, c.author.id !== meId() ? h('button', { class: 'linkbtn', onclick: () => reportDlg('comment', c.id) }, 'Report') : null,
          (c.author.id === meId() || isAdmin) ? h('button', { class: 'linkbtn', onclick: () => ask('Delete comment?', 'This cannot be undone.', 'Delete', async () => { await api.deleteComment(c.id); draw(); }) }, 'Delete') : null));
      cbox.replaceChildren(h('h3', null, cs.length + (cs.length === 1 ? ' comment' : ' comments')), ...tops.map(c => h('div', null, one(c), ...kids(c.id).map(k => one(k, true)))));
    };
    const box = (parentId, label) => A.form([{ name: 'body', label, type: 'textarea', max: 2000 }], parentId ? 'Reply' : 'Comment', async v => {
      if (!v.body.trim()) throw new Error('Write something first'); await api.addComment(p.id, v.body, parentId || null); await draw(); mainForm(); });
    const mainForm = () => cform.replaceChildren(box(null, 'Add a comment'));
    const replyTo = c => A.modal(h('div', null, h('h2', null, 'Reply to ' + (c.author.display_name || c.author.username)), h('p', { class: 'muted small body' }, c.body.slice(0, 160)), A.form([{ name: 'body', label: 'Your reply', type: 'textarea', max: 2000 }], 'Reply', async v => { if (!v.body.trim()) throw new Error('Write something first'); await api.addComment(p.id, v.body, c.id); A.closeModal(); draw(); })));
    A.render(h('div', { class: 'mid' }, h('a', { href: '#/hub', class: 'small' }, '← Back to the hub'),
      h('div', { class: 'card', style: 'margin-top:10px' }, h('div', { class: 'meta' }, p.pinned ? h('span', { class: 'pill pin' }, 'Pinned') : null, h('span', { class: 'pill' }, catName(p.category)), A.who(p.author), h('span', null, A.ago(p.created_at))),
        h('h1', { style: 'font-size:28px;margin:10px 0' }, p.title), (() => { const lo = linkOnly(p.body); return lo ? h('a', Object.assign({ class: 'btn primary', href: lo.href }, lo.ext ? { target: '_blank', rel: 'noopener noreferrer' } : {}), 'Open') : h('div', { class: 'body' }, p.body); })(),
        h('div', { class: 'row', style: 'margin-top:14px' }, likeBtn, !mine ? h('button', { class: 'linkbtn', onclick: () => reportDlg('post', p.id) }, 'Report') : null,
          (mine || isAdmin) ? h('button', { class: 'linkbtn', onclick: () => ask('Delete post?', 'The post and its comments will be removed.', 'Delete', async () => { await api.deletePost(p.id); A.go('#/hub'); }) }, 'Delete') : null,
          isAdmin ? h('button', { class: 'linkbtn', onclick: async () => { await api.pinPost(p.id, !p.pinned); A.route(); } }, p.pinned ? 'Unpin' : 'Pin') : null)),
      h('div', { class: 'card', style: 'margin-top:14px' }, cbox, h('div', { style: 'margin-top:14px' }, cform))));
    await draw(); mainForm();
  }

  /* ---------- profile ---------- */
  const COLORS = ['#7b2fff', '#b04bff', '#ff4b9a', '#ff7a45', '#2fb8ff', '#2fd58a', '#e0b62f', '#8892a6'];
  R.u = async segs => {
    const name = segs[0]; const u = await api.getProfile(name);
    if (!u) return A.render(h('div', { class: 'empty' }, h('h2', null, 'No one with that name'), h('a', { class: 'btn', href: '#/friends' }, 'Find people')));
    A.setTitle(u.display_name || u.username);
    const mine = u.id === meId(); const card = h('div', { class: 'card mid' });
    A.render(card);
    const head = () => h('div', { class: 'row', style: 'gap:16px;margin-bottom:14px' }, A.avatar(u, 'lg'), h('div', null, h('h1', { style: 'font-size:28px;margin:0' }, u.display_name || u.username, A.badge(u)), h('div', { class: 'muted' }, '@' + u.username + ' · joined ' + A.date(u.created_at))));
    if (mine) {
      let color = u.avatar_color;
      const sw = h('div', { class: 'row', style: 'margin-bottom:12px' }, COLORS.map(c => h('button', { type: 'button', 'aria-label': 'Colour ' + c, style: 'width:30px;height:30px;border-radius:50%;border:2px solid ' + (c === color ? '#fff' : 'transparent') + ';background:' + c + ';cursor:pointer', onclick: ev => { color = c; [...sw.children].forEach(b => b.style.borderColor = 'transparent'); ev.currentTarget.style.borderColor = '#fff'; } })));
      card.append(head(), h('h3', null, 'Edit your profile'), h('label', null, 'Avatar colour'), sw,
        A.form([{ name: 'display_name', label: 'Display name', value: u.display_name, max: 40 }, { name: 'bio', label: 'About you (what you play, your setup…)', type: 'textarea', value: u.bio, max: 300 }], 'Save', async v => { await api.updateProfile({ display_name: v.display_name, bio: v.bio, avatar_color: color }); await A.refreshState(); A.toast('Saved'); A.route(); }));
      return;
    }
    const fs = await api.friendStatus(u.id); const blocked = (await api.listFriends()).blocked.some(b => b.id === u.id || (b.user && b.user.id === u.id));
    const row = h('div', { class: 'row' });
    const act = (label, fn, cls) => h('button', { class: 'btn ' + (cls || ''), onclick: async () => { try { await fn(); A.route(); } catch (e) { A.fail(e); } } }, label);
    if (blocked) row.append(h('span', { class: 'muted' }, 'You have blocked this person.'), act('Unblock', () => api.unblock(u.id)));
    else {
      if (fs.state === 'none') row.append(act('Add friend', async () => { await api.sendRequest(u.id); A.toast('Request sent'); }, 'primary'));
      if (fs.state === 'sent') row.append(h('span', { class: 'pill' }, 'Request sent'), act('Cancel', () => api.removeFriendship(fs.id)));
      if (fs.state === 'received') row.append(act('Accept request', () => api.respondRequest(fs.id, true), 'primary'), act('Decline', () => api.respondRequest(fs.id, false)));
      if (fs.state === 'friends') row.append(h('a', { class: 'btn primary', href: '#/messages/' + u.username }, 'Message'), act('Unfriend', () => api.removeFriendship(fs.id)));
      row.append(h('button', { class: 'btn', onclick: () => reportDlg('user', u.id) }, 'Report'), h('button', { class: 'btn', onclick: () => ask('Block ' + u.username + '?', 'They will not be able to message you or send a friend request, and you will be unfriended.', 'Block', async () => { await api.block(u.id); A.route(); }) }, 'Block'));
    }
    card.append(head(), u.bio ? h('p', { class: 'body' }, u.bio) : h('p', { class: 'muted' }, 'No bio yet.'), row);
  };

  /* ---------- friends ---------- */
  R.friends = async () => {
    A.setTitle('Friends');
    const lists = h('div'); const results = h('div');
    const draw = async () => {
      const d = await api.listFriends(); await A.refreshState();
      const person = (u, ...btns) => h('div', { class: 'list-row' }, h('div', { class: 'grow' }, A.who(u)), ...btns);
      const B = (t, fn, cls) => h('button', { class: 'btn small ' + (cls || ''), onclick: async () => { try { await fn(); await draw(); } catch (e) { A.fail(e); } } }, t);
      lists.replaceChildren(
        d.incoming.length ? h('div', { class: 'card', style: 'margin-bottom:14px' }, h('h3', null, 'Friend requests'), d.incoming.map(r => person(r.user, B('Accept', () => api.respondRequest(r.id, true), 'primary'), B('Decline', () => api.respondRequest(r.id, false))))) : null,
        h('div', { class: 'card', style: 'margin-bottom:14px' }, h('h3', null, 'Your friends (' + d.friends.length + ')'), d.friends.length ? d.friends.map(r => person(r.user, h('a', { class: 'btn small primary', href: '#/messages/' + r.user.username }, 'Message'), B('Unfriend', () => api.removeFriendship(r.id)))) : h('p', { class: 'muted' }, 'No friends yet. Search above, or say hi in the ', h('a', { href: '#/hub' }, 'hub'), '.')),
        d.outgoing.length ? h('div', { class: 'card', style: 'margin-bottom:14px' }, h('h3', null, 'Waiting for a reply'), d.outgoing.map(r => person(r.user, B('Cancel', () => api.removeFriendship(r.id))))) : null,
        d.blocked.length ? h('div', { class: 'card' }, h('h3', null, 'Blocked'), d.blocked.map(b => { const u = b.user || b; return person(u, B('Unblock', () => api.unblock(u.id))); })) : null);
    };
    const search = h('input', { type: 'search', placeholder: 'Search by username…', 'aria-label': 'Search people', maxlength: 20, autocomplete: 'off' });
    let t; search.addEventListener('input', () => { clearTimeout(t); t = setTimeout(async () => {
      const q = search.value.trim(); if (!q) return results.replaceChildren();
      try { const us = await api.searchUsers(q); results.replaceChildren(h('div', { class: 'card', style: 'margin-top:10px' }, us.length ? us.map(u => h('div', { class: 'list-row' }, h('div', { class: 'grow' }, A.who(u)), h('a', { class: 'btn small', href: '#/u/' + u.username }, 'View'))) : h('p', { class: 'muted', style: 'margin:0' }, 'No one found.'))); } catch (e) { A.fail(e); } }, 250); });
    A.render(h('div', { class: 'mid' }, h('h1', { style: 'font-size:30px' }, 'Friends'), h('div', { class: 'field' }, search), results, h('div', { style: 'margin-top:18px' }, lists)));
    await draw();
  };

  /* ---------- messages ---------- */
  R.messages = async segs => {
    A.setTitle('Messages');
    const withName = segs[0]; let other = null;
    if (withName) { other = await api.getProfile(withName); if (!other) return A.go('#/messages'); }
    const convs = await api.conversations();
    const list = h('div', { class: 'convs' }, convs.length ? convs.map(c => h('a', { class: 'conv' + (other && other.id === c.user.id ? ' on' : ''), href: '#/messages/' + c.user.username }, A.avatar(c.user, 'sm'), h('div', { class: 't' }, h('div', null, c.user.display_name || c.user.username), h('div', { class: 'last' }, (c.last.sender_id === meId() ? 'You: ' : '') + c.last.body)), c.unread ? h('span', { class: 'badge' }, c.unread) : null)) : h('div', { class: 'empty small' }, 'No conversations yet.'));
    let pane;
    if (!other) pane = h('div', { class: 'thread' }, h('div', { class: 'empty', style: 'margin:auto' }, h('p', null, 'Pick a conversation, or message a friend from your '), h('a', { class: 'btn', href: '#/friends' }, 'friends list')));
    else {
      const bubbles = h('div', { class: 'bubbles', 'aria-live': 'polite' }); let lastCount = -1;
      const input = h('input', { type: 'text', maxlength: 2000, placeholder: 'Write a message…', 'aria-label': 'Message' });
      const err = h('div');
      const pull = async () => {
        const ms = await api.messages(other.id); if (ms.length === lastCount) return; const stick = bubbles.scrollTop + bubbles.clientHeight >= bubbles.scrollHeight - 40 || lastCount < 0; lastCount = ms.length;
        bubbles.replaceChildren(...ms.map(m => h('div', { class: 'bubble' + (m.mine ? ' mine' : '') }, m.body, h('time', null, A.ago(m.created_at)))));
        if (!ms.length) bubbles.append(h('div', { class: 'empty small' }, 'Say hello to ' + (other.display_name || other.username) + '!'));
        if (stick) bubbles.scrollTop = bubbles.scrollHeight; await api.markRead(other.id); A.refreshState().catch(() => {});
      };
      const send = async ev => { ev.preventDefault(); const v = input.value.trim(); if (!v) return; err.replaceChildren(); try { await api.sendMessage(other.id, v); input.value = ''; await pull(); } catch (e) { if (e.code === 'other_device') return A.fail(e); err.replaceChildren(h('div', { class: 'msg err', style: 'margin:0 10px' }, e.message)); } };
      pane = h('div', { class: 'thread' }, h('div', { class: 'thread-head' }, A.who(other)), bubbles, err, h('form', { class: 'compose', onsubmit: send }, input, h('button', { class: 'btn primary', type: 'submit' }, 'Send')));
      await pull(); A.every(() => pull().catch(() => {}), 4000);
    }
    A.render(h('h1', { style: 'font-size:30px' }, 'Messages'), h('div', { class: 'chat' }, list, pane));
  };

  /* ---------- play ---------- */
  R.play = async () => {
    A.setTitle('Play');
    const bar = h('div', { class: 'loadbar' }, h('i')); const status = h('p', { class: 'muted center' }, 'Preparing your instrument…');
    A.render(h('div', { class: 'card narrow center' }, h('h2', null, 'Opening the instrument'), status, bar, h('p', { class: 'small muted' }, 'Tip: use Chrome or Edge to play with a MIDI keyboard.')));
    // Coming back from Stripe's card / Apple Pay page: use the new card, take the first £5, then carry on into the instrument.
    { const cardId = A.query.get('card'); if (cardId) {
      status.textContent = 'Taking your first £5…'; history.replaceState(null, '', '#/play');
      try { await api.upgradeNow(cardId); } catch (e) { status.textContent = (e && e.message) || 'The payment did not go through.'; await new Promise(r => setTimeout(r, 2500)); }
    } }
    // Back from a full checkout: wait a few seconds for the payment to be recorded, then load the full instrument.
    if (A.query.get('paid')) {
      status.textContent = 'Confirming your payment…'; history.replaceState(null, '', '#/play');
      for (let i = 0; i < 12; i++) { try { const sb = await api.getSubscription(); if (sb && sb.status === 'active') break; } catch (e) {} await new Promise(r => setTimeout(r, 1500)); }
    }
    let url = null, src = null, srcdoc = null, blobUrl = null;
    if (A.offlinePlay) {                       // no signal: use the saved copy (paying members and Ambassadors, 14 day pass)
      srcdoc = await A.offline.load(); if (!srcdoc) { A.render(h('div', { class: 'card narrow center' }, h('h2', null, 'Not saved on this device'), h('p', { class: 'muted' }, 'Open the instrument once while online and it will be ready for next time.'))); return; }
    } else { url = await api.instrumentUrl(); src = url; }
    if (!A.offlinePlay && C.mode !== 'mock') {
      const res = await fetch(url); if (!res.ok) throw new Error('Could not load the instrument (' + res.status + ')');
      const total = +res.headers.get('content-length') || 0, rd = res.body.getReader(), parts = []; let got = 0;
      for (;;) { const { done, value } = await rd.read(); if (done) break; parts.push(value); got += value.length; if (total) bar.firstChild.style.width = Math.round(got / total * 100) + '%'; status.textContent = 'Loading sounds… ' + (got / 1048576).toFixed(1) + ' MB'; }
      srcdoc = await new Blob(parts, { type: 'text/html' }).text(); src = null;
      if (A.offline.eligible(S.profile)) A.offline.save(srcdoc, S.profile).catch(() => {});
    }
    if (!A.offlinePlay) try { const sl = await api.getSetlist(); if (sl && sl.data && localStorage.getItem('site.setv') !== String(sl.v)) { Object.keys(sl.data).forEach(k => { if (!k.startsWith('psb.') || k === 'psb.did') return;
        if (k === 'psb.songs') { let mine = []; try { mine = JSON.parse(localStorage.getItem('psb.songs') || '[]'); } catch (x) {} let pub = []; try { pub = JSON.parse(sl.data[k]); } catch (x) {} const ids = new Set(pub.map(x => x.id)); pub.forEach(x => { x.folder = 'zen'; }); localStorage.setItem(k, JSON.stringify(pub.concat(mine.filter(x => !ids.has(x.id))))); }
        else if (k === 'psb.curSong') { if (!A.autoSong) localStorage.setItem(k, sl.data[k]); }
        else localStorage.setItem(k, sl.data[k]); }); localStorage.setItem('site.setv', String(sl.v)); } } catch (e) {}
    if (!A.offlinePlay) try { const sl2 = await api.getSetlist(); let pub = []; try { pub = JSON.parse((sl2 && sl2.data && sl2.data['psb.songs']) || '[]'); } catch (x) {} const ids = new Set(pub.map(x => x.id)); let all = []; try { all = JSON.parse(localStorage.getItem('psb.songs') || '[]'); } catch (x) {}
      if (ids.size && all.length) { all.forEach(x => { if (ids.has(x.id)) x.folder = 'zen'; else if (!x.folder) x.folder = 'user'; }); localStorage.setItem('psb.songs', JSON.stringify(all)); } } catch (e) {}
    try { const d = A.ownerVersion ? (A.ownerVersion = false, {}) : (window.PSB_DEFAULTS || {}); Object.keys(d).forEach(k => { localStorage.setItem(k, d[k]); }); } catch (e) {}
    let firstRun = false;
    try { const ALL = ["purplegrand","purpleep2","polypad","multistrings","dminus22","zdkstrings","synbrass2","80spopbrass"]; const cur = localStorage.getItem('psb.off'); let arr = null; try { arr = JSON.parse(cur); } catch (x) {}
      firstRun = !A.autoSong && (cur === null || (Array.isArray(arr) && ALL.every(id => arr.includes(id))));
      if (firstRun) localStorage.setItem('psb.off', JSON.stringify(ALL)); } catch (e) {}
    // The instrument loads each sound's audio on demand: it asks this page, which checks the plan and returns just that sound.
    window.__psbSound = async id => {
      const cache = (A.offline && A.offline.eligible(S.profile)) || !!window.__psbPlugin;
      if (A.offlinePlay) { const d = await A.offline.sound(id); if (d) return d; throw new Error('That sound is not saved on this device'); }
      try {
        const res = await fetch(await api.soundUrl(id)); if (!res.ok) throw new Error('sound ' + res.status);
        const samples = (await res.json()).samples;
        if (cache) A.offline.saveSound(id, samples);
        return samples;
      } catch (e) { const d = cache ? await A.offline.sound(id) : null; if (d) return d; throw e; }
    };
    document.body.classList.add('playing');
    const wrap = h('div', { class: 'play-wrap' }, h('div', { class: 'play-bar' }, h('b', null, C.siteName), h('span', { class: 'muted grow' }, 'One device at a time: signing in elsewhere will end this session.'),
      h('a', { class: 'btn small', href: '#/hub' }, 'Hub'), h('button', { class: 'btn small', onclick: () => leave('#/account') }, 'Account')),
      h('iframe', Object.assign(srcdoc !== null ? { srcdoc } : { src }, { title: 'Purple SoundBank', allow: 'midi; autoplay; fullscreen; microphone; speaker-selection; local-network-access; display-capture', allowfullscreen: 'true' })));
    const leave = to => { cleanup(); A.go(to); };
    const cleanup = () => { wrap.remove(); document.body.classList.remove('playing'); if (blobUrl) URL.revokeObjectURL(blobUrl); window.removeEventListener('hashchange', cleanup); };
    window.addEventListener('hashchange', cleanup);
    document.body.append(wrap);
    // A padlocked sound in the instrument asks the website to move this member onto a full plan (pay £5 now, free month ends).
    const onMsg = ev => {
      if (!ev.data || ev.data.psb !== 'upgrade' || document.getElementById('upgrade-box')) return;
      const note = h('p', { class: 'small muted', style: 'min-height:1.2em' }, '');
      let stop = false;
      const finish = () => { stop = true; box.remove(); window.removeEventListener('message', onMsg); cleanup(); R.play(); };
      const go = h('button', { class: 'btn primary', onclick: async () => {
        go.disabled = true; note.textContent = 'Taking payment…';
        const tab = window.open('', '_blank');   // opened straight from the tap so the browser allows it; the payment page loads into it
        try {
          const r = await api.upgradeNow();
          if (r && r.needCard) {
            if (tab) { tab.location.href = r.url; note.textContent = 'Finish paying in the new tab. This page unlocks by itself when it is done.'; }
            else { location.href = r.url; return; }
            for (let i = 0; i < 200 && !stop; i++) { await new Promise(x => setTimeout(x, 3000)); if (stop) return; try { const sb = await api.getSubscription(); if (sb && sb.status === 'active') { try { tab.close(); } catch (e) {} return finish(); } } catch (e) {} }
            return;
          }
          if (tab) { try { tab.close(); } catch (e) {} }
          finish();
        } catch (e) { if (tab) { try { tab.close(); } catch (x) {} } note.textContent = (e && e.message) || 'That did not work. Please try again.'; go.disabled = false; }
      } }, 'Pay £5 and unlock everything');
      const no = h('button', { class: 'btn', onclick: () => { stop = true; box.remove(); } }, 'Not now');
      const box = h('div', { id: 'upgrade-box', style: 'position:fixed;inset:0;z-index:99999;background:rgba(0,0,0,.78);display:flex;align-items:center;justify-content:center;padding:16px' },
        h('div', { class: 'card narrow center' }, h('h2', null, 'Unlock the new sounds and the DAW link'),
          h('p', null, 'Start your full plan now: £5 is charged today and your free month ends. You get every sound, including the new basses, the link to your DAW, and every update from now on.'),
          h('div', { class: 'row', style: 'justify-content:center;gap:10px' }, go, no), note));
      document.body.append(box);
    };
    window.addEventListener('message', onMsg);
    window.addEventListener('hashchange', () => window.removeEventListener('message', onMsg), { once: true });
    try { const fr3 = wrap.querySelector('iframe'); const putIO = () => { try { const d = fr3.contentDocument; if (!d || !d.body || d.__io || !d.getElementById('saveas')) return; d.__io = true; const sc = d.createElement('script'); sc.textContent = window.PSB_SONGIO; d.body.append(sc); } catch (e) {} }; fr3.addEventListener('load', () => { putIO(); setTimeout(putIO, 800); }); setTimeout(putIO, 1500); } catch (e) {}
    // In the plugin the instrument always keeps its one full-size layout (1180 x 944) and is scaled as a picture, so shrinking or enlarging the plugin window never changes how it looks.
    if (window.__psbPlugin) { try {
      const frp = wrap.querySelector('iframe'), BW = 1180, BH = 944;
      frp.style.cssText += ';position:absolute;left:0;top:0;width:' + BW + 'px;height:' + BH + 'px;flex:none;transform-origin:0 0;';
      const scaleIt = () => { const s = Math.min(window.innerWidth / BW, window.innerHeight / BH); frp.style.transform = 'scale(' + s + ')'; };
      scaleIt(); window.addEventListener('resize', scaleIt); setInterval(scaleIt, 700);
      frp.addEventListener('load', () => { scaleIt(); try { const w = frp.contentWindow, d = frp.contentDocument; Object.defineProperty(w, '__psbSetScale', { value: () => {}, configurable: true, writable: true }); w.__psbZoom = 1; d.body.style.zoom = 1; } catch (e) {} });
    } catch (e) {} }
    try { const fr1 = wrap.querySelector('iframe'); const fitIn = () => { try { const d = fr1.contentDocument, w = fr1.contentWindow; if (!d || !d.body) return; if (w.__psbZoom) return; const z = parseFloat(d.body.style.zoom) || 1; const nat = d.documentElement.scrollHeight / z, vh = w.innerHeight; const target = nat > vh + 2 ? Math.max(0.55, Math.floor(vh / nat * 1000) / 1000) : 1; if (Math.abs(target - z) > 0.004) d.body.style.zoom = target; } catch (e) {} }; let ft = null; const soon = () => { clearTimeout(ft); ft = setTimeout(fitIn, 120); }; fr1.addEventListener('load', () => { soon(); try { fr1.contentWindow.addEventListener('resize', soon); const mid = fr1.contentDocument.querySelector('.mid'); if (mid) new MutationObserver(soon).observe(mid, { attributes: true, attributeFilter: ['class'] }); } catch (e) {} }); setTimeout(soon, 1500); } catch (e) {}
    { const auto = A.autoSong; A.autoSong = false; let tries = 0; const fr = wrap.querySelector('iframe'); const iv = setInterval(() => { try { const d = fr.contentDocument; const pb = d && [...d.querySelectorAll('button')].find(b => b.textContent.trim() === 'Perform'); if (pb) pb.click(); if (firstRun && !auto) { if (pb) clearInterval(iv); return; } const w = fr.contentWindow; if (pb && w && typeof w.__psbPickSong === 'function') { if (auto) w.__psbRecallCurrent(); else w.__psbPickSong(/^basic worship$/i); clearInterval(iv); return; }
        const row = auto ? (d && d.querySelector('.song.on')) : (d && [...d.querySelectorAll('.song')].find(x => { const n = x.querySelector('.nm'); return n && /^\s*basic worship\s*$/i.test(n.textContent); })); if (row) { if (auto || !row.classList.contains('on')) row.click(); clearInterval(iv); } } catch (e) {} if (++tries > 40) clearInterval(iv); }, 500); }
  };

  /* ---------- Admin: people and who is online ---------- */
  R.people = async () => {
    if (!(S.profile && S.profile.is_admin)) return A.go('#/hub');
    A.setTitle('Members');
    const sum = h('div', { class: 'row', style: 'gap:10px;flex-wrap:wrap;margin-bottom:14px' }), onl = h('div'), all = h('div');
    const q = h('input', { type: 'text', placeholder: 'Search name or email', style: 'width:100%;margin-bottom:10px' });
    let rows = [], plan = 'all';
    const chips = h('div', { class: 'tabs', style: 'margin:0 0 10px' });
    const PLANS = [['all', 'Everyone'], ['trialing', 'Free month (demo)'], ['active', 'Paying'], ['past_due', 'Payment failed'], ['none', 'No plan']];
    const planOf = r => (r.status === 'trialing' || r.status === 'active' || r.status === 'past_due') ? r.status : 'none';
    const stat = (n, label, hot) => h('div', { class: 'card', style: 'padding:10px 16px;min-width:120px' + (hot ? ';border-color:#22d36b' : '') }, h('div', { style: 'font-size:26px;font-weight:700' + (hot ? ';color:#22d36b' : '') }, String(n)), h('div', { class: 'small muted' }, label));
    const pill = r => { const s = planOf(r); const t = { trialing: 'Free month', active: 'Paying', past_due: 'Payment failed', none: 'No plan' }[s]; const col = { trialing: '#ffd23f', active: '#22d36b', past_due: '#ff5d6c', none: '#888' }[s]; return h('span', { class: 'pill', style: 'color:' + col + ';border-color:' + col }, t + (s === 'trialing' && r.trial_end ? ' \u00b7 ends ' + new Date(r.trial_end).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }) : '')); };
    const row = r => h('div', { class: 'list-row', style: 'gap:10px' },
      h('span', { title: r.online ? 'Online now' : 'Offline', style: 'width:10px;height:10px;border-radius:50%;flex:none;background:' + (r.online ? '#22d36b;box-shadow:0 0 8px #22d36b' : '#444') }),
      h('div', { class: 'grow' }, h('a', { href: '#/u/' + r.username }, r.display_name || r.username), r.ambassador ? ' ★' : '', h('div', { class: 'small muted' }, '@' + r.username + (r.email ? ' · ' + r.email : ''))),
      pill(r), h('div', { class: 'small muted', style: 'text-align:right;min-width:110px' }, r.online ? 'online now' : (r.last_seen ? 'seen ' + A.ago(r.last_seen) : 'never opened'), h('div', null, 'joined ' + A.ago(r.created_at))));
    const paint = () => {
      const t = q.value.trim().toLowerCase(); const hit = r => (plan === 'all' || planOf(r) === plan) && (!t || (r.username + ' ' + (r.display_name || '') + ' ' + (r.email || '')).toLowerCase().includes(t));
      const on = rows.filter(r => r.online && hit(r)), rest = rows.filter(r => !r.online && hit(r));
      sum.replaceChildren(stat(rows.filter(r => r.online).length, 'online now', true), stat(rows.length, 'signed up'), stat(rows.filter(r => planOf(r) === 'trialing').length, 'free month (demo)'), stat(rows.filter(r => planOf(r) === 'active').length, 'paying'), stat(rows.filter(r => planOf(r) === 'past_due').length, 'payment failed'));
      chips.replaceChildren(...PLANS.map(p => h('a', { class: 'tab' + (plan === p[0] ? ' on' : ''), href: '#/people', onclick: e => { e.preventDefault(); plan = p[0]; paint(); } }, p[1] + ' (' + (p[0] === 'all' ? rows.length : rows.filter(r => planOf(r) === p[0]).length) + ')')));
      onl.replaceChildren(h('h3', { style: 'margin:6px 0' }, 'Online now (' + on.length + ')'), ...(on.length ? on.map(row) : [h('div', { class: 'empty' }, 'Nobody online right now.')]));
      all.replaceChildren(h('h3', { style: 'margin:16px 0 6px' }, 'Everyone else (' + rest.length + ')'), ...(rest.length ? rest.map(row) : [h('div', { class: 'empty' }, 'No one else.')]));
    };
    const load = async () => { try { rows = await api.adminPeople(); paint(); } catch (e) { onl.replaceChildren(h('div', { class: 'empty' }, 'Could not load: ' + ((e && e.message) || 'error'))); } };
    q.addEventListener('input', paint);
    A.render(h('div', { class: 'mid' }, h('h1', { style: 'font-size:30px' }, 'Members'), h('p', { class: 'small muted' }, 'Updates every 5 seconds. Online means the hub was open in the last 90 seconds.'), sum, chips, q, onl, all));
    await load(); A.timers.push(setInterval(load, 5000));
  };

  /* ---------- Ambassadors: private room + group chats ---------- */
  function chatBox(load, send, del) {
    const list = h('div', { style: 'display:flex;flex-direction:column;gap:10px;max-height:55vh;overflow-y:auto;padding:4px 2px' });
    const ta = h('textarea', { rows: 2, maxlength: 2000, placeholder: 'Write a message…', style: 'width:100%' });
    let last = '', busy = false;
    const draw = async force => {
      let rows; try { rows = await load(); } catch (e) { return; }
      const sig = rows.map(r => r.id).join(','); if (sig === last && !force) return; last = sig;
      const atEnd = list.scrollHeight - list.scrollTop - list.clientHeight < 80;
      list.replaceChildren(...(rows.length ? rows.map(m => h('div', { class: 'card', style: 'padding:10px 14px' + (m.mine ? ';border-color:var(--glow)' : '') },
        h('div', { class: 'meta' }, A.who(m.author), h('span', null, A.ago(m.created_at)), (m.mine || (S.profile && S.profile.is_admin)) ? h('button', { class: 'btn small', style: 'margin-left:auto', onclick: async () => { try { await del(m.id); draw(true); } catch (e) { A.fail(e); } } }, 'Delete') : null),
        h('div', { style: 'white-space:pre-wrap;margin-top:4px' }, m.body))) : [h('div', { class: 'empty' }, 'No messages yet. Say hi.')]));
      if (atEnd || force) list.scrollTop = list.scrollHeight;
    };
    const go = async () => { if (busy || !ta.value.trim()) return; busy = true; try { await send(ta.value); ta.value = ''; await draw(true); } catch (e) { A.fail(e); } busy = false; };
    ta.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); go(); } });
    const node = h('div', null, list, h('div', { style: 'margin-top:12px;display:flex;flex-direction:column;gap:8px' }, ta, h('div', null, h('button', { class: 'btn primary', onclick: go }, 'Send'))));
    return { node, start: async () => { await draw(true); A.timers.push(setInterval(() => draw(false), 5000)); } };
  }
  const gcPeople = async () => { const amb = await api.ambPeople(); let fr = []; try { fr = ((await api.listFriends()).friends || []).map(f => f.user); } catch (e) {} const seen = new Set(), out = []; amb.concat(fr).forEach(p => { if (p && !seen.has(p.id)) { seen.add(p.id); out.push(p); } }); return out; };
  R.ambassadors = async segs => {
    const isA = !!(S.profile && (S.profile.is_admin || A.isAmb(S.profile)));
    if (!isA && !(S.hasGc && (segs[0] === 'g' || segs[0] === 'groups'))) return A.go('#/hub');
    A.setTitle('Ambassadors');
    const tabs = on => h('div', { class: 'tabs', role: 'tablist' }, (isA ? h('a', { class: 'tab' + (on === 'room' ? ' on' : ''), href: '#/ambassadors' }, 'Everyone') : null), h('a', { class: 'tab' + (on === 'groups' ? ' on' : ''), href: '#/ambassadors/groups' }, 'Group chats'));
    const head = (sub, on) => [h('h2', { style: 'margin:0 0 4px' }, '★ Ambassadors'), h('p', { class: 'muted small', style: 'margin:0 0 12px' }, sub), tabs(on)];
    if (segs[0] === 'g') {                                   // one group chat
      const gid = Number(segs[1]); const gs = await api.gcList(); const g = gs.find(x => x.id === gid);
      if (!g) return A.render(h('div', { class: 'card mid' }, ...head('', 'groups'), h('div', { class: 'empty' }, 'That group is gone or you are not in it.')));
      const meOwner = g.members.some(m => m.is_owner && m.user.id === S.profile.id);
      const cb = chatBox(() => api.gcMessages(gid), b => api.gcSend(gid, b), id => api.gcDelete(id));
      const addBox = h('div');
      const people = await gcPeople(); const addable = people.filter(p => !g.members.some(m => m.user.id === p.id));
      if (meOwner && addable.length) { const sel = h('select', null, addable.map(p => h('option', { value: p.id }, p.display_name || p.username))); addBox.append(h('div', { class: 'row', style: 'gap:8px;margin-top:10px' }, sel, h('button', { class: 'btn small', onclick: async () => { try { await api.gcAdd(gid, sel.value); R.ambassadors(segs); } catch (e) { A.fail(e); } } }, 'Add')));}
      A.render(h('div', { class: 'card mid' }, ...head('A private group.', 'groups'),
        h('div', { class: 'row', style: 'justify-content:space-between;margin:6px 0 10px' }, h('h3', { style: 'margin:0' }, g.name), h('span', null, h('a', { class: 'btn small', href: '#/ambassadors/groups', style: 'margin-right:6px' }, 'All groups'), h('button', { class: 'btn small danger', onclick: async () => { try { await api.gcLeave(gid); A.go('#/ambassadors/groups'); } catch (e) { A.fail(e); } } }, 'Leave'))),
        h('p', { class: 'muted small', style: 'margin:0 0 10px' }, 'Members: ' + g.members.map(m => (m.user.display_name || m.user.username)).join(', ')), cb.node, addBox));
      return cb.start();
    }
    if (segs[0] === 'groups') {                              // group list + new group
      const gs = await api.gcList(); const people = isA ? await gcPeople() : [];
      const name = h('input', { type: 'text', maxlength: 60, placeholder: 'Group name' });
      const picks = people.map(p => ({ p, box: h('input', { type: 'checkbox' }) }));
      const make = async () => { try { const id = await api.gcCreate(name.value, picks.filter(x => x.box.checked).map(x => x.p.id)); A.go('#/ambassadors/g/' + id); } catch (e) { A.fail(e); } };
      A.render(h('div', { class: 'card mid' }, ...head('Group chats, just for Ambassadors.', 'groups'),
        gs.length ? gs.map(g => h('a', { class: 'post', href: '#/ambassadors/g/' + g.id }, h('h3', null, g.name), h('p', { class: 'muted small' }, g.members.length + ' members: ' + g.members.map(m => m.user.display_name || m.user.username).join(', ')))) : h('div', { class: 'empty' }, 'No groups yet. Start one below.'),
        isA ? h('h3', { style: 'margin:18px 0 8px' }, 'New group') : null, isA ? name : null,
        isA ? h('div', { style: 'margin:10px 0;display:flex;flex-direction:column;gap:6px' }, people.length ? picks.map(x => h('label', { style: 'display:flex;gap:8px;align-items:center' }, x.box, x.p.display_name || x.p.username)) : h('p', { class: 'muted small' }, 'No Ambassadors or friends to add yet. You can make the group now and add people later.')) : null,
        isA ? h('button', { class: 'btn primary', onclick: make }, 'Create group') : null));
      return;
    }
    const cb = chatBox(() => api.ambMessages(), b => api.ambSend(b), id => api.ambDelete(id));
    A.render(h('div', { class: 'card mid' }, ...head('A private room. Only Ambassadors can see this.', 'room'), cb.node));
    await cb.start();
  };

  /* ---------- one-tap export of this browser's instrument settings ---------- */
  /* ---------- PSB Bridge: the plugin that brings the hub's sounds into any DAW ---------- */
  R.bridge = async () => {
    A.setTitle('PSB Bridge');
    const REL = 'https://github.com/purplezenterian/purplesoundbank/releases/download/bridge-latest/';
    const dl = (label, file, sub) => h('a', { class: 'btn primary', href: REL + file, rel: 'noopener', style: 'display:block;text-align:center;padding:14px 18px' }, h('b', null, label), h('div', { class: 'small', style: 'opacity:.8;font-weight:400' }, sub));
    const out = h('p', { class: 'small', style: 'min-height:1.4em;margin:10px 0 0' }, '');
    const check = async () => {
      out.className = 'small muted'; out.textContent = 'Looking for the plugin…';
      for (let p = 48210; p <= 48219; p++) {
        const ok = await new Promise(res => { let w; try { w = new WebSocket('ws://127.0.0.1:' + p); } catch (e) { return res(false); } const t = setTimeout(() => { try { w.close(); } catch (e) {} res(false); }, 700); w.onopen = () => { clearTimeout(t); try { w.close(); } catch (e) {} res(true); }; w.onerror = () => { clearTimeout(t); res(false); }; });
        if (ok) { out.className = 'small'; out.style.color = '#4cf0a6'; out.textContent = 'Found it. The plugin is running in your DAW and ready to connect.'; return; }
      }
      out.className = 'small'; out.style.color = '#f0b64c'; out.textContent = 'Not found. Open your DAW, add PSB Bridge on a track, then press this again. If Chrome asks to allow access to devices on your network, press Allow.';
    };
    const li = (t, d) => h('li', { style: 'margin:0 0 10px' }, h('b', null, t), d ? h('div', { class: 'muted small' }, d) : null);
    A.render(h('div', { class: 'mid' },
      h('div', { class: 'center' }, h('h1', { style: 'font-size:clamp(28px,5vw,40px)' }, 'PSB Bridge'), h('p', { class: 'muted' }, 'Purple SoundBank inside your DAW. Sign in and play it exactly like the website.')),
      h('div', { class: 'card' }, h('h2', null, '1. Download'),
        h('div', { class: 'row', style: 'gap:12px;flex-wrap:wrap' }, dl('Download for Mac', 'PSB-Bridge-mac.zip', 'VST3 and Audio Unit · Intel and Apple chips'), dl('Download for Windows', 'PSB-Bridge-win.zip', 'VST3 · 64-bit')),
        h('p', { class: 'muted small', style: 'margin-top:12px' }, 'Works in Logic, Ableton Live, FL Studio, Cubase, Studio One, Reaper, Bitwig and any other DAW that takes VST3 or Audio Units. Pro Tools is not supported yet.')),
      h('div', { class: 'card' }, h('h2', null, '2. Install'),
        h('ol', { style: 'padding-left:20px;margin:0' }, li('Unzip the download'), li('Mac: double-click Install-PSB-Bridge.command', 'If your Mac blocks it, right-click it, choose Open, then Open again.'), li('Windows: double-click Install-PSB-Bridge.bat'), li('Restart your DAW and rescan plugins'))),
      h('div', { class: 'card' }, h('h2', null, '3. Use it'),
        h('ol', { style: 'padding-left:20px;margin:0' }, li('Add PSB Bridge as an instrument on a track in your DAW'), li('Open the plugin window and sign in with your Purple SoundBank account', 'It is the same instrument as the website, with the same sounds and updates.'), li('Play your MIDI. The sound comes out of the track, ready to mix', 'Keep the plugin window open while you play or bounce.'))),
      h('div', { class: 'card' }, h('h2', null, 'Good to know'),
        h('ul', { style: 'padding-left:20px;margin:0' }, li('Needs the full plan', 'The plugin is part of the paid plan. Free-month members can play on the website.'), li('One device at a time', 'It uses your normal sign-in, so signing in elsewhere ends the plugin session.'), li('Mac first', 'The plugin has the instrument inside on Mac now. Windows still plays through Chrome for the moment.')))));
  };

  R.export = async () => {
    A.setTitle('Export');
    const o = {}; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k.startsWith('psb.') && k !== 'psb.did') o[k] = localStorage.getItem(k); }
    const txt = JSON.stringify(o), ta = h('textarea', { rows: 8, style: 'width:100%' }); ta.value = txt;
    A.render(h('div', { class: 'card narrow center' }, h('h2', null, 'Your saved songs'), h('p', { class: 'muted' }, Object.keys(o).length + ' items found'),
      h('button', { class: 'btn', onclick: async () => { ta.select(); try { await navigator.clipboard.writeText(txt); } catch (e) { document.execCommand('copy'); } A.toast && A.toast('Copied'); } }, 'Copy'), (A.state && A.state.profile && A.state.profile.is_admin) || true ? h('button', { class: 'btn primary', style: 'margin-left:8px', onclick: async () => { try { await api.setSetlist(txt); alert('Published. Members get it next time they press Play.'); } catch (e) { A.fail(e); } } }, 'Publish to members') : null, h('button', { class: 'btn', style: 'margin-left:8px', onclick: async () => { try { await api.setNamedSetlist('jedzenti', txt); alert('Published as the JEDZENTI version.'); } catch (e) { A.fail(e); } } }, 'Publish as JEDZENTI version'), ta));
  };

  /* ---------- shareable set list links ---------- */
  const readSongs = () => { try { return JSON.parse(localStorage.getItem('psb.songs') || '[]'); } catch (e) { return []; } };
  R.mysongs = async () => {
    A.setTitle('My set lists');
    const songs = readSongs();
    A.render(h('h1', { style: 'font-size:30px' }, 'My set lists'),
      h('p', { class: 'muted' }, 'Copy a link to any set list, paste it in the hub, and anyone who opens it gets that exact patch. Save songs in the instrument first (Perform, then Save as).'),
      songs.length ? songs.map(s => h('div', { class: 'card list-row', style: 'margin-bottom:10px' }, h('div', { class: 'grow' }, h('b', null, s.name || 'Untitled')),
        h('button', { class: 'btn small primary', onclick: async e => { const b = e.target; b.disabled = true; try { const code = await api.createShare(s.name || 'Song', s); const url = location.origin + location.pathname + '#/s/' + code; try { await navigator.clipboard.writeText(url); A.toast('Link copied. Paste it in the hub.'); } catch (x) { prompt('Copy this link', url); } } catch (er) { A.fail(er); } finally { b.disabled = false; } } }, 'Copy link')))
      : h('div', { class: 'empty' }, 'No saved songs on this device yet. Open the instrument, go to Perform and save one.'));
  };
  R.s = async segs => {
    const r = await api.getShare(segs[0]);
    if (!r || !r.song) { A.toast('That link is not valid'); return A.go('#/hub'); }
    const songs = readSongs().filter(x => x.id !== r.song.id); songs.push(r.song);
    localStorage.setItem('psb.songs', JSON.stringify(songs)); localStorage.setItem('psb.curSong', JSON.stringify(r.song.id));
    A.autoSong = true; A.go('#/play');
  };

  R.jedzenti = async () => {
    let sl = await api.getNamedSetlist('jedzenti');
    if (!sl) { const g = await api.getSetlist(); sl = g && g.data; }
    if (!sl) { A.toast('That version is not published yet'); return A.go('#/hub'); }
    let mine = []; try { mine = JSON.parse(localStorage.getItem('psb.songs') || '[]'); } catch (x) {}
    let pub = []; try { pub = JSON.parse(sl['psb.songs'] || '[]'); } catch (x) {}
    const ids = new Set(pub.map(x => x.id));
    Object.keys(sl).forEach(k => { if (!k.startsWith('psb.') || k === 'psb.did') return; localStorage.setItem(k, sl[k]); });
    localStorage.setItem('psb.songs', JSON.stringify(pub.concat(mine.filter(x => !ids.has(x.id)))));
    A.ownerVersion = true; A.autoSong = true; A.go('#/play');
  };

  /* ---------- admin ---------- */
  R.admin = async () => {
    A.setTitle('Admin');
    const wrap = h('div', { class: 'mid' });
    const draw = async () => {
      const [rs, rp] = await Promise.all([api.adminResets(), api.adminReports()]);
      const B = (t, fn, cls) => h('button', { class: 'btn small ' + (cls || ''), onclick: async () => { try { await fn(); await draw(); await A.refreshState(); } catch (e) { A.fail(e); } } }, t);
      wrap.replaceChildren(h('h1', { style: 'font-size:30px' }, 'Admin'),
        h('div', { class: 'card', style: 'margin-bottom:14px' }, h('h3', null, 'Set list for members'), h('p', { class: 'small muted' }, 'Open #/export on your device, Copy, paste here, Publish. Members get it next time they press Play.'), (() => { const t = h('textarea', { rows: 4, style: 'width:100%' }); return h('div', null, t, h('button', { class: 'btn primary small', onclick: async () => { try { await api.setSetlist(t.value.trim()); alert('Published'); } catch (e) { A.fail(e); } } }, 'Publish')); })()),
        h('div', { class: 'card', style: 'margin-bottom:14px' }, h('h3', null, 'Device change requests (' + rs.length + ')'), h('p', { class: 'small muted' }, 'Members who lost or replaced a device. Approving frees their device slots so they can sign in on the new one.'),
          rs.length ? rs.map(r => h('div', { class: 'list-row' }, h('div', { class: 'grow' }, A.who(r.user), h('div', { class: 'small muted' }, (r.reason || 'No reason') + ' · ' + A.ago(r.created_at))), B('Approve', () => api.adminResolveReset(r.id, true), 'primary'), B('Decline', () => api.adminResolveReset(r.id, false)))) : h('p', { class: 'muted' }, 'Nothing waiting.')),
        h('div', { class: 'card' }, h('h3', null, 'Reports (' + rp.length + ')'), rp.length ? rp.map(r => h('div', { class: 'list-row' }, h('div', { class: 'grow' }, h('b', null, r.target_type + ' #' + r.target_id), h('div', { class: 'small' }, r.reason), h('div', { class: 'small muted' }, 'by ' + ((r.reporter && r.reporter.username) || '?') + ' · ' + A.ago(r.created_at))),
          r.target_type === 'post' ? h('a', { class: 'btn small', href: '#/hub/post/' + r.target_id }, 'Open') : r.target_type === 'user' ? h('a', { class: 'btn small', href: '#/u/' + (r.target_username || '') }, 'Open') : null, B('Resolve', () => api.adminResolveReport(r.id), 'primary'))) : h('p', { class: 'muted' }, 'No open reports.')));
    };
    A.render(wrap); await draw();
  };
})();
