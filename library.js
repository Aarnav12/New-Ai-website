/* WEBILD LIBRARY — renders every indexed Webild piece, filters it, and
   mounts live previews lazily. Previews are iframes of the published
   Webild demo pages. */
(() => {
  const BASE = 'https://webild-mcp-components.vercel.app';
  const ITEMS = window.WEBILD_ITEMS || [];

  const CATS = [
    { id: 'components', label: 'Components', glyph: '⬡' },
    { id: 'animation', label: 'Animation', glyph: '✦' },
    { id: 'sections', label: 'Sections', glyph: '▤' },
    { id: 'templates', label: 'Templates', glyph: '◫' },
    { id: 'loaders', label: 'Loaders', glyph: '◍' },
    { id: 'showcase', label: 'Showcase', glyph: '◎' },
    { id: 'references', label: 'References', glyph: '⌘' },
  ];
  const CAT_META = Object.fromEntries(CATS.map(c => [c.id, c]));

  const ACR = {
    ai: 'AI', faq: 'FAQ', cta: 'CTA', kpi: 'KPI', seo: 'SEO', ui: 'UI', ux: 'UX',
    b2b: 'B2B', saas: 'SaaS', '3d': '3D', '2d': '2D', api: 'API', os: 'OS',
    vr: 'VR', ar: 'AR', '404': '404', ugc: 'UGC', 'b2c': 'B2C',
  };
  const titleize = slug => slug.split('-')
    .map(w => ACR[w] || w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');

  const grid = document.getElementById('libGrid');
  const empty = document.getElementById('libEmpty');
  const filters = document.getElementById('libFilters');
  const subFilters = document.getElementById('libSubfilters');
  const search = document.getElementById('libSearch');
  const shownEl = document.getElementById('libShown');
  const statsEl = document.getElementById('libStats');
  if (!grid || !ITEMS.length) return;

  const state = { cat: 'all', sub: '', q: '' };
  const cards = [];
  const groups = new Map();

  /* ── Build the catalog ─────────────────────────────────── */
  CATS.forEach(meta => {
    const members = ITEMS.filter(it => it[0] === meta.id);
    if (!members.length) return;

    const head = document.createElement('div');
    head.className = 'lib-group-head';
    head.id = `group-${meta.id}`;
    head.innerHTML =
      `<span class="lib-group-glyph" aria-hidden="true">${meta.glyph}</span>` +
      `<h2>${meta.label}</h2>` +
      `<small>${members.length} pieces</small>`;
    grid.appendChild(head);
    groups.set(meta.id, { head, cards: [] });

    members.forEach(([cat, sub, slug]) => {
      const title = titleize(slug);
      const subLabel = sub ? titleize(sub) : meta.label;
      const path = cat === 'references' ? '/references' : `/${cat}/${sub ? sub + '/' : ''}${slug}`;

      const card = document.createElement('article');
      card.className = 'lib-card';
      card.dataset.cat = cat;
      card.dataset.sub = sub;
      card.dataset.slug = slug;
      card.innerHTML =
        `<div class="lib-frame" role="button" tabindex="0" aria-label="Open live preview of ${title}" data-src="${path}">` +
          `<span class="lib-placeholder"><span class="glyph">${meta.glyph}</span><small>scroll to load</small></span>` +
          `<iframe title="Live preview: ${title}" loading="lazy" scrolling="no" tabindex="-1" aria-hidden="true"></iframe>` +
        `</div>` +
        `<footer class="lib-card-foot">` +
          `<div><b>${title}</b><small>${subLabel}</small></div>` +
          `<button class="lib-open" type="button">View <span aria-hidden="true">↗</span></button>` +
        `</footer>`;

      grid.appendChild(card);
      const record = {
        el: card, cat, sub, path, title,
        frame: card.querySelector('.lib-frame'),
        iframe: card.querySelector('iframe'),
        hay: `${title} ${slug} ${cat} ${sub}`.toLowerCase(),
      };
      cards.push(record);
      groups.get(cat).cards.push(record);

      card.querySelector('.lib-open').addEventListener('click', e => {
        e.stopPropagation();
        openModal(record);
      });
      record.frame.addEventListener('click', () => openModal(record));
      record.frame.addEventListener('keydown', e => {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openModal(record); }
      });
      record.iframe.addEventListener('load', () => {
        if (!record.iframe.src || record.iframe.src === 'about:blank') return;
        record.frame.classList.add('is-loaded');
        record.frame.dataset.loading = '';
      });
    });
  });

  /* ── Filters ───────────────────────────────────────────── */
  const total = ITEMS.length;
  const counts = Object.fromEntries(CATS.map(c => [c.id, ITEMS.filter(it => it[0] === c.id).length]));

  const allChip = document.createElement('button');
  allChip.className = 'lib-chip is-on';
  allChip.dataset.cat = 'all';
  allChip.setAttribute('aria-pressed', 'true');
  allChip.innerHTML = `All <span>${total}</span>`;
  filters.appendChild(allChip);

  CATS.forEach(meta => {
    if (!counts[meta.id]) return;
    const chip = document.createElement('button');
    chip.className = 'lib-chip';
    chip.dataset.cat = meta.id;
    chip.setAttribute('aria-pressed', 'false');
    chip.innerHTML = `${meta.label} <span>${counts[meta.id]}</span>`;
    filters.appendChild(chip);
  });

  const chipEls = [...filters.querySelectorAll('.lib-chip')];
  const setPressed = () => chipEls.forEach(chip => {
    const on = chip.dataset.cat === state.cat;
    chip.classList.toggle('is-on', on);
    chip.setAttribute('aria-pressed', String(on));
  });

  const buildSubChips = () => {
    subFilters.textContent = '';
    if (state.cat === 'all') { subFilters.hidden = true; return; }
    const subs = [...new Set(ITEMS.filter(it => it[0] === state.cat && it[1]).map(it => it[1]))].sort();
    if (!subs.length) { subFilters.hidden = true; return; }
    subFilters.hidden = false;

    const make = (value, label, count) => {
      const chip = document.createElement('button');
      chip.className = 'lib-chip is-sub' + (state.sub === value ? ' is-on' : '');
      chip.dataset.sub = value;
      chip.setAttribute('aria-pressed', String(state.sub === value));
      chip.innerHTML = `${label} <span>${count}</span>`;
      chip.addEventListener('click', () => {
        state.sub = state.sub === value ? '' : value;
        buildSubChips();
        apply(true);
      });
      subFilters.appendChild(chip);
    };
    make('', 'All', ITEMS.filter(it => it[0] === state.cat).length);
    subs.forEach(sub => {
      make(sub, titleize(sub), ITEMS.filter(it => it[0] === state.cat && it[1] === sub).length);
    });
  };

  const apply = (scrollToGrid = false) => {
    const q = state.q.trim().toLowerCase();
    let shown = 0;

    cards.forEach(record => {
      const ok =
        (state.cat === 'all' || record.cat === state.cat) &&
        (!state.sub || record.sub === state.sub) &&
        (!q || record.hay.includes(q));
      record.el.hidden = !ok;
      if (ok) shown++;
    });

    groups.forEach(({ head, cards: members }) => {
      head.hidden = !members.some(record => !record.el.hidden);
    });

    empty.hidden = shown > 0;
    if (shownEl) shownEl.textContent = shown;
    if (statsEl) statsEl.dataset.filtered = String(shown !== total);

    setPressed();
    if (scrollToGrid) {
      const target = document.querySelector('.lib-grid-wrap').getBoundingClientRect().top + scrollY - 140;
      if (scrollY > target) scrollTo({ top: target, behavior: 'smooth' });
    }
  };

  filters.addEventListener('click', e => {
    const chip = e.target.closest('.lib-chip');
    if (!chip) return;
    state.cat = chip.dataset.cat;
    state.sub = '';
    buildSubChips();
    apply(true);
  });

  let debounce = 0;
  search.addEventListener('input', () => {
    clearTimeout(debounce);
    debounce = setTimeout(() => { state.q = search.value; apply(); }, 110);
  });

  document.addEventListener('keydown', e => {
    const typing = /INPUT|TEXTAREA/.test(document.activeElement?.tagName || '');
    if (e.key === '/' && !typing) { e.preventDefault(); search.focus(); }
    if (e.key === 'Escape' && document.activeElement === search) search.value = state.q = '', apply();
  });

  document.querySelectorAll('[data-jump]').forEach(el => {
    el.addEventListener('click', e => {
      const target = el.dataset.jump;
      if (!target || !document.getElementById('library')) return;
      if (target !== 'all' && !CAT_META[target]) return;
      e.preventDefault();
      state.cat = target === 'all' ? 'all' : target;
      state.sub = '';
      buildSubChips();
      apply(false);
      const gridTop = document.querySelector('.lib-grid-wrap').getBoundingClientRect().top + scrollY - 120;
      scrollTo({ top: gridTop, behavior: 'smooth' });
    });
  });

  /* ── Lazy live previews ────────────────────────────────── */
  const fit = frame => {
    const width = frame.clientWidth;
    if (width) frame.style.setProperty('--scale', (width / 1280).toFixed(4));
  };

  const loadPreview = frame => {
    const iframe = frame.querySelector('iframe');
    if (!iframe || frame.dataset.loading === '1' || frame.classList.contains('is-loaded')) return;
    frame.dataset.loading = '1';
    iframe.src = BASE + frame.dataset.src;
  };

  const unloadPreview = frame => {
    const iframe = frame.querySelector('iframe');
    if (!iframe || !iframe.src || iframe.src === 'about:blank') return;
    iframe.src = 'about:blank';
    frame.classList.remove('is-loaded');
    frame.dataset.loading = '';
  };

  const previewObserver = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      const frame = entry.target;
      if (entry.isIntersecting) {
        fit(frame);
        loadPreview(frame);
      } else {
        unloadPreview(frame);
      }
    });
  }, { rootMargin: '180px 0px' });

  cards.forEach(record => {
    fit(record.frame);
    previewObserver.observe(record.frame);
  });

  let resizeTimer = 0;
  addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      cards.forEach(record => { if (!record.el.hidden) fit(record.frame); });
    }, 120);
  });

  /* ── Full-size viewer ──────────────────────────────────── */
  const modal = document.getElementById('libModal');
  const modalFrame = document.getElementById('libModalFrame');
  const modalTitle = document.getElementById('libModalTitle');
  const modalPath = document.getElementById('libModalPath');
  const modalSource = document.getElementById('libModalSource');
  const modalClose = document.getElementById('libModalClose');
  let lastFocus = null;

  const openModal = record => {
    lastFocus = document.activeElement;
    modalTitle.textContent = record.title;
    modalPath.textContent = record.path;
    modalSource.href = BASE + record.path;
    modalFrame.src = BASE + record.path;
    modal.hidden = false;
    document.body.classList.add('lib-locked');
    modalClose.focus();
  };

  const closeModal = () => {
    if (modal.hidden) return;
    modal.hidden = true;
    modalFrame.src = 'about:blank';
    document.body.classList.remove('lib-locked');
    if (lastFocus && lastFocus.isConnected) lastFocus.focus();
  };

  modal.querySelectorAll('[data-close]').forEach(el => el.addEventListener('click', closeModal));
  addEventListener('keydown', e => { if (e.key === 'Escape') closeModal(); });

  buildSubChips();
  apply();
})();
