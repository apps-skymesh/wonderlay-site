/* Wonderlay site */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const toast = (msg) => { const t = $('#toast'); if (!t) return; t.textContent = msg; t.classList.add('show'); clearTimeout(toast._t); toast._t = setTimeout(() => t.classList.remove('show'), 2200); };
  const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };

  /* nav */
  const nav = $('#nav');
  if (nav) { const f = () => nav.classList.toggle('solid', scrollY > 40); f(); addEventListener('scroll', f, { passive: true }); }

  /* reveal */
  const io = new IntersectionObserver((es) => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: .12, rootMargin: '0px 0px -40px 0px' });
  document.querySelectorAll('.reveal').forEach(el => io.observe(el));

  if (!$('#screen')) return; // legal pages stop here

  /* ---------- hero slideshow ---------- */
  const heroSet = [['eiffel', 'Eiffel Tower, Paris'], ['tajmahal', 'Taj Mahal, Agra'], ['machupicchu', 'Machu Picchu, Peru'], ['kinkakuji', 'Kinkaku-ji, Kyoto'], ['goldengate', 'Golden Gate Bridge, San Francisco'], ['petra', 'Petra, Jordan'], ['neuschwanstein', 'Neuschwanstein, Bavaria'], ['isfahan', 'Sheikh Lotfollah Mosque, Isfahan']];
  const heroBg = $('#heroBg'); const nowName = $('#nowName');
  const layers = heroSet.map(([id]) => { const d = document.createElement('div'); d.dataset.src = `/assets/w/${id}_fact_l.webp`; heroBg.appendChild(d); return d; });
  let hi = 0;
  const showHero = (i) => {
    const d = layers[i]; if (!d.style.backgroundImage) d.style.backgroundImage = `url('${d.dataset.src}')`;
    layers.forEach(l => l.classList.remove('on')); void d.offsetWidth; d.classList.add('on');
    nowName.textContent = heroSet[i][1];
    const n = layers[(i + 1) % layers.length]; if (!n.style.backgroundImage) { const im = new Image(); im.src = n.dataset.src; im.onload = () => n.style.backgroundImage = `url('${n.dataset.src}')`; }
  };
  showHero(0);
  if (!reduce) setInterval(() => { hi = (hi + 1) % layers.length; showHero(hi); }, 7000);

  /* golden motes */
  const cv = $('#motes');
  if (cv && !reduce) {
    const cx = cv.getContext('2d'); let W, H, dpr; const ps = [];
    const size = () => { dpr = Math.min(devicePixelRatio || 1, 2); W = cv.width = cv.offsetWidth * dpr; H = cv.height = cv.offsetHeight * dpr; };
    size(); addEventListener('resize', size);
    for (let i = 0; i < 46; i++) ps.push({ x: Math.random(), y: Math.random(), r: Math.random() * 1.6 + .4, s: Math.random() * .00025 + .00008, p: Math.random() * 6.28 });
    let vis = true; new IntersectionObserver(([e]) => vis = e.isIntersecting).observe(cv);
    const tick = (t) => {
      if (vis) {
        cx.clearRect(0, 0, W, H);
        for (const p of ps) {
          p.y -= p.s; if (p.y < -.02) { p.y = 1.02; p.x = Math.random(); }
          const x = (p.x + Math.sin(t / 3000 + p.p) * .01) * W, y = p.y * H, a = .35 + .35 * Math.sin(t / 900 + p.p);
          const g = cx.createRadialGradient(x, y, 0, x, y, p.r * 6 * dpr); g.addColorStop(0, `rgba(255,226,160,${a})`); g.addColorStop(1, 'rgba(255,226,160,0)');
          cx.fillStyle = g; cx.beginPath(); cx.arc(x, y, p.r * 6 * dpr, 0, 6.28); cx.fill();
        }
      }
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  /* ---------- data ---------- */
  const dataP = fetch('/assets/wonders.json?v=60').then(r => r.json());

  /* ---------- playable demo ---------- */
  const demoWonders = [
    { id: 'eiffel', name: 'Eiffel Tower', lvl: 'Level 1 · Paris', fact: 'About <b>2.5 million rivets</b> hold its 18,000 iron parts together.' },
    { id: 'tajmahal', name: 'Taj Mahal', lvl: 'Level 20 · Agra', fact: 'Its minarets lean slightly outward, so if one fell <b>it would fall away from the tomb</b>.' },
    { id: 'kinkakuji', name: 'Kinkaku-ji', lvl: 'Level 16 · Kyoto', fact: 'Its top two floors are covered in <b>pure gold leaf</b>.' },
    { id: 'machupicchu', name: 'Machu Picchu', lvl: 'Level 19 · Peru', fact: 'Its stones were shaped so precisely that they fit together <b>without mortar</b>.' },
  ];
  // board slots: x, y in tile units, z layer
  const SLOTS = [];
  for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) SLOTS.push({ x, y, z: 0 });
  for (const y of [.5, 2.5]) for (const x of [.5, 1.5, 2.5]) SLOTS.push({ x, y, z: 1 });
  SLOTS.push({ x: 1, y: 1.5, z: 2 }, { x: 2, y: 1.5, z: 2 });
  // 24 tiles = 8 kinds x 3

  const screen = $('#screen'), board = $('#board'), trayEl = $('#tray');
  let tiles = [], tray = [], history = [], wi = 0, busy = false, idleT;
  const overlaps = (a, b) => Math.abs(a.x - b.x) < .98 && Math.abs(a.y - b.y) < .98;
  const isFree = (t) => !tiles.some(o => !o.gone && !o.inTray && o.z > t.z && overlaps(o, t));
  const pos = (t) => { const bw = board.clientWidth, bh = board.clientHeight, tw = bw / 4.15, th = tw * 64 / 54; const ox = (bw - tw * 4) / 2, oy = (bh - th * 4) / 2; return { left: ox + t.x * tw - t.z * tw * .04, top: oy + t.y * th - t.z * th * .07, w: tw, h: th }; };
  const facePos = (k) => `${(k % 4) * 100 / 3}% ${k < 4 ? 0 : 100}%`;

  function deal() {
    // reverse-build a solvable deal: repeatedly take 3 free tiles from the full board and give them one kind
    for (let attempt = 0; attempt < 50; attempt++) {
      const left = SLOTS.map((s, i) => ({ ...s, i })); const kinds = new Array(SLOTS.length); const kindOrder = shuffle([0, 1, 2, 3, 4, 5, 6, 7]); let ok = true, k = 0;
      while (left.length) {
        const free = left.filter(t => !left.some(o => o.z > t.z && overlaps(o, t)));
        if (free.length < 3) { ok = false; break; }
        // prefer higher layers first so the top of the pile is mixed
        shuffle(free).sort((a, b) => b.z - a.z + (Math.random() - .5) * 1.2);
        for (const t of free.slice(0, 3)) { kinds[t.i] = kindOrder[k]; left.splice(left.indexOf(t), 1); }
        k++;
      }
      if (ok) return kinds;
    }
    return SLOTS.map((_, i) => i / 3 | 0);
  }

  function setWonder(i) {
    const w = demoWonders[i];
    screen.style.setProperty('--atlas', `url('/assets/img/tiles-${w.id}.webp')`);
    $('#bgPlay').style.backgroundImage = `url('/assets/w/${w.id}_play.webp')`;
    $('#bgFact').style.backgroundImage = `url('/assets/w/${w.id}_fact.webp')`;
    $('#wName').textContent = w.name; $('#wLvl').textContent = w.lvl;
    $('#winName').textContent = w.name; $('#winFact').innerHTML = w.fact;
    const n = demoWonders[(i + 1) % demoWonders.length]; [`/assets/img/tiles-${n.id}.webp`, `/assets/w/${n.id}_play.webp`, `/assets/w/${n.id}_fact.webp`].forEach(s => { new Image().src = s; });
    newGame();
  }

  function newGame() {
    board.innerHTML = ''; tray = []; history = []; busy = false;
    screen.classList.remove('won'); $('#failCard').classList.remove('show'); trayEl.classList.remove('warn');
    trayEl.querySelectorAll('.tile').forEach(e => e.remove());
    const kinds = deal();
    tiles = SLOTS.map((s, i) => ({ ...s, k: kinds[i], id: i }));
    for (const t of tiles) {
      const el = document.createElement('div'); el.className = 'tile'; el.style.backgroundPosition = facePos(t.k); el.style.zIndex = 10 + t.z * 10 + Math.round(t.y * 2);
      el.setAttribute('role', 'button'); el.setAttribute('aria-label', 'Tile'); el.tabIndex = 0;
      el.addEventListener('click', () => pick(t)); el.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(t); } });
      t.el = el; board.appendChild(el);
    }
    layout(); armIdle();
  }

  function layout() {
    for (const t of tiles) {
      if (t.gone || t.inTray) continue;
      const p = pos(t); Object.assign(t.el.style, { left: p.left + 'px', top: p.top + 'px', width: p.w + 'px', height: p.h + 'px' });
      t.el.classList.toggle('covered', !isFree(t));
    }
    layoutTray();
  }

  function slotRect(i) {
    const slots = trayEl.querySelectorAll('i'); const sr = slots[i].getBoundingClientRect(), br = board.getBoundingClientRect();
    return { left: sr.left - br.left, top: sr.top - br.top, w: sr.width, h: sr.width * 64 / 54, dy: (sr.height - sr.width * 64 / 54) / 2 };
  }
  function layoutTray() {
    tray.forEach((t, i) => { const r = slotRect(i); Object.assign(t.el.style, { left: r.left + 'px', top: r.top + r.dy + 'px', width: r.w + 'px', height: r.h + 'px' }); });
  }

  function pick(t) {
    if (busy || t.gone || t.inTray || !isFree(t) || tray.length >= 7) return;
    clearHint(); armIdle();
    history.push({ t, from: { x: t.x, y: t.y, z: t.z } });
    // insert next to same kind
    let at = tray.length; for (let i = tray.length - 1; i >= 0; i--) if (tray[i].k === t.k) { at = i + 1; break; }
    tray.splice(at, 0, t); t.inTray = true;
    t.el.classList.add('fly'); t.el.classList.remove('covered'); t.el.style.zIndex = 60;
    layout();
    setTimeout(() => t.el.classList.remove('fly'), 340);
    const same = tray.filter(o => o.k === t.k);
    if (same.length === 3) {
      busy = true;
      setTimeout(() => {
        same.forEach(o => { burst(o.el); o.el.style.transition = 'transform .25s, opacity .25s'; o.el.style.transform = 'scale(1.25)'; o.el.style.opacity = '0'; });
        setTimeout(() => {
          same.forEach(o => { o.gone = true; o.inTray = false; o.el.remove(); });
          tray = tray.filter(o => !o.gone); history = history.filter(h => !h.t.gone);
          busy = false; layout(); trayEl.classList.toggle('warn', tray.length >= 5);
          if (tiles.every(o => o.gone)) win();
        }, 260);
      }, 330);
    } else {
      trayEl.classList.toggle('warn', tray.length >= 5);
      if (tray.length >= 7) setTimeout(() => $('#failCard').classList.add('show'), 450);
    }
  }

  function burst(el) {
    const br = board.getBoundingClientRect(), r = el.getBoundingClientRect();
    for (let i = 0; i < 8; i++) {
      const b = document.createElement('span'); b.className = 'burst';
      const a = i / 8 * 6.28, d = 30 + Math.random() * 25;
      b.style.left = (r.left - br.left + r.width / 2) + 'px'; b.style.top = (r.top - br.top + r.height / 2) + 'px';
      b.style.setProperty('--dx', Math.cos(a) * d + 'px'); b.style.setProperty('--dy', Math.sin(a) * d + 'px');
      board.appendChild(b); setTimeout(() => b.remove(), 750);
    }
  }

  function win() { clearTimeout(idleT); setTimeout(() => screen.classList.add('won'), 250); }

  $('#nextBtn').addEventListener('click', () => { wi = (wi + 1) % demoWonders.length; screen.classList.remove('won'); setTimeout(() => setWonder(wi), 400); });
  $('#retryBtn').addEventListener('click', newGame);
  $('#undoBtn').addEventListener('click', () => {
    if (busy) return; const h = history.pop(); if (!h) return; const t = h.t;
    tray.splice(tray.indexOf(t), 1); t.inTray = false; t.el.classList.add('fly'); t.el.style.zIndex = 10 + t.z * 10 + Math.round(t.y * 2);
    $('#failCard').classList.remove('show'); layout(); trayEl.classList.toggle('warn', tray.length >= 5); setTimeout(() => t.el.classList.remove('fly'), 340);
  });
  $('#shuffleBtn').addEventListener('click', () => {
    if (busy) return; const on = tiles.filter(t => !t.gone && !t.inTray); const ks = shuffle(on.map(t => t.k));
    on.forEach((t, i) => { t.k = ks[i]; t.el.style.transition = 'transform .3s'; t.el.style.transform = 'rotateY(90deg)'; setTimeout(() => { t.el.style.backgroundPosition = facePos(t.k); t.el.style.transform = ''; }, 300); });
  });
  function bestHint() {
    const free = tiles.filter(t => !t.gone && !t.inTray && isFree(t)); if (!free.length) return null;
    const counts = {}; tray.forEach(t => counts[t.k] = (counts[t.k] || 0) + 1);
    free.sort((a, b) => (counts[b.k] || 0) - (counts[a.k] || 0) || b.z - a.z);
    return free[0];
  }
  function clearHint() { board.querySelectorAll('.hint').forEach(e => e.classList.remove('hint')); }
  $('#hintBtn').addEventListener('click', () => { clearHint(); const t = bestHint(); if (t) t.el.classList.add('hint'); });
  function armIdle() { clearTimeout(idleT); idleT = setTimeout(() => { if (!screen.classList.contains('won')) { const t = bestHint(); if (t) t.el.classList.add('hint'); } }, 6000); }
  addEventListener('resize', () => layout());

  setWonder(0);

  /* ---------- marquee ---------- */
  const marq = $('#marq');
  dataP.then(d => {
    const items = d.map(w => w.name);
    const html = items.map(n => `<span>${n}</span>`).join('');
    marq.innerHTML = html + html;
  });

  /* ---------- wonders rail + lightbox ---------- */
  const rail = $('#rail'), lb = $('#lb');
  const diffLabel = { intro: 'Gentle', easy: 'Easy', normal: 'Normal', relief: 'Breather', hard: 'Hard', superhard: 'Super Hard' };
  // Wonders 41 to 60 have one painting so far; "art" in wonders.json names it.
  const art = (w) => `/assets/w/${w.id}_${w.art || 'fact'}.webp`;
  dataP.then(d => {
    rail.innerHTML = d.map((w, i) => `
      <button class="card" type="button" data-i="${i}" aria-label="${w.name}, ${w.place}">
        <img src="${art(w)}" alt="${w.name}, painted" loading="lazy" decoding="async" width="540" height="1173">
        <span class="lvl">Level ${w.level}</span>
        <span class="diff ${w.difficulty}">${diffLabel[w.difficulty] || ''}</span>
        <span class="cap"><b>${w.name}</b><span>${w.place}</span></span>
      </button>`).join('');
    rail.addEventListener('click', e => {
      const c = e.target.closest('.card'); if (!c) return; const w = d[+c.dataset.i];
      $('#lbImg').src = art(w); $('#lbImg').alt = `${w.name}, painted`;
      $('#lbLvl').textContent = `Wonder ${w.level} of ${d.length} · ${diffLabel[w.difficulty]}`;
      $('#lbName').textContent = w.name; $('#lbPlace').textContent = w.place;
      $('#lbFacts').innerHTML = w.facts.map(f => `<li>${f}</li>`).join('');
      lb.showModal();
    });
  });
  $('#lbClose').addEventListener('click', () => lb.close());
  $('#lbCta').addEventListener('click', () => lb.close());
  lb.addEventListener('click', e => { if (e.target === lb) lb.close(); });
  const step = () => rail.clientWidth * .8;
  $('#railPrev').addEventListener('click', () => rail.scrollBy({ left: -step(), behavior: 'smooth' }));
  $('#railNext').addEventListener('click', () => rail.scrollBy({ left: step(), behavior: 'smooth' }));

  /* ---------- quiz ---------- */
  let qList = [], qi = 0, score = 0, total = 0;
  const renderQ = () => {
    const w = qList[qi % qList.length], q = w.quiz;
    $('#qImg').style.backgroundImage = `url('/assets/w/${w.id}_fact.webp')`; $('#qImg').setAttribute('aria-label', w.name);
    $('#qWhere').textContent = `${w.name} · ${w.place}`; $('#qQ').textContent = q.q; $('#qWhy').textContent = '';
    $('#qOpts').innerHTML = q.options.map((o, i) => `<button class="opt" type="button" data-i="${i}">${o}</button>`).join('');
  };
  $('#qOpts').addEventListener('click', e => {
    const b = e.target.closest('.opt'); if (!b || b.disabled) return;
    const w = qList[qi % qList.length], q = w.quiz, i = +b.dataset.i;
    total++; if (i === q.answer) score++;
    $('#qOpts').querySelectorAll('.opt').forEach((o, j) => { o.disabled = true; if (j === q.answer) o.classList.add('right'); else if (j === i) o.classList.add('wrong'); });
    $('#qWhy').innerHTML = `<b>${i === q.answer ? 'Right!' : 'Not quite.'}</b> ${q.why}`;
    $('#qScore').textContent = score; $('#qTotal').textContent = total;
  });
  $('#qNext').addEventListener('click', () => { qi++; renderQ(); });
  dataP.then(d => { qList = shuffle(d.filter(w => w.quiz)); renderQ(); });

  /* ---------- sharing ---------- */
  const url = 'https://wonderlay.skymesh.app/';
  const share = async (text) => {
    if (navigator.share) { try { await navigator.share({ title: 'Wonderlay', text, url }); } catch (_) { } }
    else { try { await navigator.clipboard.writeText(`${text} ${url}`); toast('Link copied. Paste it anywhere.'); } catch (_) { toast(url); } }
  };
  $('#shareBtn').addEventListener('click', () => share("Match tiles, build the world's wonders. Wonderlay is out now on iPhone and iPad."));
  $('#copyBtn').addEventListener('click', async () => { try { await navigator.clipboard.writeText(url); toast('Link copied'); } catch (_) { toast(url); } });
  $('#qShare').addEventListener('click', () => share(total ? `I scored ${score}/${total} on the Wonderlay world-wonders quiz. Can you beat me?` : 'How well do you know the world\'s wonders? Try the Wonderlay quiz.'));

  /* ---------- trailer ---------- */
  const vid = $('#trailerVid');
  if (vid) {
    new IntersectionObserver(([e]) => { if (e.isIntersecting) { vid.preload = 'auto'; vid.play().catch(() => { }); } else vid.pause(); }, { threshold: .35 }).observe(vid);
    $('#soundBtn').addEventListener('click', () => { vid.muted = !vid.muted; if (!vid.muted) { vid.currentTime = 0; } vid.play().catch(() => { }); $('#soundBtn').textContent = vid.muted ? 'Play with sound' : 'Mute'; });
  }
})();
