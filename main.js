// Veronika Kalgushkina — portfolio. Vanilla JS, no build step.
class App {
  constructor() { this.props = {}; this.state = { active: '', dims: '', menuOpen: false }; }
  setState(patch) { Object.assign(this.state, patch); this.sync(); }
  sync() {
    const a = this.state.active;
    let label = '';
    document.querySelectorAll('.vk-item[data-id]').forEach((n) => {
      const on = n.dataset.id === a;
      n.classList.toggle('is-active', on);
      n.setAttribute('aria-current', on ? 'location' : 'false');
      if (on) label = n.querySelector('.vk-text').textContent;
    });
    const ml = document.getElementById('vk-mlabel'); if (ml) ml.textContent = label;
    const dims = this.state.dims || '';
    document.querySelectorAll('article.vk-case').forEach((el) => el.classList.toggle('is-dim', dims.includes('|' + el.id + '|')));
    const open = !!this.state.menuOpen, menu = document.getElementById('vk-mmenu'), btn = document.getElementById('vk-mtoggle');
    if (menu) menu.hidden = !open;
    if (btn) {
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
      btn.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
      btn.querySelector('.vk-ic-open').hidden = open;
      btn.querySelector('.vk-ic-close').hidden = !open;
    }
  }

  spy() {
    if (this.io) this.io.disconnect();
    if (!('IntersectionObserver' in window)) return;
    const targets = document.querySelectorAll('header[id], article[id], section[id]');
    const atBottom = () => window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4;
    this.io = new IntersectionObserver((entries) => {
      if (this.lockUntil && Date.now() < this.lockUntil) return;
      if (atBottom()) return; // the bottom belongs to the last section, see spyBottom
      const hit = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
      if (hit && hit.target.id && (!this.state || this.state.active !== hit.target.id)) this.setState({ active: hit.target.id });
    }, { rootMargin: '-28% 0px -72% 0px', threshold: 0 });
    targets.forEach((t) => this.io.observe(t));
    // The last section (contacts) is too short to ever reach the 28% line, so at the very
    // bottom of the page it is made active by hand; leaving the bottom hands back to the line.
    if (this.spyBottom) window.removeEventListener('scroll', this.spyBottom);
    const last = targets[targets.length - 1];
    let wasBottom = false;
    this.spyBottom = () => {
      if (!last || (this.lockUntil && Date.now() < this.lockUntil)) return;
      const bottom = atBottom();
      if (bottom && this.state.active !== last.id) this.setState({ active: last.id });
      else if (!bottom && wasBottom) {
        const line = window.innerHeight * 0.28;
        let cur = null;
        targets.forEach((t) => { if (t.getBoundingClientRect().top <= line) cur = t; });
        if (cur && cur.id !== this.state.active) this.setState({ active: cur.id });
      }
      wasBottom = bottom;
    };
    window.addEventListener('scroll', this.spyBottom, { passive: true });
  }

