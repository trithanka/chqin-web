(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const onView = (el, enter, leave, opts = {}) => {
    const io = new IntersectionObserver(es => es.forEach(e => e.isIntersecting ? enter() : leave && leave()), { threshold: opts.threshold ?? .25 });
    io.observe(el); return io;
  };

  /* ---------- anchor links through Lenis ---------- */
  $$('a[href^="#"]').forEach(a => a.addEventListener('click', e => {
    const id = a.getAttribute('href'); const t = id === '#top' ? 0 : $(id);
    if (t === null) return; e.preventDefault();
    if (window.__lenis) window.__lenis.scrollTo(t === 0 ? 0 : t, { offset: -76, duration: 1.4 });
    else (t === 0 ? scrollTo({ top: 0, behavior: 'smooth' }) : t.scrollIntoView({ behavior: 'smooth' }));
  }));

  /* ---------- nav background once the page moves ---------- */
  const nav = $('#nav'); const navState = () => nav.classList.toggle('solid', (window.__lenis ? window.__lenis.scroll : scrollY) > 10);
  if (window.__lenis) window.__lenis.on('scroll', navState); addEventListener('scroll', navState, { passive: true }); navState();

  /* ---------- scroll reveals ---------- */
  if (!reduce && window.ScrollTrigger) {
    ScrollTrigger.batch('.reveal', {
      start: 'top 85%', once: true,
      onEnter: els => gsap.to(els, { opacity: 1, y: 0, duration: 1.2, ease: 'expo.out', stagger: .12 })
    });
    // BHARAT: ~2000 seeded particles drift on a swirling noise field and condense into the letters as you scroll.
    (() => {
      const bh = $('#bh'), host = bh.parentElement, sec = $('#bharat');
      const cv = document.createElement('canvas'); cv.className = 'bh-cv'; cv.setAttribute('aria-hidden', 'true'); host.prepend(cv);
      const g = cv.getContext('2d'), PAD = 140;
      let P = 0, pts = [], W = 0, H = 0, dpr = 1, raf = 0, live = false;
      let seed = 20260; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
      const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
      const ease = t => 1 - Math.pow(1 - t, 3);
      function build() {
        const cs = getComputedStyle(bh), bw = bh.offsetWidth, bhgt = bh.offsetHeight;
        dpr = Math.min(devicePixelRatio || 1, 2); W = bw + PAD * 2; H = bhgt + PAD * 2;
        cv.width = W * dpr; cv.height = H * dpr; cv.style.width = W + 'px'; cv.style.height = H + 'px';
        cv.style.left = (bh.offsetLeft - PAD) + 'px'; cv.style.top = (bh.offsetTop - PAD) + 'px';
        // rasterise the word once; every opaque pixel on a grid becomes a particle target
        const o = document.createElement('canvas'); o.width = bw; o.height = bhgt; const x = o.getContext('2d');
        x.font = `800 ${cs.fontSize} Montserrat, sans-serif`; x.textBaseline = 'middle'; x.textAlign = 'left';
        if ('letterSpacing' in x) x.letterSpacing = cs.letterSpacing;
        const gr = x.createLinearGradient(0, 0, bw, 0);
        [[0, '#F19625'], [.15, '#F5A847'], [.38, '#FFFFFF'], [.5, '#FFFFFF'], [.7, '#3FA866'], [1, '#208848']].forEach(([a, c]) => gr.addColorStop(a, c));
        x.fillStyle = gr; x.fillText(bh.textContent, 0, bhgt / 2);
        const d = x.getImageData(0, 0, bw, bhgt).data, step = bw < 360 ? 4 : Math.max(5, Math.round(bw / 150));
        seed = 20260; pts = [];
        for (let yy = 0; yy < bhgt; yy += step) for (let xx = 0; xx < bw; xx += step) {
          const i = (yy * bw + xx) * 4; if (d[i + 3] < 140) continue;
          const a = rnd() * 6.283, r = 60 + rnd() * Math.max(W, H) * .55;
          pts.push({ tx: xx + PAD, ty: yy + PAD, sx: W / 2 + Math.cos(a) * r, sy: H / 2 + Math.sin(a) * r * .7,
            c: `rgb(${d[i]},${d[i + 1]},${d[i + 2]})`, delay: clamp(xx / bw) * .38 + rnd() * .12, ph: rnd() * 6.283, sz: 1.6 + rnd() * 1.6 });
        }
      }
      function draw(t) {
        g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
        const solid = clamp((P - .86) / .14);
        bh.style.opacity = solid;
        const fade = 1 - solid; if (fade <= 0) return;
        g.globalAlpha = fade * clamp(P * 6);
        for (const p of pts) {
          const e = ease(clamp((P - p.delay) / (1 - .5)));            // staggered left to right
          const sw = (1 - e) * 46;                                        // swirl radius fades as it condenses
          const x = p.sx + (p.tx - p.sx) * e + Math.cos(t * .0013 + p.ph) * sw;
          const y = p.sy + (p.ty - p.sy) * e + Math.sin(t * .0016 + p.ph * 1.3) * sw;
          g.fillStyle = p.c; const s = p.sz * (.6 + .4 * e); g.fillRect(x - s / 2, y - s / 2, s, s);
        }
      }
      const loop = t => { draw(t); raf = live ? requestAnimationFrame(loop) : 0; };
      const kick = () => { if (!raf && live) raf = requestAnimationFrame(loop); };
      const init = () => { build(); bh.style.opacity = 0; draw(0); };
      (document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()).then(() => {
        init(); let rt; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(init, 200); });
        ScrollTrigger.create({ trigger: sec, start: 'top 90%', end: 'top 28%', scrub: .7, onUpdate: self => { P = self.progress; } });
        ScrollTrigger.create({ trigger: sec, start: 'top bottom', end: 'bottom top', onToggle: self => { live = self.isActive; kick(); } });
      });
    })();
  } else $$('.reveal').forEach(r => { r.style.opacity = 1; r.style.transform = 'none'; });

  /* ---------- VERIFY: wires from the card to each place ---------- */
  (() => {
    const wires = $('#wires'), svg = $('svg', wires), yc = $('#yc'), rows = $$('#prow .pr');
    const paths = rows.map(() => { const p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); svg.appendChild(p); return p; });
    const dot = document.createElementNS('http://www.w3.org/2000/svg', 'circle'); dot.setAttribute('r', 4); dot.style.opacity = 0; svg.appendChild(dot);
    function layout() {
      if (getComputedStyle(wires).display === 'none') return;
      const w = wires.getBoundingClientRect(), c = yc.getBoundingClientRect();
      const x0 = c.right - w.left - 2, y0 = c.top + c.height / 2 - w.top;
      const g = document.getElementById('wg'); g.setAttribute('x1', x0); g.setAttribute('x2', w.width);
      rows.forEach((r, i) => {
        const b = r.getBoundingClientRect(), x1 = b.left - w.left + 2, y1 = b.top + b.height / 2 - w.top, mx = (x0 + x1) / 2;
        paths[i].setAttribute('d', `M ${x0} ${y0} C ${mx} ${y0}, ${mx} ${y1}, ${x1} ${y1}`);
      });
    }
    layout(); addEventListener('resize', layout); setTimeout(layout, 600);
    let i = -1, timer, raf, verified = false;
    function select(n) {
      i = n; rows.forEach((r, k) => r.classList.toggle('on', k === n)); paths.forEach((p, k) => p.classList.toggle('on', k === n));
      const asks = rows[n].dataset.asks.split(',');
      $$('#yc li[data-f]').forEach(li => li.style.color = asks.includes(li.dataset.f) ? '#BFE9FF' : '');
      if (reduce || !paths[n].getAttribute('d') || getComputedStyle(wires).display === 'none') return;
      cancelAnimationFrame(raf); const p = paths[n], L = p.getTotalLength(), t0 = performance.now();
      (function f(now) { const t = Math.min(1, (now - t0) / 1100), e = 1 - Math.pow(1 - t, 3), pt = p.getPointAtLength(L * e);
        dot.setAttribute('cx', pt.x); dot.setAttribute('cy', pt.y); dot.style.opacity = t < 1 ? 1 : 0; if (t < 1) raf = requestAnimationFrame(f); })(t0);
    }
    const start = () => {
      layout();
      if (!verified) { verified = true; setTimeout(() => { const c = $('#ycChip'); c.className = 'chip green'; c.textContent = '✓ Verified'; }, reduce ? 0 : 1200); }
      if (timer) return; select((i + 1) % rows.length); if (!reduce) timer = setInterval(() => select((i + 1) % rows.length), 2600);
    };
    const stop = () => { clearInterval(timer); timer = null; };
    rows.forEach((r, k) => r.addEventListener('mouseenter', () => { stop(); select(k); }));
    $('#prow').addEventListener('mouseleave', () => { if (!reduce) timer = timer || setInterval(() => select((i + 1) % rows.length), 2600); });
    onView($('#vd'), start, stop);
  })();

  /* ---------- SETUP: rules switch on, sources connect, events log ---------- */
  (() => {
    let done1 = false, done2 = false, done3 = false;
    onView($('#rules'), () => { if (done1) return; done1 = true;
      const tgs = $$('#rules .tg[data-on]'); let n = 0;
      tgs.forEach((t, k) => setTimeout(() => { t.classList.add('on'); $('#ruleCount').textContent = `${++n} of 4 on`; }, reduce ? 0 : 400 + k * 420));
    }, null, { threshold: .5 });
    onView($('#arrivals'), () => { if (done2) return; done2 = true;
      $$('#arrivals .pop').forEach((c, k) => setTimeout(() => { c.classList.add('in'); $('#connCount').textContent = `${k + 1} connected`; }, reduce ? 0 : 500 + k * 450));
    }, null, { threshold: .5 });
    onView($('#auto'), () => { if (done3) return; done3 = true;
      if (reduce) return;
      gsap.to('#auto .line', { scaleY: 1, duration: 1.6, ease: 'power2.inOut', delay: .3 });
      gsap.to('#auto .ev', { opacity: 1, x: 0, duration: .9, ease: 'expo.out', stagger: .5, delay: .3 });
    }, null, { threshold: .5 });
  })();

  /* ---------- PLACES: list drives the place card ---------- */
  (() => {
    const data = [
      ['Hotels', 'Front desk · Room 214'], ['Airports', 'Terminal 3'], ['Stadiums', 'North stand'],
      ['Campuses', 'Block C · Guest lecture'], ['Residences', 'Tower B · Visitor'], ['Places of worship', 'Morning queue'],
      ['Defence', 'Site entry · Escorted'], ['Borders', 'Crossing point · Lane 2'], ['Ports', 'Crew access · Contractor'],
      ['Immigration', 'Counter 6'], ['Restricted zones', 'Zone A · Permit holder'], ['Critical infrastructure', 'Control room · Shift B']
    ];
    const list = $('#plist');
    const order = [0, 6, 1, 7, 2, 8, 3, 9, 4, 10, 5, 11]; // two columns, numbers run down each column
    const btns = [];
    order.forEach(k => { const b = document.createElement('button'); b.innerHTML = `<span>${String(k + 1).padStart(2, '0')}</span>${data[k][0]}`; b.dataset.k = k; list.appendChild(b); btns[k] = b; });
    list.style.gridAutoFlow = 'row';
    let cur = 0, timer, hold = 0;
    function show(k) {
      cur = k; btns.forEach((b, j) => b.classList.toggle('on', j === k));
      const body = $('#pcBody'); body.classList.add('out');
      setTimeout(() => { $('#pcN').textContent = `${String(k + 1).padStart(2, '0')} / 12`; $('#pcName').textContent = data[k][0]; $('#pcSub').textContent = data[k][1]; body.classList.remove('out'); }, reduce ? 0 : 280);
    }
    btns.forEach((b, k) => { b.addEventListener('click', () => { hold = Date.now() + 8000; show(k); }); b.addEventListener('mouseenter', () => { hold = Date.now() + 6000; show(k); }); b.addEventListener('focus', () => { hold = Date.now() + 8000; show(k); }); });
    show(0);
    $('#pcPause').addEventListener('click', e => { const on = e.currentTarget.getAttribute('aria-pressed') === 'true'; e.currentTarget.setAttribute('aria-pressed', String(!on)); e.currentTarget.textContent = on ? 'Pause' : 'Play'; hold = on ? 0 : Infinity; });
    if (!reduce) onView($('#places'), () => { timer = timer || setInterval(() => { if (Date.now() > hold) show((cur + 1) % 12); }, 3200); }, () => { clearInterval(timer); timer = null; }, { threshold: .3 });
  })();

  /* ---------- BENEFITS: three live diagrams ---------- */
  function engine(el, setup) {
    const st = setup(el); let raf, last;
    const loop = now => { const dt = Math.min(.05, (now - (last || now)) / 1000); last = now; st.tick(dt); raf = requestAnimationFrame(loop); };
    if (reduce) { st.still && st.still(); return; }
    onView(el, () => { last = 0; raf = requestAnimationFrame(loop); }, () => cancelAnimationFrame(raf), { threshold: .2 });
  }
  const mk = (el, cls, css) => { const d = document.createElement('span'); d.className = cls; Object.assign(d.style, css); el.appendChild(d); return d; };
  const put = (d, x, y, s = 1) => { d.style.transform = `translate(${x}px,${y}px) scale(${s})`; };

  // Efficiency: paper queue vs ChqIn flow
  engine($('#vEff'), el => {
    const W = () => el.clientWidth, y1 = 120, y2 = 232, L = 28;
    mk(el, 'trk', { top: y1 + 'px' }); mk(el, 'trk', { top: y2 + 'px' });
    const m1 = mk(el, 'mk', { top: y1 - 14 + 'px', background: '#F19625' }), m2 = mk(el, 'mk', { top: y2 - 14 + 'px', background: '#5CC8F5', boxShadow: '0 0 16px #5CC8F5' });
    const g = mk(el, 'gl', { width: '50px', height: '50px', top: y2 - 25 + 'px', background: 'rgba(92,200,245,.35)' });
    const pos = () => { const mx = W() * .64; m1.style.left = m2.style.left = mx + 'px'; g.style.left = mx - 25 + 'px'; return mx; };
    let mx = pos(); addEventListener('resize', () => mx = pos());
    const paper = [], fast = []; let sp1 = 0, sp2 = 0, rel = 0;
    const dot = (arr, y, c) => { const d = mk(el, 'dt', { left: '0', top: y + 'px', background: c }); const o = { d, x: L, pass: false }; arr.push(o); return o; };
    const still = () => { [0.2, .32, .42, .5, .56, .6].forEach(f => { const o = dot(paper, y1, '#4A6280'); o.x = L + (mx - L) * f; put(o.d, o.x, 0); });
      [.15, .38, .62, .86, 1.1, 1.3].forEach(f => { const o = dot(fast, y2, f > 1 ? '#34C26F' : '#3B7FF0'); o.x = L + (mx - L) * f; put(o.d, o.x, 0); }); };
    return { still, tick(dt) {
      sp1 -= dt; sp2 -= dt; rel -= dt;
      if (sp1 <= 0 && (!paper.length || paper[paper.length - 1].x > L + 16)) { dot(paper, y1, '#4A6280'); sp1 = .8; }
      if (sp2 <= 0) { dot(fast, y2, '#3B7FF0'); sp2 = .55; }
      if (rel <= 0 && paper[0] && !paper[0].pass && paper[0].x >= mx - 12) { paper[0].pass = true; rel = 2.2; }
      paper.forEach((o, i) => {
        let lim = o.pass ? 1e9 : (i === 0 || paper[i - 1].pass ? mx - 10 : paper[i - 1].x - 14);
        o.x = Math.min(o.x + (o.pass ? 70 : 46) * dt, lim);
        if (o.pass && o.x > mx) o.d.style.background = '#F19625';
        put(o.d, o.x, 0);
      });
      fast.forEach(o => { o.x += 120 * dt; if (o.x > mx) o.d.style.background = '#34C26F'; put(o.d, o.x, 0, o.x > mx && o.x < mx + 14 ? 1.6 : 1); });
      for (const arr of [paper, fast]) while (arr[0] && arr[0].x > W() - L) { arr[0].d.remove(); arr.shift(); }
    } };
  });

  // Security: arrivals reach the verification line
  engine($('#vSec'), el => {
    const W = () => el.clientWidth, y = 170, L = 24;
    mk(el, 'trk', { top: y + 'px', left: L + 'px', right: L + 'px' });
    const bar = mk(el, 'mk', { top: y - 60 + 'px', height: '120px', background: 'rgba(143,176,234,.22)' });
    const lit = mk(el, 'mk', { top: y - 24 + 'px', height: '48px', width: '3px', background: '#3B7FF0', boxShadow: '0 0 18px #3B7FF0' });
    const glow = mk(el, 'gl', { width: '40px', height: '80px', top: y - 40 + 'px', background: 'rgba(59,127,240,.35)' });
    const pos = () => { const cx = W() / 2; bar.style.left = cx + 'px'; lit.style.left = cx + 'px'; glow.style.left = cx - 20 + 'px'; return cx; };
    let cx = pos(); addEventListener('resize', () => cx = pos());
    const ds = []; let sp = 0, n = 0;
    const still = () => { const a = mk(el, 'dt', { left: 0, top: y + 'px', background: '#3B7FF0', width: '12px', height: '12px', margin: '-6px 0 0 -6px' }); put(a, cx - 90, 0);
      const b = mk(el, 'dt', { left: 0, top: y + 'px', background: '#34C26F' }); put(b, cx + 110, 0);
      const r = mk(el, 'dt', { left: 0, top: y + 80 + 'px', background: '#F19625' }); put(r, cx - 140, 0); const x = mk(el, 'x', { left: cx - 140 + 'px', top: y + 80 + 'px' }); x.textContent = '×'; };
    return { still, tick(dt) {
      sp -= dt; if (sp <= 0) { const d = mk(el, 'dt', { left: 0, top: y + 'px', background: '#3B7FF0', width: '10px', height: '10px', margin: '-5px 0 0 -5px' }); ds.push({ d, x: L, y: 0, ok: (++n % 4) !== 0, st: 0, a: 1 }); sp = 1.5; }
      ds.forEach(o => {
        if (o.st === 0) { o.x = Math.min(o.x + 110 * dt, cx - 10); if (o.x >= cx - 10) { o.st = o.ok ? 1 : 2; o.t = 0; if (o.ok) { o.d.style.background = '#34C26F'; lit.style.background = '#34C26F'; setTimeout(() => lit.style.background = '#3B7FF0', 400); }
            else { o.d.style.background = '#F19625'; o.xm = mk(el, 'x', { left: o.x + 'px', top: y + 'px' }); o.xm.textContent = '×'; } } }
        else if (o.st === 1) { o.x += 140 * dt; if (o.x > W() - L - 10) o.a -= dt * 3; }
        else { o.t += dt; o.y = Math.min(80, o.y + 120 * dt); o.x -= 30 * dt; if (o.xm) { o.xm.style.transform = `translate(${o.x - parseFloat(o.xm.style.left)}px,${o.y}px)`; } if (o.t > 1.2) o.a -= dt * 2; }
        o.d.style.opacity = Math.max(0, o.a); if (o.xm) o.xm.style.opacity = Math.max(0, o.a); put(o.d, o.x, o.y);
      });
      while (ds[0] && ds[0].a <= 0) { ds[0].d.remove(); ds[0].xm && ds[0].xm.remove(); ds.shift(); }
    } };
  });

  // Privacy: only the asked-for details travel to the place
  engine($('#vPri'), el => {
    const W = el.clientWidth, H = 340;
    const lb = { x: 24, y: 76, w: Math.round(W * .42), h: 200 }, rb = { w: Math.round(W * .27), h: 130 }; rb.x = W - 24 - rb.w; rb.y = 111;
    mk(el, 'box', { left: lb.x + 'px', top: lb.y + 'px', width: lb.w + 'px', height: lb.h + 'px' });
    const R = mk(el, 'box', { left: rb.x + 'px', top: rb.y + 'px', width: rb.w + 'px', height: rb.h + 'px', borderColor: 'rgba(92,200,245,.35)' });
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); el.appendChild(svg);
    const grid = []; for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++) grid.push([lb.x + lb.w * (.2 + c * .3), lb.y + lb.h * (.16 + r * .225)]);
    const sel = { 1: '#3B7FF0', 5: '#F19625', 9: '#34C26F' }, targets = [[rb.x + rb.w / 2, rb.y + rb.h * .28], [rb.x + rb.w / 2, rb.y + rb.h * .5], [rb.x + rb.w / 2, rb.y + rb.h * .72]];
    const movers = [];
    grid.forEach(([x, y], i) => { const d = mk(el, 'dt', { left: 0, top: 0, width: '7px', height: '7px', margin: '-3.5px 0 0 -3.5px', background: sel[i] ? sel[i] : '#4A6280' }); put(d, x, y);
      if (sel[i]) { const j = movers.length, [tx, ty] = targets[j], cx = (x + tx) / 2, cy = Math.min(y, ty) - 50;
        const p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); p.setAttribute('d', `M ${x} ${y} Q ${cx} ${cy} ${tx} ${ty}`);
        Object.assign(p.style, { fill: 'none', stroke: 'rgba(143,176,234,.35)', strokeWidth: 1, strokeDasharray: '2 4' }); svg.appendChild(p);
        movers.push({ d, p, x, y, tx, ty, cx, cy }); } });
    let t = 0;
    const place = u => movers.forEach((m, j) => { const k = Math.min(1, Math.max(0, (u - j * .18) / .7)), e = k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2, a = 1 - e;
      put(m.d, a * a * m.x + 2 * a * e * m.cx + e * e * m.tx, a * a * m.y + 2 * a * e * m.cy + e * e * m.ty, 1 + e * .5); });
    return { still: () => place(1), tick(dt) {
      t = (t + dt) % 4.6; const u = t < 2 ? t / 2 * 1.4 : t < 3.6 ? 1.4 : (4.6 - t) * 1.4;
      place(Math.min(1.4, u)); R.style.boxShadow = u >= 1.2 ? '0 0 30px -6px rgba(92,200,245,.5)' : 'none';
    } };
  });

  /* ---------- CLOSING: box tilts with the cursor, laser border follows it ---------- */
  (() => {
    const box = $('#ctaBox'), sec = $('#contact'); if (!box) return;
    const S = { ang: 200, target: 200, hover: false };
    if (reduce) { box.style.setProperty('--ang', '200deg'); return; }
    const fine = matchMedia('(pointer:fine)').matches;
    if (fine) {
      sec.addEventListener('pointermove', e => {
        const r = box.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
        const nx = Math.max(-1, Math.min(1, (e.clientX - cx) / (r.width / 2))), ny = Math.max(-1, Math.min(1, (e.clientY - cy) / (r.height / 2)));
        S.hover = true; S.target = Math.atan2(e.clientX - cx, -(e.clientY - cy)) * 180 / Math.PI + 4;
        gsap.to(box, { rotationY: nx * 7, rotationX: -ny * 6, duration: .9, ease: 'power3.out', overwrite: 'auto' });
        box.style.setProperty('--mx', ((e.clientX - r.left) / r.width * 100) + '%'); box.style.setProperty('--my', ((e.clientY - r.top) / r.height * 100) + '%');
      });
      sec.addEventListener('pointerleave', () => { S.hover = false; gsap.to(box, { rotationX: 0, rotationY: 0, duration: 1.2, ease: 'power3.out' }); });
    }
    let raf, last = 0;
    const loop = now => {
      const dt = Math.min(.05, (now - (last || now)) / 1000); last = now;
      if (!S.hover) S.target += 55 * dt;                       // idle: the laser runs round the box
      let d = ((S.target - S.ang) % 360 + 540) % 360 - 180;    // shortest way round
      S.ang += d * Math.min(1, dt * (S.hover ? 7 : 4));
      box.style.setProperty('--ang', S.ang + 'deg');
      raf = requestAnimationFrame(loop);
    };
    onView(box, () => { last = 0; raf = requestAnimationFrame(loop); }, () => cancelAnimationFrame(raf), { threshold: .1 });
  })();
})();
