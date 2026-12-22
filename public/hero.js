(() => {
  // Always open at the first screen: Safari restores an old scroll position (or bfcache state), which landed visitors at the end of the hero.
  try { history.scrollRestoration = 'manual'; } catch (_) {}
  scrollTo(0, 0);
  addEventListener('pageshow', e => { if (e.persisted) scrollTo(0, 0); });
  gsap.registerPlugin(ScrollTrigger);
  const reduce = false;
  const $ = s => document.querySelector(s);
  const hero = $('#hero'), stage = $('#stage'), card = $('#card'), copy = $('#copy');

  /* places and what each one asks for (same as the Verify section) */
  const ic = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
  const places = [
    { n:'Hotel',   asks:['Name','Photo ID','Phone'], i:ic('<path d="M3 20V8l9-4 9 4v12M9 20v-5h6v5"/>') },
    { n:'Airport', asks:['Name','Photo ID'],         i:ic('<path d="M3 15l18-6-3 9-5-2-3 4-1-5z"/>') },
    { n:'Campus',  asks:['Name','Phone'],            i:ic('<path d="M2 9l10-5 10 5-10 5zM6 11v5c3 2 9 2 12 0v-5"/>') },
    { n:'Stadium', asks:['Name','Phone'],            i:ic('<ellipse cx="12" cy="9" rx="9" ry="4"/><path d="M3 9v6c0 2.2 4 4 9 4s9-1.8 9-4V9"/>') },
    { n:'Office',  asks:['Name','Photo ID'],         i:ic('<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M10 21v-4h4v4"/>') }
  ];
  const N = places.length, svg = $('#trail'), dock = $('#dock');
  places.forEach(p => {
    const el = document.createElement('div'); el.className = 'place';
    el.innerHTML = `<div class="hd"><span class="nm">${p.i}${p.n}</span><span class="st"></span></div>
      <div class="ask">ASKS FOR ${p.asks.length} DETAILS</div>
      <div class="slots">${p.asks.map(a=>`<span class="slot">${a}</span>`).join('')}</div><span class="bar"></span>`;
    stage.appendChild(el); p.el = el; p.st = el.querySelector('.st'); p.slots = [...el.querySelectorAll('.slot')];
    p.flies = p.asks.map(a => { const f = document.createElement('div'); f.className = 'fly'; f.textContent = a; stage.appendChild(f); return f; });
    p.paths = p.asks.map(() => { const pa = document.createElementNS('http://www.w3.org/2000/svg','path'); svg.appendChild(pa); return pa; });
    const s = document.createElement('span'); s.textContent = p.n; dock.appendChild(s); p.dk = s;
  });
  const cardTop_ = card.querySelector('.top'), cardWho_ = card.querySelector('.who'), cardFields_ = card.querySelector('.fields');
  const fieldEl = k => card.querySelector(`.fd[data-k="${k}"]`);

  document.querySelectorAll('[data-split]').forEach(l => { l.innerHTML = [...l.textContent].map(c => `<span class="ch" data-c="${c}">${c}</span>`).join(''); });

  const clamp = (v,a=0,b=1) => Math.min(b, Math.max(a, v));
  const ease = t => t<.5 ? 4*t*t*t : 1 - Math.pow(-2*t+2,3)/2;
  const lerp = (a,b,t) => a + (b-a)*t;
  const S = { p:0, intro:0, mx:0, my:0 };
  // iOS Safari: 100vh is the tall viewport (toolbars hidden) while innerHeight is the visible one, and both change as the toolbar moves.
  // Lock one height (--vh) and only change it on a real resize (rotation / width change), never on toolbar jitter.
  let W = innerWidth, H = innerHeight;
  const setVh = () => document.documentElement.style.setProperty('--vh', H / 100 + 'px');
  setVh();
  addEventListener('resize', () => { if (innerWidth !== W || Math.abs(innerHeight - H) > 160) { W = innerWidth; H = innerHeight; setVh(); render(); } });
  // header: absent on load, then eases in over ~180px of scroll (scroll-linked, so it is as smooth as the scroll itself)
  const navEl = $('#nav');
  const navFade = () => { const t = clamp((scrollY - 320) / 220), e = t * t * (3 - 2 * t); navEl.style.opacity = e; navEl.style.translate = `0 ${(1 - e) * -14}px`; navEl.style.visibility = e <= 0 ? 'hidden' : 'visible'; };
  addEventListener('scroll', navFade, { passive: true }); navFade();
  document.fonts && document.fonts.ready.then(() => render());
  const rel = el => { const r = el.getBoundingClientRect(), s = stage.getBoundingClientRect(); return { x:r.left - s.left, y:r.top - s.top, w:r.width, h:r.height }; };
  const list = a => a.length < 2 ? a.join('') : a.slice(0,-1).join(', ') + ' and ' + a[a.length-1];

  /* the whole scene is a pure function of scroll progress S.p */
  function render(){
    const p = S.p, I = S.intro, mob = W < 900;
    const q = ease(clamp(p / .12));                  // headline lifts away, scene comes forward
    const s = clamp((p - .14) / .8) * N;             // one step per place
    const k = Math.min(N-1, Math.floor(s)), u = s >= N ? 1 : s - Math.floor(s), done = p >= .95, live = s > 0 && !done;

    copy.style.transform = `translateY(${-q*H*.3}px) scale(${1 - q*.1})`;
    const co = Math.max(0, 1 - q*1.2);
    copy.style.opacity = co; copy.style.visibility = co <= 0 ? 'hidden' : 'visible';   // iOS Safari can ignore opacity on 3D-transformed trees: hide outright too
    $('#hint').style.opacity = clamp(1 - q*5) * I;

    // keep the card clear of the button: start below the CTA however tall the screen is
    const cta = document.getElementById('cta'), ctaBottom = copy.offsetTop + cta.offsetTop + cta.offsetHeight;
    const startTop = Math.max(H*.63, ctaBottom + 44 - 236*.1);   // card is drawn at 80% scale at the start
    const cardTop = lerp(startTop, H*(mob ? .15 : .16), q);
    card.style.transform = `translateY(${cardTop + (1-I)*120}px) rotateX(${lerp(30,0,q) + (1-I)*40 - S.my*16}deg) rotateY(${S.mx*24}deg) scale(${lerp(.8,1,q)*(.85+.15*I)})`;
    // inner layers drift against the tilt at different rates: reads as depth inside the card
    cardTop_.style.transform = `translate(${-S.mx*7}px,${-S.my*5}px)`; cardWho_.style.transform = `translate(${-S.mx*12}px,${-S.my*8}px)`; cardFields_.style.transform = `translate(${-S.mx*18}px,${-S.my*12}px)`;
    if (cardTop + 236*lerp(.8,1,q) > H - 36) $('#hint').style.opacity = 0;   // never let the scroll hint sit on the card on short screens
    card.style.opacity = mob ? I * clamp((p - .008) / .05) : I;   // phones: the card is not there on load, it fades in after a short scroll
    card.style.setProperty('--ang', `${p*900 + I*120}deg`);

    // ring: during each step the first 28% rotates the next place to the front
    const m = Math.min(N-1, Math.floor(s + .2)), ring = (s <= 0 || m === 0) ? 0 : (done ? N-1 : m - 1 + ease(clamp((s - m + .2) / .28)));   // next place starts turning 20% before the step ends: no still moment
    const Rx = mob ? W*.40 : Math.min(W*.34, 500), baseY = lerp(H*1.08, H*(mob ? .64 : .63), q);
    places.forEach((pl,i) => {
      let d = i - ring; const th = d * (Math.PI*2/N);
      const depth = Math.cos(th), sx = Math.sin(th);
      const x = W/2 + sx*Rx*(.5 + .5*I) - pl.el.offsetWidth/2;
      const y = baseY - (1-depth)*(mob ? 46 : 84) - pl.el.offsetHeight/2;
      const sc = (.56 + .44*((depth+1)/2)) * (.7 + .3*I);
      pl.el.style.transform = `translate(${x}px,${y}px) rotateY(${-sx*30}deg) scale(${sc})`;
      pl.el.style.opacity = (.16 + .84*Math.pow((depth+1)/2,2)) * I * clamp(q*1.5 + .3);
      pl.el.style.filter = `blur(${(1-depth)*2.4}px)`;
      pl.el.style.zIndex = Math.round(10 + depth*10);
    });

    card.querySelectorAll('.fd').forEach(f => f.classList.remove('lit'));
    let cap = '';
    places.forEach((pl,i) => {
      const finished = done || i < k || (i === k && u > .78 && s > 0);
      const flying = live && i === k && u > .02 && u <= .78;
      const t = clamp((u - .02) / .6);
      pl.el.classList.toggle('ok', finished);
      pl.el.classList.toggle('req', !finished && live && i === k);
      const label = finished ? '✓ Checked in' : (live && i === k ? 'Requesting' : '');
      if (pl.st.textContent !== label) pl.st.textContent = label;
      pl.asks.forEach((a,j) => {
        const tj = flying ? ease(clamp((t - j*.16) / .52)) : 0;
        pl.slots[j].classList.toggle('f', finished || (flying && tj >= 1));
        const f = pl.flies[j], path = pl.paths[j];
        if (flying && tj > 0 && tj < 1){
          const A = rel(fieldEl(a)), B = rel(pl.slots[j]);
          const x0 = A.x + A.w/2, y0 = A.y + A.h/2, x1 = B.x + B.w/2, y1 = B.y + B.h/2;
          const cx = (x0 + x1)/2 + (j - (pl.asks.length-1)/2)*110, cy = (y0 + y1)/2 - 30;
          const m = 1 - tj, bx = m*m*x0 + 2*m*tj*cx + tj*tj*x1, by = m*m*y0 + 2*m*tj*cy + tj*tj*y1;
          f.style.opacity = Math.min(1, tj*6, (1-tj)*8 + .2);
          f.style.transform = `translate(${bx - f.offsetWidth/2}px,${by - 14}px) scale(${1 - .18*tj}) rotate(${(j-1)*6*Math.sin(tj*Math.PI)}deg)`;
          path.setAttribute('d', `M ${x0} ${y0} Q ${cx} ${cy} ${bx} ${by}`); path.style.opacity = .9;
          fieldEl(a).classList.add('lit');
        } else { f.style.opacity = 0; path.style.opacity = 0; }
      });
      pl.dk.classList.toggle('on', live && i === k);
      pl.dk.classList.toggle('done', finished);
      pl.dk.style.setProperty('--p', finished ? 1 : (live && i === k ? clamp(u/.78) : 0));
      if (live && i === k){
        const rest = ['Name','Photo ID','Phone'].filter(x => !pl.asks.includes(x)).concat('home address');
        cap = `<b>${pl.n}</b> asks for ${list(pl.asks)}. ${list(rest).replace(/^./, c => c.toUpperCase())} stay${rest.length>1?'':'s'} with you.`;
      }
    });
    if (done) cap = '<b>Five places. One verification.</b> Each place got only the details it asked for.';
    const capEl = $('#caption'); if (capEl.innerHTML !== cap) capEl.innerHTML = cap;
    capEl.style.opacity = s > 0 ? q : 0; dock.style.opacity = q * I;
    $('#prog').style.transform = `scaleX(${p})`;
    document.documentElement.classList.toggle('scrolled', p > .004);
    $('#atmos').style.transform = `translateY(${-p*140}px) rotate(${p*24}deg)`;
  }

  if (reduce){
    S.intro = 1; S.p = 0; render();
    $('#hint').style.display = 'none';
    return;
  }

  const lenis = new Lenis({ lerp:.085, smoothWheel:true }); window.__lenis = lenis;
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add(t => lenis.raf(t*1000)); gsap.ticker.lagSmoothing(0);

  gsap.timeline({ defaults:{ ease:'expo.out' } })
    .from('.nav > *', { y:-24, opacity:0, duration:1.3, stagger:.09 })
    .from('.label', { opacity:0, letterSpacing:'.9em', duration:1.8 }, '<.1')
    .from('h1 .ch', { yPercent:115, rotateX:-85, opacity:0, filter:'blur(14px)', duration:1.6, stagger:.04, transformOrigin:'50% 100% -40px' }, '<.15')
    .from('#lead', { y:24, opacity:0, filter:'blur(10px)', duration:1.3 }, '-=1.1')
    .from('#cta', { y:24, opacity:0, scale:.94, duration:1.3 }, '-=1.1')
    .to(S, { intro:1, duration:2.4, onUpdate:render }, '-=1.5');

  ScrollTrigger.config({ ignoreMobileResize: true });
  ScrollTrigger.create({ trigger:hero, start:'top top', end:'+=520%', pin:true, scrub:1.1, onUpdate: st => { S.p = scrollY < 4 ? 0 : st.progress; render(); } });
  ScrollTrigger.create({ start:10, end:'max', onToggle: st => $('#nav').classList.toggle('solid', st.isActive) });

  // pointer: card tilt, sheen, atmosphere drift
  if (matchMedia('(pointer:fine)').matches){
    addEventListener('pointermove', e => {
      const x = e.clientX / W - .5, y = e.clientY / H - .5;
      if (S.p > .02) return;   // pointer effects only on the opening view: no per-move scene renders mid-scroll
      gsap.to('h1', { rotationY:x*9, rotationX:-y*6, duration:1.1, ease:'power3.out', overwrite:'auto' });
      gsap.to(S, { mx:x, my:y, duration:1.2, ease:'power3.out', overwrite:'auto', onUpdate:() => { if (S.p <= .02) render(); } });
    });
  }
  render();
})();
