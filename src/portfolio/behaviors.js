/** Portfolio behaviours (ported from the original site/app.js). Hero-only code removed. */
export function initPortfolio() {
  if (document.body.dataset.pfInit) return;
  document.body.dataset.pfInit = '1';
  initYear();
  initISTClock();
  initNavSlider();
  initScrollReveal();
  initProcessStepper();
  initMetricCounters();
  initSpeechBubbleAndCopy();
  initInteractiveDesk();
  initProjectModal();
}

function initNavSlider() {
  const nav = document.getElementById('nav-links');
  const slider = document.getElementById('nav-slider');
  if (!nav || !slider) return;

  const links = Array.from(nav.querySelectorAll('a[data-nav]'));
  const moveTo = (el) => {
    if (!el) return;
    slider.style.width = `${el.offsetWidth}px`;
    slider.style.transform = `translateX(${el.offsetLeft}px)`;
    slider.style.opacity = '1';
  };

  links.forEach((link) => {
    link.addEventListener('pointerenter', () => moveTo(link));
    link.addEventListener('focus', () => moveTo(link));
    link.addEventListener('click', () => {
      links.forEach((l) => l.classList.remove('is-active'));
      link.classList.add('is-active');
    });
  });

  nav.addEventListener('pointerleave', () => {
    const active = nav.querySelector('a.is-active');
    if (active) {
      moveTo(active);
    } else {
      slider.style.opacity = '0';
    }
  });
}

function initProcessStepper() {
  const buttons = Array.from(document.querySelectorAll('.step-btn[data-step]'));
  const phaseLabel = document.getElementById('dash-phase-label');
  const badge = document.getElementById('dash-badge');
  const heading = document.getElementById('dash-heading');
  const copy = document.getElementById('dash-copy');
  const stat1 = document.getElementById('dash-stat-1');
  const stat2 = document.getElementById('dash-stat-2');
  const stickyLeft = document.getElementById('sticky-left-text');
  const stickyRight = document.getElementById('sticky-right-text');
  if (!buttons.length) return;

  const steps = [
    {
      label: 'phase / 01-listen',
      badge: 'LISTEN',
      heading: 'Start with real user friction',
      copy: 'Before opening Figma, Blender, or VS Code, I map out user pain points, session flows, and core product bottlenecks.',
      s1: '12',
      s2: '+34%',
      left: '“I just want it to feel fast & effortless.”',
      right: 'Validate the problem before writing a single line.',
    },
    {
      label: 'phase / 02-think',
      badge: 'THINK',
      heading: 'Architecture & product clarity',
      copy: 'Structure data models, user journeys, and 3D visual storytelling so every interaction serves a clear goal.',
      s1: '3',
      s2: '100%',
      left: '“Can we simplify this onboarding to 2 steps?”',
      right: 'Cut complexity early—keep only what earns its place.',
    },
    {
      label: 'phase / 03-design-code',
      badge: 'DESIGN & CODE',
      heading: 'Full-stack builds & 3D craft',
      copy: 'Combining 2+ yrs of full-stack engineering with Blender .glb assets and After Effects motion for 60fps web apps.',
      s1: '60fps',
      s2: '0 deps',
      left: '“That 3D interaction feels so tactile!”',
      right: 'Ship real code, not static handoff slides.',
    },
    {
      label: 'phase / 04-ship',
      badge: 'SHIP',
      heading: 'Fast, tested & production-ready',
      copy: 'Deploy responsive, accessible builds with crisp micro-interactions, clean APIs, and optimized 3D bundles.',
      s1: '<2s',
      s2: 'A+',
      left: '“Live in production and running smoothly.”',
      right: 'Small, frequent releases beat big-bang launches.',
    },
    {
      label: 'phase / 05-measure',
      badge: 'MEASURE',
      heading: 'Iterate on real usage & data',
      copy: 'Track activation, retention, and performance metrics after launch to refine what actually moves the needle.',
      s1: '24/7',
      s2: '+18%',
      left: '“Users are finishing setup 2x faster now.”',
      right: 'Data tells us what to polish next.',
    },
  ];

  buttons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const idx = Number(btn.dataset.step || 0);
      const data = steps[idx];
      if (!data) return;

      buttons.forEach((b) => {
        b.classList.remove('is-active');
        b.setAttribute('aria-selected', 'false');
      });
      btn.classList.add('is-active');
      btn.setAttribute('aria-selected', 'true');

      if (phaseLabel) phaseLabel.textContent = data.label;
      if (badge) badge.textContent = data.badge;
      if (heading) heading.textContent = data.heading;
      if (copy) copy.textContent = data.copy;
      if (stat1) stat1.textContent = data.s1;
      if (stat2) stat2.textContent = data.s2;
      if (stickyLeft) stickyLeft.textContent = data.left;
      if (stickyRight) stickyRight.textContent = data.right;
    });
  });
}

