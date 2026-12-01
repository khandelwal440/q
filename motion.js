// Quello v3 motion layer: Lenis smooth scroll + GSAP/ScrollTrigger.
(() => {
  const html = document.documentElement;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(pointer: fine)').matches;
  const layout = () => window.dispatchEvent(new Event('q:layout'));

  // ---------- split text into words / chars (keeps <em> etc.) ----------
  function split(el, mode) {
    [...el.childNodes].forEach(n => {
      if (n.nodeType === 3) {
        const frag = document.createDocumentFragment();
        n.textContent.split(/(\s+)/).forEach(tok => {
          if (!tok) return;
          if (/^\s+$/.test(tok)) { frag.appendChild(document.createTextNode(' ')); return; }
          if (mode === 'chars') {
            [...tok].forEach(c => { const s = document.createElement('span'); s.className = 'ch'; s.textContent = c; frag.appendChild(s); });
          } else {
            const w = document.createElement('span'); w.className = 'w';
            const wi = document.createElement('span'); wi.className = 'wi'; wi.textContent = tok;
            w.appendChild(wi); frag.appendChild(w);
          }
        });
        n.replaceWith(frag);
      } else if (n.nodeType === 1) split(n, mode);
    });
  }
  $$('[data-split]').forEach(el => split(el, el.dataset.split));
  $$('[data-scrub-words]').forEach(el => split(el, 'words'));

  const finish = () => {
    html.classList.remove('is-loading');
    $('#loader')?.remove();
    layout();
  };

  // No GSAP (CDN blocked) or reduced motion → static, fully visible page.
  if (!window.gsap || !window.ScrollTrigger || reduced) {
    html.classList.remove('has-js');
    finish();
    return;
  }
  html.classList.add('has-js');
  gsap.registerPlugin(ScrollTrigger);

  // ---------- smooth scroll ----------
  let lenis = null;
  if (window.Lenis) {
    lenis = new Lenis({ lerp: 0.085, smoothWheel: true });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(t => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
    lenis.stop();
  }
  window.__lenis = lenis;
  const goTo = target => lenis ? lenis.scrollTo(target, { duration: 1.6, easing: t => 1 - Math.pow(1 - t, 4) }) : target.scrollIntoView({ behavior: 'smooth' });
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href^="#"]');
    if (!a) return;
    const t = a.getAttribute('href') === '#top' ? 0 : $(a.getAttribute('href'));
    if (t === null) return;
    e.preventDefault(); goTo(t);
  });
  $$('.progress span').forEach(d => d.addEventListener('click', () => goTo($('#' + d.dataset.go))));

  // ---------- preloader → hero intro ----------
  const words = $$('.ld-words span');
  const n = $('.ld-count .n'), bar = $('.ld-bar i');
  const c = { v: 0 };
  gsap.set(words, { y: 0, yPercent: 110 });
  gsap.set('.hero-title .ch', { y: 0, yPercent: 110 });
  gsap.set('.hero [data-fade], .nav, #gl', { opacity: 0 });

  const tl = gsap.timeline({ onComplete: () => { finish(); lenis?.start(); ScrollTrigger.refresh(); } });
  tl.to(c, { v: 100, duration: 2.4, ease: 'power3.inOut', onUpdate: () => { n.textContent = Math.round(c.v); bar.style.width = c.v + '%'; } }, 0);
  words.forEach((w, i) => {
    tl.to(w, { yPercent: 0, duration: .55, ease: 'expo.out' }, i * .75);
    if (i < words.length - 1) tl.to(w, { yPercent: -110, duration: .45, ease: 'expo.in' }, i * .75 + .5);
  });
  tl.to('#loader', { clipPath: 'inset(0% 0% 100% 0%)', duration: 1.1, ease: 'expo.inOut' }, 2.6)
    .to('#gl', { opacity: 1, duration: 1.6, ease: 'power2.out' }, 3.0)
    .to('.hero-title .ch', { yPercent: 0, duration: 1.3, ease: 'expo.out', stagger: .035 }, 3.0)
    .to('.nav', { opacity: 1, duration: .8 }, 3.4)
    .fromTo('.hero [data-fade]', { y: 30 }, { y: 0, opacity: 1, duration: 1.1, ease: 'expo.out', stagger: .12 }, 3.5);

  // ---------- generic reveals ----------
  $$('[data-split="words"]').forEach(el => {
    gsap.from($$('.wi', el), { yPercent: 115, rotate: 4, duration: 1.2, ease: 'expo.out', stagger: .045,
      scrollTrigger: { trigger: el, start: 'top 88%' } });
  });
  $$('[data-fade]').forEach(el => {
    if (el.closest('.hero')) return;
    gsap.from(el, { y: 40, opacity: 0, duration: 1.2, ease: 'expo.out', scrollTrigger: { trigger: el, start: 'top 92%' } });
  });
  $$('[data-stagger]').forEach(el => {
    gsap.from(el.children, { y: 30, opacity: 0, duration: 1, ease: 'expo.out', stagger: .08, scrollTrigger: { trigger: el, start: 'top 88%' } });
  });

  // manifesto words light up as you scroll
  $$('[data-scrub-words]').forEach(el => {
    gsap.to($$('.wi', el), { opacity: 1, ease: 'none', stagger: .1,
      scrollTrigger: { trigger: el, start: 'top 78%', end: 'bottom 42%', scrub: true } });
  });

  // ghost words drift sideways
  $$('.ghost-word').forEach(g => {
    gsap.fromTo(g, { x: 0, xPercent: -30 }, { xPercent: -70, ease: 'none',
      scrollTrigger: { trigger: g.parentElement, start: 'top bottom', end: 'bottom top', scrub: true } });
  });

  // ---------- marquee driven by scroll velocity ----------
  const mq = $('.mq-track');
  if (mq) {
    const loop = gsap.to(mq, { xPercent: -25, duration: 18, ease: 'none', repeat: -1 });
    loop.totalTime(loop.duration() * 200);
    const skew = gsap.quickTo(mq, 'skewX', { duration: .5, ease: 'power3' });
    let dir = 1;
    ScrollTrigger.create({
      start: 0, end: 'max',
      onUpdate: self => {
        const v = self.getVelocity();
        dir = self.direction;
        loop.timeScale(dir * (1 + Math.min(Math.abs(v) / 250, 8)));
        skew(gsap.utils.clamp(-12, 12, -v / 220));
        gsap.delayedCall(.15, () => { gsap.to(loop, { timeScale: dir, duration: .8 }); skew(0); });
      }
    });
  }

  // ---------- pinned horizontal case studies (desktop) + stacked process ----------
  const mm = gsap.matchMedia();
  mm.add('(min-width: 821px)', () => {
    const track = $('.h-track');
    const cur = $('.h-cur');
    const dist = () => track.scrollWidth - innerWidth;
    const h = gsap.to(track, {
      x: () => -dist(), ease: 'none',
      scrollTrigger: {
        trigger: '.work', start: 'top top', end: () => '+=' + dist(), pin: true, scrub: 1, invalidateOnRefresh: true,
        onUpdate: s => { cur.textContent = String(Math.min(9, Math.floor(s.progress * 9.999) + 1)).padStart(2, '0'); }
      }
    });
    $$('.card').forEach(card => {
      gsap.fromTo($('img', card), { xPercent: -7 }, { xPercent: 7, ease: 'none',
        scrollTrigger: { trigger: card, containerAnimation: h, start: 'left right', end: 'right left', scrub: true } });
      gsap.from(card, { y: 80, opacity: 0, duration: 1, ease: 'expo.out',
        scrollTrigger: { trigger: card, containerAnimation: h, start: 'left 92%' } });
    });
  });
  const cards = $$('.stack-card');
  cards.forEach((card, i) => {
    if (i === cards.length - 1) return;
    gsap.to(card, { scale: .9 - (cards.length - i) * .01, opacity: .55, ease: 'none',
      scrollTrigger: { trigger: cards[i + 1], start: 'top bottom', end: 'top 20%', scrub: true } });
  });

  // ---------- who we are image ----------
  const portrait = $('.portrait');
  if (portrait) {
    gsap.to(portrait, { clipPath: 'inset(0% 0 0 0 round 10px)', duration: 1.6, ease: 'expo.inOut', scrollTrigger: { trigger: portrait, start: 'top 80%' } });
    gsap.fromTo($('img', portrait), { yPercent: -12 }, { yPercent: 0, ease: 'none', scrollTrigger: { trigger: portrait, start: 'top bottom', end: 'bottom top', scrub: true } });
  }

  // footer giant text rises
  gsap.from('.giant', { yPercent: 45, ease: 'none', scrollTrigger: { trigger: '.foot', start: 'top bottom', end: 'bottom bottom', scrub: true } });

  // scroll progress + auto-hiding nav
  gsap.to('.scrollbar i', { scaleX: 1, ease: 'none', scrollTrigger: { start: 0, end: 'max', scrub: .3 } });
  const nav = $('.nav');
  ScrollTrigger.create({ start: 0, end: 'max', onUpdate: s => nav.classList.toggle('hide', s.direction === 1 && s.scroll() > 400) });

  // ---------- cursor + magnetic ----------
  if (fine) {
    html.classList.add('has-cursor');
    const cur = $('.cursor'), dot = $('.c-dot'), ring = $('.c-ring');
    const dx = gsap.quickTo(dot, 'x', { duration: .08 }), dy = gsap.quickTo(dot, 'y', { duration: .08 });
    const rx = gsap.quickTo(ring, 'x', { duration: .45, ease: 'power3' }), ry = gsap.quickTo(ring, 'y', { duration: .45, ease: 'power3' });
    addEventListener('pointermove', e => { dx(e.clientX); dy(e.clientY); rx(e.clientX); ry(e.clientY); });
    document.addEventListener('pointerover', e => {
      cur.classList.toggle('is-view', !!e.target.closest('.card'));
      cur.classList.toggle('is-link', !e.target.closest('.card') && !!e.target.closest('a, button, .services li, .progress span'));
    });
    $$('.magnetic').forEach(el => {
      const xTo = gsap.quickTo(el, 'x', { duration: .6, ease: 'power3' }), yTo = gsap.quickTo(el, 'y', { duration: .6, ease: 'power3' });
      el.addEventListener('pointermove', e => { const r = el.getBoundingClientRect(); xTo((e.clientX - r.left - r.width / 2) * .35); yTo((e.clientY - r.top - r.height / 2) * .45); });
      el.addEventListener('pointerleave', () => { gsap.to(el, { x: 0, y: 0, duration: 1, ease: 'elastic.out(1, .4)' }); });
    });
  }

  ScrollTrigger.addEventListener('refresh', layout);
  addEventListener('load', () => ScrollTrigger.refresh());
})();