  initCursor() {
    const el = this.cursorEl, label = el.querySelector('.vk-cursor-label');
    if (!window.matchMedia || !window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let tx = 0, ty = 0, x = 0, y = 0, raf = 0, shown = false;
    const loop = () => {
      x += (tx - x) * (reduce ? 1 : 0.45); y += (ty - y) * (reduce ? 1 : 0.45);
      el.style.left = x + 'px'; el.style.top = y + 'px';
      raf = (Math.abs(tx - x) > 0.3 || Math.abs(ty - y) > 0.3) ? requestAnimationFrame(loop) : 0;
    };
    const move = (e) => {
      tx = e.clientX; ty = e.clientY;
      const link = e.target && e.target.closest ? e.target.closest('.vk-link') : null;
      if (link) {
        if (!shown) { x = tx; y = ty; shown = true; el.classList.add('on'); }
        const isRu = localStorage.getItem('portfolio-language') === 'ru'; const t = (isRu ? 'Открыть ' : 'Open ') + (link.getAttribute('data-title') || (isRu ? 'проект' : 'project'));
        if (label.textContent !== t) label.textContent = t;
      } else if (shown) { shown = false; el.classList.remove('on'); }
      if (!raf) raf = requestAnimationFrame(loop);
    };
    const down = () => { if (shown) el.classList.add('down'); };
    const up = () => el.classList.remove('down');
    const leave = () => { shown = false; el.classList.remove('on'); };
    window.addEventListener('pointermove', move, { passive: true });
    window.addEventListener('pointerdown', down, { passive: true });
    window.addEventListener('pointerup', up, { passive: true });
    document.addEventListener('pointerleave', leave);
    this.cursorOff = () => {
      window.removeEventListener('pointermove', move); window.removeEventListener('pointerdown', down);
      window.removeEventListener('pointerup', up); document.removeEventListener('pointerleave', leave);
      if (raf) cancelAnimationFrame(raf);
    };
  }

  initType() {
    if (this.typeOff) this.typeOff();
    // touch screens: a tap would type and erase at once (and widen the pill under the finger), so skip it
    if (window.matchMedia && window.matchMedia('(hover: none)').matches) { this.typeOff = () => {}; return; }
    const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const pills = Array.from(document.querySelectorAll('.vk-type'));
    const offs = pills.map((p) => {
      const out = p.querySelector('.vk-more'), full = p.getAttribute('data-more') || '';
      let timer = 0, want = 0;
      const step = () => {
        const n = out.textContent.length;
        if (n === want) { timer = 0; if (!want) p.classList.remove('typing'); return; }
        out.textContent = full.slice(0, n + (want > n ? 1 : -1));
        timer = setTimeout(step, want > n ? 45 + Math.random() * 40 : 18);
      };
      const go = (to) => {
        want = to;
        if (reduce) { out.textContent = full.slice(0, to); p.classList.toggle('typing', false); return; }
        p.classList.add('typing');
        if (!timer) timer = setTimeout(step, to ? 160 : 0);
      };
      const enter = () => go(full.length), leave = () => go(0);
      p.addEventListener('pointerenter', enter); p.addEventListener('pointerleave', leave);
      p.addEventListener('focus', enter); p.addEventListener('blur', leave);
      return () => { clearTimeout(timer); p.removeEventListener('pointerenter', enter); p.removeEventListener('pointerleave', leave); p.removeEventListener('focus', enter); p.removeEventListener('blur', leave); };
    });
    this.typeOff = () => offs.forEach((f) => f());
  }

  initDim() {
    if (this.dimOff) this.dimOff();
    let raf = 0;
    const calc = () => {
      raf = 0;
      const vh = window.innerHeight;
      const arts = Array.from(document.querySelectorAll('article.vk-case'));
      const share = arts.map((el) => {
        const r = el.getBoundingClientRect();
        return { id: el.id, f: Math.max(0, Math.min(vh, r.bottom) - Math.max(0, r.top)) / vh };
      });
      // a case dims only once another one fills two thirds of the screen and it has shrunk to under a third
      const leader = share.find((x) => x.f >= 0.66);
      const dims = leader ? share.filter((x) => x.id !== leader.id && x.f < 0.34).map((x) => x.id) : [];
      const key = '|' + dims.join('|') + '|';
      if (!this.state || this.state.dims !== key) this.setState({ dims: key });
    };
    const on = () => { if (!raf) raf = requestAnimationFrame(calc); };
    window.addEventListener('scroll', on, { passive: true });
    window.addEventListener('resize', on);
    calc();
    this.dimOff = () => { window.removeEventListener('scroll', on); window.removeEventListener('resize', on); if (raf) cancelAnimationFrame(raf); };
  }

  initScroll() {
    const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) { this.scrollOff = () => {}; return; }
    const se = document.scrollingElement || document.documentElement;
    // Soft stops every two cases. One continuous motion: the page follows a target with
    // exponential smoothing, and when the gesture ends near a stop the target is quietly
    // moved onto it, so the same deceleration carries the page there without a restart.
    const ANCHORS = ['nevel-focus', 'kotelov', 'r77', 'bob', 'contact'];
    const OFFSET = 28;
    const range = () => Math.min(200, window.innerHeight * 0.22);
    // Lenis-like glide: heavier, book-page feel; the settle uses the same curve, just slower
    const FOLLOW = 0.1, SETTLE = 0.06;
    let pos = window.scrollY, target = pos, raf = 0, idle = 0, snapping = false, lastT = 0;
    const maxY = () => se.scrollHeight - window.innerHeight;
    const clamp = (y) => Math.max(0, Math.min(maxY(), y));
    const anchorYs = () => ANCHORS.map((id) => document.getElementById(id)).filter(Boolean)
      .map((el) => el.getBoundingClientRect().top + window.scrollY - OFFSET);
    const stop = () => {
      if (raf) cancelAnimationFrame(raf);
      raf = 0; snapping = false; clearTimeout(idle);
      pos = target = window.scrollY;
    };
    const tick = (now) => {
      const dt = lastT ? Math.min(64, now - lastT) : 16.7;
      lastT = now;
      const base = snapping ? SETTLE : FOLLOW;
      const k = 1 - Math.pow(1 - base, dt / 16.7);
      pos += (target - pos) * k;
      if (Math.abs(target - pos) < 0.3) pos = target;
      window.scrollTo({ top: pos, behavior: 'instant' });
      if (pos === target) { raf = 0; lastT = 0; snapping = false; return; }
      raf = requestAnimationFrame(tick);
    };
    const run = () => { if (!raf) { lastT = 0; raf = requestAnimationFrame(tick); } };
    const maybeSnap = () => {
      const best = anchorYs().map((ay) => ({ ay, d: Math.abs(ay - target) })).sort((x, y) => x.d - y.d)[0];
      if (best && best.d > 0.5 && best.d <= range()) { target = clamp(best.ay); snapping = true; run(); }
    };
    const innerScroller = (node) => {
      for (let n = node; n && n !== document.body && n.nodeType === 1; n = n.parentElement) {
        const oy = getComputedStyle(n).overflowY;
        if ((oy === 'auto' || oy === 'scroll') && n.scrollHeight > n.clientHeight + 1) return true;
      }
      return false;
    };
    const onWheel = (e) => {
      if (e.ctrlKey || e.defaultPrevented) return;
      if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
      if (innerScroller(e.target)) return;
      e.preventDefault();
      if (!raf) pos = target = window.scrollY;
      if (snapping) { snapping = false; target = pos; }
      const d = e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? window.innerHeight : 1);
      target = clamp(target + d);
      run();
    };
    const interrupt = () => { if (raf || snapping) stop(); };
    window.addEventListener('wheel', onWheel, { passive: false });
    ['keydown', 'touchstart', 'pointerdown'].forEach((t) => window.addEventListener(t, interrupt, { passive: true }));
    this.scrollOff = () => {
      stop();
      window.removeEventListener('wheel', onWheel);
      ['keydown', 'touchstart', 'pointerdown'].forEach((t) => window.removeEventListener(t, interrupt));
    };
  }

  // Milan easter egg: tram ticket before 18:00 Milan time, aperitivo after (ported from milan-ticket handoff)
  initMilan() {
    if (this.milanOff) this.milanOff();
    const root = this.milanEl, btn = root.querySelector('.vk-milan-btn'), pop = root.querySelector('.vk-milan-pop');
    const ticket = root.querySelector('.vk-ticket'), stamp = root.querySelector('.vk-tk-stamp');
    const validate = root.querySelector('.vk-tk-validate'), book = root.querySelector('.vk-tk-book');
    const vLabel = root.querySelector('.vk-v-label'), status = root.querySelector('.vk-tk-status');
    const img = root.querySelector('.vk-tk-img'), capEl = root.querySelector('.vk-tk-cap'), numEl = root.querySelector('.vk-tk-num');
    const ART = [
      { src: 'art/vrubel-swan-princess.jpg', artist: 'Vrubel', name: 'The Swan Princess, 1900' },
      { src: 'art/vrubel-demon.jpg', artist: 'Vrubel', name: 'Demon Seated, 1890' },
      { src: 'art/vrubel-pan.jpg', artist: 'Vrubel', name: 'Pan, 1899' },
      { src: 'art/bakst-terror-antiquus.jpg', artist: 'Bakst', name: 'Terror Antiquus, 1908' },
      { src: 'art/bilibin-baba-yaga.jpg', artist: 'Bilibin', name: 'Baba Yaga, 1900' },
      { src: 'art/filonov-formula-of-spring.jpg', artist: 'Filonov', name: 'Formula of Spring, 1928' },
      { src: 'art/popova-architectonic.jpg', artist: 'Popova', name: 'Painterly Architectonic, 1918' },
      { src: 'art/lissitzky-proun.jpg', artist: 'Lissitzky', name: 'Proun 5A, 1919' },
      { src: 'art/hammershoi-interior.jpg', artist: 'Hammershøi', name: 'Interior, 1904' },
      { src: 'art/redon-cyclops.jpg', artist: 'Redon', name: 'The Cyclops, 1914' }
    ];
    const PAPER = ['#E5A43B', '#D86A3A', '#BDB2A6', '#EFECE5', '#8E9CAB', '#A7A57C'];
    let lastArt = -1, lastPaper = -1;
    const pick = (n, last) => { let i = Math.floor(Math.random() * n); if (n > 1 && i === last) i = (i + 1) % n; return i; };
    const whatEl = root.querySelector('.vk-tk-what'), zoneEl = root.querySelector('.vk-tk-zone'), script = root.querySelector('.vk-tk-script');
    let mode = 'ticket';
    const freshTicket = (ap) => {
      mode = ap ? 'ap' : 'ticket';
      lastArt = pick(ART.length, lastArt); lastPaper = pick(PAPER.length, lastPaper);
      const a = ART[lastArt];
      img.src = a.src; img.alt = a.artist + ', ' + a.name;
      capEl.textContent = a.artist + ', ' + a.name;
      ticket.style.setProperty('--paper', ap ? '#E8734A' : PAPER[lastPaper]);
      whatEl.textContent = ap ? 'spritz' : 'coffee chat';
      zoneEl.textContent = ap ? 'MILAN, IN PERSON' : 'MILAN + REMOTE';
      script.textContent = ap ? 'let’s meet' : 'book the chat';
      book.textContent = ap ? 'let’s meet' : 'book the chat';
      numEl.textContent = String(Math.floor(1e10 + Math.random() * 9e10));
      ticket.classList.remove('is-valid', 'is-punch', 'is-insert', 'is-eject');
      stamp.innerHTML = ''; status.textContent = 'NOT VALIDATED';
      validate.disabled = false; vLabel.textContent = 'Convalida';
      validator.classList.remove('is-ok', 'is-busy', 'is-chunk'); screen.textContent = 'ATM';
      book.hidden = true;
    };
    const apTime = root.querySelector('.vk-ap-time');
    const sunset = document.querySelector('.vk-sunset'), tram = document.querySelector('.vk-tram');
    const milanNow = () => {
      const parts = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Rome', day: '2-digit', month: '2-digit', year: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false }).formatToParts(new Date());
      const g = (t) => (parts.find((p) => p.type === t) || {}).value || '';
      return { hour: parseInt(g('hour'), 10) % 24, hm: g('hour') + ':' + g('minute'), date: g('day') + '.' + g('month') + '.' + g('year') };
    };
    const isAp = () => {
      const m = this.props.milanMode ?? 'Auto';
      if (m === 'Aperitivo') return true;
      if (m === 'Ticket') return false;
      return milanNow().hour >= 18;
    };
    const open = () => {
      const now = milanNow(), ap = isAp();
      root.classList.toggle('is-ap', ap);
      if (apTime) apTime.textContent = now.hm;
      freshTicket(ap);
      pop.hidden = false;
      // keep the popup on screen: Milan is the last pill, near the right edge on desktop
      pop.style.left = '0px';
      const pr = pop.getBoundingClientRect(), over = pr.right - (document.documentElement.clientWidth - 12);
      if (over > 0) pop.style.left = (-Math.min(over, Math.max(0, pr.left - 12))) + 'px';
      btn.setAttribute('aria-expanded', 'true');
      if (sunset) sunset.classList.toggle('on', ap);
    };
    const close = () => {
      pop.hidden = true;
      btn.setAttribute('aria-expanded', 'false');
      if (sunset) sunset.classList.remove('on');
    };
    const toggle = () => (pop.hidden ? open() : close());
    const validator = root.querySelector('.vk-validator'), screen = root.querySelector('.vk-v-screen');
    const reduceM = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let busy = false;
    const chips = () => {
      const h = root.querySelector('.vk-tk-hole').getBoundingClientRect();
      for (let k = 0; k < 9; k++) {
        const c = document.createElement('span');
        c.className = 'vk-chip';
        c.style.left = (h.left + h.width / 2) + 'px'; c.style.top = (h.top + h.height / 2) + 'px';
        const a = Math.random() * Math.PI * 2, d = 30 + Math.random() * 60;
        c.style.setProperty('--dx', Math.cos(a) * d + 'px'); c.style.setProperty('--dy', (Math.sin(a) * d + 40) + 'px');
        c.style.setProperty('--r', (Math.random() * 720 - 360) + 'deg');
        document.body.appendChild(c);
        setTimeout(() => c.remove(), 1000);
      }
    };
    const stampIt = () => {
      const now = milanNow();
      stamp.innerHTML = (mode === 'ap' ? 'SALUTE!' : 'CONVALIDATO') + '<br>' + now.date + ' ' + now.hm;
      ticket.classList.add('is-valid');
      vLabel.textContent = 'Convalidato'; validate.disabled = true; book.hidden = false; status.textContent = 'VALIDATED ' + now.hm;
    };
    const runTram = () => {
      if (tram && !tram.classList.contains('go')) {
        tram.classList.add('go');
        setTimeout(() => { tram.style.transition = 'none'; tram.classList.remove('go'); void tram.offsetWidth; tram.style.transition = ''; }, 7400);
      }
    };
    const doValidate = () => {
      if (busy || ticket.classList.contains('is-valid')) return;
      if (reduceM) { stampIt(); return; }
      busy = true;
      validator.classList.add('is-busy'); screen.textContent = '...';
      ticket.style.transform = '';
      ticket.classList.add('is-insert');
      setTimeout(() => {
        validator.classList.remove('is-busy'); validator.classList.add('is-chunk', 'is-ok'); screen.textContent = 'OK';
        stampIt();
      }, 360);
      setTimeout(() => { ticket.classList.remove('is-insert'); ticket.classList.add('is-eject'); }, 640);
      setTimeout(() => { chips(); runTram(); }, 820);
      setTimeout(() => { ticket.classList.remove('is-eject'); validator.classList.remove('is-chunk'); busy = false; }, 1300);
    };
    const tilt = (e) => {
      if (reduceM) { ticket.classList.add('is-hover'); const sr0 = script.getBoundingClientRect(); script.style.setProperty('--sx', (e.clientX - sr0.left) + 'px'); script.style.setProperty('--sy', (e.clientY - sr0.top) + 'px'); return; }
      if (busy) return;
      const r = ticket.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
      ticket.style.transform = 'rotateY(' + ((px - 0.5) * 16) + 'deg) rotateX(' + ((0.5 - py) * 12) + 'deg) rotate(-1.5deg)';
      ticket.style.setProperty('--gx', (px * 100) + '%'); ticket.style.setProperty('--gy', (py * 100) + '%');
      ticket.classList.add('is-hover');
      const sr = script.getBoundingClientRect();
      script.style.setProperty('--sx', (e.clientX - sr.left) + 'px'); script.style.setProperty('--sy', (e.clientY - sr.top) + 'px');
    };
    const untilt = () => { ticket.classList.remove('is-hover'); if (!busy) ticket.style.transform = ''; };
    const stage = root.querySelector('.vk-tkstage');
    stage.addEventListener('pointermove', tilt); stage.addEventListener('pointerleave', untilt);
    const ticketClick = () => {
      if (!ticket.classList.contains('is-valid') || busy) return;
      close();
      const c = document.getElementById('contact'); if (c) c.scrollIntoView({ behavior: reduceM ? 'auto' : 'smooth' });
    };
    ticket.addEventListener('click', ticketClick);
    const outside = (e) => { if (!pop.hidden && !root.contains(e.target)) close(); };
    const esc = (e) => { if (e.key === 'Escape' && !pop.hidden) { close(); btn.focus(); } };
    btn.addEventListener('click', toggle);
    validate.addEventListener('click', doValidate);
    book.addEventListener('click', close);
    document.addEventListener('pointerdown', outside);
    document.addEventListener('keydown', esc);
    this.milanOff = () => {
      btn.removeEventListener('click', toggle); validate.removeEventListener('click', doValidate); book.removeEventListener('click', close);
      document.removeEventListener('pointerdown', outside); document.removeEventListener('keydown', esc);
      stage.removeEventListener('pointermove', tilt); stage.removeEventListener('pointerleave', untilt); ticket.removeEventListener('click', ticketClick);
    };
  }


  initFoot() {
    const cv = this.footEl;
    const gl = cv.getContext('webgl', { premultipliedAlpha: true, alpha: true });
    if (!gl) return;
    const vs = 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';
    const fs = [
      'precision highp float;',
      'uniform sampler2D uTex;uniform vec2 uRes;uniform vec2 uM;uniform float uAmt;uniform float uR;uniform float uS;uniform vec3 uInk;uniform vec3 uShc;',
      'float A(vec2 p){return texture2D(uTex,p/uRes).a;}',
      'float blur(vec2 p,float R){float s=0.;for(int i=0;i<24;i++){float fi=float(i);float r=R*sqrt((fi+.5)/24.);float an=fi*2.39996;s+=A(p+vec2(cos(an),sin(an))*r);}return s/24.;}',
      'void main(){',
      ' vec2 p=gl_FragCoord.xy;',
      ' float d=length(p-uM);',
      ' float x=clamp(1.-d/uR,0.,1.);',
      ' float b=(x<.5?4.*x*x*x:1.-pow(-2.*x+2.,3.)/2.)*uAmt;',
      ' vec2 q=uM+(p-uM)/(1.+.32*b)-vec2(0.,10.*uS*b);',
      ' float ta=A(q);',
      ' float sh=blur(p+vec2(-5.,9.)*uS*b,(3.+9.*b)*uS)*.32*clamp(b*(1.-b)*4.+b*.25,0.,1.);',
      ' vec3 ink=uInk;',
      ' vec3 shc=uShc;',
      ' vec4 o=vec4(shc*sh,sh);',
      ' o=vec4(ink*ta,ta)+o*(1.-ta);',
      ' gl_FragColor=o;',
      '}'
    ].join('\n');
    const sh = (t, src) => { const o = gl.createShader(t); gl.shaderSource(o, src); gl.compileShader(o); return o; };
    const pr = gl.createProgram();
    gl.attachShader(pr, sh(gl.VERTEX_SHADER, vs));
    gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, fs));
    gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return;
    gl.useProgram(pr);
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(pr, 'a');
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const U = {};
    ['uTex', 'uRes', 'uM', 'uAmt', 'uR', 'uS', 'uInk', 'uShc'].forEach((k) => { U[k] = gl.getUniformLocation(pr, k); });
    // ink follows the theme's --fg; the lift shadow is warm on light, plain black on dark
    let ink = [0.086, 0.082, 0.075], shc = [0.42, 0.39, 0.34];
    const readInk = () => {
      const m = getComputedStyle(document.documentElement).getPropertyValue('--fg').trim().match(/^#?([0-9a-f]{6})$/i);
      if (!m) return;
      const n = parseInt(m[1], 16);
      ink = [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255];
      const dark = 0.2126 * ink[0] + 0.7152 * ink[1] + 0.0722 * ink[2] > 0.5;
      shc = dark ? [0, 0, 0] : [0.42, 0.39, 0.34];
    };
    readInk();
    window.addEventListener('vk-theme', readInk);
    const tex = gl.createTexture();
    let W = 0, H = 0, dpr = 1;
    const layout = async () => {
      try { if (document.fonts) await document.fonts.load('500 100px "Geist"'); } catch (e) {}
      if (this.dead) return;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = cv.getBoundingClientRect().width;
      if (!W) return;
      const word = 'rabotaem!';
      const font = (size) => '500 ' + size + 'px "Geist", Inter, system-ui, sans-serif';
      const t = document.createElement('canvas');
      let x = t.getContext('2d');
      x.font = font(100);
      if ('letterSpacing' in x) x.letterSpacing = '-5px';
      const fsz = Math.floor(100 * (W * 0.985) / x.measureText(word).width);
      H = Math.round(fsz * 1.12);
      cv.style.height = H + 'px';
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      t.width = cv.width; t.height = cv.height;
      x = t.getContext('2d');
      x.scale(dpr, dpr);
      x.font = font(fsz);
      if ('letterSpacing' in x) x.letterSpacing = (-0.05 * fsz) + 'px';
      x.textBaseline = 'alphabetic';
      x.fillStyle = '#000';
      x.fillText(word, W * 0.0075, fsz * 0.9);
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, t);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.viewport(0, 0, cv.width, cv.height);
    };
    layout();
    if ('ResizeObserver' in window) {
      let lastW = 0;
      this.footRO = new ResizeObserver(() => { const w = cv.getBoundingClientRect().width; if (Math.abs(w - lastW) > 1) { lastW = w; layout(); } });
      this.footRO.observe(cv);
    }
    const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const cur = { x: 0, y: 0, a: 0 };
    const frame = (now) => {
      if (this.dead) return;
      if (W && H) {
        const live = this.ptr && this.ptr.t && now - this.ptr.t < 2500;
        let tx, ty, ta;
        if (live) { tx = this.ptr.x; ty = this.ptr.y; ta = 1; }
        else if (!reduce) { const s = now / 1000; tx = W * (0.5 + 0.42 * Math.sin(s * 0.35)); ty = H * (0.5 + 0.18 * Math.sin(s * 0.9)); ta = 0.75; }
        else { tx = cur.x; ty = cur.y; ta = 0; }
        const k = live ? 0.18 : 0.05;
        cur.x += (tx - cur.x) * k; cur.y += (ty - cur.y) * k; cur.a += (ta - cur.a) * 0.06;
        gl.uniform1i(U.uTex, 0);
        gl.uniform2f(U.uRes, cv.width, cv.height);
        gl.uniform2f(U.uM, cur.x * dpr, (H - cur.y) * dpr);
        gl.uniform1f(U.uAmt, cur.a);
        gl.uniform1f(U.uR, Math.min(260, H * 1.1) * dpr);
        gl.uniform1f(U.uS, dpr);
        gl.uniform3f(U.uInk, ink[0], ink[1], ink[2]);
        gl.uniform3f(U.uShc, shc[0], shc[1], shc[2]);
        gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      }
      this.footRaf = requestAnimationFrame(frame);
    };
    this.footRaf = requestAnimationFrame(frame);
  }

  initPaper() {
    const cv = this.paperEl;
    const gl = cv.getContext('webgl', { premultipliedAlpha: true });
    if (!gl) return;
    const vs = 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';
    const fs = [
      'precision highp float;',
      'uniform sampler2D uImg;uniform vec2 uRes;uniform vec3 uPaper;uniform float uSeed;uniform float uCrumples;uniform float uWrinkles;uniform float uFiber;uniform float uRough;uniform float uDrops;uniform float uAngle;',
      'vec2 h2(vec2 p){p=vec2(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3)));return fract(sin(p+uSeed)*43758.5453);}',
      'float h1(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233))+uSeed)*43758.5453);}',
      'float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}',
      'float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*vn(p);p=p*2.03+17.;a*=.5;}return s;}',
      'vec3 vor(vec2 x){vec2 n=floor(x),f=fract(x);float d1=8.,d2=8.;vec2 mc=vec2(0.);',
      ' for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec2 g=vec2(float(i),float(j));vec2 r=g+h2(n+g)-f;float d=dot(r,r);',
      '  if(d<d1){d2=d1;d1=d;mc=n+g;}else if(d<d2){d2=d;}}',
      ' return vec3(mc,sqrt(d2)-sqrt(d1));}',
      'float facet(vec2 x,vec3 L,float tilt){vec3 v=vor(x);vec2 t=(h2(v.xy+7.)-.5)*tilt;vec3 n=normalize(vec3(t,1.));',
      ' float lit=dot(n,L)-dot(vec3(0.,0.,1.),L);float crease=1.-smoothstep(0.,.05,v.z);return lit-crease*.12;}',
      'void main(){',
      ' vec2 uv=gl_FragCoord.xy/uRes.y;',
      ' float an=radians(uAngle);vec3 L=normalize(vec3(sin(an),cos(an),.9));',
      ' vec2 w=uv+(vec2(fbm(uv*3.),fbm(uv*3.+5.))-.5)*.12;',
      ' float s=facet(w*2.6,L,1.5)*uCrumples*.9;',
      ' s+=facet(w*8.+3.,L,.9)*uWrinkles*.35;',
      ' s+=(fbm(uv*vec2(60.,140.))-.5)*.10*uFiber;',
      ' s+=(h1(gl_FragCoord.xy)-.5)*.07*uRough+(fbm(uv*260.)-.5)*.08*uRough;',
      ' float dr=smoothstep(.72,.78,fbm(uv*14.+31.))*.12*uDrops;',
      ' vec2 e=gl_FragCoord.xy/uRes;float vig=smoothstep(0.,.06,min(min(e.x,1.-e.x),min(e.y,1.-e.y)));',
      ' vec3 col=uPaper*(1.+s-dr)*(.9+.1*vig);',
      ' vec2 tuv=e+vec2(s,-s)*.018;',
      ' vec4 im=texture2D(uImg,tuv);',
      ' col*=mix(vec3(1.),im.rgb,im.a*.9);',
      ' gl_FragColor=vec4(col,1.);',
      '}'
    ].join('\n');
    const sh = (t, src) => { const o = gl.createShader(t); gl.shaderSource(o, src); gl.compileShader(o); return o; };
    const pr = gl.createProgram();
    gl.attachShader(pr, sh(gl.VERTEX_SHADER, vs));
    gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, fs));
    gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return;
    gl.useProgram(pr);
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(pr, 'a');
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const U = (k) => gl.getUniformLocation(pr, k);
    const imgTex = gl.createTexture();
    const sketch = (W, H, dpr) => {
      const c = document.createElement('canvas');
      c.width = Math.round(W * dpr); c.height = Math.round(H * dpr);
      const x = c.getContext('2d');
      x.scale(dpr, dpr);
      let seed = 7;
      const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
      const j = (v) => v + (rnd() - 0.5) * 2.2;
      const line = (x1, y1, x2, y2) => {
        x.beginPath(); x.moveTo(j(x1), j(y1));
        const mx = (x1 + x2) / 2, my = (y1 + y2) / 2;
        x.quadraticCurveTo(j(mx), j(my), j(x2), j(y2)); x.stroke();
      };
      const rect = (a, b, w, h) => { line(a, b, a + w, b); line(a + w, b, a + w, b + h); line(a + w, b + h, a, b + h); line(a, b + h, a, b); };
      const m = W * 0.09, gw = W - m * 2;
      x.lineCap = 'round'; x.lineJoin = 'round';
      x.strokeStyle = '#22304a'; x.fillStyle = '#22304a'; x.lineWidth = 1.4;
      x.font = 'italic 600 ' + Math.round(W * 0.065) + 'px Georgia, serif';
      x.fillText('calendar v0.1', m, m + W * 0.05);
      const top = m + W * 0.11, gh = H * 0.5, cols = 7, rows = 5;
      rect(m, top, gw, gh);
      const cw = gw / cols, rh = gh / rows;
      x.lineWidth = 0.9;
      for (let i = 1; i < cols; i++) line(m + cw * i, top, m + cw * i, top + gh);
      for (let r = 1; r < rows; r++) line(m, top + rh * r, m + gw, top + rh * r);
      x.font = Math.round(W * 0.035) + 'px Georgia, serif';
      'MTWTFSS'.split('').forEach((d, i) => x.fillText(d, m + cw * i + cw * 0.35, top - 5));
      x.globalAlpha = 0.55;
      [[1, 0], [3, 1], [5, 1], [0, 3], [4, 4]].forEach(([c0, r0]) => {
        for (let k = 0; k < 5; k++) line(m + cw * c0 + 3, top + rh * r0 + 4 + k * (rh - 8) / 4, m + cw * (c0 + 1) - 3, top + rh * r0 + 2 + k * (rh - 8) / 4);
      });
      x.globalAlpha = 1;
      // a calendar inside a calendar cell
      const bx = m + cw * 2 + 2, by = top + rh * 2 + 2, bw = cw * 3 - 4, bh = rh * 2 - 4;
      x.lineWidth = 1.2; x.fillStyle = 'rgba(244,241,235,0.85)'; x.fillRect(bx, by, bw, bh); rect(bx, by, bw, bh);
      x.lineWidth = 0.7;
      for (let i = 1; i < 7; i++) line(bx + bw / 7 * i, by + 4, bx + bw / 7 * i, by + bh - 4);
      for (let r = 1; r < 4; r++) line(bx + 3, by + bh / 4 * r, bx + bw - 3, by + bh / 4 * r);
      // red marker
      x.strokeStyle = '#D2352A'; x.fillStyle = '#D2352A'; x.lineWidth = 2.2;
      x.beginPath(); x.ellipse(bx + bw / 2, by + bh / 2, bw * 0.66, bh * 0.82, -0.06, 0.2, Math.PI * 2.08); x.stroke();
      const ax = bx + bw * 0.55, ay = by + bh + bh * 0.95;
      line(ax + W * 0.12, ay + 6, ax, by + bh + bh * 0.25);
      line(ax, by + bh + bh * 0.25, ax + 9, by + bh + bh * 0.25 + 4);
      line(ax, by + bh + bh * 0.25, ax - 1, by + bh + bh * 0.25 + 10);
      x.font = 'italic 600 ' + Math.round(W * 0.06) + 'px Georgia, serif';
      x.fillText('cal in a cal?!', m + gw * 0.18, top + gh + H * 0.2);
      x.strokeStyle = '#22304a'; x.fillStyle = '#22304a'; x.lineWidth = 0.9; x.globalAlpha = 0.7;
      line(m, H - m - 18, m + gw * 0.7, H - m - 20);
      line(m, H - m - 6, m + gw * 0.45, H - m - 5);
      return c;
    };
    const draw = () => {
      if (this.dead) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const r = cv.getBoundingClientRect();
      if (!r.width) return;
      cv.width = Math.round(r.width * dpr); cv.height = Math.round(r.height * dpr);
      gl.viewport(0, 0, cv.width, cv.height);
      const c = this.props.paperColor ?? '#8DB7CA';
      const rgb = [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16) / 255);
      gl.uniform2f(U('uRes'), cv.width, cv.height);
      gl.uniform3f(U('uPaper'), rgb[0], rgb[1], rgb[2]);
      gl.uniform1f(U('uSeed'), this.props.paperSeed ?? 4);
      gl.uniform1f(U('uCrumples'), this.props.paperCrumples ?? 1);
      gl.uniform1f(U('uWrinkles'), this.props.paperWrinkles ?? 0.7);
      gl.uniform1f(U('uFiber'), 0.4);
      gl.uniform1f(U('uRough'), 0.4);
      gl.uniform1f(U('uDrops'), 0.4);
      gl.uniform1f(U('uAngle'), 300);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, imgTex);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, sketch(r.width, r.height, dpr));
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.uniform1i(U('uImg'), 0);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    };
    this.drawPaper = draw;
    draw();
    if ('ResizeObserver' in window) { this.paperRO = new ResizeObserver(draw); this.paperRO.observe(cv); }
  }

}

