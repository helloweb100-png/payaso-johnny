/* =========================================================
   PAYASO JOHNNY · «La Función de Gala»
   JS nativo, sin dependencias. Todo tiene respaldo: si algo
   falla, el contenido sigue visible (ver styles.css).
   ========================================================= */

/* Único lugar donde vive el número de WhatsApp (10 dígitos, sin +52).
   Si se deja vacío, el botón flotante y el envío del formulario se ocultan. */
const WHATSAPP_NUMBER = "5546087203";

(() => {
  'use strict';

  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => Array.from(c.querySelectorAll(s));
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const root = document.documentElement;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const state = { ready: false };
  const safe = (fn) => { try { fn(); } catch (e) { /* un módulo roto no debe tumbar al resto */ } };

  const waOk = /^\d{10}$/.test(WHATSAPP_NUMBER);
  const waUrl = (msg) => waOk ? `https://wa.me/52${WHATSAPP_NUMBER}?text=${encodeURIComponent(msg)}` : null;

  /* ---------------------------------------------------------
     WhatsApp: href de todos los [data-wa] + botón flotante
     --------------------------------------------------------- */
  function initWhatsApp() {
    $$('[data-wa]').forEach((a) => {
      if (!waOk) { a.hidden = a.id === 'waFloat'; if (a.id !== 'waFloat') a.removeAttribute('data-wa'); return; }
      a.href = waUrl(a.dataset.waMsg || 'Hola Johnny, quiero información para mi fiesta.');
      a.target = '_blank';
      a.rel = 'noopener';
    });
    if (!waOk) {
      const send = $('[data-wa-send]');
      if (send) send.hidden = true;
      return;
    }
    const fl = $('#waFloat');
    if (fl) {
      setTimeout(() => fl.classList.add('show'), 4000);
      setTimeout(() => fl.classList.remove('show'), 10000);
    }
  }

  /* ---------------------------------------------------------
     Revelados con respaldo por geometría
     --------------------------------------------------------- */
  const reveals = $$('[data-reveal]');
  function reveal(el) {
    if (el.classList.contains('is-in')) return;
    if (el.hasAttribute('data-hero') && !state.ready) return;
    el.classList.add('is-in');
  }
  function initReveal() {
    $$('[data-stagger]').forEach((g) => {
      $$('[data-reveal]', g).forEach((el, i) => { if (!el.dataset.delay) el.dataset.delay = String(i * 90); });
    });
    reveals.forEach((el) => {
      const d = parseInt(el.dataset.delay || '0', 10);
      if (d) el.style.setProperty('--d', d + 'ms');
    });
    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver((entries) => {
        entries.forEach((e) => { if (e.isIntersecting) { reveal(e.target); if (e.target.classList.contains('is-in')) io.unobserve(e.target); } });
      }, { threshold: 0.01, rootMargin: '0px 0px -6% 0px' });
      reveals.forEach((el) => io.observe(el));
    }
  }
  let odoRun = () => {};
  function sweep() {
    const vh = window.innerHeight;
    reveals.forEach((el) => {
      if (el.classList.contains('is-in')) return;
      const r = el.getBoundingClientRect();
      if (r.top < vh * 0.94 && r.bottom > 0) reveal(el);
    });
    const o = $('#odo');
    if (o) { const r = o.getBoundingClientRect(); if (r.top < vh * 0.9 && r.bottom > 0) odoRun(); }
  }

  /* ---------------------------------------------------------
     Cargador «Abriendo el telón» (≤ 2.5 s)
     --------------------------------------------------------- */
  function ready() {
    if (state.ready) return;
    state.ready = true;
    document.body.classList.add('is-ready');
    sweep();
  }
  function initLoader() {
    const l = $('#loader');
    if (!l) { ready(); return; }
    const bar = $('.ld__bar', l);
    const num = $('.ld__num', l);
    const dur = reduce ? 500 : 1600;
    const t0 = performance.now();
    (function tick(now) {
      const p = clamp((now - t0) / dur);
      if (num) num.textContent = Math.round(p * 100) + '%';
      if (bar) bar.style.animation = 'none', bar.style.transform = `scaleX(${p})`;
      if (p < 1) requestAnimationFrame(tick);
    })(t0);
    setTimeout(() => l.classList.add('open'), reduce ? 600 : 1700);
    setTimeout(() => { l.classList.add('gone'); ready(); }, reduce ? 1000 : 2450);
    setTimeout(ready, 2500);
  }

  /* ---------------------------------------------------------
     Encabezado, menú móvil, progreso, puntos
     --------------------------------------------------------- */
  function initMenu() {
    const b = $('#burger'), m = $('#menu');
    if (!b || !m) return;
    const set = (open) => {
      b.setAttribute('aria-expanded', String(open));
      b.setAttribute('aria-label', open ? 'Cerrar menú' : 'Abrir menú');
      m.classList.toggle('open', open);
      m.setAttribute('aria-hidden', String(!open));
      root.classList.toggle('menu-open', open);
    };
    b.addEventListener('click', () => set(b.getAttribute('aria-expanded') !== 'true'));
    $$('a', m).forEach((a) => a.addEventListener('click', () => set(false)));
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') set(false); });
  }
  function initDots() {
    const links = $$('.dots a');
    if (!links.length || !('IntersectionObserver' in window)) return;
    const map = new Map();
    links.forEach((a) => { const s = $(a.getAttribute('href')); if (s) map.set(s, a); });
    const io = new IntersectionObserver((es) => {
      es.forEach((e) => {
        if (e.isIntersecting) { links.forEach((l) => l.classList.remove('is-active')); const a = map.get(e.target); if (a) a.classList.add('is-active'); }
      });
    }, { rootMargin: '-45% 0px -45% 0px' });
    map.forEach((_, s) => io.observe(s));
  }

  /* ---------------------------------------------------------
     Motor de scroll: escribe --p (0–1) en cada [data-scrub]
     --------------------------------------------------------- */
  const hooks = {};
  let scrubEls = [];
  let tickPending = false;
  function runScroll() {
    tickPending = false;
    const vh = window.innerHeight;
    const doc = Math.max(1, root.scrollHeight - vh);
    const bar = $('#bar');
    if (bar) bar.style.setProperty('--p', clamp(window.scrollY / doc).toFixed(4));
    scrubEls.forEach((el) => {
      const r = el.getBoundingClientRect();
      let p;
      if (el.dataset.scrub === 'sticky') {
        const total = r.height - vh;
        p = total > 0 ? clamp(-r.top / total) : 0;
      } else {
        p = clamp((vh - r.top) / (vh + r.height));
      }
      const prev = el._p;
      if (prev === undefined || Math.abs(prev - p) > 0.0005) {
        el._p = p;
        el.style.setProperty('--p', p.toFixed(4));
        const h = hooks[el.id];
        if (h) safe(() => h(p, el));
      }
    });
    $$('[data-parallax]').forEach((el) => {
      const host = el.parentElement.getBoundingClientRect();
      const y = (host.top + host.height / 2 - vh / 2) * parseFloat(el.dataset.parallax);
      el.style.setProperty('--py', y.toFixed(1) + 'px');
    });
    sweep();
  }
  function onScroll() { if (!tickPending) { tickPending = true; requestAnimationFrame(runScroll); } }
  function initScroll() {
    const foot = $('.foot');
    if (foot && !foot.dataset.scrub) foot.dataset.scrub = 'view';
    scrubEls = $$('[data-scrub]');
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    runScroll();
  }

  /* ---------------------------------------------------------
     Utilidades de capa: slides con iris, bombillas, tilt…
     --------------------------------------------------------- */
  function setActive(list, idx) {
    const cur = list.findIndex((s) => s.classList.contains('is-active'));
    if (cur === idx || !list[idx]) return;
    if (cur > -1) {
      const prev = list[cur];
      prev.classList.remove('is-active');
      prev.classList.add('was');
      setTimeout(() => prev.classList.remove('was'), 1150);
    }
    list[idx].classList.remove('was');
    list[idx].classList.add('is-active');
  }

  function placeBulbs(box, n, kind, inset) {
    if (!box) return;
    box.textContent = '';
    const host = box.parentElement;
    const W = host.clientWidth, H = host.clientHeight;
    if (!W || !H) return;
    const o = inset || 0;
    const pts = [];
    if (kind === 'arch') {
      const w = W - o * 2, h = H - o * 2, R = w / 2;
      const side = h - R, arc = Math.PI * R, total = side * 2 + arc + w;
      for (let i = 0; i < n; i++) {
        let d = (i / n) * total, x, y;
        if (d < side) { x = o; y = o + h - d; }
        else if ((d -= side) < arc) { const a = Math.PI + (d / arc) * Math.PI; x = o + R + Math.cos(a) * R; y = o + R + Math.sin(a) * R; }
        else if ((d -= arc) < side) { x = o + w; y = o + R + d; }
        else { d -= side; x = o + w - d; y = o + h; }
        pts.push([x, y]);
      }
    } else {
      const w = W - o * 2, h = H - o * 2, total = 2 * (w + h);
      for (let i = 0; i < n; i++) {
        let d = (i / n) * total, x, y;
        if (d < w) { x = o + d; y = o; }
        else if ((d -= w) < h) { x = o + w; y = o + d; }
        else if ((d -= h) < w) { x = o + w - d; y = o + h; }
        else { d -= w; x = o; y = o + h - d; }
        pts.push([x, y]);
      }
    }
    const frag = document.createDocumentFragment();
    pts.forEach((p, i) => {
      const b = document.createElement('i');
      b.className = 'bulb';
      b.style.cssText = `left:${p[0].toFixed(1)}px;top:${p[1].toFixed(1)}px;--i:${i}`;
      frag.appendChild(b);
    });
    box.appendChild(frag);
  }
  function initBulbs() {
    const build = () => {
      placeBulbs($('#archBulbs'), 26, 'arch', 3);
      placeBulbs($('#finalBulbs'), innerWidth < 640 ? 30 : 52, 'rect', 2);
    };
    build();
    let t;
    window.addEventListener('resize', () => { clearTimeout(t); t = setTimeout(build, 200); });
    window.addEventListener('load', build);
  }

  /* ---------------------------------------------------------
     Hero: carrusel con iris, canvas de papel metálico y chispas
     --------------------------------------------------------- */
  function initHero() {
    const hero = $('#hero');
    if (!hero) return;
    const slides = $$('.arch__inner .slide', hero);
    const labels = $$('.arch__label span', hero);
    let idx = 0, timer = null;
    const go = (i) => {
      idx = i % slides.length;
      setActive(slides, idx);
      labels.forEach((l, k) => l.classList.toggle('on', k === idx));
    };
    const start = () => { if (!timer && !reduce) timer = setInterval(() => go(idx + 1), 3600); };
    const stop = () => { clearInterval(timer); timer = null; };
    if ('IntersectionObserver' in window) {
      new IntersectionObserver((es) => es.forEach((e) => e.isIntersecting ? start() : stop()), { threshold: 0.1 }).observe(hero);
    } else start();
    document.addEventListener('visibilitychange', () => document.hidden ? stop() : start());

    /* Canvas */
    const cv = $('#fx');
    if (!cv || !cv.getContext) return;
    const ctx = cv.getContext('2d');
    const cols = ['#FFD60A', '#FFE45C', '#E9E4FF', '#E8147F', '#18B4F2', '#FFB000'];
    const N = innerWidth < 720 ? 60 : 140;
    const pieces = [], sparks = [];
    const mouse = { x: -999, y: -999 };
    let W = 0, H = 0, dpr = 1, raf = 0, last = 0, nextFountain = 1200, running = false, visible = true;
    const size = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = hero.clientWidth; H = hero.offsetHeight;
      cv.width = W * dpr; cv.height = H * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    const mk = (init) => ({
      x: Math.random() * W, y: init ? Math.random() * H : -20,
      w: 5 + Math.random() * 7, h: 9 + Math.random() * 10,
      vy: 0.5 + Math.random() * 1.2, rot: Math.random() * 6.28, vr: (Math.random() - 0.5) * 0.08,
      ph: Math.random() * 6.28, sw: Math.random() * 6.28, c: cols[(Math.random() * cols.length) | 0]
    });
    const fountain = () => {
      const x = W * (0.12 + Math.random() * 0.76);
      for (let i = 0; i < 24; i++) {
        const a = -Math.PI / 2 + (Math.random() - 0.5) * 0.7, s = 6 + Math.random() * 5;
        sparks.push({ x, y: H * 0.97, vx: Math.cos(a) * s * 0.6, vy: Math.sin(a) * s, life: 1, d: 0.008 + Math.random() * 0.01, c: Math.random() < 0.7 ? '#FFE45C' : '#ffffff' });
      }
    };
    const draw = (dt, t) => {
      ctx.clearRect(0, 0, W, H);
      for (const p of pieces) {
        if (dt) {
          p.y += p.vy * dt;
          p.x += (Math.sin(t * 0.0007 + p.ph) * 0.6 + 0.15) * dt;
          const dx = p.x - mouse.x, dy = p.y - mouse.y, d2 = dx * dx + dy * dy;
          if (d2 < 8100) { const d = Math.sqrt(d2) || 1; p.x += (dx / d) * 2.2 * dt; p.y += (dy / d) * 1.2 * dt; }
          p.rot += p.vr * dt; p.sw += 0.05 * dt;
          if (p.y > H + 20) { p.y = -20; p.x = Math.random() * W; }
          if (p.x > W + 20) p.x = -20;
        }
        ctx.save();
        ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.scale(1, Math.cos(p.sw));
        ctx.fillStyle = p.c; ctx.globalAlpha = 0.9;
        ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        ctx.restore();
      }
      ctx.globalAlpha = 1;
      for (let i = sparks.length - 1; i >= 0; i--) {
        const s = sparks[i];
        s.vy += 0.14 * dt; s.x += s.vx * dt; s.y += s.vy * dt; s.life -= s.d * dt * 2;
        if (s.life <= 0) { sparks.splice(i, 1); continue; }
        ctx.globalAlpha = s.life; ctx.fillStyle = s.c;
        ctx.beginPath(); ctx.arc(s.x, s.y, 2.2 * s.life + 0.4, 0, 6.283); ctx.fill();
      }
      ctx.globalAlpha = 1;
    };
    const loop = (ts) => {
      if (!running) return;
      const dt = Math.min(32, ts - last || 16) / 16.7; last = ts;
      nextFountain -= dt * 16.7;
      if (nextFountain <= 0) { fountain(); nextFountain = 2000 + Math.random() * 1500; }
      draw(dt, ts);
      raf = requestAnimationFrame(loop);
    };
    const run = () => { if (running || reduce) return; running = true; last = 0; raf = requestAnimationFrame(loop); };
    const halt = () => { running = false; cancelAnimationFrame(raf); };
    size();
    for (let i = 0; i < N; i++) pieces.push(mk(true));
    draw(0, 0);
    if (reduce) return;
    run();
    if ('IntersectionObserver' in window) {
      new IntersectionObserver((es) => es.forEach((e) => { visible = e.isIntersecting; visible && !document.hidden ? run() : halt(); }), { threshold: 0 }).observe(hero);
    }
    document.addEventListener('visibilitychange', () => (document.hidden || !visible) ? halt() : run());
    window.addEventListener('resize', () => { size(); });
    hero.addEventListener('pointermove', (e) => { const r = hero.getBoundingClientRect(); mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top; });
    hero.addEventListener('pointerleave', () => { mouse.x = mouse.y = -999; });
  }

  /* ---------------------------------------------------------
     Cinta: se acelera con el scroll
     --------------------------------------------------------- */
  function initMarquee() {
    if (reduce) return;
    const tracks = $$('.cinta__track');
    let lastY = window.scrollY, vel = 0, running = false;
    const step = () => {
      const y = window.scrollY, dy = Math.abs(y - lastY); lastY = y;
      vel = lerp(vel, Math.min(dy / 6, 6), 0.12);
      tracks.forEach((t) => { try { const a = t.getAnimations()[0]; if (a) a.playbackRate = 1 + vel; } catch (e) { /* noop */ } });
      if (vel > 0.02 || dy > 0) requestAnimationFrame(step); else { running = false; tracks.forEach((t) => { try { const a = t.getAnimations()[0]; if (a) a.playbackRate = 1; } catch (e) { /* noop */ } }); }
    };
    window.addEventListener('scroll', () => { if (!running) { running = true; requestAnimationFrame(step); } }, { passive: true });
  }

  /* ---------------------------------------------------------
     S2 · Odómetro del 35
     --------------------------------------------------------- */
  function initOdometer() {
    const o = $('#odo');
    if (!o) return;
    const cols = $$('.odo__col', o);
    let done = false;
    cols.forEach((c) => {
      const d = parseInt(c.dataset.d, 10);
      c.textContent = '';
      const strip = document.createElement('span');
      strip.className = 'odo__strip';
      for (let k = 0; k < 10; k++) { const i = document.createElement('i'); i.textContent = k; strip.appendChild(i); }
      c.appendChild(strip);
      c._d = d; c._s = strip;
    });
    odoRun = () => {
      if (done) return; done = true;
      cols.forEach((c, i) => setTimeout(() => { c._s.style.transform = `translateY(${-c._d * 10}%)`; }, i * 250));
    };
    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { odoRun(); io.disconnect(); } }), { threshold: 0.3 });
      io.observe(o);
    }
    setTimeout(odoRun, 7000);
  }

  /* ---------------------------------------------------------
     S3 · Retrato por capítulos
     --------------------------------------------------------- */
  function initConoce() {
    const slides = $$('.portrait__frame .slide');
    const chaps = $$('.chap');
    if (!slides.length || !chaps.length || !('IntersectionObserver' in window)) return;
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) setActive(slides, parseInt(e.target.dataset.i, 10)); }), { rootMargin: '-45% 0px -45% 0px' });
    chaps.forEach((c) => io.observe(c));
  }

  /* ---------------------------------------------------------
     S4 · Texto karaoke + ecualizador
     --------------------------------------------------------- */
  function initNino() {
    const t = $('[data-words]');
    if (t) {
      const txt = t.textContent.trim().replace(/\s+/g, ' ');
      const words = txt.split(' ');
      t.innerHTML = `<span class="sr">${txt}</span>` + words.map((w, i) => `<span class="nino__w" style="--i:${i}" aria-hidden="true">${w}</span>`).join(' ');
      t.style.setProperty('--n', words.length);
    }
    const eq = $('.eq');
    if (eq) { for (let k = 0; k < 28; k++) { const i = document.createElement('i'); i.style.setProperty('--k', k); eq.appendChild(i); } }
  }

  /* ---------------------------------------------------------
     S6 · Riel de eventos
     --------------------------------------------------------- */
  function initEventos() {
    const sec = $('#eventos'), rail = $('#rail');
    if (!sec || !rail) return;
    const bar = $('.rail-bar i', sec);
    const mq = window.matchMedia('(min-width:1024px)');
    const layout = () => {
      const desk = mq.matches;
      sec.classList.toggle('hs', desk);
      if (desk) {
        rail.scrollLeft = 0;
        sec.style.setProperty('--rail-max', Math.max(0, rail.offsetWidth - window.innerWidth) + 'px');
      } else sec.style.removeProperty('--rail-max');
      onScroll();
    };
    hooks.eventos = (p) => { if (mq.matches && bar) bar.style.setProperty('--rp', Math.max(0.04, p).toFixed(3)); };
    rail.addEventListener('scroll', () => {
      if (mq.matches || !bar) return;
      const m = rail.scrollWidth - rail.clientWidth;
      bar.style.setProperty('--rp', (m > 0 ? Math.max(0.08, rail.scrollLeft / m) : 1).toFixed(3));
    }, { passive: true });
    layout();
    window.addEventListener('resize', layout);
    window.addEventListener('load', layout);
    // brillo que sigue al puntero en las tarjetas
    $$('.ev', rail).forEach((c) => { const g = document.createElement('span'); g.className = 'ev__glow'; g.setAttribute('aria-hidden', 'true'); c.appendChild(g); });
  }

  /* ---------------------------------------------------------
     S7 · Tiovivo 3D
     --------------------------------------------------------- */
  function initTiovivo() {
    const sec = $('#tiovivo'), ring = $('#ring3d');
    if (!sec || !ring) return;
    sec.classList.add('rig-on');
    const cards = $$('.card3d', ring);
    hooks.tiovivo = (p) => {
      cards.forEach((c, i) => {
        const a = ((i * 36 - p * 360) * Math.PI) / 180;
        const k = (Math.cos(a) + 1) / 2; // 1 frente, 0 fondo
        c.style.opacity = (0.35 + 0.65 * k).toFixed(2);
        c.style.filter = `brightness(${(0.7 + 0.3 * k).toFixed(2)})`;
      });
    };
    hooks.tiovivo(0);
  }

  /* ---------------------------------------------------------
     S8 · La imagen se abre en grande
     --------------------------------------------------------- */
  function initCine() {
    hooks.cine = (p, el) => {
      el.style.setProperty('--q', clamp(p / 0.6).toFixed(4));
      el.classList.toggle('on', p > 0.65);
    };
  }

  /* ---------------------------------------------------------
     S9 · Reel de videos
     --------------------------------------------------------- */
  function initReel() {
    const rail = $('#reelRail');
    if (!rail) return;
    const cards = $$('.phone', rail);
    const now = $('#reelNow');
    cards.forEach((c, i) => {
      const v = $('video', c), btn = $('.snd', c);
      v.removeAttribute('controls');
      v.muted = true; v.loop = true; v.playsInline = true;
      v.addEventListener('loadedmetadata', () => { if (v.videoWidth && v.videoHeight) c.style.aspectRatio = `${v.videoWidth} / ${v.videoHeight}`; });
      if (btn) btn.addEventListener('click', () => {
        const mute = !v.muted;
        cards.forEach((o) => { const ov = $('video', o), ob = $('.snd', o); ov.muted = true; if (ob) { ob.textContent = '🔇'; ob.setAttribute('aria-pressed', 'false'); } });
        if (!mute) { v.muted = false; btn.textContent = '🔊'; btn.setAttribute('aria-pressed', 'true'); }
        v.play().catch(() => {});
      });
    });
    if (!('IntersectionObserver' in window)) return;
    const near = new IntersectionObserver((es) => es.forEach((e) => {
      if (!e.isIntersecting) return;
      const v = $('video', e.target);
      if (v.preload === 'none') v.preload = 'metadata';
      near.unobserve(e.target);
    }), { rootMargin: '500px 700px' });
    const play = new IntersectionObserver((es) => es.forEach((e) => {
      const v = $('video', e.target), i = cards.indexOf(e.target);
      if (e.isIntersecting && e.intersectionRatio >= 0.6) {
        cards.forEach((o) => { if (o !== e.target) $('video', o).pause(); });
        v.play().catch(() => {});
        if (now) now.textContent = String(i + 1).padStart(2, '0');
      } else v.pause();
    }), { threshold: [0, 0.6, 1] });
    cards.forEach((c) => { near.observe(c); play.observe(c); });
  }

  /* ---------------------------------------------------------
     S10 · Ruta del show
     --------------------------------------------------------- */
  function initRuta() {
    const box = $('#route'), svg = $('#routeSvg'), path = $('#routePath'), ghost = $('#routeGhost'), nose = $('#routeNose');
    if (!box || !svg || !path || !nose) return;
    let len = 0, W = 0;
    const build = () => {
      W = box.clientWidth; const H = box.clientHeight;
      if (!W || !H) return;
      svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
      const desk = W >= 700;
      const xs = desk ? [0.5, 0.44, 0.56, 0.44, 0.56, 0.44, 0.5].map((v) => v * W) : [20, 28, 18, 28, 18, 28, 20];
      const pts = xs.map((x, i) => [x, (H * i) / (xs.length - 1)]);
      let d = `M${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`;
      for (let i = 1; i < pts.length; i++) {
        const [x1, y1] = pts[i - 1], [x2, y2] = pts[i], ym = (y1 + y2) / 2;
        d += ` C${x1.toFixed(1)} ${ym.toFixed(1)} ${x2.toFixed(1)} ${ym.toFixed(1)} ${x2.toFixed(1)} ${y2.toFixed(1)}`;
      }
      path.setAttribute('d', d); ghost.setAttribute('d', d);
      len = path.getTotalLength();
      path.style.strokeDasharray = String(len);
      move(box._p || 0);
    };
    const move = (pr) => {
      if (!len) return;
      path.style.strokeDashoffset = String(len * (1 - pr));
      const pt = path.getPointAtLength(len * pr);
      nose.style.left = pt.x.toFixed(1) + 'px';
      nose.style.top = pt.y.toFixed(1) + 'px';
    };
    hooks.ruta = () => {
      const r = box.getBoundingClientRect();
      const pr = clamp((window.innerHeight * 0.62 - r.top) / r.height);
      box._p = pr; move(pr);
    };
    build();
    window.addEventListener('resize', build);
    window.addEventListener('load', build);
    window.addEventListener('scroll', () => { if (hooks.ruta) hooks.ruta(); }, { passive: true });
  }

  /* ---------------------------------------------------------
     S11 · Formulario por pasos + boleto
     --------------------------------------------------------- */
  function initForm() {
    const form = $('#form');
    if (!form) return;
    const steps = $$('.step', form);
    const prog = $('#formProg'), lbl = $('#formStepLbl'), prev = $('#prevBtn'), next = $('#nextBtn'), err = $('#formErr');
    const f = {
      nombre: $('#f-nombre'), zona: $('#f-zona'), fecha: $('#f-fecha'), inv: $('#f-inv'), msg: $('#f-msg')
    };
    let cur = 0;
    const today = new Date(); today.setMinutes(today.getMinutes() - today.getTimezoneOffset());
    if (f.fecha) f.fecha.min = today.toISOString().slice(0, 10);

    const evento = () => { const r = $('input[name="evento"]:checked', form); return r ? r : null; };
    const fmtFecha = (v) => {
      if (!v) return '';
      const [y, m, d] = v.split('-').map(Number);
      return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString('es-MX', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
    };
    const ticket = () => {
      const e = evento();
      const vals = {
        nombre: f.nombre.value.trim(),
        evento: e ? e.nextElementSibling.textContent : '',
        zona: f.zona.value,
        fecha: fmtFecha(f.fecha.value),
        invitados: f.inv.value ? '~' + f.inv.value : ''
      };
      $$('[data-t]').forEach((dd) => {
        const v = vals[dd.dataset.t];
        const changed = (v || '—') !== dd.textContent;
        dd.textContent = v || '—';
        dd.classList.toggle('filled', !!v);
        if (changed && v) { dd.style.animation = 'none'; void dd.offsetWidth; dd.style.animation = ''; }
      });
    };
    form.addEventListener('input', ticket);
    form.addEventListener('change', ticket);

    const show = (i) => {
      cur = clamp(i, 0, steps.length - 1);
      steps.forEach((s, k) => s.classList.toggle('is-active', k === cur));
      if (prog) prog.style.width = ((cur + 1) / steps.length * 100) + '%';
      if (lbl) lbl.textContent = `Paso ${cur + 1} de ${steps.length}`;
      if (prev) prev.hidden = cur === 0;
      form.classList.toggle('is-last', cur === steps.length - 1);
      err.textContent = '';
    };
    const check = (i) => {
      [f.nombre, f.zona, f.fecha].forEach((x) => x && x.classList.remove('bad'));
      if (i === 0 && f.nombre.value.trim().length < 2) { f.nombre.classList.add('bad'); return 'Cuéntanos tu nombre para anotarlo en tu boleto.'; }
      if (i === 1 && !evento()) return 'Elige qué vamos a celebrar.';
      if (i === 2 && !f.zona.value) { f.zona.classList.add('bad'); return 'Elige tu zona para saber si llegamos.'; }
      if (i === 3 && !f.fecha.value) { f.fecha.classList.add('bad'); return 'Elige la fecha de tu evento.'; }
      return '';
    };
    next.addEventListener('click', () => {
      const m = check(cur);
      if (m) { err.textContent = m; return; }
      show(cur + 1);
      const first = $('input,select,textarea', steps[cur]);
      if (first && finePointer) first.focus({ preventScroll: true });
    });
    prev.addEventListener('click', () => show(cur - 1));
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      if (cur < steps.length - 1) { next.click(); return; }
      for (let i = 0; i < steps.length; i++) { const m = check(i); if (m) { show(i); err.textContent = m; return; } }
      const n = f.inv.value ? `, con unos ${f.inv.value} invitados` : '';
      const extra = f.msg.value.trim() ? ' ' + f.msg.value.trim() : '';
      const text = `Hola Johnny, soy ${f.nombre.value.trim()}. Quiero cotizar un show para ${evento().value} en ${f.zona.value} el ${fmtFecha(f.fecha.value)}${n}.${extra}`;
      const url = waUrl(text);
      const r = $('#sendBtn').getBoundingClientRect();
      burst(r.left + r.width / 2, r.top + r.height / 2);
      if (!url) { err.textContent = 'Por ahora llámale al 55 4608 7203 para apartar tu fecha.'; return; }
      setTimeout(() => { const w = window.open(url, '_blank', 'noopener'); if (!w) window.location.href = url; }, 450);
    });
    show(0);
  }

  /* ---------------------------------------------------------
     S12 · Acordeón
     --------------------------------------------------------- */
  function initFaq() {
    $$('.qa__q').forEach((b) => b.addEventListener('click', () => {
      const open = b.getAttribute('aria-expanded') !== 'true';
      b.setAttribute('aria-expanded', String(open));
      b.closest('.qa').classList.toggle('open', open);
    }));
  }

  /* ---------------------------------------------------------
     Lightbox accesible
     --------------------------------------------------------- */
  function initLightbox() {
    const lb = $('#lb'), img = $('#lbImg');
    if (!lb) return;
    const items = $$('[data-lb]');
    let i = 0, opener = null;
    const show = (k) => { i = (k + items.length) % items.length; const el = items[i]; img.src = el.currentSrc || el.src; img.alt = el.alt; };
    const open = (k, from) => { opener = from; show(k); lb.hidden = false; root.classList.add('menu-open'); $('.lb__x', lb).focus(); };
    const close = () => { lb.hidden = true; root.classList.remove('menu-open'); if (opener) opener.focus({ preventScroll: true }); };
    items.forEach((el, k) => {
      el.tabIndex = 0; el.setAttribute('role', 'button');
      el.addEventListener('click', () => open(k, el));
      el.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(k, el); } });
    });
    $('.lb__x', lb).addEventListener('click', close);
    $('.lb__p', lb).addEventListener('click', () => show(i - 1));
    $('.lb__n', lb).addEventListener('click', () => show(i + 1));
    lb.addEventListener('click', (e) => { if (e.target === lb) close(); });
    document.addEventListener('keydown', (e) => {
      if (lb.hidden) return;
      if (e.key === 'Escape') close();
      else if (e.key === 'ArrowLeft') show(i - 1);
      else if (e.key === 'ArrowRight') show(i + 1);
      else if (e.key === 'Tab') {
        const f = $$('button', lb), first = f[0], lastB = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); lastB.focus(); }
        else if (!e.shiftKey && document.activeElement === lastB) { e.preventDefault(); first.focus(); }
      }
    });
  }

  /* ---------------------------------------------------------
     Confeti al hacer clic (canvas propio)
     --------------------------------------------------------- */
  const confetti = { cv: null, ctx: null, parts: [], raf: 0 };
  function burst(x, y) {
    if (reduce) return;
    const c = confetti;
    if (!c.cv) { c.cv = $('#confetti'); if (!c.cv) return; c.ctx = c.cv.getContext('2d'); }
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    c.cv.width = innerWidth * dpr; c.cv.height = innerHeight * dpr;
    c.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const cols = ['#FFD60A', '#FFE45C', '#E8147F', '#18B4F2', '#9B5CE8', '#ffffff'];
    for (let i = 0; i < 70; i++) {
      const a = Math.random() * Math.PI * 2, s = 4 + Math.random() * 9;
      c.parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 5, w: 6 + Math.random() * 6, h: 9 + Math.random() * 7, r: Math.random() * 6, vr: (Math.random() - 0.5) * 0.4, life: 1, c: cols[(Math.random() * cols.length) | 0] });
    }
    if (!c.raf) c.raf = requestAnimationFrame(frame);
    function frame() {
      c.ctx.clearRect(0, 0, innerWidth, innerHeight);
      c.parts = c.parts.filter((p) => p.life > 0);
      c.parts.forEach((p) => {
        p.vy += 0.3; p.vx *= 0.99; p.x += p.vx; p.y += p.vy; p.r += p.vr; p.life -= 0.012;
        c.ctx.save(); c.ctx.translate(p.x, p.y); c.ctx.rotate(p.r);
        c.ctx.globalAlpha = Math.max(0, p.life); c.ctx.fillStyle = p.c;
        c.ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h); c.ctx.restore();
      });
      if (c.parts.length) c.raf = requestAnimationFrame(frame);
      else { c.raf = 0; c.ctx.clearRect(0, 0, innerWidth, innerHeight); }
    }
  }
  function initConfetti() {
    document.addEventListener('click', (e) => {
      const t = e.target.closest('[data-confetti]');
      if (!t) return;
      const r = t.getBoundingClientRect();
      burst(e.clientX || r.left + r.width / 2, e.clientY || r.top + r.height / 2);
    });
  }

  /* ---------------------------------------------------------
     Interacciones de puntero: cursor, magnético, tilt, brillo
     --------------------------------------------------------- */
  function initPointer() {
    if (!finePointer) return;
    // Tilt 3D + brillo
    $$('[data-tilt],[data-tilt3d]').forEach((el) => {
      const max = el.hasAttribute('data-tilt3d') ? 6 : 8;
      el.addEventListener('pointermove', (e) => {
        const r = el.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
        el.style.setProperty('--ry', ((x - 0.5) * 2 * max).toFixed(2) + 'deg');
        el.style.setProperty('--rx', (-(y - 0.5) * 2 * max).toFixed(2) + 'deg');
        el.style.setProperty('--gx', (x * 100).toFixed(1) + '%');
        el.style.setProperty('--gy', (y * 100).toFixed(1) + '%');
        el.style.setProperty('--hx', (x * 100).toFixed(1) + '%');
      });
      el.addEventListener('pointerleave', () => { el.style.setProperty('--rx', '0deg'); el.style.setProperty('--ry', '0deg'); });
    });
    // Borde con luz en el bento
    $$('[data-glow]').forEach((el) => el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect();
      el.style.setProperty('--mx', (e.clientX - r.left) + 'px');
      el.style.setProperty('--my', (e.clientY - r.top) + 'px');
    }));
    if (reduce) return;
    // Botones magnéticos
    $$('[data-magnetic]').forEach((el) => {
      el.addEventListener('pointermove', (e) => {
        const r = el.getBoundingClientRect();
        const dx = clamp((e.clientX - (r.left + r.width / 2)) / (r.width / 2), -1, 1) * 8;
        const dy = clamp((e.clientY - (r.top + r.height / 2)) / (r.height / 2), -1, 1) * 8;
        el.style.transform = `translate(${dx.toFixed(1)}px,${dy.toFixed(1)}px)`;
      });
      el.addEventListener('pointerleave', () => { el.style.transform = ''; });
    });
    // Cursor nariz
    const dot = document.createElement('div'), ring = document.createElement('div');
    dot.className = 'cur cur--dot'; ring.className = 'cur cur--ring';
    dot.setAttribute('aria-hidden', 'true'); ring.setAttribute('aria-hidden', 'true');
    document.body.append(dot, ring);
    root.classList.add('has-cursor');
    let mx = -100, my = -100, dx = -100, dy = -100, rx = -100, ry = -100, run = false;
    const loop = () => {
      dx = lerp(dx, mx, 0.4); dy = lerp(dy, my, 0.4); rx = lerp(rx, mx, 0.16); ry = lerp(ry, my, 0.16);
      dot.style.transform = `translate(${dx}px,${dy}px)`;
      ring.style.transform = `translate(${rx}px,${ry}px)`;
      if (Math.abs(mx - rx) > 0.3 || Math.abs(my - ry) > 0.3 || Math.abs(mx - dx) > 0.3) requestAnimationFrame(loop); else run = false;
    };
    window.addEventListener('pointermove', (e) => { mx = e.clientX; my = e.clientY; if (!run) { run = true; requestAnimationFrame(loop); } });
    document.addEventListener('pointerover', (e) => { ring.classList.toggle('is-big', !!e.target.closest('a,button,label,[data-lb]')); });
    document.addEventListener('pointerleave', () => { dot.style.opacity = ring.style.opacity = '0'; });
    document.addEventListener('pointerenter', () => { dot.style.opacity = ring.style.opacity = '1'; });
  }

  /* ---------------------------------------------------------
     Música de fondo: botón flotante (abajo a la izquierda).
     Los navegadores no dejan sonar nada sin que la persona toque la
     página, así que se intenta al cargar y, si lo bloquean, arranca
     con el primer toque o tecla. El botón la pausa o la reanuda.
     --------------------------------------------------------- */
  function initMusica() {
    const a = $('#musica'), b = $('#musicaBtn');
    if (!a || !b) return;
    a.volume = 0.4;
    let quiere = true, retomar = false;
    const pinta = () => {
      const on = !a.paused;
      b.classList.toggle('on', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
      b.setAttribute('aria-label', on ? 'Pausar música de fondo' : 'Activar música de fondo');
    };
    const toca = () => { try { return Promise.resolve(a.play()); } catch (e) { return Promise.reject(e); } };
    ['play', 'pause'].forEach((ev) => a.addEventListener(ev, pinta));
    const gestos = ['pointerdown', 'pointerup', 'keydown'];
    function quita() { gestos.forEach((g) => document.removeEventListener(g, primero, true)); }
    function primero(e) {
      if (b.contains(e.target) || !quiere) return;
      toca().then(quita, () => {});
    }
    gestos.forEach((g) => document.addEventListener(g, primero, true));
    toca().then(quita, () => {});
    b.addEventListener('click', () => {
      quita();
      if (a.paused) {
        quiere = true;
        toca().catch((e) => { if (e && e.name === 'NotSupportedError') b.hidden = true; });
      } else { quiere = false; a.pause(); }
    });
    // Si el navegador oculta la pestaña, se pausa y al volver se reanuda sola
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) { if (!a.paused) { retomar = true; a.pause(); } }
      else if (retomar && quiere) { retomar = false; toca().catch(() => {}); }
    });
    // Si alguien activa el sonido de un video, la música se pausa para no encimarse
    $$('video').forEach((v) => v.addEventListener('volumechange', () => { if (!v.muted && !a.paused) a.pause(); }));
  }

  /* ---------------------------------------------------------
     Arranque
     --------------------------------------------------------- */
  function init() {
    const yr = $('#yr'); if (yr) yr.textContent = new Date().getFullYear();
    safe(initWhatsApp);
    safe(initReveal);
    safe(initLoader);
    safe(initMenu);
    safe(initDots);
    safe(initBulbs);
    safe(initHero);
    safe(initMarquee);
    safe(initOdometer);
    safe(initConoce);
    safe(initNino);
    safe(initEventos);
    safe(initTiovivo);
    safe(initCine);
    safe(initReel);
    safe(initMusica);
    safe(initRuta);
    safe(initForm);
    safe(initFaq);
    safe(initLightbox);
    safe(initConfetti);
    safe(initPointer);
    safe(initScroll);
    // Respaldos por geometría: nada se queda oculto
    setTimeout(sweep, 2000);
    setTimeout(sweep, 3500);
    window.addEventListener('load', () => { setTimeout(sweep, 400); onScroll(); });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
