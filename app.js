/* ORBIT interactions — orbit hero, tilt, cursor, loader, scroll systems */
(() => {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];

  /* ── Loader counter ───────────────────────────────────── */
  const preloader = $('#preloader');
  const loaderCount = $('#loaderCount');
  const loaderBar = $('#loaderBar');

  if (preloader && loaderCount && loaderBar) {
    document.body.classList.add('is-loading');

    const finishLoad = () => {
      preloader.classList.add('done');
      document.body.classList.remove('is-loading');
    };

    if (reduced) {
      loaderCount.textContent = '100';
      loaderBar.style.width = '100%';
      setTimeout(finishLoad, 200);
    } else {
      let pct = 0;
      const step = () => {
        pct = Math.min(100, pct + Math.random() * 9 + 3);
        const shown = Math.round(pct);
        loaderCount.textContent = shown;
        loaderBar.style.width = shown + '%';
        if (pct < 100) setTimeout(step, 70 + Math.random() * 80);
        else setTimeout(finishLoad, 380);
      };
      setTimeout(step, 260);
    }
  }

  /* ── Cursor + label ───────────────────────────────────── */
  const cursor = $('#cursor');
  const cursorLabel = $('#cursorLabel');
  const ring = cursor && $('.cursor-ring', cursor);
  let mx = innerWidth / 2, my = innerHeight / 2, rx = mx, ry = my;

  if (cursor && cursorLabel && ring && matchMedia('(hover:hover)').matches && !reduced) {
    addEventListener('mousemove', e => {
      mx = e.clientX; my = e.clientY;
      cursor.classList.add('on');
      $('.cursor-dot', cursor).style.transform = `translate(${mx}px, ${my}px) translate(-50%,-50%)`;
    }, { passive: true });

    const loop = () => {
      rx += (mx - rx) * 0.16;
      ry += (my - ry) * 0.16;
      ring.style.transform = `translate(${rx}px, ${ry}px) translate(-50%,-50%)`;
      cursorLabel.style.left = `${mx}px`;
      cursorLabel.style.top = `${my}px`;
      requestAnimationFrame(loop);
    };
    loop();

    document.addEventListener('mouseover', e => {
      const labeled = e.target.closest('[data-cursor]');
      const interactive = e.target.closest('a, button, summary, input');
      if (labeled) {
        cursorLabel.textContent = labeled.dataset.cursor;
        cursor.classList.add('labeled');
        cursor.classList.remove('grow');
      } else if (interactive) {
        cursor.classList.add('grow');
        cursor.classList.remove('labeled');
      }
    });
    document.addEventListener('mouseout', e => {
      if (e.target.closest('[data-cursor], a, button, summary, input')) {
        cursor.classList.remove('labeled', 'grow');
      }
    });
  }

  /* ── Reveal on scroll ─────────────────────────────────── */
  const revealItems = $$('[data-reveal]');
  if ('IntersectionObserver' in window && !reduced) {
    const io = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('in');
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
    revealItems.forEach(el => io.observe(el));
  } else {
    revealItems.forEach(el => el.classList.add('in'));
  }

  /* ── Counters ─────────────────────────────────────────── */
  const counters = $$('.counter');
  const animateCount = el => {
    const target = parseFloat(el.dataset.count);
    const suffix = el.dataset.suffix || '';
    const decimals = (el.dataset.count.split('.')[1] || '').length;
    const duration = 1600;
    const start = performance.now();
    const tick = now => {
      const p = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      el.textContent = (target * eased).toFixed(decimals) + suffix;
      if (p < 1) requestAnimationFrame(tick);
      else el.textContent = target.toFixed(decimals) + suffix;
    };
    requestAnimationFrame(tick);
  };
  if ('IntersectionObserver' in window) {
    const cio = new IntersectionObserver(entries => {
      entries.forEach(en => {
        if (en.isIntersecting) { animateCount(en.target); cio.unobserve(en.target); }
      });
    }, { threshold: 0.6 });
    counters.forEach(c => cio.observe(c));
  } else { counters.forEach(animateCount); }

  /* ── 3D tilt cards ────────────────────────────────────── */
  if (!reduced) {
    $$('[data-tilt]').forEach(card => {
      let raf = null;
      card.addEventListener('mousemove', e => {
        const r = card.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width - 0.5;
        const py = (e.clientY - r.top) / r.height - 0.5;
        if (raf) cancelAnimationFrame(raf);
        raf = requestAnimationFrame(() => {
          card.style.transform =
            `perspective(1000px) rotateX(${(-py * 7).toFixed(2)}deg) rotateY(${(px * 9).toFixed(2)}deg) translateZ(0)`;
          card.style.transition = 'transform .08s linear';
        });
      });
      card.addEventListener('mouseleave', () => {
        if (raf) cancelAnimationFrame(raf);
        card.style.transition = 'transform .7s cubic-bezier(.2,.8,.2,1)';
        card.style.transform = 'perspective(1000px) rotateX(0) rotateY(0)';
      });
    });
  }

  /* ── Hero orbit parallax ──────────────────────────────── */
  const stage = $('#heroStage');
  const orbitStage = stage && $('.orbit-stage, .tri-stack', stage);
  if (orbitStage && !reduced && matchMedia('(hover:hover)').matches) {
    stage.addEventListener('mousemove', e => {
      const r = stage.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width - 0.5;
      const py = (e.clientY - r.top) / r.height - 0.5;
      orbitStage.style.setProperty('--ry', `${px * 18}deg`);
      orbitStage.style.setProperty('--rx', `${-py * 12}deg`);
      orbitStage.style.transform = `rotateX(${-py * 12}deg) rotateY(${px * 18}deg) translateZ(0)`;
    });
    stage.addEventListener('mouseleave', () => {
      orbitStage.style.transform = 'rotateX(0deg) rotateY(0deg)';
    });
  }

  /* ── Magnetic buttons ─────────────────────────────────── */
  if (matchMedia('(hover:hover)').matches && !reduced) {
    $$('[data-magnetic]').forEach(btn => {
      btn.addEventListener('mousemove', e => {
        const r = btn.getBoundingClientRect();
        const x = (e.clientX - r.left - r.width / 2) * 0.18;
        const y = (e.clientY - r.top - r.height / 2) * 0.24;
        btn.style.transform = `translate(${x}px, ${y}px)`;
      });
      btn.addEventListener('mouseleave', () => {
        btn.style.transform = 'translate(0,0)';
      });
    });
  }

  /* ── Nav state ────────────────────────────────────────── */
  const nav = $('#nav');
  if (nav) {
    const onScrollNav = () => nav.classList.toggle('scrolled', scrollY > 24);
    addEventListener('scroll', onScrollNav, { passive: true });
    onScrollNav();
  }

  /* ── Word swap headline (Webild · Animation / Word Swap Headline) ── */
  const wordSwapRoot = $('[data-word-swap]');
  if (wordSwapRoot) {
    const words = wordSwapRoot.dataset.wordSwap.split('|').map(w => w.trim()).filter(Boolean);
    const ghost = document.createElement('span');
    ghost.className = 'word-swap-ghost';
    ghost.setAttribute('aria-hidden', 'true');
    ghost.innerHTML = '&nbsp;';

    const window_ = document.createElement('span');
    window_.className = 'word-swap-window';

    const sr = document.createElement('span');
    sr.className = 'sr-only';

    const items = words.map((word, i) => {
      const span = document.createElement('span');
      span.className = 'ws-word' + (i === 0 ? ' is-active' : '');
      span.setAttribute('aria-hidden', 'true');
      span.textContent = word;
      window_.appendChild(span);
      return span;
    });

    wordSwapRoot.textContent = '';
    wordSwapRoot.append(ghost, window_, sr);
    sr.textContent = words[0];

    let current = 0;
    const setWidth = () => {
      if (items[current]) wordSwapRoot.style.width = items[current].offsetWidth + 'px';
    };
    setWidth();
    document.fonts?.ready.then(setWidth).catch(() => {});
    addEventListener('resize', setWidth);

    if (!reduced && words.length > 1) {
      setInterval(() => {
        const prev = current;
        current = (current + 1) % words.length;
        items[prev].classList.remove('is-active');
        items[prev].classList.add('is-leaving');
        items[current].classList.remove('is-leaving');
        items[current].classList.add('is-active');
        sr.textContent = words[current];
        setWidth();
      }, 2400);
    }
  }

  /* ── Morphing particle words (Webild · Animation / Morphing Particle Words) ── */
  const particleRoot = $('[data-particle-words]');
  if (particleRoot) {
    const canvas = $('canvas', particleRoot);
    const ctx = canvas.getContext('2d');
    const words = particleRoot.dataset.particleWords.split('|').map(w => w.trim()).filter(Boolean);
    const MORPH = 1.5, REPEL = 160, FORCE = 0.35, JITTER = 5.5, SPRING = 0.055, DAMP = 0.86;
    const pointer = { x: 0, y: 0, active: false };

    let W = 0, H = 0, dot = 3, ink = '#f5f3ef', sets = [], count = 0;
    let posX, posY, fromX, fromY, tgtX, tgtY, curve, delay, velX, velY, offX, offY;
    let index = 0, morphAt = -Infinity, raf = 0, idle = 0, started = false, onScreen = false, timer = 0;

    const ease = t => t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

    const sample = word => {
      const fontFamily = getComputedStyle(particleRoot).fontFamily;
      const off = document.createElement('canvas');
      off.width = Math.max(1, Math.floor(W / dot));
      off.height = Math.max(1, Math.floor(H / dot));
      const c = off.getContext('2d', { willReadFrequently: true });
      if (!c) return new Float32Array(0);
      const font = px => `700 ${px}px ${fontFamily}`;
      c.font = font(100);

      const tokens = word.split(/\s+/).filter(Boolean);
      let lines = [word], best = 0;
      for (let n = 1; n <= Math.min(3, tokens.length); n++) {
        const limit = word.length / n;
        const chunks = [];
        let line = '';
        for (const token of tokens) {
          if (line && chunks.length < n - 1 && line.length + token.length / 2 > limit) {
            chunks.push(line);
            line = token;
          } else {
            line = line ? `${line} ${token}` : token;
          }
        }
        chunks.push(line);
        const widest = Math.max(...chunks.map(l => c.measureText(l).width), 1);
        const px = Math.min(
          off.height * 0.78 / (1 + (chunks.length - 1) * 1.05),
          off.width * 0.92 * 100 / widest
        );
        if (px > best * 1.15) { best = px; lines = chunks; }
      }

      c.font = font(best);
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      lines.forEach((line, i) => {
        c.fillText(line, off.width / 2, off.height / 2 + (i - (lines.length - 1) / 2) * best * 1.05);
      });

      const data = c.getImageData(0, 0, off.width, off.height).data;
      const pts = [];
      for (let y = 0; y < off.height; y++) {
        for (let x = 0; x < off.width; x++) {
          if (data[(y * off.width + x) * 4 + 3] > 128) pts.push((x + 0.5) * dot, (y + 0.5) * dot);
        }
      }
      return Float32Array.from(pts);
    };

    const build = target => {
      const pts = sets[target];
      const n = pts.length / 2;
      if (!n) return;
      const order = new Uint32Array(count);
      for (let i = 0; i < count; i++) order[i] = i;
      for (let i = count - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        const tmp = order[i]; order[i] = order[j]; order[j] = tmp;
      }
      for (let i = 0; i < count; i++) {
        const p = Math.floor(order[i] * n / count);
        tgtX[i] = pts[p * 2] + (Math.random() - 0.5) * dot * 0.6;
        tgtY[i] = pts[p * 2 + 1] + (Math.random() - 0.5) * dot * 0.6;
      }
    };

    const draw = () => {
      ctx.clearRect(0, 0, W, H);
      if (!started) return;
      ctx.fillStyle = ink;
      ctx.beginPath();
      const size = dot * 0.7;
      for (let i = 0; i < count; i++) {
        ctx.rect(posX[i] + offX[i] - size / 2, posY[i] + offY[i] - size / 2, size, size);
      }
      ctx.fill();
    };

    const frame = now => {
      const elapsed = (now - morphAt) / 1000;
      const morphing = elapsed < MORPH + 0.4;
      let moving = false;
      const rect = particleRoot.getBoundingClientRect();
      const px = pointer.x - rect.left;
      const py = pointer.y - rect.top;

      for (let i = 0; i < count; i++) {
        if (morphing) {
          const t = ease(Math.min(Math.max((elapsed - delay[i]) / MORPH, 0), 1));
          const cx = (fromX[i] + tgtX[i]) / 2 - (tgtY[i] - fromY[i]) * curve[i];
          const cy = (fromY[i] + tgtY[i]) / 2 + (tgtX[i] - fromX[i]) * curve[i];
          const inv = 1 - t;
          posX[i] = inv * inv * fromX[i] + 2 * inv * t * cx + t * t * tgtX[i];
          posY[i] = inv * inv * fromY[i] + 2 * inv * t * cy + t * t * tgtY[i];
        }

        if (pointer.active) {
          const dx = posX[i] + offX[i] - px;
          const dy = posY[i] + offY[i] - py;
          const d2 = dx * dx + dy * dy;
          if (d2 < REPEL * REPEL && d2 > 0.01) {
            const dist = Math.sqrt(d2);
            const falloff = 1 - dist / REPEL;
            velX[i] += (dx / dist * FORCE + (Math.random() - 0.5) * JITTER) * falloff;
            velY[i] += (dy / dist * FORCE + (Math.random() - 0.5) * JITTER) * falloff;
          }
        }

        if (velX[i] !== 0 || velY[i] !== 0 || offX[i] !== 0 || offY[i] !== 0) {
          velX[i] = (velX[i] - offX[i] * SPRING) * DAMP;
          velY[i] = (velY[i] - offY[i] * SPRING) * DAMP;
          offX[i] += velX[i];
          offY[i] += velY[i];
          if (Math.abs(velX[i]) + Math.abs(velY[i]) < 0.02 &&
              Math.abs(offX[i]) + Math.abs(offY[i]) < 0.1) {
            velX[i] = velY[i] = offX[i] = offY[i] = 0;
          } else {
            moving = true;
          }
        }
      }

      draw();
      if (morphing || pointer.active || moving) idle = 20;
      else idle--;
      if (idle > 0) raf = requestAnimationFrame(frame);
      else raf = 0;
    };

    const wake = () => {
      idle = 20;
      if (!raf) raf = requestAnimationFrame(frame);
    };

    const morphTo = target => {
      for (let i = 0; i < count; i++) { fromX[i] = posX[i]; fromY[i] = posY[i]; }
      index = target;
      build(target);
      morphAt = performance.now();
      wake();
    };

    const schedule = () => {
      clearTimeout(timer);
      if (words.length < 2) return;
      timer = setTimeout(() => {
        if (onScreen && !document.hidden) morphTo((index + 1) % words.length);
        schedule();
      }, (2.8 + MORPH) * 1000);
    };

    const resize = () => {
      W = particleRoot.clientWidth;
      H = particleRoot.clientHeight;
      if (!W || !H) return;
      const dpr = Math.min(devicePixelRatio || 1, 2);
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ink = getComputedStyle(particleRoot).color;
      dot = Math.max(2.5, Math.sqrt(W * H / 60000));
      sets = words.map(sample);
      count = Math.max(1, ...sets.map(set => set.length / 2));

      posX = new Float32Array(count); posY = new Float32Array(count);
      fromX = new Float32Array(count); fromY = new Float32Array(count);
      tgtX = new Float32Array(count); tgtY = new Float32Array(count);
      velX = new Float32Array(count); velY = new Float32Array(count);
      offX = new Float32Array(count); offY = new Float32Array(count);
      curve = Float32Array.from({ length: count }, () => (Math.random() - 0.5) * 0.6);
      delay = Float32Array.from({ length: count }, () => Math.random() * 0.35);

      build(index);
      /* New arrays above start at zero, so any morph still in flight would
         animate from the top-left corner and briefly show a shrunken word.
         Snap straight to the freshly sampled targets instead. */
      morphAt = -Infinity;
      for (let i = 0; i < count; i++) {
        if (started) { posX[i] = tgtX[i]; posY[i] = tgtY[i]; }
        else { posX[i] = Math.random() * W; posY[i] = Math.random() * H; }
      }
      draw();
    };

    const moveTo = (x, y) => { pointer.x = x; pointer.y = y; pointer.active = true; wake(); };
    const onPointer = e => moveTo(e.clientX, e.clientY);
    const onTouch = e => { const t = e.touches[0]; if (t) moveTo(t.clientX, t.clientY); };
    const release = () => { pointer.active = false; wake(); };

    const io = new IntersectionObserver(([entry]) => {
      onScreen = entry.isIntersecting;
      if (!onScreen) return;
      if (!started && entry.intersectionRatio >= 0.3) {
        started = true;
        morphTo(0);
        schedule();
      } else {
        wake();
      }
    }, { threshold: [0, 0.3] });

    const ro = new ResizeObserver(() => { resize(); if (started) wake(); });

    let done = false;
    const init = () => {
      if (done) return;
      done = true;
      if (reduced) {
        started = true;
        resize();
        draw();
        return;
      }
      resize();
      io.observe(particleRoot);
      ro.observe(particleRoot);
      canvas.addEventListener('pointermove', onPointer);
      canvas.addEventListener('touchmove', onTouch, { passive: true });
      canvas.addEventListener('pointerleave', release);
      canvas.addEventListener('touchend', release);
    };
    document.fonts.ready.then(init).catch(init);
  }

  /* ── Marquee speed reacts to scroll ───────────────────── */
  const marquee = $('.marquee-track');
  if (marquee && !reduced) {
    let last = scrollY, boost = 0;
    const tick = () => {
      const v = Math.abs(scrollY - last);
      last = scrollY;
      boost += (Math.min(v, 40) - boost) * 0.08;
      marquee.style.animationDuration = `${Math.max(16, 40 - boost)}s`;
      requestAnimationFrame(tick);
    };
    tick();
  }

  /* ── Horizontal spaces scroll ─────────────────────────── */
  const hSection = $('.hscroll');
  const hTrack = $('#hTrack');
  const hProgress = $('.hscroll-progress i');
  if (hSection && hTrack) {
    let distance = 0;
    const isMobile = () => innerWidth <= 720;
    const measure = () => {
      if (isMobile()) {
        hSection.style.height = '';
        hTrack.style.transform = '';
        return;
      }
      distance = Math.max(0, hTrack.scrollWidth - innerWidth + innerWidth * 0.16);
      hSection.style.height = `${innerHeight + distance + 80}px`;
    };
    const move = () => {
      if (isMobile()) return;
      const rect = hSection.getBoundingClientRect();
      const total = hSection.offsetHeight - innerHeight;
      const progress = Math.min(1, Math.max(0, -rect.top / (total || 1)));
      hTrack.style.transform = `translate3d(${-distance * progress}px,0,0)`;
      if (hProgress) hProgress.style.width = `${progress * 100}%`;
    };
    measure();
    addEventListener('resize', () => { measure(); move(); });
    addEventListener('scroll', move, { passive: true });
    setTimeout(() => { measure(); move(); }, 600);
  }

  /* ── Post interactions ────────────────────────────────── */
  $$('[data-like]').forEach(btn => {
    btn.addEventListener('click', () => {
      const liked = btn.getAttribute('aria-pressed') === 'true';
      btn.setAttribute('aria-pressed', String(!liked));
      btn.classList.toggle('liked', !liked);
      const count = btn.querySelector('.count');
      count.textContent = Number(count.textContent) + (liked ? -1 : 1);
    });
  });
  $$('[data-repost]').forEach(btn => {
    btn.addEventListener('click', () => {
      const on = btn.classList.toggle('reposted');
      const count = btn.querySelector('.count');
      count.textContent = Number(count.textContent) + (on ? 1 : -1);
    });
  });

  /* ── FAQ: one open at a time ──────────────────────────── */
  const faqs = $$('.faq');
  faqs.forEach(d => d.addEventListener('toggle', () => {
    if (d.open) faqs.forEach(o => { if (o !== d) o.open = false; });
  }));

  /* ── Loader lab percent demo ──────────────────────────── */
  const demoPercent = $('#demoPercent');
  if (demoPercent && !reduced) {
    let p = 0;
    setInterval(() => {
      p = p >= 100 ? 0 : p + 4;
      demoPercent.textContent = p;
    }, 90);
  }

  /* ── Join form ────────────────────────────────────────── */
  const joinForm = $('.join-form');
  if (joinForm) {
    joinForm.addEventListener('submit', e => {
      e.preventDefault();
      const input = joinForm.querySelector('input');
      const btn = joinForm.querySelector('button');
      if (!input.value.trim()) { input.focus(); return; }
      if (!btn.dataset.original) btn.dataset.original = btn.innerHTML;
      btn.innerHTML = btn.dataset.sent || 'Message sent ✓';
      input.value = '';
      clearTimeout(btn._reset);
      btn._reset = setTimeout(() => { btn.innerHTML = btn.dataset.original; }, 2600);
    });
  }

  const yearEl = $('#year');
  if (yearEl) yearEl.textContent = new Date().getFullYear();
})();
