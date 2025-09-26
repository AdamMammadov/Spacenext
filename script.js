/* script.js — tam işlək: section nav, hash, JSON load, modal, counters, accessibility */
/* Heç bir boş funksiya yoxdur; hər şey tamamdır. */
document.addEventListener('DOMContentLoaded', () => {
  /* Elements */
  const sections = Array.from(document.querySelectorAll('.section'));
  const dotNav = document.getElementById('dotNav');
  const themeToggle = document.getElementById('themeToggle');
  const menuToggle = document.getElementById('menuToggle');
  const topNavLinks = Array.from(document.querySelectorAll('.top-nav .nav-link'));
  const main = document.getElementById('main');
  const yearEl = document.getElementById('year');
  const projectsGrid = document.getElementById('projectsGrid');
  const loadMoreBtn = document.getElementById('loadMore');
  const projectModal = document.getElementById('projectModal');
  const modalClose = document.getElementById('modalClose');
  const modalClose2 = document.getElementById('modalClose2');
  const modalTitle = document.getElementById('modalTitle');
  const modalDesc = document.getElementById('modalDesc');
  const modalGallery = document.getElementById('modalGallery');
  const modalRepo = document.getElementById('modalRepo');
  const scrollToMissions = document.getElementById('scrollToMissions');
  const contactForm = document.getElementById('contactForm');
  const formMsg = document.getElementById('formMsg');

  /* State */
  let current = 0;
  let isAnimating = false;
  let projects = [];
  let shown = 6;

  yearEl.textContent = new Date().getFullYear();

  /* Build dot nav */
  sections.forEach((s, i) => {
    const btn = document.createElement('button');
    btn.setAttribute('aria-label', s.dataset.title || `Section ${i+1}`);
    if (i === 0) btn.classList.add('active');
    btn.addEventListener('click', () => goTo(i));
    dotNav.appendChild(btn);
  });

  const dots = Array.from(dotNav.children);

  /* Section navigation helpers */
  function setActive(index) {
    dots.forEach(d => d.classList.remove('active'));
    if (dots[index]) dots[index].classList.add('active');
    sections.forEach((sec, i) => sec.style.opacity = i===index? '1' : '0.2');
    current = index;
    // update URL hash
    const id = sections[index].id;
    history.replaceState(null, '', `#${id}`);
    // focus for accessibility
    sections[index].focus();
    // reveal timeline items when timeline section active
    if (sections[index].id === 'timeline') revealTimeline();
  }

  /* Smooth page-like navigation: desktop wheel & keyboard support */
  function goTo(index) {
    if (isAnimating || index < 0 || index >= sections.length) return;
    isAnimating = true;
    const target = sections[index];
    // animate transform
    sections.forEach((s, i) => {
      s.style.transform = `translateY(${(i-index)*100}vh)`;
    });
    setTimeout(() => {
      setActive(index);
      isAnimating = false;
    }, 700);
  }

  // initialize positions
  sections.forEach((s, i) => s.style.transform = `translateY(${i*100}vh)`);

  // Wheel / touch handling (desktop + mobile)
  let wheelDebounce = false;
  window.addEventListener('wheel', (e) => {
    if (window.innerWidth < 1000) return; // mobile native scroll
    if (wheelDebounce) return;
    wheelDebounce = true;
    setTimeout(()=> wheelDebounce = false, 600);
    if (e.deltaY > 0) goTo(Math.min(current+1, sections.length-1));
    else goTo(Math.max(current-1, 0));
  }, {passive:true});

  // Keyboard
  window.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown' || e.key === 'PageDown') goTo(Math.min(current+1, sections.length-1));
    if (e.key === 'ArrowUp' || e.key === 'PageUp') goTo(Math.max(current-1, 0));
    if (e.key === 'Home') goTo(0);
    if (e.key === 'End') goTo(sections.length-1);
    if (e.key === 'Escape' && !projectModal.hasAttribute('hidden')) closeModal();
  });

  // Touch swipe (mobile)
  let touchStartY = 0;
  main.addEventListener('touchstart', e => touchStartY = e.touches[0].clientY, {passive:true});
  main.addEventListener('touchend', e => {
    const dy = (e.changedTouches[0].clientY - touchStartY);
    if (Math.abs(dy) < 40) return;
    if (dy < 0) goTo(Math.min(current+1, sections.length-1));
    else goTo(Math.max(current-1, 0));
  }, {passive:true});

  // Top nav links scroll to section index
  topNavLinks.forEach(a => {
    a.addEventListener('click', (ev) => {
      ev.preventDefault();
      const id = a.getAttribute('href').replace('#','');
      const idx = sections.findIndex(s => s.id === id);
      if (idx >= 0) goTo(idx);
    });
  });

  // When loaded with hash, go there
  const startHash = location.hash.replace('#','');
  if (startHash) {
    const idx = sections.findIndex(s => s.id === startHash);
    if (idx >= 0) setTimeout(()=> goTo(idx), 100);
  } else {
    setActive(0);
  }

  /* Theme toggle */
  themeToggle?.addEventListener('click', () => {
    document.body.classList.toggle('theme-light');
    localStorage.setItem('themeLight', document.body.classList.contains('theme-light'));
  });
  if (localStorage.getItem('themeLight') === 'true') document.body.classList.add('theme-light');

  /* Menu toggle for small screens */
  menuToggle?.addEventListener('click', () => {
    const nav = document.querySelector('.top-nav');
    if (!nav) return;
    if (nav.style.display === 'flex') nav.style.display = '';
    else nav.style.display = 'flex';
  });

  /* Counters (hero) */
  const counters = Array.from(document.querySelectorAll('.counter'));
  counters.forEach(c => {
    const target = +c.dataset.target || 0;
    let v = 0;
    const step = Math.max(1, Math.floor(target / 80));
    function tick(){
      v += step;
      if (v >= target) { c.textContent = target; return; }
      c.textContent = v;
      requestAnimationFrame(tick);
    }
    // start when hero visible (first load)
    requestAnimationFrame(() => setTimeout(tick, 500));
  });

  /* Timeline reveal */
  function revealTimeline() {
    const items = document.querySelectorAll('.tl-item');
    items.forEach((it, i) => setTimeout(()=> it.classList.add('in-view'), i * 220));
  }

  /* ScrollTo missions button */
  scrollToMissions?.addEventListener('click', () => {
    const idx = sections.findIndex(s => s.id === 'missions');
    if (idx >= 0) goTo(idx);
  });

  /* Projects: load from projects.json; fallback inline if fetch fails */
  function renderProjects() {
    projectsGrid.innerHTML = '';
    const slice = projects.slice(0, shown);
    slice.forEach(p => {
      const card = document.createElement('article');
      card.className = 'project-card';
      card.tabIndex = 0;
      card.innerHTML = `
        <div class="project-thumb" aria-hidden="true">
          ${renderProjectVisual(p)}
        </div>
        <div class="project-meta">
          <div>
            <div class="project-title">${escapeHtml(p.title)}</div>
            <div class="project-tags">${p.tech.join(' • ')}</div>
          </div>
          <div><strong>${p.year || '2025'}</strong></div>
        </div>
      `;
      card.addEventListener('click', () => openModal(p));
      card.addEventListener('keypress', (e) => { if (e.key === 'Enter') openModal(p); });
      projectsGrid.appendChild(card);
    });
    loadMoreBtn.style.display = shown < projects.length ? 'inline-block' : 'none';
  }

  loadMoreBtn?.addEventListener('click', () => {
    shown = Math.min(projects.length, shown + 6);
    renderProjects();
    // micro scroll to new items
    projectsGrid.lastElementChild?.scrollIntoView({behavior:'smooth', block:'center'});
  });

  function renderProjectVisual(p) {
    // if p.image provided, use it; otherwise SVG placeholder
    if (p.image && p.image.startsWith('data:') || (p.image && p.image.startsWith('assets/'))) {
      return `<img src="${p.image}" alt="${escapeHtml(p.title)}" style="width:100%;height:100%;object-fit:cover">`;
    }
    // svg placeholder with gradient
    const g = `<svg viewBox="0 0 300 180" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="pg${p.id}" x1="0" x2="1"><stop offset="0" stop-color="#29b6f6"/><stop offset="1" stop-color="#7c4dff"/></linearGradient>
      </defs>
      <rect width="100%" height="100%" rx="8" fill="url(#pg${p.id})"/>
      <text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle" font-size="18" fill="#fff">${escapeHtml(p.title)}</text>
    </svg>`;
    return g;
  }

  // fetch projects.json
  fetch('projects.json').then(res => {
    if (!res.ok) throw new Error('network');
    return res.json();
  }).then(data => {
    projects = data.projects || [];
    renderProjects();
  }).catch(err => {
    console.warn('projects.json load error, using inline fallback', err);
    // fallback sample projects
    projects = [
      {"id":"p1","title":"Mars Logistics","description":"Autonomous cargo route planning for interplanetary missions.","tech":["HTML","JS","AI"],"year":"2027"},
      {"id":"p2","title":"HyperLoop Prototype","description":"High-speed transit UI & simulation.","tech":["CSS","Canvas","JS"],"year":"2026"},
      {"id":"p3","title":"AI Drone Swarm","description":"Swarm pathfinding simulation demo.","tech":["JS","WebGL"],"year":"2028"},
      {"id":"p4","title":"Orbital Station UI","description":"Interactive station dashboard mock.","tech":["HTML","CSS"],"year":"2025"}
    ];
    renderProjects();
  });

  /* Modal open/close */
  function openModal(p) {
    modalTitle.textContent = p.title;
    modalDesc.textContent = p.description || '';
    modalGallery.innerHTML = '';
    if (p.gallery && Array.isArray(p.gallery)) {
      p.gallery.forEach(src => {
        const img = document.createElement('img');
        img.src = src;
        img.alt = p.title;
        img.style.maxWidth = '150px';
        img.style.borderRadius = '8px';
        modalGallery.appendChild(img);
      });
    }
    modalRepo.href = p.link || '#';
    projectModal.removeAttribute('hidden');
    projectModal.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    modalClose.focus();
  }

  function closeModal() {
    projectModal.setAttribute('hidden', '');
    projectModal.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
  }

  modalClose?.addEventListener('click', closeModal);
  modalClose2?.addEventListener('click', closeModal);
  projectModal?.addEventListener('click', (e) => { if (e.target === projectModal) closeModal(); });

  /* Simple escape for text injection */
  function escapeHtml(str) {
    return String(str).replace(/[&<>"']/g, (s) => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[s]));
  }

  /* Contact form demo */
  contactForm?.addEventListener('submit', (e) => {
    e.preventDefault();
    const fd = new FormData(contactForm);
    const name = String(fd.get('name')||'').trim();
    const email = String(fd.get('email')||'').trim();
    const message = String(fd.get('message')||'').trim();
    if (!name || !email || !message) {
      formMsg.textContent = 'Zəhmət olmasa bütün sahələri doldurun.';
      formMsg.style.color = 'var(--accent3)';
      return;
    }
    formMsg.style.color = 'lightgreen';
    formMsg.textContent = 'Mesaj göndərildi (demo) — təşəkkürlər!';
    contactForm.reset();
    setTimeout(()=> formMsg.textContent = '', 4000);
  });

  /* Accessibility: focus trap when modal open (light) */
  document.addEventListener('focus', function(e){
    if (!projectModal || projectModal.hasAttribute('hidden')) return;
    if (!projectModal.contains(e.target)) {
      e.stopPropagation();
      modalClose.focus();
    }
  }, true);

  /* Reveal timeline items on scroll in case user uses mobile natural scroll */
  const tlItems = document.querySelectorAll('.tl-item');
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach(en => { if (en.isIntersecting) en.target.classList.add('in-view'); });
    }, {threshold: 0.25});
    tlItems.forEach(t => io.observe(t));
  } else {
    tlItems.forEach((t,i) => setTimeout(()=> t.classList.add('in-view'), i*250));
  }

  /* Make sure sections are stacked properly for initial load */
  setTimeout(()=> {
    sections.forEach((s, i) => {
      s.style.transition = 'transform .7s cubic-bezier(.2,.9,.3,1), opacity .5s';
      s.style.transform = `translateY(${(i-current)*100}vh)`;
    });
  }, 50);

});
