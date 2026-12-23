(() => {
  // Feature-detect native popover API; conditionally load polyfill only if missing
  if (!Object.hasOwn(HTMLElement.prototype, 'popover')) {
    import('https://unpkg.com/@oddbird/popover-polyfill@latest/dist/popover.min.js').catch(() => {});
  }

  // Theme toggle (persists cleanly in localStorage)
  const root = document.documentElement;
  const savedTheme = localStorage.getItem('sl-theme');
  if (savedTheme === 'light' || savedTheme === 'dark') {
    root.setAttribute('data-theme', savedTheme);
  }
  const themeBtn = document.getElementById('theme-toggle');
  const syncThemeLabel = () => {
    if (!themeBtn) return;
    const isLight =
      root.getAttribute('data-theme') === 'light' ||
      (!root.getAttribute('data-theme') && window.matchMedia('(prefers-color-scheme: light)').matches);
    themeBtn.textContent = isLight ? '☾' : '☀';
    themeBtn.setAttribute('aria-label', isLight ? 'Switch to dark mode' : 'Switch to light mode');
  };
  syncThemeLabel();
  if (themeBtn) {
    themeBtn.addEventListener('click', () => {
      const currentLight =
        root.getAttribute('data-theme') === 'light' ||
        (!root.getAttribute('data-theme') && window.matchMedia('(prefers-color-scheme: light)').matches);
      const next = currentLight ? 'dark' : 'light';
      root.setAttribute('data-theme', next);
      localStorage.setItem('sl-theme', next);
      syncThemeLabel();
    });
  }

  // Adaptive floating glass navbar (ResizeObserver measurement -> is-wide toggle)
  const header = document.querySelector('.site-header');
  const inner = header?.querySelector('.header-inner');
  const menu = document.getElementById('site-menu');
  if (header && inner && menu) {
    let lastWidth = 0;
    const measure = () => {
      const wasOpen = menu.matches(':popover-open');
      header.classList.add('is-measuring', 'is-wide');
      menu.removeAttribute('popover');
      const wide = inner.scrollWidth <= inner.clientWidth + 1;
      header.classList.toggle('is-wide', wide);
      if (!wide) {
        menu.setAttribute('popover', 'auto');
        if (wasOpen && menu.showPopover) {
          try { menu.showPopover(); } catch {}
        }
      }
      requestAnimationFrame(() => header.classList.remove('is-measuring'));
    };
    const ro = new ResizeObserver((entries) => {
      const w = entries[0]?.contentRect?.width ?? 0;
      if (header.classList.contains('is-wide') || w > lastWidth) measure();
      lastWidth = w;
    });
    ro.observe(inner);
    measure();
  }

  // Pause / Play ambient 3D motion (WCAG 2.2.2)
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const motionBtn = document.getElementById('motion-toggle');
  if (motionBtn) {
    if (reducedMotion.matches) {
      document.body.classList.add('motion-paused');
      motionBtn.textContent = 'Play 3D motion';
    }
    motionBtn.addEventListener('click', () => {
      const paused = document.body.classList.toggle('motion-paused');
      motionBtn.textContent = paused ? 'Play 3D motion' : 'Pause 3D motion';
    });
  }

  // Interactive 3D phone tilt + screenshot switcher
  const rig = document.getElementById('phone-rig');
  const stage = document.getElementById('phone-stage');
  const screenImg = document.getElementById('phone-screen');
  if (stage && rig && !reducedMotion.matches) {
    stage.addEventListener('pointermove', (e) => {
      if (document.body.classList.contains('motion-paused')) return;
      const r = stage.getBoundingClientRect();
      const x = ((e.clientX - r.left) / r.width - 0.5) * 2;
      const y = ((e.clientY - r.top) / r.height - 0.5) * 2;
      rig.style.transform = `rotateY(${(x * 14).toFixed(1)}deg) rotateX(${(-y * 10).toFixed(1)}deg)`;
    });
    stage.addEventListener('pointerleave', () => { rig.style.transform = ''; });
  }

  const chips = Array.from(document.querySelectorAll('[data-screen]'));
  const selectScreen = (idx) => {
    const btn = chips[idx];
    if (!btn || !screenImg) return;
    const src = btn.getAttribute('data-screen');
    const alt = btn.getAttribute('data-alt') || 'SurgiLedger screen';
    if (src) {
      screenImg.setAttribute('src', src);
      screenImg.setAttribute('alt', alt);
    }
    chips.forEach((b) => b.classList.remove('is-active'));
    btn.classList.add('is-active');
    btn.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
  };
  chips.forEach((btn, idx) => btn.addEventListener('click', () => selectScreen(idx)));

  // Touch swipe left/right on 3D phone mockup
  if (stage && chips.length > 1) {
    let startX = null;
    stage.addEventListener('pointerdown', (e) => { startX = e.clientX; });
    stage.addEventListener('pointerup', (e) => {
      if (startX === null) return;
      const dx = e.clientX - startX;
      startX = null;
      if (Math.abs(dx) < 38) return;
      const current = Math.max(0, chips.findIndex((c) => c.classList.contains('is-active')));
      const next = dx < 0 ? (current + 1) % chips.length : (current - 1 + chips.length) % chips.length;
      selectScreen(next);
    });
    stage.addEventListener('pointercancel', () => { startX = null; });
  }

  // Dynamic scroll-reveal cards (compositor-only, respects reduced motion)
  const revealTargets = document.querySelectorAll('.card, .showcase, .stat-tile, .arch-node, .cta-band, .video-frame');
  if (revealTargets.length && !reducedMotion.matches && 'IntersectionObserver' in window) {
    revealTargets.forEach((el) => el.classList.add('reveal'));
    const revObs = new IntersectionObserver((entries, obs) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.classList.add('is-revealed');
        obs.unobserve(entry.target);
      }
    }, { threshold: 0.08, rootMargin: '0px 0px -30px 0px' });
    revealTargets.forEach((el) => revObs.observe(el));
  }

  // Scroll-progress bar fallback for older browsers
  const bar = document.querySelector('.scroll-bar');
  if (bar && !CSS.supports('(animation-timeline: scroll()) and (animation-range: 0% 100%)')) {
    const syncBar = () => {
      const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      bar.style.transform = `scaleX(${Math.min(1, window.scrollY / max).toFixed(4)})`;
    };
    syncBar();
    window.addEventListener('scroll', syncBar, { passive: true });
  }

  // Copy SHA-256 checksum buttons
  document.querySelectorAll('[data-copy-target]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const target = document.getElementById(btn.getAttribute('data-copy-target'));
      if (!target) return;
      const prev = btn.textContent;
      try {
        await navigator.clipboard.writeText(target.textContent.trim());
        btn.textContent = 'Copied';
      } catch {
        btn.textContent = 'Select text';
      }
      setTimeout(() => { btn.textContent = prev; }, 1800);
    });
  });

  // Lazy-load video fallback for Firefox / Safari
  if (!Object.hasOwn(HTMLMediaElement.prototype, 'loading')) {
    const lazyMedia = document.querySelectorAll('video[loading="lazy"]');
    if (lazyMedia.length && 'IntersectionObserver' in window) {
      const obs = new IntersectionObserver((entries, observer) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const v = entry.target;
          if (v.dataset.poster) { v.poster = v.dataset.poster; delete v.dataset.poster; }
          v.preload = v.dataset.preload || 'metadata';
          v.load();
          observer.unobserve(v);
        }
      }, { rootMargin: '200px 0px' });
      for (const v of lazyMedia) {
        if (v.hasAttribute('poster')) { v.dataset.poster = v.getAttribute('poster'); v.removeAttribute('poster'); }
        if (v.hasAttribute('preload')) { v.dataset.preload = v.getAttribute('preload'); }
        v.preload = 'none';
        obs.observe(v);
      }
    }
  }

  // Accessible :user-invalid ARIA sync + polite live-region announcer
  const contactForm = document.getElementById('contact-form');
  if (contactForm) {
    const announcer = document.createElement('div');
    announcer.setAttribute('aria-live', 'polite');
    announcer.className = 'visually-hidden';
    document.body.append(announcer);
    let timer;

    const linkError = (el, shown) => {
      const id = el.dataset.error;
      if (!id) return;
      const ids = (el.getAttribute('aria-describedby') || '').split(/\s+/).filter((x) => x && x !== id);
      if (shown) ids.push(id);
      if (ids.length) el.setAttribute('aria-describedby', ids.join(' '));
      else el.removeAttribute('aria-describedby');
    };

    const syncAria = (el, announce = false) => {
      if (!el.matches?.('input, textarea, select') || el.name === 'company') return;
      const invalid = CSS.supports('selector(:user-invalid)')
        ? el.matches(':user-invalid')
        : el.classList.contains('user-invalid-fallback');
      el.setAttribute('aria-invalid', invalid ? 'true' : 'false');
      linkError(el, invalid);
      if (invalid && announce) {
        const err = document.getElementById(el.dataset.error);
        if (err) {
          clearTimeout(timer);
          announcer.textContent = '';
          timer = setTimeout(() => { announcer.textContent = err.textContent.trim(); }, 350);
        }
      }
    };

    contactForm.querySelectorAll('input, textarea, select').forEach((el) => syncAria(el));
    contactForm.addEventListener('blur', (e) => {
      if (!CSS.supports('selector(:user-invalid)') && e.target.checkValidity) {
        const ok = e.target.validity.valid;
        e.target.classList.toggle('user-invalid-fallback', !ok);
        e.target.classList.toggle('user-valid-fallback', ok);
      }
      syncAria(e.target, true);
    }, true);
    contactForm.addEventListener('input', (e) => {
      if (e.target.hasAttribute('aria-invalid')) {
        if (!CSS.supports('selector(:user-invalid)') && e.target.checkValidity) {
          const ok = e.target.validity.valid;
          e.target.classList.toggle('user-invalid-fallback', !ok);
          e.target.classList.toggle('user-valid-fallback', ok);
        }
        syncAria(e.target);
      }
    });
    contactForm.addEventListener('invalid', (e) => {
      if (!CSS.supports('selector(:user-invalid)')) e.target.classList.add('user-invalid-fallback');
      syncAria(e.target);
    }, true);

    contactForm.addEventListener('submit', (e) => {
      e.preventDefault();
      if (contactForm.company && contactForm.company.value.trim() !== '') return;
      if (!contactForm.checkValidity()) {
        const first = contactForm.querySelector(':invalid');
        if (first) first.focus();
        return;
      }
      const status = document.getElementById('contact-status');
      const name = contactForm.name.value.trim();
      const email = contactForm.email.value.trim();
      const topic = contactForm.topic.value;
      const msg = contactForm.message.value.trim();
      const issueUrl = `https://github.com/Janushsahni/surgiledger-web/issues/new?title=${encodeURIComponent(`[${topic}] Message from ${name}`)}&body=${encodeURIComponent(`From: ${name} <${email}>\nTopic: ${topic}\n\n${msg}`)}`;
      if (status) {
        status.innerHTML = '';
        status.append(document.createTextNode('Ready! Open your message directly on GitHub: '));
        const link = document.createElement('a');
        link.href = issueUrl;
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
        link.style.color = 'var(--accent)';
        link.style.fontWeight = '700';
        link.textContent = 'Submit Support Ticket →';
        status.append(link);
      }
    });
  }
})();