function initYear() {
  const yearEl = document.getElementById('year');
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());
}

function initISTClock() {
  const el = document.getElementById('ist-clock');
  if (!el) return;
  const fmt = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Kolkata',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
  const tick = () => {
    el.textContent = fmt.format(new Date());
  };
  tick();
  setInterval(tick, 30000);
}

/* ==========================================================================
   1. Faint Floating Background Monospace Words & Scroll Reveal
   ========================================================================== */
function initScrollReveal() {
  const items = document.querySelectorAll('.reveal');
  if (!('IntersectionObserver' in window)) {
    items.forEach((el) => el.classList.add('is-visible'));
    return;
  }

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.12 }
  );

  items.forEach((el) => observer.observe(el));
}

function initMetricCounters() {
  const counters = document.querySelectorAll('.metric-value[data-count]');
  const animateCounter = (el) => {
    const target = Number(el.dataset.count || 0);
    const suffix = el.dataset.suffix || '';
    const duration = 1100;
    const start = performance.now();

    const tick = (now) => {
      const progress = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      el.textContent = `${Math.round(target * eased)}${suffix}`;
      if (progress < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  };

  if (!('IntersectionObserver' in window)) {
    counters.forEach(animateCounter);
    return;
  }

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          animateCounter(entry.target);
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.35 }
  );

  counters.forEach((el) => observer.observe(el));
}

/* ==========================================================================
   2. HTML5 Canvas API — Interactive Code-Character Stipple Portrait
   ========================================================================== */
