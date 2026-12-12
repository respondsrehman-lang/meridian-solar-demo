(() => {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');

  const navShell = document.getElementById('navShell');
  const navToggle = document.getElementById('navToggle');
  const mobileNav = document.getElementById('mobileNav');

  const setNav = () => navShell.classList.toggle('scrolled', window.scrollY > 24);
  setNav();
  window.addEventListener('scroll', setNav, { passive: true });

  const closeMenu = () => {
    navToggle.setAttribute('aria-expanded', 'false');
    navToggle.setAttribute('aria-label', 'Open menu');
    mobileNav.hidden = true;
  };
  navToggle.addEventListener('click', () => {
    const open = navToggle.getAttribute('aria-expanded') === 'true';
    navToggle.setAttribute('aria-expanded', String(!open));
    navToggle.setAttribute('aria-label', open ? 'Open menu' : 'Close menu');
    mobileNav.hidden = open;
  });
  mobileNav.querySelectorAll('a').forEach(a => a.addEventListener('click', closeMenu));
  document.addEventListener('keydown', e => { if (e.key === 'Escape') closeMenu(); });

  const revealTargets = document.querySelectorAll('[data-reveal], .step, .project');
  const textTargets = document.querySelectorAll('.text-reveal');
  if ('IntersectionObserver' in window) {
    const revealObserver = new IntersectionObserver((entries, obs) => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-visible');
        obs.unobserve(entry.target);
      });
    }, { threshold: .12, rootMargin: '0px 0px -60px 0px' });
    revealTargets.forEach(el => revealObserver.observe(el));

    const textObserver = new IntersectionObserver((entries, obs) => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-revealed');
        obs.unobserve(entry.target);
      });
    }, { threshold: .12, rootMargin: '0px 0px -40px 0px' });
    textTargets.forEach(el => textObserver.observe(el));

    const chartPanel = document.querySelector('.perf-panel');
    if (chartPanel) {
      const chartObserver = new IntersectionObserver((entries, obs) => {
        if (entries.some(e => e.isIntersecting)) {
          chartPanel.classList.add('in-view');
          obs.disconnect();
        }
      }, { threshold: .3 });
      chartObserver.observe(chartPanel);
    }

    const counters = document.querySelectorAll('[data-count]');
    const format = n => Math.round(n).toLocaleString('en-US');
    const counterObserver = new IntersectionObserver((entries, obs) => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        const el = entry.target;
        const target = Number(el.dataset.count);
        obs.unobserve(el);
        if (reduced.matches) { el.textContent = format(target); return; }
        const start = performance.now();
        const duration = 1500;
        const tick = now => {
          const t = Math.min((now - start) / duration, 1);
          const eased = 1 - Math.pow(1 - t, 5);
          el.textContent = format(target * eased);
          if (t < 1) requestAnimationFrame(tick);
          else el.textContent = format(target);
        };
        el.textContent = '0';
        requestAnimationFrame(tick);
      });
    }, { threshold: .5 });
    counters.forEach(el => counterObserver.observe(el));

    const navObserver = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        const id = entry.target.id;
        document.querySelectorAll('.nav-links a').forEach(link => {
          link.classList.toggle('active', link.getAttribute('href') === '#' + id);
        });
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    document.querySelectorAll('main section[id]').forEach(sec => navObserver.observe(sec));
  } else {
    revealTargets.forEach(el => el.classList.add('is-visible'));
    textTargets.forEach(el => el.classList.add('is-revealed'));
    document.querySelector('.perf-panel')?.classList.add('in-view');
  }

  if (finePointer.matches && !reduced.matches) {
    const tiltTargets = document.querySelectorAll('[data-tilt]');
    const states = [];
    tiltTargets.forEach(el => {
      const s = { el, rx: 0, ry: 0, tx: 0, ty: 0, active: false };
      states.push(s);
      const measure = e => {
        const r = el.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width;
        const py = (e.clientY - r.top) / r.height;
        s.ty = (px - .5) * 7;
        s.tx = (.5 - py) * 7;
        el.style.setProperty('--mx', (px * 100) + '%');
        el.style.setProperty('--my', (py * 100) + '%');
      };
      el.addEventListener('pointerenter', e => { s.active = true; measure(e); });
      el.addEventListener('pointermove', measure);
      el.addEventListener('pointerleave', () => { s.active = false; s.tx = 0; s.ty = 0; });
    });
    const frame = () => {
      states.forEach(s => {
        if (!s.active && Math.abs(s.rx) < .01 && Math.abs(s.ry) < .01) return;
        s.rx += (s.tx - s.rx) * .14;
        s.ry += (s.ty - s.ry) * .14;
        s.el.style.setProperty('--rx', s.rx.toFixed(2) + 'deg');
        s.el.style.setProperty('--ry', s.ry.toFixed(2) + 'deg');
      });
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);

    document.querySelectorAll('[data-magnetic]').forEach(btn => {
      btn.addEventListener('pointermove', e => {
        const r = btn.getBoundingClientRect();
        const dx = e.clientX - (r.left + r.width / 2);
        const dy = e.clientY - (r.top + r.height / 2);
        btn.style.translate = (dx * .14).toFixed(1) + 'px ' + (dy * .2).toFixed(1) + 'px';
      });
      btn.addEventListener('pointerleave', () => { btn.style.translate = ''; });
    });

    const heroImg = document.querySelector('.hero-frame img');
    if (heroImg) {
      let queued = false;
      window.addEventListener('scroll', () => {
        if (queued) return;
        queued = true;
        requestAnimationFrame(() => {
          heroImg.style.setProperty('--py', Math.min(window.scrollY * .11, 58).toFixed(1) + 'px');
          queued = false;
        });
      }, { passive: true });
    }
  }

  document.querySelectorAll('.faq-item button').forEach(btn => {
    btn.addEventListener('click', () => {
      const item = btn.closest('.faq-item');
      const open = btn.getAttribute('aria-expanded') === 'true';
      btn.setAttribute('aria-expanded', String(!open));
      item.classList.toggle('open', !open);
    });
  });

  const form = document.getElementById('surveyForm');
  const note = document.getElementById('formNote');
  if (form && note) {
    form.addEventListener('submit', e => {
      e.preventDefault();
      const email = form.elements.email;
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.value.trim())) {
        note.textContent = 'Enter a valid email address to continue.';
        note.classList.remove('success');
        email.focus();
        return;
      }
      note.textContent = 'Noted. This is a demo — no request was sent.';
      note.classList.add('success');
      email.value = '';
    });
  }
})();