const app = new App();
document.addEventListener('DOMContentLoaded', () => {
  app.mainEl = document.getElementById('work');
  app.cursorEl = document.getElementById('vk-cursor');
  app.footEl = document.getElementById('vk-foot');
  app.paperEl = document.getElementById('vk-paper');
  document.querySelectorAll('.vk-item[data-id]').forEach((n) => n.addEventListener('click', () => {
    app.lockUntil = Date.now() + 1000;
    app.setState({ active: n.dataset.id, menuOpen: false });
  }));
  document.querySelectorAll('.vk-mclose').forEach((n) => n.addEventListener('click', () => app.setState({ menuOpen: false })));
  const btn = document.getElementById('vk-mtoggle');
  if (btn) btn.addEventListener('click', () => app.setState({ menuOpen: !app.state.menuOpen }));
  if (app.footEl) {
    app.footEl.addEventListener('pointermove', (e) => { const r = app.footEl.getBoundingClientRect(); app.ptr = { x: e.clientX - r.left, y: e.clientY - r.top, t: performance.now() }; });
    app.footEl.addEventListener('pointerleave', () => { if (app.ptr) app.ptr.t = 0; });
  }
  app.spy(); app.initDim(); app.initType(); app.initScroll(); app.initCursor();
  app.milanEl = document.querySelector('.vk-milan');
  if (app.milanEl) app.initMilan();
  if (app.footEl) app.initFoot();
  if (app.paperEl) app.initPaper();
  app.sync();
});