function initInteractiveDesk() {
  const surface = document.getElementById('desk-surface');
  const tidyBtn = document.getElementById('tidy-desk-btn');
  const scatterBtn = document.getElementById('scatter-desk-btn');
  if (!surface) return;

  const items = Array.from(surface.querySelectorAll('.desk-item')).map((el) => ({
    el,
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    rot: 0,
    homePctX: Number(el.dataset.homeX || 10),
    homePctY: Number(el.dataset.homeY || 20),
    dragging: false,
  }));

  const clampPosition = (item) => {
    const maxX = Math.max(0, surface.clientWidth - item.el.offsetWidth - 12);
    const maxY = Math.max(0, surface.clientHeight - item.el.offsetHeight - 12);
    if (item.x < 12) {
      item.x = 12;
      item.vx *= -0.5;
    } else if (item.x > maxX) {
      item.x = maxX;
      item.vx *= -0.5;
    }
    if (item.y < 12) {
      item.y = 12;
      item.vy *= -0.5;
    } else if (item.y > maxY) {
      item.y = maxY;
      item.vy *= -0.5;
    }
  };

  const applyTransform = (item) => {
    item.el.style.left = `${item.x}px`;
    item.el.style.top = `${item.y}px`;
    item.el.style.transform = `rotate(${item.rot}deg)`;
  };

  const scatterItems = () => {
    const w = surface.clientWidth;
    const h = surface.clientHeight;
    items.forEach((item) => {
      item.x = 20 + Math.random() * Math.max(40, w - 160);
      item.y = 20 + Math.random() * Math.max(40, h - 140);
      item.rot = (Math.random() - 0.5) * 24;
      item.vx = 0;
      item.vy = 0;
      item.el.style.transition = 'left 0.45s cubic-bezier(0.22, 1, 0.36, 1), top 0.45s cubic-bezier(0.22, 1, 0.36, 1), transform 0.45s cubic-bezier(0.22, 1, 0.36, 1)';
      clampPosition(item);
      applyTransform(item);
    });
  };

  const tidyItems = () => {
    const w = surface.clientWidth;
    const h = surface.clientHeight;
    items.forEach((item) => {
      item.x = (item.homePctX / 100) * w;
      item.y = (item.homePctY / 100) * h;
      item.rot = 0;
      item.vx = 0;
      item.vy = 0;
      item.el.style.transition = 'left 0.55s cubic-bezier(0.22, 1, 0.36, 1), top 0.55s cubic-bezier(0.22, 1, 0.36, 1), transform 0.55s cubic-bezier(0.22, 1, 0.36, 1)';
      clampPosition(item);
      applyTransform(item);
    });
  };

  // Start slightly messy just like a real desk
  scatterItems();

  items.forEach((item) => {
    let offsetX = 0;
    let offsetY = 0;
    let lastX = 0;
    let lastY = 0;

    item.el.addEventListener('pointerdown', (e) => {
      item.dragging = true;
      item.el.classList.add('is-dragging');
      item.el.style.transition = 'none';
      item.el.setPointerCapture(e.pointerId);
      const rect = surface.getBoundingClientRect();
      offsetX = e.clientX - rect.left - item.x;
      offsetY = e.clientY - rect.top - item.y;
      lastX = e.clientX;
      lastY = e.clientY;
    });

    item.el.addEventListener('pointermove', (e) => {
      if (!item.dragging) return;
      const rect = surface.getBoundingClientRect();
      item.x = e.clientX - rect.left - offsetX;
      item.y = e.clientY - rect.top - offsetY;
      item.vx = (e.clientX - lastX) * 0.7;
      item.vy = (e.clientY - lastY) * 0.7;
      item.rot = Math.max(-18, Math.min(18, item.vx * 0.8));
      lastX = e.clientX;
      lastY = e.clientY;
      clampPosition(item);
      applyTransform(item);
    });

    const release = () => {
      if (!item.dragging) return;
      item.dragging = false;
      item.el.classList.remove('is-dragging');
    };

    item.el.addEventListener('pointerup', release);
    item.el.addEventListener('pointercancel', release);
  });

  // Inertia loop for tossed items
  function physicsLoop() {
    items.forEach((item) => {
      if (item.dragging) return;
      if (Math.abs(item.vx) > 0.15 || Math.abs(item.vy) > 0.15) {
        item.x += item.vx;
        item.y += item.vy;
        item.vx *= 0.91;
        item.vy *= 0.91;
        clampPosition(item);
        applyTransform(item);
      }
    });
    requestAnimationFrame(physicsLoop);
  }
  physicsLoop();

  if (tidyBtn) tidyBtn.addEventListener('click', tidyItems);
  if (scatterBtn) scatterBtn.addEventListener('click', scatterItems);
  window.addEventListener('resize', () => items.forEach((item) => {
    clampPosition(item);
    applyTransform(item);
  }));
}

/* ==========================================================================
   5. Case Study Modal & Copy Email Toast
   ========================================================================== */
