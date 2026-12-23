(() => {
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  // Pause / Play ambient 3D motion (WCAG 2.2.2)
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
    stage.addEventListener('pointerleave', () => {
      rig.style.transform = '';
    });
  }

  document.querySelectorAll('[data-screen]').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (!screenImg) return;
      const src = btn.getAttribute('data-screen');
      const alt = btn.getAttribute('data-alt') || 'SurgiLedger screen';
      if (src) {
        screenImg.setAttribute('src', src);
        screenImg.setAttribute('alt', alt);
      }
      document.querySelectorAll('[data-screen]').forEach((b) => b.classList.remove('is-active'));
      btn.classList.add('is-active');
    });
  });

  // Copy SHA-256 checksum
  const copyBtn = document.getElementById('copy-sha');
  const shaEl = document.getElementById('apk-sha');
  if (copyBtn && shaEl) {
    copyBtn.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(shaEl.textContent.trim());
        copyBtn.textContent = 'Copied';
        setTimeout(() => { copyBtn.textContent = 'Copy'; }, 1800);
      } catch {
        copyBtn.textContent = 'Select & copy';
      }
    });
  }

  // Fallback for shrinking sticky header where scroll-driven animations aren't supported
  const header = document.querySelector('.site-header');
  if (header && !CSS.supports('(animation-timeline: scroll()) and (animation-range: 0% 100%)')) {
    const syncHeader = () => header.classList.toggle('is-compact', window.scrollY > 40);
    syncHeader();
    window.addEventListener('scroll', syncHeader, { passive: true });
  }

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
      if (contactForm.company && contactForm.company.value.trim() !== '') return; // honeypot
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
        const txt = document.createTextNode('Ready to send! Choose your preferred channel: ');
        const link = document.createElement('a');
        link.href = issueUrl;
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
        link.style.color = 'var(--accent)';
        link.style.fontWeight = '700';
        link.textContent = 'Open Support Ticket on GitHub →';
        status.append(txt, link);
      }
    });
  }
})();
