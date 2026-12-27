/* =========================================================
   MEDXERA — interactions
   ========================================================= */
(() => {
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;

  /* ---------- load ---------- */
  requestAnimationFrame(() => document.body.classList.add('loaded'));

  /* ---------- nav ---------- */
  const nav = $('#nav');
  $$('[data-menu]').forEach(item => {
    const btn = $('.nav__btn', item);
    btn.addEventListener('click', e => {
      e.stopPropagation();
      const open = item.classList.contains('open');
      $$('[data-menu]').forEach(i => i.classList.remove('open'));
      if (!open) item.classList.add('open');
    });
  });
  document.addEventListener('click', () => $$('[data-menu]').forEach(i => i.classList.remove('open')));

  const burger = $('#burger'), mnav = $('#mnav');
  burger.addEventListener('click', () => {
    burger.classList.toggle('on');
    mnav.classList.toggle('on');
    document.body.style.overflow = mnav.classList.contains('on') ? 'hidden' : '';
  });
  $$('#mnav a').forEach(a => a.addEventListener('click', () => {
    burger.classList.remove('on'); mnav.classList.remove('on'); document.body.style.overflow = '';
  }));

  /* ---------- marquee: duplicate for seamless loop ---------- */
  const track = $('.marquee__track');
  track.innerHTML += track.innerHTML;

  /* ---------- word-by-word reveal ---------- */
  $$('[data-words]').forEach(el => {
    const walk = node => {
      [...node.childNodes].forEach(n => {
        if (n.nodeType === 3) {
          const frag = document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach(part => {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(part)); return; }
            const s = document.createElement('span');
            s.className = 'w' + (node.tagName === 'STRONG' ? ' str' : '');
            s.textContent = part;
            frag.appendChild(s);
          });
          n.replaceWith(frag);
        } else if (n.nodeType === 1) walk(n);
      });
    };
    walk(el);
  });
  const wordEls = $$('[data-words]');

  /* ---------- masked word split (section headlines) ---------- */
  $$('[data-split]').forEach(el => {
    let i = 0;
    const walk = node => {
      [...node.childNodes].forEach(n => {
        if (n.nodeType === 3) {
          const frag = document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach(part => {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(' ')); return; }
            const w = document.createElement('span'); w.className = 'sw';
            const inner = document.createElement('span'); inner.className = 'si';
            inner.style.setProperty('--i', i++);
            inner.textContent = part; w.appendChild(inner); frag.appendChild(w);
          });
          n.replaceWith(frag);
        } else if (n.nodeType === 1 && n.tagName.toLowerCase() !== 'svg') walk(n);
      });
    };
    walk(el);
  });

  /* ---------- reveal on intersect ---------- */
  const io = new IntersectionObserver(entries => {
    entries.forEach(en => {
      if (en.isIntersecting) {
        en.target.classList.add('in');
        $$('[data-anim]', en.target).forEach(a => a.classList.add('in'));
        io.unobserve(en.target);
      }
    });
  }, { threshold: 0.18, rootMargin: '0px 0px -8% 0px' });
  $$('.reveal, .sky, [data-fnhead], .ig, #foot').forEach(el => io.observe(el));

  /* stagger reveals that share a parent */
  $$('.badges, .plans, .steps, .acc').forEach(group => {
    $$('.reveal', group).forEach((el, i) => el.style.transitionDelay = (i * 0.09) + 's');
  });

  /* ---------- counters ---------- */
  const fmt = (n, d) => n.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
  const countIO = new IntersectionObserver(entries => {
    entries.forEach(en => {
      if (!en.isIntersecting) return;
      const el = en.target, to = +el.dataset.count, d = +(el.dataset.decimals || 0);
      const t0 = performance.now(), dur = 1800;
      const tick = t => {
        const p = clamp((t - t0) / dur), e = 1 - Math.pow(1 - p, 4);
        el.textContent = fmt(to * e, d);
        if (p < 1) requestAnimationFrame(tick);
      };
      if (!reduce) requestAnimationFrame(tick);
      countIO.unobserve(el);
    });
  }, { threshold: .6 });
  $$('[data-count]').forEach(el => countIO.observe(el));

  /* ---------- scroll-driven effects ---------- */
  const heroFrame = $('#heroFrame');
  const floats = $$('[data-par]');
  const flow = $('#flow'), flowApp = $('#flowApp'), flowSky = $('.flow__sky');
  const lines = $$('.fl'), checks = $$('.checklist li');
  const closePct = $('#closePct'), closeBar = $('#closeBar');
  const steps = $('#steps'), stepEls = $$('.step'), stepLine = $('.steps__line');
  const cta = $('#cta'), ctaSky = $('.cta__sky');

  let ticking = false;
  const onScroll = () => {
    const y = scrollY, vh = innerHeight;
    nav.classList.toggle('scrolled', y > 20);

    if (!reduce) {
      /* hero mockup: tilt + blur clears */
      const hp = clamp(y / (vh * 0.6));
      heroFrame.style.transform = `rotateX(${lerp(18, 0, hp)}deg) scale(${lerp(.94, 1, hp)})`;
      heroFrame.style.filter = `blur(${lerp(5, 0, hp)}px)`;
      heroFrame.style.opacity = lerp(.85, 1, hp);
      floats.forEach(f => f.style.transform = `translateY(${y * +f.dataset.par}px)`);
    }

    /* stat words light up */
    wordEls.forEach(el => {
      const r = el.getBoundingClientRect();
      const p = clamp((vh * 0.85 - r.top) / (vh * 0.5));
      const ws = $$('.w', el), n = Math.round(p * ws.length);
      ws.forEach((w, i) => w.classList.toggle('lit', i < n));
    });

    /* steps line */
    if (steps) {
      const r = steps.getBoundingClientRect();
      const p = clamp((vh * 0.75 - r.top) / (r.height * 0.9));
      stepLine.style.setProperty('--p', (p * 100) + '%');
      stepEls.forEach((s, i) => s.classList.toggle('on', p >= i / (stepEls.length - 1) - 0.02));
    }

    /* sticky scrollytelling */
    if (flow) {
      const r = flow.getBoundingClientRect();
      const total = r.height - vh;
      const p = clamp(-r.top / total);
      flowSky.style.setProperty('--sky', clamp(p * 4));
      const ease = t => 1 - Math.pow(1 - t, 3);
      const wide = innerWidth > 900;
      // phase A (0–.18): dashboard centred, full size
      // phase B (.18–.40): it slides right, cropped by the edge; lines fade in
      const mv = wide ? ease(clamp((p - 0.18) / 0.22)) : 1;
      const aw = flowApp.offsetWidth || 1;
      const target = innerWidth * 0.53 + aw / 2 - innerWidth / 2;
      flowApp.style.setProperty('--dx', (target * mv).toFixed(1) + 'px');
      flowApp.style.setProperty('--s', (1 - 0.03 * mv).toFixed(4));
      flowSky.parentElement.querySelector('.flow__lines').style.setProperty('--lo', mv.toFixed(3));
      flowSky.parentElement.querySelector('.flow__lines').style.setProperty('--lx', (1 - mv).toFixed(3));
      // phase D (.66–.82): dashboard blurs back as the last lines take over
      const bl = ease(clamp((p - 0.66) / 0.16));
      flowApp.style.setProperty('--bl', (bl * 7).toFixed(2) + 'px');
      flowApp.style.setProperty('--wash', (bl * 0.35).toFixed(3));
      // lines activate
      lines.forEach((l, i) => l.classList.toggle('on', p > [0.3, 0.52, 0.74][i]));
      // checklist progress
      const cp = clamp((p - 0.3) / 0.36);
      const done = Math.floor(cp * checks.length + 0.001);
      checks.forEach((c, i) => c.classList.toggle('done', i < done));
      const pct = Math.round(cp * 100);
      closePct.textContent = pct + '%';
      closeBar.style.width = pct + '%';
    }

    /* CTA dawn rises */
    if (cta && !reduce) {
      const r = cta.getBoundingClientRect();
      const p = clamp((vh - r.top) / (vh + r.height * 0.3));
      ctaSky.style.setProperty('--rise', `${lerp(180, 0, p)}px`);
    }
    ticking = false;
  };
  addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  addEventListener('resize', onScroll);
  onScroll();

  /* ---------- reconciliation card: looping inner story ---------- */
  const rec = $('[data-loop="rec"]');
  if (rec && !reduce) {
    const btn = $('.toast__b--on', rec), cur = $('.cursor', rec);
    const rip = document.createElement('i'); btn.appendChild(rip);
    const place = () => {
      const s = rec.getBoundingClientRect(), b = btn.getBoundingClientRect();
      rec.style.setProperty('--cx', (b.left - s.left + b.width * 0.55) + 'px');
      rec.style.setProperty('--cy', (b.top - s.top + b.height * 0.45) + 'px');
      rec.style.setProperty('--sx', (s.width * 0.92) + 'px');
      rec.style.setProperty('--sy', (s.height * 0.98) + 'px');
    };
    const steps = [
      [0, ['t-reset'], ['t-badge', 't-cursor', 't-click', 't-match', 't-out']],
      [450, [], ['t-reset']],
      [600, ['t-badge'], []],
      [1300, ['t-cursor'], []],
      [2500, ['t-click'], ['t-badge']],
      [2800, ['t-match'], ['t-click']],
      [3300, ['t-out'], []],
      [7600, [], []]
    ];
    let timers = [], running = false;
    const run = () => {
      place();
      timers = steps.map(([t, add, rem], i) => setTimeout(() => {
        rem.forEach(c => rec.classList.remove(c));
        add.forEach(c => rec.classList.add(c));
        if (i === steps.length - 1 && running) run();
      }, t));
    };
    new IntersectionObserver(([e]) => {
      if (e.isIntersecting && !running) { running = true; setTimeout(run, 900); }
      else if (!e.isIntersecting && running) { running = false; timers.forEach(clearTimeout); }
    }, { threshold: 0.35 }).observe(rec);
    addEventListener('resize', place);
  } else if (rec) rec.classList.add('t-match');

  /* ---------- vendor bills: looping inner story ---------- */
  const bill = $('[data-loop="bill"]');
  if (bill) {
    const stage = $('.sky--tall', bill), btn = $('.sendbtn', bill);
    const F = k => $(`.bf-f[data-f="${k}"]`, bill);
    const fields = ['vendor', 'amount', 'date', 'gl'].map(F);
    const final = () => {
      fields.forEach(f => { f.classList.remove('empty', 'typing', 'fl'); const i = $('i', f); i.textContent = i.dataset.v || (+i.dataset.n).toLocaleString('en-US', { minimumFractionDigits: 2 }); });
      bill.classList.add('b-done', 'b-gl', 'b-check', 'b-clean', 'b-sent', 'b-route', 'b-approved');
    };
    if (reduce) final();
    else {
      const place = () => {
        const s = stage.getBoundingClientRect(), b = btn.getBoundingClientRect();
        stage.style.setProperty('--cx', (b.left - s.left + b.width * 0.5) + 'px');
        stage.style.setProperty('--cy', (b.top - s.top + b.height * 0.5) + 'px');
        stage.style.setProperty('--sx', (s.width * 0.15) + 'px');
        stage.style.setProperty('--sy', (s.height * 0.98) + 'px');
      };
      const flash = f => { f.classList.add('fl'); setTimeout(() => f.classList.remove('fl'), 700); };
      const type = (f, ms = 45) => {
        const i = $('i', f), txt = i.dataset.v; let n = 0;
        f.classList.remove('empty'); f.classList.add('typing', 'fl'); i.textContent = '';
        const t = setInterval(() => {
          i.textContent = txt.slice(0, ++n);
          if (n >= txt.length) { clearInterval(t); setTimeout(() => f.classList.remove('typing', 'fl'), 350); }
        }, ms);
        timers.push(t);
      };
      const count = f => {
        const i = $('i', f), to = +i.dataset.n, t0 = performance.now();
        f.classList.remove('empty'); flash(f);
        const tick = t => {
          const p = clamp((t - t0) / 800), e = 1 - Math.pow(1 - p, 3);
          i.textContent = (to * e).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
          if (p < 1 && running) requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      };
      const pop = (f, cls) => { f.classList.remove('empty'); flash(f); if (cls) bill.classList.add(cls); };
      const ALL = ['b-scan', 'b-done', 'b-gl', 'b-check', 'b-clean', 'b-cursor', 'b-click', 'b-sent', 'b-route', 'b-approved', 'b-out'];
      let timers = [], running = false;
      const at = (t, fn) => timers.push(setTimeout(fn, t));
      const run = () => {
        timers = [];
        place();
        bill.classList.add('b-reset'); ALL.forEach(c => bill.classList.remove(c));
        fields.forEach(f => { f.classList.add('empty'); f.classList.remove('typing', 'fl'); });
        at(350, () => { bill.classList.remove('b-reset'); bill.classList.add('b-scan'); });
        at(1000, () => type(fields[0]));
        at(1900, () => count(fields[1]));
        at(2700, () => type(fields[2], 40));
        at(3400, () => { type(fields[3], 40); });
        at(4000, () => bill.classList.add('b-gl', 'b-done', 'b-check'));
        at(5200, () => bill.classList.add('b-clean'));
        at(5700, () => bill.classList.add('b-cursor'));
        at(6800, () => bill.classList.add('b-click'));
        at(7050, () => { bill.classList.remove('b-click'); bill.classList.add('b-sent', 'b-route'); });
        at(7600, () => bill.classList.add('b-out'));
        at(8900, () => bill.classList.add('b-approved'));
        at(12500, () => { if (running) run(); });
      };
      new IntersectionObserver(([e]) => {
        if (e.isIntersecting && !running) { running = true; setTimeout(run, 600); }
        else if (!e.isIntersecting && running) { running = false; timers.forEach(t => { clearTimeout(t); clearInterval(t); }); final(); }
      }, { threshold: 0.3 }).observe(stage);
      addEventListener('resize', place);
    }
  }

  /* ---------- spend monitoring: looping chart story ---------- */
  const sp = $('[data-loop="spend"]');
  if (sp) {
    const stage = $('.sky', sp), tot = $('.spend__total i', sp);
    const fmt = n => Math.round(n).toLocaleString('en-US');
    const ALL = ['s-draw', 's-spike', 's-tip', 's-alert'];
    if (reduce) ALL.forEach(c => sp.classList.add(c));
    else {
      sp.classList.add('s-armed');
      let timers = [], running = false, raf;
      const at = (t, fn) => timers.push(setTimeout(fn, t));
      const count = (from, to, ms) => {
        cancelAnimationFrame(raf);
        const t0 = performance.now();
        const tick = t => {
          const p = clamp((t - t0) / ms), e = 1 - Math.pow(1 - p, 3);
          tot.textContent = fmt(from + (to - from) * e);
          if (p < 1) raf = requestAnimationFrame(tick);
        };
        raf = requestAnimationFrame(tick);
      };
      const run = () => {
        timers = [];
        sp.classList.add('s-reset'); ALL.forEach(c => sp.classList.remove(c));
        tot.textContent = '0';
        at(350, () => { sp.classList.remove('s-reset'); sp.classList.add('s-draw'); count(0, 13950, 1600); });
        at(2100, () => { sp.classList.add('s-spike'); count(13950, 18420, 900); });
        at(3100, () => sp.classList.add('s-tip'));
        at(3700, () => sp.classList.add('s-alert'));
        at(10000, () => { if (running) run(); });
      };
      new IntersectionObserver(([e]) => {
        if (e.isIntersecting && !running) { running = true; setTimeout(run, 500); }
        else if (!e.isIntersecting && running) {
          running = false; timers.forEach(clearTimeout); cancelAnimationFrame(raf);
          ALL.forEach(c => sp.classList.add(c)); tot.textContent = fmt(18420);
        }
      }, { threshold: 0.3 }).observe(stage);
    }
  }

  /* ---------- resources: 3-up slider ---------- */
  const rg = $('#rgrid');
  if (rg) {
    const prev = $('#rprev'), next = $('#rnext'), bar = $('#rbar');
    const step = () => { const c = $$('.rcard:not(.hide)', rg)[0]; return c ? c.offsetWidth + 28 : rg.clientWidth; };
    const update = () => {
      const max = rg.scrollWidth - rg.clientWidth, x = rg.scrollLeft;
      prev.disabled = x < 4; next.disabled = x > max - 4;
      const vis = rg.clientWidth / rg.scrollWidth;
      bar.style.width = (Math.min(1, vis) * 100) + '%';
      bar.style.transform = `translateX(${max > 0 ? (x / max) * ((1 - vis) / vis) * 100 : 0}%)`;
      if (!reduce) $$('.rcard', rg).forEach(c => {
        const r = c.getBoundingClientRect(), gr = rg.getBoundingClientRect();
        const d = ((r.left + r.width / 2) - (gr.left + gr.width / 2)) / gr.width;
        c.style.setProperty('--par', (d * -14).toFixed(1) + 'px');
      });
    };
    new IntersectionObserver((es, o) => es.forEach(e => { if (e.isIntersecting) { $$('.rcard', rg).forEach(c => c.classList.add('in')); o.disconnect(); } }), { threshold: .15 }).observe(rg);
    prev.addEventListener('click', () => rg.scrollBy({ left: -step() }));
    next.addEventListener('click', () => rg.scrollBy({ left: step() }));
    rg.addEventListener('scroll', () => requestAnimationFrame(update), { passive: true });
    addEventListener('resize', update);
    // drag to scroll
    let down = false, sx = 0, sl = 0, moved = 0;
    rg.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse') return; down = true; moved = 0; sx = e.clientX; sl = rg.scrollLeft; });
    addEventListener('pointermove', e => { if (!down) return; const dx = e.clientX - sx; moved = Math.abs(dx); if (moved > 5) rg.classList.add('drag'); rg.scrollLeft = sl - dx; });
    addEventListener('pointerup', () => {
      if (!down) return; down = false;
      if (rg.classList.contains('drag')) {
        rg.classList.remove('drag');
        const s = step(); rg.scrollTo({ left: Math.round(rg.scrollLeft / s) * s });
      }
    });
    rg.addEventListener('click', e => { if (moved > 5) { e.preventDefault(); moved = 0; } }, true);
    update();
  }

  /* ---------- carousel ---------- */
  const car = $('#carousel');
  if (car) {
    const trackEl = $('.carousel__track', car), slides = $$('.tcard', car), dotsWrap = $('.carousel__dots', car);
    let idx = 0, timer;
    slides.forEach((_, i) => {
      const b = document.createElement('button');
      b.setAttribute('aria-label', 'Go to story ' + (i + 1));
      b.innerHTML = '<span></span>';
      b.addEventListener('click', () => go(i));
      dotsWrap.appendChild(b);
    });
    const dots = $$('button', dotsWrap);
    const go = i => {
      idx = (i + slides.length) % slides.length;
      trackEl.style.transform = `translateX(-${idx * 100}%)`;
      dots.forEach((d, j) => {
        d.classList.remove('on', 'done');
        void d.offsetWidth;
        if (j < idx) d.classList.add('done');
        if (j === idx) d.classList.add('on');
      });
      clearTimeout(timer);
      if (!reduce) timer = setTimeout(() => go(idx + 1), 7000);
    };
    $$('.cbtn[data-dir]', car).forEach(b => b.addEventListener('click', () => go(idx + +b.dataset.dir)));
    // swipe
    let sx = null;
    trackEl.addEventListener('pointerdown', e => sx = e.clientX);
    addEventListener('pointerup', e => {
      if (sx === null) return;
      const dx = e.clientX - sx; sx = null;
      if (Math.abs(dx) > 50) go(idx + (dx < 0 ? 1 : -1));
    });
    go(0);
  }

  /* ---------- pricing toggle ---------- */
  const tog = $('#billToggle');
  if (tog) {
    const pill = $('.toggle__pill', tog), btns = $$('button', tog);
    const place = b => { pill.style.width = b.offsetWidth + 'px'; pill.style.transform = `translateX(${b.offsetLeft - 5}px)`; };
    btns.forEach(b => b.addEventListener('click', () => {
      btns.forEach(x => x.classList.toggle('on', x === b));
      place(b);
      const k = b.dataset.period;
      $$('.plan__price [data-m]').forEach(el => {
        const from = +el.textContent.replace(/,/g, ''), to = +el.dataset[k];
        const t0 = performance.now();
        const tick = t => {
          const p = clamp((t - t0) / 500), e = 1 - Math.pow(1 - p, 3);
          el.textContent = Math.round(lerp(from, to, e));
          if (p < 1) requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      });
    }));
    const init = () => place($('button.on', tog));
    addEventListener('load', init); addEventListener('resize', init); init();
    document.fonts && document.fonts.ready.then(init);
  }

  /* ---------- FAQ accordion ---------- */
  $$('.acc__item').forEach(item => {
    $('.acc__q', item).addEventListener('click', () => {
      const open = item.classList.contains('open');
      $$('.acc__item').forEach(i => i.classList.remove('open'));
      if (!open) item.classList.add('open');
    });
  });
  $('.acc__item')?.classList.add('open');

  /* ---------- demo modal ---------- */
  const modal = $('#demo');
  const openModal = e => {
    e.preventDefault();
    modal.classList.remove('sent');
    modal.classList.add('on');
    modal.setAttribute('aria-hidden', 'false');
    setTimeout(() => $('input', modal).focus(), 300);
  };
  const closeModal = () => { modal.classList.remove('on'); modal.setAttribute('aria-hidden', 'true'); };
  $$('[data-open-demo]').forEach(a => a.addEventListener('click', openModal));
  $$('[data-close]', modal).forEach(b => b.addEventListener('click', closeModal));
  addEventListener('keydown', e => { if (e.key === 'Escape') closeModal(); });
  $('#demoForm').addEventListener('submit', e => {
    e.preventDefault();
    modal.classList.add('sent');
    e.target.reset();
  });
})();
