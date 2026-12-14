/* ==========================================================================
   js/main.js — Application Rendering, Filters, Modal, Form & Edit Mode
   ========================================================================== */

(function (app) {
  'use strict';

  const FILTER_MAP = {
    all: 'All Projects',
    web: 'Web Development',
    brochure: 'Brochure Design',
    video: 'Video Editing',
    photo: 'Photo Editing',
    poster: 'Poster Design'
  };

  let config = structuredClone(app.siteConfig);
  let projects = structuredClone(app.projects);
  let activeFilter = 'all';
  let activeModalId = null;
  let lastFocusedBeforeModal = null;
  let cursorController = null;
  let particlesController = null;
  let profileOrbitController = null;
  let navRubberController = null;
  let scrambledTitleController = null;
  let specularControllers = [];
  let textLoopController = null;
  let depthCarouselController = null;
  let metallicLogoControllers = [];
  let navScrollLockUntil = 0;
  let localAssetUrls = { portrait: null, resumePdf: null, projects: {} };

  const escapeHtml = (str) =>
    String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');

  /**
   * Show a glass toast notification (aria-live polite).
   * @param {string} message
   * @param {'info'|'danger'} [variant='info']
   */
  function showToast(message, variant = 'info') {
    const stack = document.getElementById('toast-stack');
    if (!stack) return;
    const el = document.createElement('div');
    el.className = `toast${variant === 'danger' ? ' toast--danger' : ''}`;
    el.setAttribute('role', 'status');
    el.textContent = message;
    stack.appendChild(el);
    window.setTimeout(() => {
      el.remove();
    }, 4200);
  }

  /**
   * Resolve thumbnail URL for a project (IndexedDB override > project.image > generated SVG).
   * @param {Object} project
   * @returns {string}
   */
  function getProjectImageSrc(project) {
    if (localAssetUrls.projects[project.id]) return localAssetUrls.projects[project.id];
    if (project.image && project.image.trim()) return project.image.trim();
    return app.generateProjectSvgUrl(project);
  }

  /**
   * Hydrate brand, hero, about, contact, and footer fields from `config`.
   */
  function renderSiteContent() {
    document.title = config.seo.title;
    const metaDesc = document.querySelector('meta[name="description"]');
    if (metaDesc) metaDesc.setAttribute('content', config.seo.description);

    // Apply theme accent overrides
    if (config.theme?.accent) document.documentElement.style.setProperty('--accent', config.theme.accent);
    if (config.theme?.accentDeep) document.documentElement.style.setProperty('--accent-deep', config.theme.accentDeep);

    // Grain feature flag
    document.documentElement.dataset.grain = String(config.features?.grain !== false);

    // Brand wordmark, greeting & names
    document.querySelectorAll('[data-bind="logoText"]').forEach((el) => {
      el.textContent = config.brand.logoText || 'LOGO';
    });
    document.querySelectorAll('[data-bind="brandName"]').forEach((el) => {
      el.textContent = config.brand.name;
    });

    const greeting = document.getElementById('hero-greeting');
    if (greeting) greeting.textContent = config.brand.greeting || 'Hi I am';

    const intro = document.getElementById('hero-intro');
    if (intro) intro.textContent = config.profile.intro;

    const aboutStory = document.getElementById('about-story-text');
    if (aboutStory) aboutStory.textContent = config.profile.aboutStory;

    const availBadge = document.getElementById('availability-text');
    if (availBadge) availBadge.textContent = config.profile.availability;

    const contactAvail = document.getElementById('contact-availability-text');
    if (contactAvail) contactAvail.textContent = config.profile.availability;

    // Portrait image (local IndexedDB preview or config path)
    const avatarImg = document.getElementById('hero-avatar-img');
    if (avatarImg) {
      avatarImg.src = localAssetUrls.portrait || config.profile.image;
      avatarImg.alt = config.profile.imageAlt || `Portrait of ${config.brand.name}`;
    }

    // Hero headline & <ScrambledText /> title sync
    app.effects.initHeadlineFX(
      config.brand.name,
      config.brand.rotatingTitles,
      config.brand.title
    );
    if (scrambledTitleController) {
      scrambledTitleController.setText(config.brand.title);
    }

    // 3-column inline hero stats bar
    const heroStats = document.getElementById('hero-stats');
    if (heroStats && Array.isArray(config.profile.stats)) {
      heroStats.innerHTML = config.profile.stats
        .map(
          (stat) => `
          <div class="hero-stat">
            <div class="hero-stat__value" data-count-to="${Number(stat.value) || 0}" data-count-suffix="${escapeHtml(stat.suffix || '')}">
              ${Number(stat.value) || 0}${escapeHtml(stat.suffix || '')}
            </div>
            <div class="hero-stat__label">${escapeHtml(stat.label)}</div>
          </div>`
        )
        .join('');
    }

    // Social & contact links
    const email = config.socials.email;
    document.querySelectorAll('[data-social="email"]').forEach((a) => {
      a.href = `mailto:${email}`;
      if (a.dataset.showText === 'true') a.textContent = email;
    });
    const waDigits = String(config.socials.whatsappNumber || '').replace(/\D/g, '');
    const waText = encodeURIComponent(config.socials.whatsappMessage || 'Hi');
    const waHref = `https://wa.me/${waDigits}?text=${waText}`;
    document.querySelectorAll('[data-social="whatsapp"]').forEach((a) => {
      a.href = waHref;
      if (a.dataset.showText === 'true') a.textContent = config.socials.whatsappDisplay;
    });
    document.querySelectorAll('[data-social="linkedin"]').forEach((a) => {
      a.href = config.socials.linkedin;
    });
    document.querySelectorAll('[data-social="github"]').forEach((a) => {
      a.href = config.socials.github;
    });
    document.querySelectorAll('[data-social="instagram"]').forEach((a) => {
      a.href = config.socials.instagram;
    });

    const yearEl = document.getElementById('footer-year');
    if (yearEl) yearEl.textContent = String(new Date().getFullYear());
  }

  /**
   * Render filtered project cards with View Transitions API or graceful fade fallback.
   * @param {string} filterKey
   * @param {boolean} [updateHash=true]
   */
  function applyProjectFilter(filterKey, updateHash = true) {
    const validKey = FILTER_MAP[filterKey] ? filterKey : 'all';
    activeFilter = validKey;

    document.querySelectorAll('.filter-btn').forEach((btn) => {
      btn.setAttribute('aria-pressed', btn.dataset.filter === validKey ? 'true' : 'false');
    });

    if (updateHash) {
      const targetHash = validKey === 'all' ? '#projects' : `#projects?filter=${validKey}`;
      if (window.location.hash !== targetHash) {
        history.replaceState(null, '', targetHash);
      }
    }

    const doRender = () => renderProjectsGrid();

    if (
      typeof document.startViewTransition === 'function' &&
      !window.matchMedia('(prefers-reduced-motion: reduce)').matches &&
      document.documentElement.dataset.reducedEffects !== 'true'
    ) {
      document.startViewTransition(doRender);
    } else {
      doRender();
    }
  }

  /**
   * Render project cards into #projects-grid using <DepthCarousel />.
   */
  function renderProjectsGrid() {
    const grid = document.getElementById('projects-grid');
    const countEl = document.getElementById('projects-count');
    if (!grid) return;

    const list =
      activeFilter === 'all'
        ? projects
        : projects.filter((p) => p.filterKey === activeFilter);

    if (countEl) {
      const label = FILTER_MAP[activeFilter] || 'Projects';
      countEl.textContent = `Showing ${list.length} of ${projects.length} (${label})`;
    }

    const renderDepthCard = (project) => {
      const imgSrc = getProjectImageSrc(project);
      return `
        <div class="depth-card__media">
          <img class="depth-carousel__img" src="${escapeHtml(imgSrc)}" alt="${escapeHtml(project.title)} preview" width="800" height="500" loading="lazy" draggable="false" />
        </div>
        <div class="depth-card__body">
          <div class="depth-card__badges">
            <span class="pill">${escapeHtml(project.category)}</span>
            ${project.isSample ? '<span class="pill pill--sample">Sample Concept</span>' : ''}
          </div>
          <h3 class="depth-card__title">${escapeHtml(project.title)}</h3>
          <p class="depth-card__desc">${escapeHtml(project.shortDescription)}</p>
          <div class="depth-card__actions">
            <button type="button" class="btn btn--ghost btn--sm" data-open-project="${escapeHtml(project.id)}">
              View Details
            </button>
          </div>
        </div>
      `;
    };

    if (depthCarouselController) {
      depthCarouselController.setItems(list);
      return;
    }

    if (typeof app.mountDepthCarousel === 'function') {
      const isNarrow = window.innerWidth < 768;
      const isCoarse = window.matchMedia('(hover: none), (pointer: coarse)').matches;
      depthCarouselController = app.mountDepthCarousel(grid, {
        items: list,
        cardWidth: 320,
        cardHeight: 410,
        radius: 18,
        tint: '#0A0B0F',
        depth: 220,
        spread: isNarrow ? 56 : 90,
        tilt: 22,
        tiltDirection: 'right',
        perspective: 1400,
        visibleCards: 4,
        falloff: 0.2,
        blur: isNarrow || isCoarse ? 0 : 5,
        duration: 700,
        autoplay: true,
        autoplayDelay: 3500,
        loop: true,
        showControls: true,
        showIndicators: true,
        reduced: document.documentElement.dataset.reducedEffects === 'true',
        renderCard: renderDepthCard,
        onActiveClick: (project, _idx, triggerEl) => {
          openProjectModal(project.id, triggerEl);
        }
      });
    }
  }

  /**
   * Open accessible native <dialog> project modal by project id.
   * @param {string} projectId
   * @param {HTMLElement|null} [triggerEl]
   */
  function openProjectModal(projectId, triggerEl = null) {
    const dialog = document.getElementById('project-modal');
    const project = projects.find((p) => p.id === projectId);
    if (!dialog || !project) return;

    activeModalId = project.id;
    lastFocusedBeforeModal = triggerEl || document.activeElement;

    const previewWrap = document.getElementById('modal-preview-wrap');
    const previewImg = document.getElementById('modal-image');
    const videoPlayBtn = document.getElementById('modal-video-play');
    const videoEl = document.getElementById('modal-video');
    const sampleNotice = document.getElementById('modal-sample-notice');

    if (previewWrap) previewWrap.classList.remove('is-zoomed');
    if (videoEl) {
      videoEl.pause();
      videoEl.removeAttribute('src');
      videoEl.hidden = true;
    }
    if (previewImg) {
      previewImg.hidden = false;
      previewImg.src = getProjectImageSrc(project);
      previewImg.alt = `${project.title} detailed preview`;
    }
    if (videoPlayBtn) {
      videoPlayBtn.hidden = project.filterKey !== 'video';
    }
    if (sampleNotice) {
      sampleNotice.hidden = !project.isSample;
    }

    document.getElementById('modal-category').textContent = project.category;
    document.getElementById('modal-title').textContent = project.title;
    document.getElementById('modal-description').textContent = project.longDescription;
    document.getElementById('modal-role').textContent = project.role || 'Freelance Designer & Developer';
    document.getElementById('modal-tools').textContent = (project.tools || []).join(', ');
    document.getElementById('modal-year').textContent = project.year || '2026';

    const outcomesList = document.getElementById('modal-outcomes');
    if (outcomesList) {
      outcomesList.innerHTML = (project.outcomes || [])
        .map((item) => `<li>${escapeHtml(item)}</li>`)
        .join('');
    }

    const tagsWrap = document.getElementById('modal-tags');
    if (tagsWrap) {
      tagsWrap.innerHTML = (project.tags || [])
        .map((t) => `<span class="pill">${escapeHtml(t)}</span>`)
        .join('');
    }

    history.replaceState(null, '', `#projects?project=${encodeURIComponent(project.id)}`);
    document.body.style.overflow = 'hidden';

    if (!dialog.open) {
      const show = () => dialog.showModal();
      if (typeof document.startViewTransition === 'function') {
        document.startViewTransition(show);
      } else {
        show();
      }
    }
  }

  /**
   * Close the project modal and restore scroll & trigger focus.
   */
  function closeProjectModal() {
    const dialog = document.getElementById('project-modal');
    const videoEl = document.getElementById('modal-video');
    if (videoEl) {
      videoEl.pause();
      videoEl.hidden = true;
    }
    if (dialog && dialog.open) {
      dialog.close();
    }
    document.body.style.overflow = '';
    activeModalId = null;

    const filterHash = activeFilter === 'all' ? '#projects' : `#projects?filter=${activeFilter}`;
    history.replaceState(null, '', filterHash);

    if (lastFocusedBeforeModal && typeof lastFocusedBeforeModal.focus === 'function') {
      lastFocusedBeforeModal.focus();
    }
  }

  /**
   * Step Prev / Next inside the open project modal.
   * @param {number} delta (-1 or +1)
   */
  function stepProjectModal(delta) {
    const pool =
      activeFilter === 'all'
        ? projects
        : projects.filter((p) => p.filterKey === activeFilter);
    const list = pool.length ? pool : projects;
    const idx = list.findIndex((p) => p.id === activeModalId);
    const nextIdx = (idx + delta + list.length) % list.length;
    openProjectModal(list[nextIdx].id, lastFocusedBeforeModal);
  }

  /**
   * Initialize project filters, modal events, zoom, video slot & mobile swipe-to-close.
   */
  function initProjectsSection() {
    document.querySelectorAll('.filter-btn').forEach((btn) => {
      btn.addEventListener('click', () => applyProjectFilter(btn.dataset.filter));
    });

    // Service card arrow links jump to #projects with filter pre-applied
    document.querySelectorAll('[data-service-filter]').forEach((link) => {
      link.addEventListener('click', (e) => {
        e.preventDefault();
        const key = link.dataset.serviceFilter;
        applyProjectFilter(key);
        const projectsSec = document.getElementById('projects');
        if (projectsSec) projectsSec.scrollIntoView({ behavior: 'smooth' });
      });
    });

    const dialog = document.getElementById('project-modal');
    if (dialog) {
      document.getElementById('modal-close')?.addEventListener('click', closeProjectModal);
      document.getElementById('modal-prev')?.addEventListener('click', () => stepProjectModal(-1));
      document.getElementById('modal-next')?.addEventListener('click', () => stepProjectModal(1));

      dialog.addEventListener('cancel', (e) => {
        e.preventDefault();
        closeProjectModal();
      });

      dialog.addEventListener('click', (e) => {
        if (e.target === dialog) closeProjectModal();
      });

      const previewWrap = document.getElementById('modal-preview-wrap');
      const previewImg = document.getElementById('modal-image');
      previewImg?.addEventListener('click', () => {
        previewWrap?.classList.toggle('is-zoomed');
      });

      const videoPlayBtn = document.getElementById('modal-video-play');
      const videoEl = document.getElementById('modal-video');
      videoPlayBtn?.addEventListener('click', () => {
        const proj = projects.find((p) => p.id === activeModalId);
        if (!proj) return;
        if (proj.videoSrc && proj.videoSrc.trim()) {
          previewImg.hidden = true;
          videoPlayBtn.hidden = true;
          videoEl.hidden = false;
          videoEl.src = proj.videoSrc;
          videoEl.play().catch(() => {});
        } else {
          showToast('Sample video slot: set `videoSrc` in js/projects.js to play your real MP4/WebM reel.');
        }
      });

      // Swipe down to close on touch devices
      let touchStartY = 0;
      dialog.addEventListener('touchstart', (e) => {
        touchStartY = e.touches[0]?.clientY || 0;
      }, { passive: true });
      dialog.addEventListener('touchend', (e) => {
        const endY = e.changedTouches[0]?.clientY || 0;
        const body = dialog.querySelector('.project-modal__body');
        if (endY - touchStartY > 95 && (!body || body.scrollTop <= 0)) {
          closeProjectModal();
        }
      }, { passive: true });
    }

    // Parse initial hash deep-link
    const hash = window.location.hash || '';
    if (hash.startsWith('#projects?')) {
      const params = new URLSearchParams(hash.split('?')[1]);
      const f = params.get('filter');
      const p = params.get('project');
      if (f && FILTER_MAP[f]) activeFilter = f;
      renderProjectsGrid();
      if (p) openProjectModal(p);
    } else {
      renderProjectsGrid();
    }
  }

  /**
   * Handle Resume download (IndexedDB local PDF > config.resume.path > missing toast).
   */
  async function handleResumeDownload() {
    const filename = config.resume.downloadName || 'Resume.pdf';

    if (localAssetUrls.resumePdf) {
      const a = document.createElement('a');
      a.href = localAssetUrls.resumePdf;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      showToast(`Downloading local preview resume (${filename}).`);
      return;
    }

    const path = config.resume.path;
    if (!path) {
      showToast('No resume path configured. Place resume.pdf in assets/resume/ or upload in Edit Mode.', 'danger');
      return;
    }

    if (window.location.protocol === 'file:') {
      showToast('Add your PDF at assets/resume/resume.pdf (or load one in Edit Mode via Ctrl+Shift+E).');
      return;
    }

    try {
      const res = await fetch(path, { method: 'HEAD' });
      if (!res.ok) throw new Error('Missing');
      const a = document.createElement('a');
      a.href = path;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      showToast(`Downloading ${filename}...`);
    } catch (_) {
      showToast('Resume PDF not found yet. Place your file at assets/resume/resume.pdf or upload via Edit Mode (?edit=1).');
    }
  }

  /**
   * Sticky mobile menu with accessible focus trap.
   */
  function initMobileMenu() {
    const openBtn = document.getElementById('menu-open');
    const closeBtn = document.getElementById('menu-close');
    const drawer = document.getElementById('mobile-menu');
    if (!openBtn || !closeBtn || !drawer) return;

    const getFocusable = () =>
      Array.from(drawer.querySelectorAll('a[href], button:not([disabled])'));

    const open = () => {
      drawer.hidden = false;
      openBtn.setAttribute('aria-expanded', 'true');
      document.body.style.overflow = 'hidden';
      requestAnimationFrame(() => {
        drawer.classList.add('is-open');
      });
      closeBtn.focus();
    };

    const close = () => {
      drawer.classList.remove('is-open');
      openBtn.setAttribute('aria-expanded', 'false');
      document.body.style.overflow = '';
      window.setTimeout(() => {
        if (!drawer.classList.contains('is-open')) drawer.hidden = true;
      }, 240);
      openBtn.focus();
    };

    openBtn.addEventListener('click', open);
    closeBtn.addEventListener('click', close);

    drawer.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', () => {
        drawer.classList.remove('is-open');
        openBtn.setAttribute('aria-expanded', 'false');
        document.body.style.overflow = '';
        window.setTimeout(() => {
          if (!drawer.classList.contains('is-open')) drawer.hidden = true;
        }, 240);
      });
    });

    drawer.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        close();
        return;
      }
      if (e.key !== 'Tab') return;
      const items = getFocusable();
      if (!items.length) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    });
  }

  /**
   * Testimonials carousel scroll-snap buttons & FAQ smooth details animation.
   */
  function initCarouselAndFaq() {
    const track = document.getElementById('testimonials-track');
    document.getElementById('carousel-prev')?.addEventListener('click', () => {
      track?.scrollBy({ left: -340, behavior: 'smooth' });
    });
    document.getElementById('carousel-next')?.addEventListener('click', () => {
      track?.scrollBy({ left: 340, behavior: 'smooth' });
    });

    // Smooth height animation for <details> FAQ items
    document.querySelectorAll('.faq-item').forEach((details) => {
      const summary = details.querySelector('summary');
      const body = details.querySelector('.faq-item__body');
      if (!summary || !body) return;

      summary.addEventListener('click', (e) => {
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
        e.preventDefault();
        if (details.open) {
          const anim = body.animate(
            [{ height: `${body.offsetHeight}px`, opacity: 1 }, { height: '0px', opacity: 0 }],
            { duration: 220, easing: 'ease-out' }
          );
          anim.onfinish = () => {
            details.open = false;
          };
        } else {
          details.open = true;
          const fullHeight = body.offsetHeight;
          body.animate(
            [{ height: '0px', opacity: 0 }, { height: `${fullHeight}px`, opacity: 1 }],
            { duration: 240, easing: 'ease-out' }
          );
        }
      });
    });
  }

  /**
   * Contact copy-to-clipboard + accessible form validation with mailto: fallback.
   */
  function initContact() {
    document.getElementById('copy-email-btn')?.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(config.socials.email);
        showToast(`Copied ${config.socials.email} to clipboard.`);
      } catch (_) {
        showToast(`Email: ${config.socials.email}`);
      }
    });

    const form = document.getElementById('contact-form');
    if (!form) return;

    const setErr = (id, msg) => {
      const field = document.getElementById(id);
      const err = document.getElementById(`${id}-error`);
      if (field) field.setAttribute('aria-invalid', msg ? 'true' : 'false');
      if (err) err.textContent = msg || '';
    };

    form.addEventListener('submit', (e) => {
      e.preventDefault();

      // Honeypot check against automated bots
      const hp = form.querySelector('[name="_gotcha"]');
      if (hp && hp.value.trim()) return;

      const name = document.getElementById('cf-name').value.trim();
      const email = document.getElementById('cf-email').value.trim();
      const type = document.getElementById('cf-type').value;
      const budget = document.getElementById('cf-budget').value;
      const msg = document.getElementById('cf-message').value.trim();

      let firstInvalid = null;

      if (name.length < 2) {
        setErr('cf-name', 'Please enter your name (at least 2 characters).');
        firstInvalid = firstInvalid || document.getElementById('cf-name');
      } else setErr('cf-name', '');

      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        setErr('cf-email', 'Please enter a valid email address.');
        firstInvalid = firstInvalid || document.getElementById('cf-email');
      } else setErr('cf-email', '');

      if (!type) {
        setErr('cf-type', 'Please select a project discipline.');
        firstInvalid = firstInvalid || document.getElementById('cf-type');
      } else setErr('cf-type', '');

      if (!budget) {
        setErr('cf-budget', 'Please select an estimated budget range.');
        firstInvalid = firstInvalid || document.getElementById('cf-budget');
      } else setErr('cf-budget', '');

      if (msg.length < 10) {
        setErr('cf-message', 'Please describe your project (at least 10 characters).');
        firstInvalid = firstInvalid || document.getElementById('cf-message');
      } else setErr('cf-message', '');

      if (firstInvalid) {
        firstInvalid.focus();
        showToast('Please fix the highlighted form fields.', 'danger');
        return;
      }

      /* --------------------------------------------------------------------
         Static Site Mail Fallback:
         To connect a live backend later (Formspree, Netlify Forms, Web3Forms),
         replace this mailto: composition with a fetch(endpoint, { method: 'POST' })
         call to your provider URL.
         -------------------------------------------------------------------- */
      const subject = encodeURIComponent(`[Portfolio Inquiry] ${type} — ${name}`);
      const body = encodeURIComponent(
        `Name: ${name}\nEmail: ${email}\nProject Type: ${type}\nBudget Range: ${budget}\n\nBrief:\n${msg}`
      );
      window.location.href = `mailto:${config.socials.email}?subject=${subject}&body=${body}`;
      showToast('Validation passed! Opening your mail client with a prefilled inquiry.');
    });
  }

  /**
   * Trigger file download for exported config.js or projects.js.
   * @param {string} filename
   * @param {string} content
   */
  function downloadTextFile(filename, content) {
    const blob = new Blob([content], { type: 'application/javascript;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  /**
   * Initialize local-preview Edit Mode (?edit=1 or Ctrl+Shift+E).
   */
  function initEditMode() {
    const panel = document.getElementById('edit-panel');
    if (!panel) return;

    const logoInput = document.getElementById('edit-logo');
    const nameInput = document.getElementById('edit-name');
    const titleInput = document.getElementById('edit-title');
    const introInput = document.getElementById('edit-intro');
    const portraitInput = document.getElementById('edit-portrait-file');
    const resumeInput = document.getElementById('edit-resume-file');
    const projSelect = document.getElementById('edit-proj-select');
    const projTitle = document.getElementById('edit-proj-title');
    const projCat = document.getElementById('edit-proj-category');
    const projDesc = document.getElementById('edit-proj-desc');
    const projImgInput = document.getElementById('edit-proj-file');

    const syncProjectFields = () => {
      const proj = projects.find((p) => p.id === projSelect.value) || projects[0];
      if (!proj) return;
      projTitle.value = proj.title;
      projCat.value = proj.filterKey;
      projDesc.value = proj.shortDescription;
    };

    const syncAllFields = () => {
      if (logoInput) logoInput.value = config.brand.logoText || 'LOGO';
      nameInput.value = config.brand.name;
      titleInput.value = config.brand.title;
      introInput.value = config.profile.intro;
      projSelect.innerHTML = projects
        .map((p) => `<option value="${escapeHtml(p.id)}">${escapeHtml(p.title)}</option>`)
        .join('');
      syncProjectFields();
    };

    const saveDraft = () => {
      app.storage.setState('config', config).catch(() => {});
      app.storage.setState('projects', projects).catch(() => {});
    };

    const openPanel = () => {
      syncAllFields();
      panel.hidden = false;
      nameInput.focus();
    };

    const closePanel = () => {
      panel.hidden = true;
      const url = new URL(window.location.href);
      if (url.searchParams.has('edit')) {
        url.searchParams.delete('edit');
        history.replaceState(null, '', url.toString());
      }
    };

    logoInput?.addEventListener('input', () => {
      config.brand.logoText = logoInput.value || 'LOGO';
      renderSiteContent();
      saveDraft();
    });

    nameInput.addEventListener('input', () => {
      config.brand.name = nameInput.value || 'AMILINENI YASWANTH';
      renderSiteContent();
      saveDraft();
    });

    titleInput.addEventListener('input', () => {
      config.brand.title = titleInput.value || 'Freelance Web Developer & Creative Designer';
      renderSiteContent();
      saveDraft();
    });

    introInput.addEventListener('input', () => {
      config.profile.intro = introInput.value;
      renderSiteContent();
      saveDraft();
    });

    portraitInput.addEventListener('change', async () => {
      const file = portraitInput.files?.[0];
      if (!file) return;
      try {
        const blob = await app.storage.processImageFile(file, 800);
        await app.storage.setAsset('portrait', blob);
        if (localAssetUrls.portrait) URL.revokeObjectURL(localAssetUrls.portrait);
        localAssetUrls.portrait = URL.createObjectURL(blob);
        renderSiteContent();
        showToast('Portrait updated locally in this browser (IndexedDB).');
      } catch (err) {
        showToast(err.message, 'danger');
      }
    });

    resumeInput.addEventListener('change', async () => {
      const file = resumeInput.files?.[0];
      if (!file) return;
      try {
        const blob = app.storage.validatePdfFile(file);
        await app.storage.setAsset('resumePdf', blob);
        if (localAssetUrls.resumePdf) URL.revokeObjectURL(localAssetUrls.resumePdf);
        localAssetUrls.resumePdf = URL.createObjectURL(blob);
        showToast('Resume PDF stored locally for preview downloads.');
      } catch (err) {
        showToast(err.message, 'danger');
      }
    });

    projSelect.addEventListener('change', syncProjectFields);

    const updateSelectedProject = () => {
      const proj = projects.find((p) => p.id === projSelect.value);
      if (!proj) return;
      proj.title = projTitle.value || proj.title;
      proj.filterKey = projCat.value;
      proj.category = FILTER_MAP[proj.filterKey] || proj.category;
      proj.shortDescription = projDesc.value;
      saveDraft();
      renderProjectsGrid();
      syncAllFields();
      projSelect.value = proj.id;
    };

    projTitle.addEventListener('input', updateSelectedProject);
    projCat.addEventListener('change', updateSelectedProject);
    projDesc.addEventListener('input', updateSelectedProject);

    projImgInput.addEventListener('change', async () => {
      const file = projImgInput.files?.[0];
      const proj = projects.find((p) => p.id === projSelect.value);
      if (!file || !proj) return;
      try {
        const blob = await app.storage.processImageFile(file, 1200);
        await app.storage.setAsset(`project:${proj.id}`, blob);
        if (localAssetUrls.projects[proj.id]) URL.revokeObjectURL(localAssetUrls.projects[proj.id]);
        localAssetUrls.projects[proj.id] = URL.createObjectURL(blob);
        renderProjectsGrid();
        showToast(`Updated thumbnail preview for "${proj.title}".`);
      } catch (err) {
        showToast(err.message, 'danger');
      }
    });

    document.getElementById('edit-export-config')?.addEventListener('click', () => {
      const out = `(function (app) {\n  'use strict';\n  app.siteConfig = ${JSON.stringify(config, null, 2)};\n})(window.Portfolio = window.Portfolio || {});\n`;
      downloadTextFile('config.js', out);
      showToast('Exported config.js — replace js/config.js before publishing.');
    });

    document.getElementById('edit-export-projects')?.addEventListener('click', () => {
      const out = `(function (app) {\n  'use strict';\n  app.projects = ${JSON.stringify(projects, null, 2)};\n  app.generateProjectSvgUrl = ${app.generateProjectSvgUrl.toString()};\n})(window.Portfolio = window.Portfolio || {});\n`;
      downloadTextFile('projects.js', out);
      showToast('Exported projects.js — replace js/projects.js before publishing.');
    });

    document.getElementById('edit-reset')?.addEventListener('click', async () => {
      await app.storage.clearAll().catch(() => {});
      config = structuredClone(app.siteConfig);
      projects = structuredClone(app.projects);
      localAssetUrls = { portrait: null, resumePdf: null, projects: {} };
      renderSiteContent();
      renderProjectsGrid();
      syncAllFields();
      showToast('Reset local preview edits back to defaults.');
    });

    document.getElementById('edit-exit')?.addEventListener('click', closePanel);
    document.getElementById('edit-close-x')?.addEventListener('click', closePanel);
    document.getElementById('footer-edit-btn')?.addEventListener('click', openPanel);

    document.addEventListener('keydown', (e) => {
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'e') {
        e.preventDefault();
        if (panel.hidden) openPanel();
        else closePanel();
      }
    });

    if (new URLSearchParams(window.location.search).get('edit') === '1') {
      openPanel();
    }

    return { openPanel };
  }

  /**
   * Load any locally saved IndexedDB state/blobs before first render.
   */
  async function hydrateLocalPreview() {
    try {
      const savedConfig = await app.storage.getState('config');
      if (savedConfig && typeof savedConfig === 'object') {
        config = { ...config, ...savedConfig };
      }
      const savedProjects = await app.storage.getState('projects');
      if (Array.isArray(savedProjects) && savedProjects.length) {
        projects = savedProjects;
      }
      const portraitBlob = await app.storage.getAsset('portrait');
      if (portraitBlob instanceof Blob) {
        localAssetUrls.portrait = URL.createObjectURL(portraitBlob);
      }
      const resumeBlob = await app.storage.getAsset('resumePdf');
      if (resumeBlob instanceof Blob) {
        localAssetUrls.resumePdf = URL.createObjectURL(resumeBlob);
      }
      for (const proj of projects) {
        const blob = await app.storage.getAsset(`project:${proj.id}`);
        if (blob instanceof Blob) {
          localAssetUrls.projects[proj.id] = URL.createObjectURL(blob);
        }
      }
    } catch (_) {
      /* IndexedDB unavailable or empty — keep defaults */
    }
  }

  /**
   * On-page "Reduce effects" and "Custom cursor" preference toggles.
   */
  function initPreferenceToggles() {
    const reduceControls = document.querySelectorAll('[data-toggle-reduce]');
    const applyReduced = (next) => {
      document.documentElement.dataset.reducedEffects = String(next);
      reduceControls.forEach((ctrl) => {
        if (ctrl.type === 'checkbox') {
          ctrl.checked = !next;
          ctrl.setAttribute(
            'aria-label',
            next ? 'Background animations off (turn on)' : 'Background animations on (turn off)'
          );
        } else {
          ctrl.setAttribute('aria-pressed', String(next));
        }
      });
      if (cursorController) cursorController.setEnabled(!next && config.features.cursor);
      if (particlesController) {
        particlesController.update({ paused: next });
      }
      if (profileOrbitController) {
        const baseOrbitOpacity = config.antigravity?.opacity ?? 0.92;
        profileOrbitController.update({ opacity: next ? 0 : baseOrbitOpacity });
      }
      specularControllers.forEach((ctrl) => ctrl.update({ autoAnimate: !next }));
      if (textLoopController) textLoopController.setPaused(next);
      if (depthCarouselController) depthCarouselController.setReduced(next);
      metallicLogoControllers.forEach((ctrl) => ctrl.setPaused(next));
      app.effects.initHeadlineFX(config.brand.name, config.brand.rotatingTitles, config.brand.title);
    };

    const setReduced = (next) => {
      applyReduced(next);
      showToast(next ? 'Background animations turned off.' : 'Background animations turned on.');
    };

    const toggleReduced = () => {
      const curr = document.documentElement.dataset.reducedEffects === 'true';
      setReduced(!curr);
    };

    reduceControls.forEach((ctrl) => {
      if (ctrl.type === 'checkbox') {
        ctrl.addEventListener('change', () => setReduced(!ctrl.checked));
      } else {
        ctrl.addEventListener('click', toggleReduced);
      }
    });

    return { toggleReduced };
  }

  /**
   * Boot sequence.
   */
  async function init() {
    app.effects.initPreloader(config.features?.preloader !== false);
    await hydrateLocalPreview();

    renderSiteContent();
    initProjectsSection();
    initMobileMenu();
    initCarouselAndFaq();
    initContact();

    document.getElementById('resume-download-btn')?.addEventListener('click', handleResumeDownload);

    cursorController = app.effects.initCustomCursor(config.features?.cursor !== false);

    // Mount React Bits <RubberSegment /> elastic pill on the floating taskbar
    const navTrack = document.getElementById('nav-rubber-segment');
    if (navTrack && typeof app.mountRubberSegment === 'function') {
      navRubberController = app.mountRubberSegment(navTrack, {
        trackColor: '#151515',
        thumbColor: '#D95300',
        textColor: '#D4D4D4',
        activeTextColor: '#FFFFFF',
        size: 'md',
        radius: 10,
        inset: 3,
        equalSlots: false,
        stretch: 100,
        squash: 3,
        speed: 1,
        glide: 75,
        draggable: true,
        defaultValue: '#home',
        onChange: (sectionHash) => {
          const target = document.querySelector(sectionHash);
          if (target) {
            navScrollLockUntil = performance.now() + 750;
            target.scrollIntoView({ behavior: 'smooth' });
          }
        }
      });

      app.onActiveSectionChange = (sectionHash) => {
        if (performance.now() < navScrollLockUntil) return;
        navRubberController?.setValue(sectionHash, { animate: true });
      };
    }

    const isNarrow = window.innerWidth < 768;
    const isCoarse = window.matchMedia('(hover: none), (pointer: coarse)').matches;
    const lowPower = isNarrow || isCoarse;

    // Mount React Bits <Particles /> continuous WebGL2 background field (adaptive density & DPR)
    const particlesHost = document.getElementById('bg-particles');
    if (particlesHost && typeof app.mountParticles === 'function' && config.features?.particles !== false) {
      const baseParticles = config.particles || {};
      particlesController = app.mountParticles(particlesHost, {
        ...baseParticles,
        particleCount: lowPower
          ? Math.max(96, Math.round((baseParticles.particleCount || 308) * 0.42))
          : baseParticles.particleCount,
        pixelRatio: lowPower ? Math.min(window.devicePixelRatio || 1, 1.25) : Math.min(window.devicePixelRatio || 1, 1.6),
        moveParticlesOnHover: isCoarse ? false : baseParticles.moveParticlesOnHover,
        paused: document.documentElement.dataset.reducedEffects === 'true'
      });
    }

    // Mount React Bits <Antigravity /> exclusively in the orbit around the profile circle
    const profileOrbitHost = document.getElementById('profile-antigravity');
    const profileCircleEl = document.getElementById('hero-profile-circle');
    const profileOrbitRingEl = profileCircleEl?.querySelector('.hero-circle__orbit') || null;
    if (profileOrbitHost && typeof app.mountAntigravity === 'function' && config.features?.profileOrbit !== false) {
      const baseOrbit = config.antigravity || {};
      profileOrbitController = app.mountAntigravity(profileOrbitHost, {
        ...baseOrbit,
        anchorEl: profileCircleEl,
        orbitEl: profileOrbitRingEl,
        count: lowPower ? Math.round((baseOrbit.count || 780) * 0.48) : baseOrbit.count,
        particleSize: isNarrow ? 1.45 : baseOrbit.particleSize,
        maxDevicePixelRatio: lowPower ? 1.25 : 1.6,
        opacity: document.documentElement.dataset.reducedEffects === 'true' ? 0 : (baseOrbit.opacity ?? 0.95)
      });
    }

    app.effects.initPointerCardEffects();
    app.effects.initScrollChoreography();
    app.effects.initBeforeAfterSlider();

    // Mount React Bits <SpecularButton /> WebGL2 rim light on all "Hire Me" buttons
    if (typeof app.mountSpecularButton === 'function') {
      specularControllers = Array.from(document.querySelectorAll('[data-specular-hire]')).map((el) =>
        app.mountSpecularButton(el, {
          size: el.dataset.specularSize || 'md',
          radius: 10,
          tint: '#D95300',
          tintOpacity: 0.85,
          textColor: '#FFFFFF',
          lineColor: '#FFFFFF',
          baseColor: '#FF9442',
          intensity: 1.1,
          idleIntensity: 0.42,
          shineSize: 12,
          shineFade: 36,
          thickness: 1.35,
          glow: 1.05,
          followMouse: true,
          proximity: 250,
          autoAnimate: document.documentElement.dataset.reducedEffects !== 'true',
          speed: 0.35
        })
      );
    }

    // Mount React Bits <MetallicPaint /> thunderbolt logo icon
    if (typeof app.mountMetallicPaint === 'function') {
      const logoOpts = config.metallicLogo || {};
      const reduced = document.documentElement.dataset.reducedEffects === 'true';
      metallicLogoControllers = Array.from(document.querySelectorAll('[data-metallic-logo]')).map((el) =>
        app.mountMetallicPaint(el, {
          ...logoOpts,
          paused: reduced
        })
      );
    }

    // Mount React Bits <ScrambledText /> on the Hero headline
    const heroTitleEl = document.getElementById('hero-rotating-title');
    if (heroTitleEl && typeof app.mountScrambledText === 'function') {
      scrambledTitleController = app.mountScrambledText(heroTitleEl, {
        text: config.brand.title || 'VIDEO CUM PHOTO/BROCHURE EDITOR',
        effect: 'scramble',
        radius: 100,
        strength: 1,
        trail: 0.6,
        duration: 1.2,
        speed: 0.5,
        scrambleChars: '.:',
        scrambleColor: '#FFFFFF',
        clickBurst: true,
        intro: true
      });
    }

    // Mount React Bits <TextLoop /> straight-line rolling ribbon (shape: 'line', no wave)
    const textLoopHost = document.getElementById('skills-text-loop');
    if (textLoopHost && typeof app.mountTextLoop === 'function') {
      textLoopController = app.mountTextLoop(textLoopHost, {
        text: 'Web Development ✦ Website UI/UX Design ✦ Brochure Design ✦ Video Editing ✦ Photo Editing ✦ Poster & Graphic Design',
        shape: 'line',
        speed: 85,
        direction: 'forward',
        separator: '✦',
        tilt: 0,
        fontSize: 22,
        fontWeight: 800,
        letterSpacing: 2,
        uppercase: true,
        ribbon: true,
        ribbonColor: '#D95300',
        ribbonWidth: 58,
        edgeFade: 0.14,
        cross: false,
        draggable: true,
        scrollBoost: 0.35,
        outline: false,
        pauseOnHover: false
      });
    }

    const prefs = initPreferenceToggles();
    const editApi = initEditMode();

    // Register PWA Service Worker & handle native mobile/desktop "Install App" prompt
    const installBtn = document.getElementById('footer-install-btn');
    let deferredInstallPrompt = null;
    const isStandalone =
      window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
    const isIosSafari =
      /iphone|ipad|ipod/i.test(window.navigator.userAgent || '') &&
      !/crios|fxios|edgios/i.test(window.navigator.userAgent || '');

    if (
      'serviceWorker' in navigator &&
      (window.location.protocol === 'https:' ||
        window.location.hostname === 'localhost' ||
        window.location.hostname === '127.0.0.1')
    ) {
      navigator.serviceWorker.register('./sw.js', { scope: './' }).catch(() => {});
    }

    if (installBtn && !isStandalone) {
      window.addEventListener('beforeinstallprompt', (e) => {
        e.preventDefault();
        deferredInstallPrompt = e;
        installBtn.hidden = false;
      });

      if (isIosSafari) {
        installBtn.hidden = false;
      }

      installBtn.addEventListener('click', async () => {
        if (deferredInstallPrompt) {
          deferredInstallPrompt.prompt();
          const { outcome } = await deferredInstallPrompt.userChoice;
          deferredInstallPrompt = null;
          if (outcome === 'accepted') {
            installBtn.hidden = true;
            showToast('App installed! Launch from your home screen.');
          }
          return;
        }
        if (isIosSafari) {
          showToast('Tap Share in Safari, then choose "Add to Home Screen".');
        }
      });

      window.addEventListener('appinstalled', () => {
        deferredInstallPrompt = null;
        installBtn.hidden = true;
      });
    }

    app.effects.initCommandPalette({
      jump: (hash) => {
        const el = document.querySelector(hash);
        if (el) el.scrollIntoView({ behavior: 'smooth' });
      },
      filter: (key) => {
        applyProjectFilter(key);
        document.getElementById('projects')?.scrollIntoView({ behavior: 'smooth' });
      },
      copyEmail: async () => {
        try {
          await navigator.clipboard.writeText(config.socials.email);
          showToast(`Copied ${config.socials.email}`);
        } catch (_) {
          showToast(`Email: ${config.socials.email}`);
        }
      },
      downloadResume: handleResumeDownload,
      toggleReducedEffects: prefs.toggleReduced,
      toggleCursor: () => {
        if (!cursorController) return;
        const next = !cursorController.isEnabled();
        cursorController.setEnabled(next);
        showToast(next ? 'Custom cursor enabled.' : 'Native cursor restored.');
      },
      openEditMode: () => editApi?.openPanel()
    });
  }

  document.addEventListener('DOMContentLoaded', init);
})(window.Portfolio = window.Portfolio || {});