function initProjectModal() {
  const modal = document.getElementById('project-modal');
  const closeBtn = document.getElementById('modal-close-btn');
  const categoryEl = document.getElementById('modal-category');
  const titleEl = document.getElementById('modal-title');
  const bodyEl = document.getElementById('modal-body');
  const cards = document.querySelectorAll('.bento-card[data-project], .project-card[data-project]');
  if (!modal) return;

  const projects = [
    {
      category: 'CASE STUDY 01 · PRODUCT DESIGN',
      title: '[Project One Title]',
      body: `
        <p><strong>The Challenge:</strong> Users struggled during initial account setup, causing drop-off before their first key action.</p>
        <p><strong>The Solution:</strong> Designed a progressive, interactive onboarding flow and shipped live A/B experiments directly in front-end code.</p>
        <p><strong>Outcome:</strong> +34% activation rate and faster time-to-value across desktop and mobile.</p>
      `,
    },
    {
      category: 'CASE STUDY 02 · DESIGN SYSTEMS & CODE',
      title: '[Project Two Title]',
      body: `
        <p><strong>The Challenge:</strong> UI inconsistencies across multiple product squads slowed down feature delivery.</p>
        <p><strong>The Solution:</strong> Built a token-based design system with accessible components and tactile micro-interactions.</p>
        <p><strong>Outcome:</strong> 2x faster UI implementation and unified visual craft across all surfaces.</p>
      `,
    },
    {
      category: 'CASE STUDY 03 · CREATIVE TECH & 3D',
      title: '[Project Three Title]',
      body: `
        <p><strong>The Challenge:</strong> Static product pages failed to communicate physical depth and playfulness.</p>
        <p><strong>The Solution:</strong> Combined custom Blender 3D models (.glb), HTML5 Canvas rendering, and custom physics interactions.</p>
        <p><strong>Outcome:</strong> Higher engagement time and memorable brand storytelling at 60fps.</p>
      `,
    },
  ];

  const openModal = (idx) => {
    const data = projects[idx];
    if (!data) return;
    categoryEl.textContent = data.category;
    titleEl.textContent = data.title;
    bodyEl.innerHTML = data.body;
    modal.hidden = false;
    document.body.style.overflow = 'hidden';
  };

  const closeModal = () => {
    modal.hidden = true;
    document.body.style.overflow = '';
  };

  cards.forEach((card) => {
    const idx = Number(card.dataset.project);
    card.addEventListener('click', () => openModal(idx));
    card.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        openModal(idx);
      }
    });
  });

  if (closeBtn) closeBtn.addEventListener('click', closeModal);
  modal.addEventListener('click', (e) => {
    if (e.target === modal) closeModal();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !modal.hidden) closeModal();
  });
}

function initSpeechBubbleAndCopy() {
  const bubble = document.getElementById('hero-speech-bubble');
  const bubbleText = document.getElementById('bubble-text');
  const bubbleWave = document.getElementById('bubble-wave');
  const bubbleChip = document.getElementById('bubble-chip');
  const hat = document.getElementById('headwear-prop');
  const emailPill = document.querySelector('.email-pill');
  const copyButtons = [
    document.getElementById('copy-email-btn'),
    document.getElementById('header-copy-btn'),
  ].filter(Boolean);
  const toast = document.getElementById('toast');

  let copiedLock = false;
  let timer = null;

  const setBubble = (text, { wave = false, chip = '', copied = false } = {}) => {
    if (!bubble || !bubbleText) return;
    bubbleText.textContent = text;
    if (bubbleWave) bubbleWave.hidden = !wave;
    if (bubbleChip) {
      bubbleChip.textContent = chip;
      bubbleChip.hidden = !chip;
    }
    bubble.classList.toggle('is-copied', copied);
  };

  const resetBubble = () => {
    if (copiedLock) return;
    setBubble('Hi, I’m AK', { wave: true });
  };

  if (hat) {
    hat.addEventListener('pointerenter', () => {
      if (copiedLock) return;
      setBubble('The hat stays on.', { chip: 'non-negotiable' });
    });
    hat.addEventListener('pointerleave', resetBubble);
  }

  if (emailPill) {
    emailPill.addEventListener('pointerenter', () => {
      if (copiedLock) return;
      setBubble("Fine. Let's talk →", { chip: 'click to copy my email' });
    });
    emailPill.addEventListener('pointerleave', resetBubble);
  }

  copyButtons.forEach((btn) => {
    btn.addEventListener('click', async () => {
      const email = btn.dataset.email || 'onlyakof@gmail.com';
      try {
        await navigator.clipboard.writeText(email);
      } catch {
        /* fallback */
      }

      copiedLock = true;
      setBubble('Email copied ✓', { copied: true });

      if (toast) {
        toast.textContent = `Copied ${email} to clipboard!`;
        toast.hidden = false;
      }

      clearTimeout(timer);
      timer = setTimeout(() => {
        copiedLock = false;
        resetBubble();
        if (toast) toast.hidden = true;
      }, 2600);
    });
  });
}
