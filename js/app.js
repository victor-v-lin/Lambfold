(() => {
  'use strict';
  const { STORIES, VERSES, BOOKS, ART } = window;
  const { LABS, LOGO, SUPPORT, appIcon } = window.VLIN, Data = window.LambData;
  const byId = new Map(STORIES.map(s => [s.id, s]));
  const $ = (sel, el = document) => el.querySelector(sel);
  const app = $('#app'), dock = $('#dock'), rail = $('#rail'), sheet = $('#sheet');
  const esc = v => String(v ?? '').replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[m]);

  /* ---------- saved on this device only ---------- */
  const read = (k, d = '') => { try { return localStorage.getItem('Lambfold_' + k) ?? d; } catch (_) { return d; } };
  const write = (k, v) => { try { localStorage.setItem('Lambfold_' + k, v); return true; } catch (_) { return false; } };
  const readJson = (k, d) => { try { return JSON.parse(read(k)) ?? d; } catch (_) { return d; } };
  const pick = (v, options, d) => options.includes(v) ? v : d;
  const forget = k => { try { localStorage.removeItem('Lambfold_' + k); } catch (_) { /* nothing to forget */ } };
  const lang0 = pick(read('lang'), ['en', 'zh'], /^zh/i.test(navigator.language || '') ? 'zh' : 'en');
  const state = {
    lang: lang0,
    trans: pick(read('trans'), ['bsb', 'cuv'], lang0 === 'zh' ? 'cuv' : 'bsb'),
    theme: pick(read('theme'), ['light', 'dark'], 'auto'),
    size: pick(read('size'), ['s', 'm', 'l'], 'm'),
    level: pick(read('level'), ['little', 'big'], 'little'),
    pace: pick(read('pace'), ['slow', 'normal'], 'slow'),
    done: [], saved: [], known: [], list: [], // Filled from the family's data below.
    place: (v => Array.isArray(v) && BOOKS[v[0] - 1]?.[2] >= v[1] && v[1] > 0 ? v : [43, 1])(readJson('place', null)),
    filter: 'all', made: {}, spark: Math.floor(Math.random() * window.SPARKS.length)
  };

  /* ---------- the family's data ---------- */
  let data = Data.clean(readJson('data', null));
  let owner = read('owner');                 // The account this copy belongs to, if any.
  let signedIn = read('signed') === '1';     // Remembered, so signed-in families sync from the start.
  function show() {
    for (const k of ['done', 'saved', 'known']) state[k] = Object.entries(data[k]).filter(([id, m]) => m[0] && byId.has(id)).sort((a, b) => a[1][1] - b[1][1]).map(([id]) => id);
    state.list = Object.entries(data.prayers).filter(([, p]) => !p.gone).map(([id, p]) => ({ id, ...p })).sort((a, b) => a.id < b.id ? 1 : -1);
  }
  // Another tab may have saved since, so combine with what is stored rather than overwrite it.
  function store() { data = Data.merge(data, readJson('data', null)); show(); const ok = write('data', JSON.stringify(data)); queueSync(); return ok; }
  const stamp = before => Math.max(Date.now(), (before || 0) + 1); // Always later than what it replaces, even if a clock is wrong.
  const mark = (k, id, on) => { data[k][id] = [on ? 1 : 0, stamp(data[k][id]?.[1])]; return store(); };
  const setPrayer = (id, p) => { data.prayers[id] = { ...p, at: stamp(data.prayers[id]?.at) }; return store(); };
  function bringOver() { // From the first version, before accounts. No times were kept, so anything newer wins.
    for (const k of ['done', 'saved', 'known']) { const v = readJson(k, null); if (Array.isArray(v)) v.forEach(id => { if (byId.has(id)) data[k][id] ||= [1, 1]; }); forget(k); }
    const v = readJson('prayers', null);
    if (Array.isArray(v)) v.forEach(x => { if (x && typeof x.text === 'string') data.prayers[String(x.id)] ||= { text: x.text, done: x.done ? 1 : 0, at: 1 }; });
    forget('prayers');
    data = Data.clean(data);
    write('data', JSON.stringify(data));
  }

  /* ---------- syncing ---------- */
  const auth = window.LambAuth || { enabled: false };
  const sync = { status: 'busy', busy: false, again: false, timer: 0, last: 0, stale: false };
  const syncText = () => ({ ok: L('Synced to your account', '已同步到你的帳號'), busy: L('Syncing…', '同步中……'), waiting: L('Waiting for a connection. Your changes are safe on this device.', '正在等待網路連線。你的變更已存在這部裝置上。'), denied: L('Your account isn’t accepting changes yet. They are safe on this device.', '你的帳號暫時無法儲存變更，不過都已存在這部裝置上。') })[sync.status];
  const syncLine = () => VLock.status() ? `<span class="sub">${VLock.status()}</span>` : sync.status === 'ok' ? `<span class="ready">${icon('check')} ${VLock.done()}</span>` : `<span class="sub">${syncText()}</span>`;
  function setSync(v) { sync.status = v; const el = $('#syncState'); if (el) el.innerHTML = syncLine(); }
  function queueSync(wait = 1500) { if (!auth.user) return; clearTimeout(sync.timer); sync.timer = setTimeout(syncNow, wait); }
  async function syncNow() {
    if (!auth.user || !VLock.isOpen) return;
    clearTimeout(sync.timer);
    if (sync.busy) { sync.again = true; return; }
    sync.busy = true; sync.again = false;
    const { uid } = auth.user, mine = () => auth.user?.uid === uid && owner === uid;
    let status = 'ok', agreed = null;
    try {
      await auth.exchange(uid, stored => {
        if (!mine()) throw new Error('switched');
        agreed = Data.merge(data, stored);
        return stored && Data.same(agreed, stored) ? null : agreed;
      });
      if (mine()) {
        sync.last = Date.now();
        const before = data;
        data = Data.merge(data, agreed); // Anything changed while waiting is kept.
        if (!Data.same(data, agreed)) sync.again = true;
        if (!Data.same(data, before)) { write('data', JSON.stringify(data)); show(); refresh(); }
      }
    } catch (e) {
      status = /permission-denied/.test(e?.code || '') ? 'denied' : 'waiting';
      if (mine() && status === 'waiting') sync.timer = setTimeout(syncNow, 30000);
    }
    sync.busy = false;
    if (mine()) setSync(status);
    if (auth.user && (!mine() || (sync.again && status === 'ok'))) queueSync(mine() ? 800 : 0);
  }
  // Show what arrived, but never in the middle of a story, a prayer being typed or something being read aloud.
  function refresh() {
    sync.stale = sheet.open || voice.on || document.activeElement?.tagName === 'INPUT';
    if (sync.stale || !['tonight', 'stories', 'pray', 'verses', 'grown-ups', 'goodnight'].includes(route.name)) return;
    const y = window.scrollY; render(); window.scrollTo(0, y);
  }
  document.addEventListener('focusout', () => { if (sync.stale) setTimeout(refresh, 400); }); // The pause lets a tap on a button land first.
  // Each account's data stays its own when people share a device.
  function claim(uid) {
    if (owner && owner !== uid) {
      write('data_' + owner, JSON.stringify(data));
      data = Data.clean(readJson('data_' + uid, null));
      forget('data_' + uid);
      write('data', JSON.stringify(data)); show();
      if (sheet.open) sheet.close();
    }
    owner = uid; write('owner', uid);
  }
  VLock.onchange = () => { if (auth.user) syncNow(); if (route.name === 'grown-ups') refresh(); };
  VLock.onleave = () => { clearTimeout(sync.timer); auth.user = null; };
  window.addEventListener('lambfold-auth', () => {
    if (auth.status === 'ready') { VNotify.user(auth.user && { uid: auth.user.uid, token: auth.token }); VLock.user(auth.user && { uid: auth.user.uid, email: auth.user.email, name: auth.user.name, verified: auth.user.verified, token: auth.token }); }
    if (auth.status === 'ready') { signedIn = Boolean(auth.user); write('signed', signedIn ? '1' : ''); }
    if (auth.user) { claim(auth.user.uid); setSync('busy'); syncNow(); }
    if (route.name === 'sign-in' && auth.user) { toast(L('You’re signed in', '已登入')); location.hash = 'grown-ups'; } else if (route.name === 'grown-ups') refresh();
  });
  window.addEventListener('storage', e => { if (e.key === 'Lambfold_data' && read('owner') === owner) { data = Data.merge(data, readJson('data', null)); show(); refresh(); } else if (e.key === 'Lambfold_owner') location.reload(); });
  document.addEventListener('visibilitychange', () => { if (auth.user && (document.hidden || Date.now() - sync.last > 30000)) syncNow(); });
  window.addEventListener('online', () => syncNow());

  /* ---------- words ---------- */
  const zh = () => state.lang === 'zh';
  const L = (en, cn) => zh() ? cn : en;
  const T = pair => pair[zh() ? 1 : 0];
  const verse = ref => VERSES[ref][state.trans === 'cuv' ? 1 : 0];
  const vlang = () => state.trans === 'cuv' ? 'lang="zh-Hant"' : 'lang="en"';
  const bookName = b => BOOKS[b - 1][zh() ? 1 : 0];
  function label(ref) {
    const [a, z] = ref.split('-'), [b, c, v] = a.split('.').map(Number), end = z ? z.split('.').map(Number) : null;
    const tail = !end ? '' : end.length === 2 && end[0] !== c ? `–${end[0]}:${end[1]}` : `–${end.at(-1)}`;
    return `${zh() ? BOOKS[b - 1][1] : b === 19 ? 'Psalm' : BOOKS[b - 1][0]} ${c}:${v}${tail}`;
  }
  const transName = () => state.trans === 'cuv' ? '和合本' : 'BSB';

  /* ---------- icons ---------- */
  const PATHS = {
    moon: '<path d="M20 14.500A8.500 8.500 0 1 1 9.500 4a7 7 0 0 0 10.500 10.500z"/>', stories: '<rect x="4" y="8" width="16" height="13" rx="3"/><path d="M6 4.500h12M9 13h6M9 16.500h4"/>',
    pray: '<path d="M12 3c-1.500 3-2.500 6-2.500 9L5 16.500V21h5l2-2.500 2 2.500h5v-4.500L14.500 12c0-3-1-6-2.500-9zM12 3v15.500"/>', star: '<path d="M12 3l2.600 5.600 6 .700-4.500 4.200 1.200 6-5.300-3-5.300 3 1.200-6L3.400 9.300l6-.700z"/>',
    user: '<circle cx="9" cy="7.500" r="3.500"/><path d="M2.500 20c.5-4 3-6 6.500-6s6 2 6.500 6"/><circle cx="18" cy="11.500" r="2.300"/><path d="M17.500 16.500c2.300 0 3.700 1.200 4 3.500"/>',
    back: '<path d="M15 5l-7 7 7 7"/>', next: '<path d="M9 5l7 7-7 7"/>', chev: '<path d="M6 9l6 6 6-6"/>', close: '<path d="M6 6l12 12M18 6L6 18"/>', check: '<path d="M20 6L9 17l-5-5"/>', out: '<path d="M8 16L18 6M9 6h9v9"/>', plus: '<path d="M12 5v14M5 12h14"/>',
    play: '<path d="M4 10v4h4l5 4.500v-13L8 10z"/><path d="M16.500 9a4 4 0 0 1 0 6M19 6.500a8 8 0 0 1 0 11"/>', stop: '<rect x="6.500" y="6.500" width="11" height="11" rx="2.500"/>',
    heart: '<path d="M12 20s-8-5-8-11a4.500 4.500 0 0 1 8-2.800A4.500 4.500 0 0 1 20 9c0 6-8 11-8 11z"/>', book: '<path d="M12 6c-2-1.600-5-2-9-1.500V19c4-.5 7 0 9 1.500 2-1.500 5-2 9-1.500V4.500c-4-.5-7 0-9 1.500z"/><path d="M12 6v14"/>',
    sun: '<circle cx="12" cy="12" r="4.500"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.500 1.500M17.500 17.500L19 19M5 19l1.500-1.500M17.500 6.500L19 5"/>', cloud: '<path d="M7 18a4.500 4.500 0 0 1-.5-9A6 6 0 0 1 18 10a4 4 0 0 1-.5 8z"/>', drop: '<path d="M12 3c4 5 6 8 6 11a6 6 0 0 1-12 0c0-3 2-6 6-11z"/>',
    flame: '<path d="M12 3c1 4 6 6 6 11a6 6 0 0 1-12 0c0-3 2-4 2-6 2 1 3 2 3 4 2-2 2-5 1-9z"/>', bowl: '<path d="M3 11h18a9 9 0 0 1-6 8.500H9A9 9 0 0 1 3 11zM9 7c0-2 1.500-2 1.500-4M14 7c0-2 1.500-2 1.500-4"/>', home: '<path d="M3 11l9-8 9 8"/><path d="M5 9.500V21h5v-6h4v6h5V9.500"/>',
    chat: '<path d="M4 5h16v11H11l-5 4v-4H4z"/>', cross: '<path d="M12 3v18M6 8h12"/>', shuffle: '<path d="M16 3h5v5M4 20L21 3M21 16v5h-5M15 15l6 6M4 4l5 5"/>', bin: '<path d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13"/>'
  };
  const icon = n => `<svg viewBox="0 0 24 24" aria-hidden="true">${PATHS[n]}</svg>`;
  const badge = (n, tone = '') => `<span class="badge ${tone}">${icon(n)}</span>`;
  const row = (href, b, title, sub, end = icon('next')) => `<a class="row" href="${href}">${b}<span class="grow"><b>${title}</b><span class="sub">${sub}</span></span>${end}</a>`;
  const seg = (act, value, options) => `<span class="seg" role="group">${options.map(([v, t]) => `<button type="button" data-act="${act}" data-v="${v}" aria-pressed="${v === value}">${t}</button>`).join('')}</span>`;
  const backBtn = () => `<button type="button" class="round" data-act="back" aria-label="${L('Back', '返回')}">${icon('back')}</button>`;
  const title = (h, s, right = '') => `<header class="head"><div><h1>${h}</h1><p class="sub">${s}</p></div>${right}</header>`;
  const inner = (h, s = '') => `<header class="head">${backBtn()}</header><h1>${h}</h1>${s ? `<p class="sub lead">${s}</p>` : '<p class="lead"></p>'}`;
  const listenBtn = id => canRead ? `<button type="button" class="btn small" data-act="say" data-v="${id}">${icon('play')} ${L('Listen', '聽一聽')}</button>` : '';
  const art = (id, i) => ART.draw(byId.get(id).pages[i][0]());
  const cover = s => art(s.id, s.cover);

  let toastTimer;
  function toast(text) {
    const el = $('#toast');
    (sheet.open ? sheet : document.body).append(el);
    el.textContent = text; el.hidden = false;
    clearTimeout(toastTimer); toastTimer = setTimeout(() => { el.hidden = true; }, 2000);
  }

  /* ---------- the fold: one sheep comes home for every story read ---------- */
  function fold(count = state.done.length) {
    const spots = STORIES.map((_, i) => { const r = Math.floor(i / 8); return [34 + (i % 8) * 47 + (r % 2) * 14 + ART.rnd(i) * 10, 214 + r * 38 + ART.rnd(i + 30) * 8, .62 + r * .13]; });
    const order = [18, 11, 14, 5, 20, 9, 2, 16, 12, 7, 19, 0, 10, 21, 4, 17, 8, 13, 1, 15, 6, 3].slice(0, count);
    const flock = order.map(i => [spots[i], i]).sort((a, b) => a[0][1] - b[0][1]).map(([[x, y, s], i]) => ART.sheep(x, y, s, { sleep: 1, flip: i % 2 })).join('');
    const fence = y => ART.l(`M-10 ${y}H410M-10 ${y + 13}H410` + Array.from({ length: 11 }, (_, i) => `M${i * 40} ${y - 8}v32`).join(''), '#6B5A86', 5);
    return `<svg class="scene fold" viewBox="0 60 400 260" preserveAspectRatio="xMidYMid slice" role="img" aria-label="${L(`${count} sheep asleep in the fold`, `羊圈裡有 ${count} 隻小羊睡著了`)}">${ART.sky('night') + ART.stars(44, 180) + ART.moon(322, 108, .9) + ART.hills('night', -26) + ART.r(-10, 300, 420, 30, '#21335F') + fence(182) + flock}</svg>`;
  }
  const foldLine = () => {
    const n = state.done.length, left = STORIES.length - n;
    if (!n) return L('Read a story, and a sheep comes home to sleep.', '每讀一個故事，就有一隻小羊回家睡覺。');
    if (!left) return L('Every sheep is home. Good night, little flock.', '小羊都回家了。晚安，小小羊群。');
    return L(`${n} ${n === 1 ? 'sheep is' : 'sheep are'} home. ${left} to go.`, `${n} 隻小羊回家了，還有 ${left} 隻。`);
  };

  /* ---------- screens ---------- */
  const nextStory = () => STORIES.find(s => !state.done.includes(s.id)) || STORIES[Math.floor(Date.now() / 864e5) % STORIES.length];
  function greeting() {
    const h = new Date().getHours();
    return h >= 5 && h < 12 ? L('Good morning', '早安') : h >= 12 && h < 18 ? L('Good afternoon', '午安') : L('Good evening', '晚安');
  }
  function tonight() {
    const s = nextStory(), v = STORIES[(Math.floor(Date.now() / 864e5) * 5) % STORIES.length];
    const night = new Date().getHours() >= 18 || new Date().getHours() < 5;
    return title(greeting(), L('One story, one prayer, good night.', '一個故事，一個禱告，晚安。'), `<div class="brand"><svg class="logo" viewBox="0 0 512 512" aria-hidden="true">${LOGO}</svg>Lambfold</div>`) + `
      <div class="cols"><div><a class="feature" href="#story-${s.id}">${cover(s)}<span class="cap"><small>${night ? L('Tonight’s story', '今晚的故事') : L('Today’s story', '今天的故事')}</small><strong>${T(s.t)}</strong><span class="btn primary">${icon('book')} ${L('Read together', '一起讀')}</span></span></a>
      </div><div>
      <h2>${L('Your sheep', '你的小羊')}</h2>
      <a class="card pic" href="#stories">${fold()}<p>${foldLine()}</p></a>
      <h2>${L('Learn', '學習')}</h2>
      ${row('#good-news', badge('cross', 'gold'), L('The Good News', '好消息'), L('Who Jesus is, in six pictures', '用六幅圖認識耶穌'))}
      ${row('#how-to-pray', badge('pray', 'blue'), L('How to pray', '怎樣禱告'), L('Five easy steps', '五個簡單的步驟'))}
      ${row('#bible', badge('book', 'sage'), L('The whole Bible', '整本聖經'), L('For big readers', '給會自己讀的大孩子'))}
      <h2>${L('A verse to share', '今天的經文')}</h2>
      <a class="card plain" href="#verse-${v.id}"><p class="verse" ${vlang()}>${verse(v.v)}</p><span class="ref">${label(v.v)} · ${transName()}${icon('next')}</span></a>
      </div></div>`;
  }

  function stories() {
    const f = state.filter, list = STORIES.filter(s => f === 'all' || s.part === f || (f === 'saved' && state.saved.includes(s.id)));
    const chips = [['all', L('All', '全部')], ['ot', L('Before Jesus', '耶穌降生前')], ['nt', L('Jesus', '耶穌')], ['saved', L('Favorites', '最愛')]];
    return title(L('Stories', '故事'), L(`${STORIES.length} picture stories, in Bible order`, `${STORIES.length} 個圖畫故事，按聖經順序`)) + `
      <div class="chips">${chips.map(([v, t]) => `<button type="button" class="chip" data-act="filter" data-v="${v}" aria-pressed="${v === f}">${t}</button>`).join('')}</div>
      ${list.length ? `<div class="shelf">${list.map(s => `<a class="bookcard" href="#story-${s.id}">${cover(s)}<span><b>${T(s.t)}</b><small class="sub">${label(s.ref[0]).replace(/:.*/, '')}</small></span>${state.done.includes(s.id) ? `<i class="tickmark" role="img" aria-label="${L('Read', '已讀')}">${icon('check')}</i>` : ''}${state.saved.includes(s.id) ? `<i class="heartmark" role="img" aria-label="${L('Favorite', '最愛')}">${icon('heart')}</i>` : ''}</a>`).join('')}</div>` : `<div class="empty">${icon('heart')}<p>${L('Tap the heart on a story to keep it here.', '點故事上的愛心，就會收藏在這裡。')}</p></div>`}`;
  }

  /* reader */
  const PAGES = 9; // cover, five pictures, talk, verse, pray
  const storyText = (s, i) => s.pages[i][(zh() ? 3 : 1) + (state.level === 'big' ? 1 : 0)];
  function reader(s) {
    const page = (cls, body) => `<section class="page ${cls}"><div class="in">${body}</div></section>`;
    const saved = state.saved.includes(s.id);
    return `<div class="reader">
      <header class="rtop"><button type="button" class="round" data-act="leave" aria-label="${L('Close the story', '關閉故事')}">${icon('close')}</button>
        <div class="dots" id="dots" role="img" aria-label="">${'<i></i>'.repeat(PAGES)}</div>
        <button type="button" class="round heartbtn" data-act="save" data-v="${s.id}" aria-pressed="${saved}" aria-label="${L('Favorite', '最愛')}">${icon('heart')}</button></header>
      <div class="pages" id="pages" tabindex="0" aria-label="${T(s.t)}">
        ${page('cover', cover(s) + `<div class="txt"><h1>${T(s.t)}</h1><p class="sub">${s.ref.map(label).join(zh() ? '；' : '; ')}</p>${seg('level', state.level, [['little', L('Little ones', '小小孩')], ['big', L('Bigger kids', '大孩子')]])}</div>`)}
        ${s.pages.map((p, i) => page('', ART.draw(p[0]()) + `<div class="txt"><p class="story">${storyText(s, i)}</p></div>`)).join('')}
        ${page('end', `<div class="txt"><h2>${L('Talk about it', '聊一聊')}</h2>${s.talk.map(q => `<div class="card ask">${badge('chat', 'blue')}<p>${T(q)}</p></div>`).join('')}
          <h2>${L('Do you remember?', '還記得嗎？')}</h2><div class="card quiz"><p><b>${T(s.quiz[0])}</b></p>${s.quiz[1].map((a, i) => `<button type="button" class="btn wide" data-act="answer" data-v="${i}">${T(a)}</button>`).join('')}<p class="sub" id="quizSay" role="status"></p></div></div>`)}
        ${page('end', `<div class="txt"><h2>${L('A verse to remember', '記住一節經文')}</h2><div class="card"><p class="verse" ${vlang()}>${verse(s.v)}</p><p class="ref">${label(s.v)} · ${transName()}</p></div>
          <div class="stack gap">${seg('trans', state.trans, [['bsb', 'BSB'], ['cuv', '和合本']])}<a class="btn wide" href="#verse-${s.id}">${icon('star')} ${L('Learn it by heart', '背起來')}</a><button type="button" class="btn wide" data-act="passage" data-v="${s.id}">${icon('book')} ${L('Read it in the Bible', '讀聖經原文')}</button></div>
          <p class="hint">${L('This story is retold in simple words. The Bible has the full story.', '這個故事是用簡單的話重新講述的，完整的故事在聖經裡。')}</p></div>`)}
        ${page('end', `<div class="txt"><h2>${L('Let’s pray', '一起禱告')}</h2><div class="card prayer"><p>${T(s.pray)}</p></div><p class="hint">${L('Pray this together, or use your own words.', '可以一起唸這個禱告，也可以用自己的話禱告。')}</p><button type="button" class="btn primary wide" data-act="finish" data-v="${s.id}">${icon('moon')} ${L('The end. Good night!', '故事說完了，晚安！')}</button></div>`)}
      </div></div>`;
  }
  let at = 0;
  const pagesEl = () => $('#pages');
  const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  function goPage(i, smooth = true) {
    const el = pagesEl(); if (!el) return;
    i = Math.max(0, Math.min(PAGES - 1, i));
    el.scrollTo({ left: i * el.clientWidth, behavior: smooth && !calm() ? 'smooth' : 'instant' });
    setPage(i);
  }
  function setPage(i) {
    if (i !== at && voice.on && !voice.turning) hush();
    at = i;
    const d = $('#dots'); if (!d) return;
    [...d.children].forEach((x, k) => { x.className = k <= i ? 'on' : ''; });
    d.setAttribute('aria-label', L(`Page ${i + 1} of ${PAGES}`, `第 ${i + 1} 頁，共 ${PAGES} 頁`));
    const p = $('[data-act="prev"]', dock), n = $('[data-act="next"]', dock);
    if (p) p.disabled = i === 0;
    if (n) n.disabled = i === PAGES - 1;
  }

  /* pray */
  function pray() {
    const open = state.list.filter(x => !x.done), done = state.list.filter(x => x.done);
    const item = x => `<li class="${x.done ? 'done' : ''}"><button type="button" class="tickbox" data-act="answered" data-v="${esc(x.id)}" aria-pressed="${!!x.done}" aria-label="${L('Answered', '蒙應允')}">${icon('check')}</button><span>${esc(x.text)}</span><button type="button" class="x" data-act="unlist" data-v="${esc(x.id)}" aria-label="${L('Remove', '移除')}">${icon('close')}</button></li>`;
    return title(L('Pray', '禱告'), L('Talk to God about anything', '什麼事都可以和神說')) + `
      <div class="cols"><div><a class="hero" href="#how-to-pray"><small>${L('Start here', '從這裡開始')}</small><strong>${L('How do I pray?', '我要怎麼禱告？')}</strong><span>${L('Praying is just talking to God. Learn five easy steps.', '禱告就是和神說話。來學五個簡單的步驟。')}</span></a>
      <div class="tiles">
        <a class="tile" href="#make-a-prayer">${badge('heart', 'pink')}<b>${L('Make a prayer', '做一個禱告')}</b><span class="sub">${L('Tap words to build your own', '點一點，組成自己的禱告')}</span></a>
        <a class="tile" href="#lords-prayer">${badge('book', 'gold')}<b>${L('The Lord’s Prayer', '主禱文')}</b><span class="sub">${L('The prayer Jesus taught', '耶穌教我們的禱告')}</span></a>
      </div>
      <h2>${L('Prayer idea', '禱告點子')}</h2>
      <section class="card spark"><p id="spark">${T(window.SPARKS[state.spark])}</p><button type="button" class="btn small" data-act="spark">${icon('shuffle')} ${L('Another idea', '換一個')}</button></section>
      </div><div>
      <h2>${L('Prayers for right now', '這個時候的禱告')}</h2>
      ${window.MOMENTS.map(([id, i, t]) => `<button type="button" class="row" data-act="moment" data-v="${id}">${badge(i, { sun: 'gold', bowl: 'gold', heart: 'pink', flame: 'pink', drop: 'blue', cloud: 'blue', home: 'sage', plus: 'sage' }[i] || '')}<span class="grow"><b>${T(t)}</b></span>${icon('next')}</button>`).join('')}
      <h2>${L('Our prayer list', '我們的禱告清單')}</h2>
      <section class="card">
        <form id="addPrayer" class="add"><input id="prayerText" maxlength="160" autocomplete="off" placeholder="${L('Who or what can we pray for?', '要為誰、為什麼事禱告？')}" aria-label="${L('Add to the prayer list', '加入禱告清單')}" /><button class="round" aria-label="${L('Add', '加入')}">${icon('plus')}</button></form>
        ${state.list.length ? `<ul class="list">${open.concat(done).map(item).join('')}</ul>` : ''}
        <p class="hint">${state.list.length ? L('Tick a prayer when God answers it, and thank Him together.', '神回應禱告的時候，就打個勾，一起感謝祂。') : signedIn ? L('Saved to your account.', '會存到你的帳號。') : L('Saved only on this device.', '只存在這部裝置上。')}</p>
      </section></div></div>`;
  }
  const howToPray = () => inner(L('How do I pray?', '我要怎麼禱告？'), L('Praying is talking to God. You can pray anywhere, out loud or quietly in your heart. No fancy words needed. He always hears you.', '禱告就是和神說話。在哪裡都可以禱告，可以說出來，也可以在心裡說。不需要很厲害的話，神都聽得見。')) + `
      <div class="card pic flat">${art('daniel', 0)}</div>
      <ol class="steps">${window.PRAY_STEPS.map(([tone, t, a, eg]) => `<li class="${tone}"><b>${T(t)}</b><p>${T(a)}</p><p class="eg">${T(eg)}</p></li>`).join('')}</ol>
      <a class="btn primary wide" href="#make-a-prayer">${L('Now make your own', '現在來做自己的禱告')}</a>`;
  const lords = () => inner(L('The Lord’s Prayer', '主禱文'), L('Jesus’ friends asked Him to teach them to pray. This is what He taught them.', '門徒請耶穌教他們禱告，祂就這樣教他們。')) + `<div class="between">${seg('trans', state.trans, [['bsb', 'BSB'], ['cuv', '和合本']])}${listenBtn('lords')}</div>` +
      window.LORDS.map(([ref, t]) => `<section class="card"><p class="verse" ${vlang()}>${verse(ref)}</p><p class="sub meaning">${T(t)}</p></section>`).join('') + `<p class="hint">${label('40.6.9-13')} · ${transName()}</p>`;
  function madeText() {
    const got = k => (state.made[k] || []).map(i => T(window.MAKER.find(m => m[0] === k)[2][i]));
    const join = a => zh() ? a.join('、') : a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} and ${a.at(-1)}`;
    const [th, so, pl, ot] = ['thanks', 'sorry', 'please', 'others'].map(got);
    if (!(th.length + so.length + pl.length + ot.length)) return '';
    return [L('Dear God,', '親愛的神，'), th.length && L(`Thank You for ${join(th)}.`, `謝謝祢給我${join(th)}。`), so.length && L(`I’m sorry for ${join(so)}.`, `對不起，我${join(so)}。`), pl.length && L(`Please help me ${join(pl)}.`, `求祢幫助我${join(pl)}。`), ot.length && L(`Please be with ${join(ot)}.`, `求祢與${join(ot)}同在。`), L('In Jesus’ name, amen.', '奉耶穌的名禱告，阿們。')].filter(Boolean).join(zh() ? '' : ' ');
  }
  const maker = () => inner(L('Make a prayer', '做一個禱告'), L('Tap the words you want to say to God.', '點選你想對神說的話。')) + window.MAKER.map(([k, t, o]) => `<h2>${T(t)}</h2><div class="wrap">${o.map((x, i) => `<button type="button" class="chip" data-act="make" data-v="${k}:${i}" aria-pressed="${(state.made[k] || []).includes(i)}">${T(x)}</button>`).join('')}</div>`).join('') + `<h2>${L('Your prayer', '你的禱告')}</h2><section class="card prayer" id="made" aria-live="polite">${madeCard()}</section>`;
  const madeCard = () => { const m = madeText(); return m ? `<p>${m}</p><div class="pair">${listenBtn('made')}<button type="button" class="btn small" data-act="unmake">${L('Start again', '重新開始')}</button></div>` : `<p class="sub">${L('Your prayer will appear here.', '你的禱告會出現在這裡。')}</p>`; };

  /* verses */
  const verses = () => title(L('Verses', '經文'), L(`${state.known.length} of ${STORIES.length} learned by heart`, `已背起 ${state.known.length} 節，共 ${STORIES.length} 節`)) + `<div class="chips">${seg('trans', state.trans, [['bsb', 'BSB'], ['cuv', '和合本']])}</div><div class="rows">` + STORIES.map(s => `<a class="row vr" href="#verse-${s.id}"><span class="thumb">${cover(s)}</span><span class="grow"><b>${label(s.v)}</b><span class="sub two" ${vlang()}>${verse(s.v)}</span></span>${state.known.includes(s.id) ? `<span class="star" role="img" aria-label="${L('Learned', '已背起')}">${icon('star')}</span>` : icon('next')}</a>`).join('') + '</div>';
  let hidden = new Set();
  function tokens(ref) {
    const text = verse(ref);
    if (state.trans === 'bsb') return text.split(' ').map(w => w.match(/^([^\p{L}]*)(.*?)([^\p{L}]*)$/u).slice(1)).map(([a, w, b]) => [a, w, b + ' ']);
    const parts = window.Intl?.Segmenter ? [...new Intl.Segmenter('zh-Hant', { granularity: 'word' }).segment(text)].map(x => x.segment) : [...text];
    return parts.map(x => /\p{L}/u.test(x) ? ['', x, ''] : [x, '', '']);
  }
  const practice = s => inner(L('Learn it by heart', '背起來'), L('Read it aloud. Hide some words. Can you still say it? Tap a gap to peek.', '先大聲讀一遍，再藏起幾個字。你還記得嗎？點空格可以偷看。')) + `
      <section class="card"><p class="verse big" id="words" ${vlang()}>${words(s)}</p><p class="ref">${label(s.v)} · ${transName()}</p></section>
      <div class="stack gap"><button type="button" class="btn primary wide" data-act="hide" data-v="${s.id}">${L('Hide some words', '藏起幾個字')}</button>
      <div class="pair"><button type="button" class="btn" data-act="showall" data-v="${s.id}">${L('Show all', '全部顯示')}</button>${listenBtn('verse:' + s.id).replace(' small', '')}</div>
      <button type="button" class="btn wide know" data-act="know" data-v="${s.id}" aria-pressed="${state.known.includes(s.id)}">${icon('star')} ${state.known.includes(s.id) ? L('I know this one!', '我會背了！') : L('I can say it by heart', '我背得出來')}</button></div>
      <p class="center"><a class="link" href="#story-${s.id}">${L('Read the story', '讀這個故事')}: ${T(s.t)}</a></p>`;
  const words = s => tokens(s.v).map(([a, w, b], i) => w ? `${esc(a)}${hidden.has(i) ? `<button type="button" class="gap" data-act="peek" data-v="${s.id}:${i}" aria-label="${L('Hidden word', '藏起來的字')}">${esc(w)}</button>` : esc(w)}${esc(b)}` : esc(a + b)).join('');

  /* the good news */
  const goodNews = () => inner(L('The Good News', '好消息'), L('This is the most important story in the whole Bible.', '這是整本聖經最重要的故事。')) + window.GOOD_NEWS.map(([id, p, t, x, v], i) => `<section class="card pic news">${art(id, p)}<div><h3>${i + 1}. ${T(t)}</h3><p>${T(x)}</p><p class="verse small" ${vlang()}>${verse(v)}</p><p class="ref">${label(v)} · ${transName()}</p></div></section>`).join('') + `
      <h2>${L('If you want to say yes to Jesus', '如果你願意接受耶穌')}</h2><section class="card prayer"><p>${T(window.YES_PRAYER)}</p>${listenBtn('yes')}</section>
      <p class="hint">${L('These words aren’t magic. What matters is trusting Jesus. Tell a grown-up you love, and keep asking questions!', '這些話不是咒語，重要的是信靠耶穌。告訴一位愛你的大人，也繼續問問題吧！')}</p>
      <section class="card"><p class="verse small" ${vlang()}>${verse('45.10.9')}</p><p class="ref">${label('45.10.9')} · ${transName()}</p></section>`;

  /* the Bible */
  const texts = {};
  const load = (t, b) => texts[t + b] ||= fetch(`data/${t}/${b}.json`).then(r => { if (!r.ok) throw r; return r.json(); }).catch(e => { delete texts[t + b]; throw e; });
  const NOTE = /（[^（）]*(?:或譯|或作|又作|原文|古卷|下同|或無|或指|或名)[^（）]*）/g;
  // In 和合本 a few verses are printed together; those come as null and belong to the one before.
  const versesHtml = (list, from = 1, to = list.length) => list.map((x, i) => x && i + 1 >= from && i + 1 <= to ? `<span class="v"><sup>${i + 1}</sup>${esc(x.replace(NOTE, '')).replace(/\n/g, '<br>')}</span> ` : '').join('');
  const offline = () => `<p class="notice">${L('This part of the Bible needs the internet the first time you open it.', '第一次打開這部分聖經時，需要連上網路。')}</p>`;
  function bible() {
    const [b, c] = state.place;
    return `<header class="head">${backBtn()}${seg('trans', state.trans, [['bsb', 'BSB'], ['cuv', '和合本']])}</header>
      <div class="pickers"><select id="book" aria-label="${L('Book', '書卷')}">${BOOKS.map((x, i) => `<option value="${i + 1}"${i + 1 === b ? ' selected' : ''}>${x[zh() ? 1 : 0]}</option>`).join('')}</select><select id="chapter" aria-label="${L('Chapter', '章')}">${Array.from({ length: BOOKS[b - 1][2] }, (_, i) => `<option${i + 1 === c ? ' selected' : ''}>${i + 1}</option>`).join('')}</select></div>
      <h1 class="chapter">${b === 19 && !zh() ? 'Psalm' : bookName(b)} ${c}</h1><div class="scripture" id="chapterText" ${vlang()}></div>
      <div class="pair turn"><button type="button" class="btn" data-act="turn" data-v="-1"${b === 1 && c === 1 ? ' disabled' : ''}>${icon('back')} ${L('Before', '上一章')}</button><button type="button" class="btn" data-act="turn" data-v="1"${b === 66 && c === 22 ? ' disabled' : ''}>${L('Next', '下一章')} ${icon('next')}</button></div>`;
  }
  /* whole Bibles kept on the device, in the same cache that sw.js reads */
  const SHELF = 'lambfold-bible-1', shelf = { saved: new Set(), busy: '', percent: 0 };
  const files = t => BOOKS.map((_, i) => `data/${t}/${i + 1}.json`);
  const shelfRows = () => [['bsb', L('English Bible (BSB)', '英文聖經 (BSB)')], ['cuv', L('Chinese Bible (和合本)', '中文聖經（和合本）')]].map(([t, name]) => `<div class="setting"><span>${name}</span>${
    shelf.saved.has(t) ? `<p class="ready">${icon('check')} ${L('Ready', '可離線閱讀')}</p>`
    : `<button type="button" class="btn small" data-act="download" data-v="${t}" aria-label="${L('Download', '下載')} ${name}" ${shelf.busy ? 'disabled' : ''}>${shelf.busy === t ? L('Downloading…', '下載中…') + ` ${shelf.percent}%` : L('Download', '下載')}</button>`}</div>`).join('');
  const drawShelf = () => { const el = $('#shelf'); if (el) el.innerHTML = shelfRows(); };
  async function checkShelf() {
    if (!('caches' in window)) return;
    try {
      const have = new Set((await (await caches.open(SHELF)).keys()).map(r => new URL(r.url).pathname));
      for (const t of ['bsb', 'cuv']) if (files(t).every(f => have.has(new URL(f, location.href).pathname))) shelf.saved.add(t); else shelf.saved.delete(t);
    } catch (_) { return; }
    drawShelf();
  }
  async function download(t) {
    if (shelf.busy) return;
    Object.assign(shelf, { busy: t, percent: 0 }); drawShelf();
    try {
      const cache = await caches.open(SHELF), list = files(t);
      let next = 0, n = 0;
      await Promise.all(Array.from({ length: 6 }, async () => {
        while (next < list.length) {
          const url = list[next++];
          if (!await cache.match(url)) { const r = await fetch(url); if (!r.ok) throw r; await cache.put(url, r); }
          shelf.percent = Math.round(++n / list.length * 100); drawShelf();
        }
      }));
      shelf.saved.add(t);
      navigator.storage?.persist?.().catch(() => {});
    } catch (_) { toast(L('Download stopped. Please try again.', '下載中斷，請再試一次。')); }
    shelf.busy = ''; drawShelf();
  }
  async function fillChapter() {
    const [b, c] = state.place, t = state.trans, el = $('#chapterText');
    try { const d = await load(t, b); if (el.isConnected) el.innerHTML = versesHtml(d[c - 1]); } catch (_) { if (el.isConnected) el.innerHTML = offline(); }
  }
  function setPlace(b, c) { state.place = [b, c]; write('place', JSON.stringify(state.place)); render(); window.scrollTo(0, 0); }
  async function passage(s) {
    const t = state.trans;
    openSheet(T(s.t), `<div class="between">${seg('trans', t, [['bsb', 'BSB'], ['cuv', '和合本']])}</div><div class="scripture" id="passage" data-story="${s.id}" ${vlang()}></div>`);
    const el = $('#passage');
    try {
      let html = '';
      for (const ref of s.ref) {
        const [a, z] = ref.split('-'), [b, c, v] = a.split('.').map(Number), e = z.split('.').map(Number), [c2, v2] = e.length === 2 ? e : [c, e[0]];
        const d = await load(t, b);
        for (let k = c; k <= c2; k++) html += `<h3>${bookName(b)} ${k}</h3><p>${versesHtml(d[k - 1], k === c ? v : 1, k === c2 ? v2 : undefined)}</p>`;
      }
      if (el.isConnected) el.innerHTML = html;
    } catch (_) { if (el.isConnected) el.innerHTML = offline(); }
  }

  /* good night */
  const goodnight = () => `<div class="night">${fold()}<div class="in"><h1>${L('Good night', '晚安')}</h1><p class="count">${foldLine()}</p><p class="verse" ${vlang()}>${verse(window.BLESSING)}</p><p class="ref">${label(window.BLESSING)} · ${transName()}</p><div class="stack">${listenBtn('blessing')}<a class="btn wide" href="#stories">${L('One more story', '再聽一個故事')}</a><a class="btn wide ghost" href="#tonight">${L('Done', '完成')}</a></div></div></div>`;

  /* grown-ups */
  function grownups() {
    const iphone = /iPhone|iPad/.test(navigator.userAgent) && !navigator.standalone;
    const a = (url, t) => `<a href="${url}" target="_blank" rel="noopener">${t}</a>`;
    return title(L('Grown-ups', '給大人'), L('Settings and help for parents', '設定與家長指南')) + `
      <div class="cols"><div>
      <div class="stats"><div><b>${state.done.length}</b><span>${L('Stories read', '讀過的故事')}</span></div><div><b>${state.known.length}</b><span>${L('Verses learned', '背起的經文')}</span></div><div><b>${state.list.filter(x => x.done).length}</b><span>${L('Answered', '蒙應允')}</span></div></div>
      ${accountCard()}
      <h2>${L('Settings', '設定')}</h2>
      <section class="card">
        <div class="setting"><span>${zh() ? '語言 Language' : 'Language 語言'}</span>${seg('lang', state.lang, [['en', 'English'], ['zh', '繁體中文']])}</div>
        <div class="setting"><span>${L('Reading level', '閱讀程度')}</span>${seg('level', state.level, [['little', L('Little ones', '小小孩')], ['big', L('Bigger kids', '大孩子')]])}</div>
        <div class="setting"><span>${L('Bible version', '聖經譯本')}</span>${seg('trans', state.trans, [['bsb', 'BSB'], ['cuv', '和合本']])}</div>
        <div class="setting"><span>${L('Appearance', '外觀')}</span>${seg('theme', state.theme, [['auto', L('Auto', '自動')], ['light', L('Light', '淺色')], ['dark', L('Dark', '深色')]])}</div>
        <div class="setting"><span>${L('Text size', '文字大小')}</span>${seg('size', state.size, [['s', L('Small', '小')], ['m', L('Medium', '中')], ['l', L('Large', '大')]])}</div>
        ${canRead ? `<div class="setting"><span>${L('Read-aloud speed', '朗讀速度')}</span>${seg('pace', state.pace, [['slow', L('Gentle', '慢慢讀')], ['normal', L('Normal', '一般')]])}</div>` : ''}
      </section>
      <div id="notify">${VNotify.html()}</div>
      ${'caches' in window ? `<h2>${L('Read offline', '離線閱讀')}</h2><section class="card"><p class="sub offline-note">${L('The stories already work without internet. Download a whole Bible to read that anywhere too.', '故事沒有網路也能讀。下載整本聖經後，也能隨時隨地讀。')}</p><div id="shelf">${shelfRows()}</div></section>` : ''}
      </div><div>
      <h2>${L('For parents', '給家長')}</h2>
      ${window.PARENTS.map(([q, t]) => `<details class="card"><summary>${T(q)} ${icon('chev')}</summary><div class="more"><p>${T(t)}</p></div></details>`).join('')}
      ${iphone ? `<h2>${L('Add to your Home Screen', '加入主畫面')}</h2><section class="card"><p class="sub">${L('In Safari, tap Share, then Add to Home Screen. Lambfold opens full screen like an app.', '在 Safari 點「分享」，再點「加入主畫面」。Lambfold 就會像 App 一樣全螢幕開啟。')}</p></section>` : ''}
      <h2>${L('Help us improve', '幫助我們做得更好')}</h2>
      <section class="card stack"><p class="sub">${L('Have ideas to make the app better? Share your feedback and contact us at', '有讓這個應用更好的想法嗎？歡迎分享你的意見，聯絡我們：')} <a href="mailto:${LABS.email}?subject=Lambfold%20feedback">${LABS.email}</a></p><a class="btn wide" href="mailto:${LABS.email}?subject=Lambfold%20feedback">${L('Share feedback', '分享意見')}</a></section>
      <h2>${L('More from vLin Labs', '更多 vLin Labs 作品')}</h2>
      <a class="row" target="_blank" rel="noopener" href="${LABS.url}">${appIcon(LABS)}<span class="grow"><b>vLin Labs</b><span class="sub">${L('See all our apps', '看看我們所有的應用')}</span></span>${icon('out')}</a>
      <h2>${L('Your data', '你的資料')}</h2>
      <section class="card stack"><p class="sub">${signedIn ? L('No ads. Your family’s progress and prayers are encrypted on this device, then saved to your account. They follow you to any device where you sign in.', '沒有廣告。全家的進度和禱告會先在這部裝置上加密，再存到你的帳號。在任何裝置登入都能看到。') : L('No ads. Progress and prayers stay on this device unless you sign in.', '沒有廣告。除非你登入，否則進度和禱告只存在這部裝置上。')}</p>${VLock.privacyHtml()}<button type="button" class="btn danger wide" data-act="reset">${L('Erase progress and prayers', '清除進度與禱告')}</button></section>
      <details class="card about"><summary>${L('About Lambfold', '關於 Lambfold')} ${icon('chev')}</summary><div class="more stack">
        <p class="sub">${L('Lambfold is made by', 'Lambfold 製作：')} ${a('https://victor-v-lin.github.io/vLin-Labs/', 'vLin Labs')}${L('.', '。')}</p>
        <p class="sub">${L('Stories and pictures by vLin Labs. The reading voice is computer-made, with Kokoro. Bible text: Berean Standard Bible and Chinese Union Version, both public domain.', '故事與圖畫：vLin Labs。朗讀是由電腦（Kokoro）合成的聲音。聖經經文：Berean Standard Bible 與和合本，皆為公有領域。')}</p></div></details>
      <section class="card support"><h2>${L('Support Lambfold', '支持 Lambfold')}</h2><p>${L('Lambfold is free to use. If it has helped your family, a gift of any size helps us keep making it better.', 'Lambfold 完全免費。如果對你的家庭有幫助，歡迎奉上任何金額，幫助我們把它做得更好。')}</p>
        <a class="btn primary" href="${SUPPORT.venmo}" target="_blank" rel="noopener"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20s-8-5-8-11a4.5 4.5 0 0 1 8-2.8A4.5 4.5 0 0 1 20 9c0 6-8 11-8 11z"/></svg> ${L('Support on Venmo', '用 Venmo 支持')}</a><a class="btn" href="${SUPPORT.github}" target="_blank" rel="noopener"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m8 7-5 5 5 5M16 7l5 5-5 5"/></svg> GitHub Sponsors</a></section>
      </div></div>
      <p class="foot"><svg class="logo" viewBox="0 0 512 512" aria-hidden="true">${LOGO}</svg>Lambfold by vLin Labs, © 2026</p>`;
  }

  /* account, for grown-ups */
  const form = { mode: 'in', email: '' };
  const GOOGLE = '<svg class="g" viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.500c3.540 0 6.710 1.220 9.210 3.600l6.850-6.850C35.900 2.380 30.470 0 24 0 14.620 0 6.510 5.380 2.560 13.220l7.980 6.190C12.430 13.720 17.740 9.500 24 9.500z"/><path fill="#4285F4" d="M46.980 24.550c0-1.570-.15-3.090-.38-4.550H24v9.020h12.940c-.58 2.960-2.260 5.480-4.780 7.180l7.730 6c4.510-4.180 7.090-10.360 7.090-17.650z"/><path fill="#FBBC05" d="M10.530 28.590c-.48-1.450-.76-2.990-.76-4.590s.27-3.140.76-4.590l-7.980-6.190C.92 16.460 0 20.120 0 24c0 3.880.92 7.540 2.560 10.780l7.970-6.190z"/><path fill="#34A853" d="M24 48c6.480 0 11.930-2.130 15.890-5.810l-7.730-6c-2.150 1.450-4.920 2.300-8.160 2.300-6.260 0-11.570-4.220-13.470-9.910l-7.980 6.190C6.510 42.620 14.620 48 24 48z"/></svg>';
  const avatar = (name, photo) => `<span class="avatar" aria-hidden="true">${esc(String(name || '?').trim().split(/\s+/).slice(0, 2).map(w => [...w][0] || '').join('').toUpperCase())}${/^https:\/\//.test(photo || '') ? `<img src="${esc(photo)}" alt="" referrerpolicy="no-referrer" />` : ''}</span>`;
  document.addEventListener('error', e => { if (e.target.closest?.('.avatar')) e.target.remove(); }, true); // The initials underneath show instead.
  function accountCard() {
    if (!auth.enabled) return '';
    const u = auth.user;
    return `<h2>${L('Parent account', '家長帳號')}</h2><section class="card stack">${u ? `
        <div class="author">${avatar(u.name || u.email, u.photo)}<span><b class="clip">${esc(u.name || u.email)}</b>${u.name ? `<span class="sub clip">${esc(u.email)}</span>` : ''}</span></div>
        <p id="syncState" role="status">${syncLine()}</p>${VLock.html()}<button type="button" class="btn wide" data-act="signOut">${L('Sign out', '登出')}</button>${VLock.removeHtml()}`
      : auth.status === 'loading' ? `<p class="sub">${L('Checking your account…', '正在確認帳號……')}</p>`
      : auth.status === 'offline' ? `<p class="sub">${L('Connect to the internet to sign in.', '請連上網路再登入。')}</p><button type="button" class="btn wide" data-act="retryAuth">${L('Try again', '再試一次')}</button>`
      : `<p class="sub">${L('Optional. Keeps your family’s stories, verses and prayers on all your devices. The same account works in the other vLin Labs apps.', '可以不登入。登入後，全家的故事進度、經文和禱告會同步到你的每部裝置。同一個帳號也能用在其他 vLin Labs 應用。')}</p><a class="btn primary wide" href="#sign-in">${L('Sign in or create account', '登入或建立帳號')}</a>`}</section>`;
  }
  // Only grown-ups may make or open an account. The year is checked here, never stored or sent.
  const grown = () => { try { return sessionStorage.getItem('Lambfold_grown') || ''; } catch (_) { return grownNow; } };
  let grownNow = '';
  const setGrown = v => { grownNow = v; try { sessionStorage.setItem('Lambfold_grown', v); } catch (_) {} };
  function askAge() {
    const no = grown() === 'no', top = inner(L('Parent account', '家長帳號'), L('For parents and grown-ups. Children don’t need an account.', '給家長和大人使用，孩子不需要帳號。'));
    return top + (no ? `<section class="card"><p>${L('Please ask a parent or guardian to do this part. You can keep enjoying every story without an account.', '這部分請找爸爸媽媽或監護人幫忙。不用帳號也能看所有的故事。')}</p></section>`
      : `<form id="ageForm" class="card stack"><label class="field">${L('What year were you born?', '你是哪一年出生的？')}<input id="bornYear" type="text" inputmode="numeric" pattern="[0-9]{4}" maxlength="4" autocomplete="off" required /></label><p class="sub">${L('We only use this to check, and don’t keep it.', '只用來確認，我們不會保存。')}</p><button type="submit" class="btn primary wide">${L('Continue', '繼續')}</button></form>`);
  }
  function signin() {
    if (grown() !== 'yes') return askAge();
    const m = form.mode, swap = (v, t) => `<button type="button" class="link" data-act="authMode" data-v="${v}">${t}</button>`;
    const [h, b] = { in: [L('Welcome back', '歡迎回來'), L('Sign in', '登入')], up: [L('Create a parent account', '建立家長帳號'), L('Create account', '建立帳號')], reset: [L('Reset your password', '重設密碼'), L('Email me a link', '寄連結給我')] }[m];
    return inner(h, L('For parents and grown-ups. Children don’t need an account.', '給家長和大人使用，孩子不需要帳號。')) + `
      ${m === 'reset' ? '' : `<button type="button" class="btn wide google" data-act="google">${GOOGLE} ${L('Continue with Google', '使用 Google 繼續')}</button><p class="or">${L('or', '或')}</p>`}
      <form id="authForm" class="card stack">
        <label class="field">${L('Email', '電子郵件')}<input id="authEmail" type="email" autocomplete="email" autocapitalize="none" required value="${esc(form.email)}" /></label>
        ${m === 'reset' ? '' : `<label class="field">${L('Password', '密碼')}<input id="authPassword" type="password" autocomplete="${m === 'up' ? 'new-password' : 'current-password'}"${m === 'up' ? ' minlength="6"' : ''} required /></label>`}
        <p id="authError" class="error" role="alert"></p>
        <button type="submit" class="btn primary wide">${b}</button>
      </form>
      <p class="sub" style="text-align:center;margin-top:14px"><a href="privacy.html">${L('Privacy policy', '隱私權政策')}</a></p>
      <div class="swaps">${m === 'in' ? swap('up', L('New here? Create an account', '第一次使用？建立帳號')) + swap('reset', L('Forgot password?', '忘記密碼？')) : swap('in', L('Back to sign in', '返回登入'))}</div>`;
  }
  let authBusy = false;
  async function authStep(work, done) {
    if (authBusy) return;
    authBusy = true;
    const buttons = [...app.querySelectorAll('.google, #authForm [type=submit]')], error = $('#authError');
    if (error) error.textContent = '';
    buttons.forEach(b => { b.disabled = true; });
    try { if (await work()) done?.(); }
    catch (e) { const say = T(e.say || ['Something went wrong. Please try again.', '出了點問題，請再試一次。']); if (error?.isConnected) error.textContent = say; else toast(say); }
    finally { authBusy = false; buttons.forEach(b => { b.disabled = false; }); }
  }

  /* ---------- sheets ---------- */
  function openSheet(h, body) {
    sheet.innerHTML = `<div class="sheethead"><h2 id="sheetTitle" tabindex="-1">${h}</h2><button type="button" class="round" data-act="shut" aria-label="${L('Close', '關閉')}">${icon('close')}</button></div><div class="sheetbody">${body}</div>`;
    if (!sheet.open) sheet.showModal();
    $('#sheetTitle').focus({ preventScroll: true });
  }
  sheet.addEventListener('close', () => { hush(); if (sync.stale) setTimeout(refresh, 400); document.body.append($('#toast')); });
  sheet.addEventListener('click', e => { if (e.target === sheet) sheet.close(); });

  /* ---------- reading aloud ---------- */
  // Stories, prayers and verses have recordings in a natural voice. Anything without one (a prayer someone made,
  // or no internet) is read by the device's own voice instead.
  const voice = { on: false, turning: false, run: 0 };
  const RECORDED = new Set(window.VOICE || []);
  const player = new Audio(); // One player for everything: phones let a player that was started by a tap go on by itself.
  player.preload = 'auto';
  const canRead = RECORDED.size > 0 || 'speechSynthesis' in window;
  const clip = (text, lang) => { const k = Data.voiceKey(lang, text); return RECORDED.has(k) ? `audio/${k}.mp3` : ''; };
  function hush() { voice.on = false; voice.run++; player.pause(); if ('speechSynthesis' in window) speechSynthesis.cancel(); drawVoice(); }
  function speak(text, lang, then) {
    const url = clip(text, lang), run = ++voice.run;
    player.pause();
    if ('speechSynthesis' in window) speechSynthesis.cancel();
    if (!url) return deviceVoice(text, lang, then);
    const fallBack = () => { if (run === voice.run) deviceVoice(text, lang, then); };
    player.onended = () => { if (run === voice.run) then?.(); };
    player.onerror = fallBack;
    player.src = url;
    player.defaultPlaybackRate = player.playbackRate = state.pace === 'slow' ? 1 : 1.15; // The recordings are already gentle.
    player.play().catch(e => { if (e.name !== 'AbortError' && !player.error) fallBack(); });
  }
  function drawVoice() {
    const b = $('[data-act="listen"]', dock);
    if (b) b.innerHTML = voice.on ? `${icon('stop')} ${L('Stop', '停止')}` : `${icon('play')} ${L('Read to me', '讀給我聽')}`;
  }
  function deviceVoice(text, lang, then) {
    if (!('speechSynthesis' in window)) { voice.on = false; drawVoice(); toast(L('Connect to the internet to listen', '請連上網路再聽')); return; }
    const run = ++voice.run, tag = lang === 'zh' ? 'zh-TW' : 'en-US';
    speechSynthesis.cancel();
    const all = speechSynthesis.getVoices().filter(v => v.lang.replace('_', '-').toLowerCase().startsWith(lang));
    if (lang === 'zh' && speechSynthesis.getVoices().length && !all.length) { voice.on = false; drawVoice(); toast('這部裝置沒有中文語音'); return; }
    const best = all.find(v => /natural|premium|enhanced|samantha|google/i.test(v.name) && v.lang.replace('_', '-') === tag) || all.find(v => v.lang.replace('_', '-') === tag) || all[0];
    // Short pieces, because some phones stop partway through long ones.
    const parts = text.replace(/[“”]/g, '').match(/[^.!?。！？]+[.!?。！？”」』]*/g) || [text];
    let failed = false;
    parts.forEach((x, i) => {
      const u = new SpeechSynthesisUtterance(x.trim());
      u.lang = best?.lang || tag; if (best) u.voice = best;
      u.rate = state.pace === 'slow' ? .82 : 1;
      u.onerror = ev => { if (run === voice.run && !failed && !/interrupted|canceled/.test(ev.error)) { failed = true; voice.on = false; drawVoice(); toast(L('Read-aloud isn’t available here', '這裡無法朗讀')); } };
      if (i === parts.length - 1) u.onend = () => { if (run === voice.run && !failed) then?.(); };
      speechSynthesis.speak(u);
    });
  }
  function readPage() {
    const s = byId.get(route.arg); if (!s) return hush();
    const vl = state.trans === 'cuv' ? 'zh' : 'en';
    if (at < 5) { const next = clip(storyText(s, at), state.lang); if (next) fetch(next).catch(() => {}); } // Ready before the page turns.
    const turn = () => { if (!voice.on) return; if (at >= 5) return hush(); voice.turning = true; goPage(at + 1); setTimeout(() => { voice.turning = false; if (voice.on) readPage(); }, 750); };
    if (at === 0) speak(T(s.t) + L('.', '。'), state.lang, turn);
    else if (at <= 5) speak(storyText(s, at - 1), state.lang, turn);
    else if (at === 6) speak(s.talk.map(T).join(' '), state.lang, hush);
    else if (at === 7) speak(verse(s.v), vl, hush);
    else speak(T(s.pray), state.lang, hush);
  }

  /* ---------- router ---------- */
  const TABS = [['tonight', () => L('Tonight', '今晚'), 'moon'], ['stories', () => L('Stories', '故事'), 'stories'], ['pray', () => L('Pray', '禱告'), 'pray'], ['verses', () => L('Verses', '經文'), 'star'], ['grown-ups', () => L('Grown-ups', '給大人'), 'user']];
  const SCREENS = { tonight, stories, pray, verses, 'grown-ups': grownups, 'how-to-pray': howToPray, 'lords-prayer': lords, 'make-a-prayer': maker, 'good-news': goodNews, bible, goodnight, 'sign-in': signin };
  let route = { name: 'tonight' }, depth = 0;
  const seen = {};
  function parse() {
    const h = location.hash.slice(1);
    for (const n of ['story', 'verse']) if (h.startsWith(n + '-') && byId.has(h.slice(n.length + 1))) return { name: n, arg: h.slice(n.length + 1) };
    if (h === 'sign-in' && (!auth.enabled || auth.user)) return { name: 'grown-ups' };
    return { name: SCREENS[h] ? h : 'tonight' };
  }
  function render() {
    const s = byId.get(route.arg), { name } = route;
    document.body.className = name === 'story' ? 'reading' : name === 'goodnight' ? 'sleeping' : '';
    document.title = name === 'story' ? `${T(s.t)} · Lambfold` : L('Lambfold: Bible stories for bedtime', 'Lambfold：睡前聖經故事');
    app.innerHTML = name === 'story' ? reader(s) : name === 'verse' ? practice(s) : SCREENS[name]();
    app.classList.toggle('read', !['tonight', 'stories', 'pray', 'verses', 'grown-ups', 'story', 'goodnight'].includes(name));
    const cur = { 'how-to-pray': 'pray', 'lords-prayer': 'pray', 'make-a-prayer': 'pray', verse: 'verses', story: 'stories', 'sign-in': 'grown-ups', 'good-news': 'tonight', bible: 'tonight' }[name] || name;
    const links = TABS.map(([id, t, i]) => `<a href="#${id}"${id === cur ? ' aria-current="page"' : ''}>${icon(i)}<span>${t()}</span></a>`).join('');
    dock.classList.toggle('tabs', name !== 'story');
    rail.setAttribute('aria-label', L('Main', '主選單'));
    rail.innerHTML = `<div class="who"><svg class="logo" viewBox="0 0 512 512" aria-hidden="true">${LOGO}</svg>Lambfold</div>${links}`;
    dock.hidden = name === 'goodnight';
    dock.setAttribute('aria-label', L('Main', '主選單'));
    if (name === 'story') {
      dock.innerHTML = `<button type="button" data-act="prev" aria-label="${L('Page before', '上一頁')}">${icon('back')}</button>${canRead ? '<button type="button" class="main" data-act="listen"></button>' : '<span class="grow"></span>'}<button type="button" data-act="next" aria-label="${L('Next page', '下一頁')}">${icon('next')}</button>`;
      drawVoice();
      goPage(at, false);
      let wait;
      pagesEl().addEventListener('scroll', () => { clearTimeout(wait); wait = setTimeout(() => { const el = pagesEl(); if (el) setPage(Math.round(el.scrollLeft / el.clientWidth)); }, 90); }, { passive: true });
    } else {
      dock.innerHTML = links;
    }
    if (name === 'bible') fillChapter();
  }
  function navigate() {
    const k = r => r.name + (r.arg || '');
    if (route.name !== 'story') seen[k(route)] = window.scrollY;
    hush();
    if (sheet.open) sheet.close();
    const from = route;
    route = parse();
    // Coming back from learning a verse returns to the same page of the story.
    if (from.name === 'story' && route.name === 'verse') seen['page' + from.arg] = at;
    at = route.name === 'story' ? seen['page' + route.arg] || 0 : 0; hidden = new Set();
    if (route.name === 'story') delete seen['page' + route.arg];
    render();
    if (route.name === 'grown-ups') checkShelf();
    if (route.name === 'grown-ups' || route.name === 'sign-in') auth.load?.();
    app.classList.remove('enter'); void app.offsetWidth; app.classList.add('enter');
    window.scrollTo(0, ['tonight', 'stories', 'pray', 'verses', 'grown-ups'].includes(route.name) ? seen[k(route)] || 0 : 0);
  }
  window.addEventListener('hashchange', () => { depth++; navigate(); });
  window.addEventListener('resize', () => { if (route.name === 'story') goPage(at, false); });
  document.addEventListener('visibilitychange', () => { if (document.hidden && voice.on) hush(); });
  document.addEventListener('keydown', e => {
    if (route.name !== 'story' || sheet.open) return;
    if (e.key === 'ArrowRight') { e.preventDefault(); goPage(at + 1); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); goPage(at - 1); }
  });

  /* ---------- look ---------- */
  const darkMode = matchMedia('(prefers-color-scheme: dark)');
  function look() {
    const dark = state.theme === 'dark' || (state.theme === 'auto' && darkMode.matches);
    const root = document.documentElement;
    root.dataset.theme = dark ? 'dark' : 'light';
    root.lang = zh() ? 'zh-Hant' : 'en';
    root.style.fontSize = { s: '92%', m: '100%', l: '115%' }[state.size];
    $('#themeColor').content = dark ? '#10131F' : '#F7F4EE';
  }
  darkMode.addEventListener?.('change', look);

  /* ---------- taps ---------- */
  const toggle = (k, id) => mark(k, id, !state[k].includes(id));
  const set = (k, v) => { state[k] = v; write(k, v); };
  const redraw = () => { const y = window.scrollY; hush(); look(); render(); window.scrollTo(0, y); };
  const actions = {
    back: () => { if (depth) history.back(); else location.hash = 'tonight'; },
    leave: () => { location.hash = 'stories'; },
    shut: () => sheet.close(),
    filter: v => { state.filter = v; render(); },
    lang: v => { set('lang', v); set('trans', v === 'zh' ? 'cuv' : 'bsb'); redraw(); },
    trans: v => { const open = sheet.open && $('#passage')?.dataset.story; set('trans', v); hidden = new Set(); redraw(); if (open) passage(byId.get(open)); },
    level: v => { set('level', v); redraw(); }, theme: v => { set('theme', v); redraw(); }, size: v => { set('size', v); redraw(); }, pace: v => { set('pace', v); redraw(); },
    prev: () => goPage(at - 1), next: () => goPage(at + 1),
    listen: () => { if (voice.on) return hush(); voice.on = true; drawVoice(); readPage(); },
    save: (v, b) => { toggle('saved', v); b.setAttribute('aria-pressed', state.saved.includes(v)); toast(state.saved.includes(v) ? L('Added to favorites', '已加入最愛') : L('Removed from favorites', '已從最愛移除')); },
    answer: (v, b) => {
      const right = +v === byId.get(route.arg).quiz[2], box = b.closest('.quiz');
      b.classList.add(right ? 'right' : 'again');
      if (right) box.querySelectorAll('button').forEach(x => { x.disabled = x !== b; });
      $('#quizSay').textContent = right ? L('Yes! That’s right.', '答對了！') : L('Not quite. Have another try!', '差一點點，再試一次！');
    },
    passage: v => passage(byId.get(v)),
    finish: v => { if (!state.done.includes(v)) mark('done', v, true); location.hash = 'goodnight'; },
    spark: () => { let n; do n = Math.floor(Math.random() * window.SPARKS.length); while (n === state.spark); state.spark = n; $('#spark').textContent = T(window.SPARKS[n]); },
    moment: v => { const m = window.MOMENTS.find(x => x[0] === v); openSheet(T(m[2]), `<section class="card prayer"><p>${T(m[3])}</p>${listenBtn('moment:' + v)}</section>`); },
    say: v => {
      if (voice.on) return hush();
      const [k, id] = v.split(':'), vl = state.trans === 'cuv' ? 'zh' : 'en';
      const [text, lang] = { moment: () => [T(window.MOMENTS.find(x => x[0] === id)[3]), state.lang], made: () => [madeText(), state.lang], yes: () => [T(window.YES_PRAYER), state.lang], lords: () => [window.LORDS.map(x => verse(x[0])).join(' '), vl], verse: () => [verse(byId.get(id).v), vl], blessing: () => [verse(window.BLESSING), vl] }[k]();
      voice.on = true; speak(text, lang, () => { voice.on = false; });
    },
    make: (v, b) => { const [k, i] = v.split(':'), a = state.made[k] ||= []; const on = a.includes(+i); state.made[k] = on ? a.filter(x => x !== +i) : [...a, +i]; b.setAttribute('aria-pressed', !on); $('#made').innerHTML = madeCard(); },
    unmake: () => { state.made = {}; const y = scrollY; render(); scrollTo(0, y); },
    answered: v => { const x = state.list.find(p => p.id === v); if (!x) return redraw(); const on = !x.done; setPrayer(v, { text: x.text, done: on ? 1 : 0 }); redraw(); if (on) toast(L('Thank You, God!', '感謝神！')); },
    unlist: v => { setPrayer(v, { gone: 1 }); redraw(); },
    hide: v => { const t = tokens(byId.get(v).v), left = t.map((x, i) => x[1] && !hidden.has(i) ? i : -1).filter(i => i >= 0); const n = Math.max(1, Math.ceil(t.filter(x => x[1]).length / 5)); for (let k = 0; k < n && left.length; k++) hidden.add(left.splice(Math.floor(Math.random() * left.length), 1)[0]); $('#words').innerHTML = words(byId.get(v)); if (!left.length) toast(L('All hidden. Can you say it?', '全都藏起來了，你會背嗎？')); },
    showall: v => { hidden = new Set(); $('#words').innerHTML = words(byId.get(v)); },
    peek: v => { const [id, i] = v.split(':'); hidden.delete(+i); $('#words').innerHTML = words(byId.get(id)); },
    know: v => { toggle('known', v); redraw(); if (state.known.includes(v)) toast(L('Well done! A star for you.', '太棒了！送你一顆星星。')); },
    turn: v => { let [b, c] = state.place; c += +v; if (c < 1) { b--; c = BOOKS[b - 1][2]; } else if (c > BOOKS[b - 1][2]) { b++; c = 1; } setPlace(b, c); },
    reset: () => openSheet(L('Erase everything?', '全部清除？'), `<p class="sub">${signedIn ? L('Read stories, favorites, learned verses and your prayer list will be erased from your account and all your devices. This can’t be undone.', '讀過的故事、最愛、背起的經文和禱告清單，都會從你的帳號和所有裝置上清除，無法復原。') : L('Read stories, favorites, learned verses and your prayer list will be gone from this device. This can’t be undone.', '讀過的故事、最愛、背起的經文和禱告清單都會從這部裝置刪除，無法復原。')}</p><div class="pair"><button type="button" class="btn" data-act="shut">${L('Keep them', '保留')}</button><button type="button" class="btn danger" data-act="wipe">${L('Erase', '清除')}</button></div>`),
    download,
    authMode: v => { form.email = $('#authEmail')?.value.trim() || form.email; form.mode = v; render(); },
    google: () => authStep(() => auth.google()),
    retryAuth: () => { auth.status = 'loading'; render(); auth.load(); },
    signOut: async () => { if (!await VLock.leave()) return; await Promise.race([syncNow(), new Promise(r => setTimeout(r, 3000))]); authStep(() => auth.signOut(), () => toast(L('Signed out', '已登出'))); },
    wipe: () => { for (const k of ['done', 'saved', 'known']) for (const id of Object.keys(data[k])) data[k][id] = [0, stamp(data[k][id][1])]; for (const [id, p] of Object.entries(data.prayers)) data.prayers[id] = { gone: 1, at: stamp(p.at) }; store(); if (auth.user) syncNow(); sheet.close(); redraw(); toast(L('Erased', '已清除')); }
  };
  document.addEventListener('click', e => { const b = e.target.closest('[data-act]'); if (b) actions[b.dataset.act]?.(b.dataset.v, b); });
  document.addEventListener('submit', e => {
    if (e.target.id === 'authForm') {
      e.preventDefault();
      const email = form.email = $('#authEmail').value.trim(), password = $('#authPassword')?.value;
      if (form.mode === 'reset') return authStep(() => auth.reset(email), () => { form.mode = 'in'; render(); toast(L('Check your email for a link', '請查看電子郵件裡的連結')); });
      return authStep(() => form.mode === 'up' ? auth.signUp(email, password) : auth.signIn(email, password));
    }
    if (e.target.id === 'ageForm') {
      e.preventDefault();
      const age = new Date().getFullYear() - Number($('#bornYear').value);
      setGrown(age > 18 && age < 120 ? 'yes' : 'no'); render();
      return;
    }
    if (e.target.id !== 'addPrayer') return;
    e.preventDefault();
    const text = $('#prayerText').value.trim(); if (!text) return;
    if (state.list.length >= Data.MAX) return toast(L('The list is full. Remove a prayer first.', '清單滿了，請先移除一項。'));
    if (!setPrayer(Date.now().toString(36) + Math.random().toString(36).slice(2, 6), { text, done: 0 })) toast(L('Could not save on this device', '無法儲存在這部裝置'));
    redraw();
  });
  document.addEventListener('change', e => {
    if (e.target.id === 'book') setPlace(+e.target.value, 1);
    if (e.target.id === 'chapter') setPlace(state.place[0], +e.target.value);
  });

  bringOver();
  show();
  look();
  navigate();
  if (signedIn) auth.load?.();
  if ('speechSynthesis' in window) speechSynthesis.getVoices();
  if ('serviceWorker' in navigator && $('link[rel="manifest"]')) navigator.serviceWorker.register('sw.js').catch(() => {});
})();
