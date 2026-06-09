'use strict';

// Always open the page at the top (stop the browser from restoring scroll)
if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
window.scrollTo(0, 0);

// ===== CUSTOM CURSOR =====
function initCursor() {
  if (window.matchMedia('(pointer: coarse)').matches) return;

  const dot = document.createElement('div');
  dot.className = 'cursor-dot';
  const ring = document.createElement('div');
  ring.className = 'cursor-ring';
  const wrap = document.createElement('div');
  wrap.className = 'cursor';
  wrap.appendChild(dot);
  wrap.appendChild(ring);
  document.body.appendChild(wrap);

  let mx = -100, my = -100, rx = -100, ry = -100;

  document.addEventListener('mousemove', e => { mx = e.clientX; my = e.clientY; });

  function loop() {
    rx += (mx - rx) * 0.18;
    ry += (my - ry) * 0.18;
    dot.style.transform = `translate(${mx - 4}px, ${my - 4}px)`;
    ring.style.transform = `translate(${rx - 18}px, ${ry - 18}px)`;
    requestAnimationFrame(loop);
  }
  loop();

  const hoverEls = document.querySelectorAll('a, button, .project-card, .project-immersive, .podcast-card, .vertical-card');
  hoverEls.forEach(el => {
    el.addEventListener('mouseenter', () => document.body.classList.add('cursor-hover'));
    el.addEventListener('mouseleave', () => document.body.classList.remove('cursor-hover'));
  });

  const playEls = document.querySelectorAll('.project-card, .project-immersive, .project-play-btn, .podcast-card, .vertical-card');
  playEls.forEach(el => {
    el.addEventListener('mouseenter', () => document.body.classList.add('cursor-play'));
    el.addEventListener('mouseleave', () => document.body.classList.remove('cursor-play'));
  });
}

// ===== NAV SCROLL =====
function initNav() {
  const nav = document.getElementById('nav');
  const btn = document.getElementById('menuBtn');
  const links = document.getElementById('navLinks');

  window.addEventListener('scroll', () => {
    nav.classList.toggle('scrolled', window.scrollY > 60);
  }, { passive: true });

  btn.addEventListener('click', () => {
    const open = btn.classList.toggle('open');
    links.classList.toggle('open', open);
  });

  document.querySelectorAll('[data-close]').forEach(el => {
    el.addEventListener('click', () => {
      btn.classList.remove('open');
      links.classList.remove('open');
    });
  });
}

// ===== REVEAL ON SCROLL =====
function initReveal() {
  const els = document.querySelectorAll('.reveal');
  if (!els.length) return;

  const io = new IntersectionObserver(entries => {
    entries.forEach((entry, i) => {
      if (entry.isIntersecting) {
        const el = entry.target;
        const siblings = [...el.parentElement.querySelectorAll('.reveal:not(.visible)')];
        const delay = siblings.indexOf(el) * 80;
        setTimeout(() => el.classList.add('visible'), delay);
        io.unobserve(el);
      }
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });

  els.forEach(el => io.observe(el));
}

// ===== MODAL PLAYER =====
function initModal() {
  const modal = document.getElementById('modal');
  const player = document.getElementById('modalPlayer');
  const closeBtn = document.getElementById('modalClose');
  const backdrop = document.getElementById('modalBackdrop');

  function open(type, id, src, portrait) {
    player.innerHTML = '';
    modal.classList.toggle('portrait', !!portrait);

    if (type === 'vimeo') {
      const iframe = document.createElement('iframe');
      iframe.src = `https://player.vimeo.com/video/${id}?autoplay=1&color=c8a96e&title=0&byline=0&portrait=0`;
      iframe.allow = 'autoplay; fullscreen; picture-in-picture';
      iframe.allowFullscreen = true;
      player.appendChild(iframe);
    } else if (type === 'youtube') {
      const iframe = document.createElement('iframe');
      iframe.src = `https://www.youtube.com/embed/${id}?autoplay=1&rel=0&modestbranding=1`;
      iframe.allow = 'autoplay; fullscreen; picture-in-picture';
      iframe.allowFullscreen = true;
      player.appendChild(iframe);
    } else if (type === 'local') {
      const video = document.createElement('video');
      video.src = src;
      video.controls = true;
      video.autoplay = true;
      video.style.cssText = 'width:100%;height:100%;object-fit:contain;';
      player.appendChild(video);
    }

    modal.classList.add('active');
    document.body.style.overflow = 'hidden';
    pauseAllBgVideos();
  }

  function close() {
    modal.classList.remove('active');
    document.body.style.overflow = '';
    setTimeout(() => { player.innerHTML = ''; }, 400);
    resumeAllBgVideos();
  }

  closeBtn.addEventListener('click', close);
  backdrop.addEventListener('click', close);
  document.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });

  // Immersive blocks
  document.querySelectorAll('.project-immersive').forEach(el => {
    el.addEventListener('click', e => {
      if (e.target.closest('.project-play-btn')) return;
      const btn = el.querySelector('.project-play-btn');
      if (btn) {
        open(btn.dataset.type, btn.dataset.id, btn.dataset.src);
      }
    });
  });

  // Play buttons
  document.querySelectorAll('.project-play-btn').forEach(btn => {
    btn.addEventListener('click', e => {
      e.stopPropagation();
      open(btn.dataset.type, btn.dataset.id, btn.dataset.src);
    });
  });

  // Project cards
  document.querySelectorAll('.project-card').forEach(card => {
    card.addEventListener('click', () => {
      open(card.dataset.type, card.dataset.id, card.dataset.src);
    });
  });

  // Podcast cards
  document.querySelectorAll('.podcast-card').forEach(card => {
    card.addEventListener('click', () => {
      open(card.dataset.type, card.dataset.id, card.dataset.src);
    });
  });

  // Vertical 9:16 cards (open in portrait modal)
  document.querySelectorAll('.vertical-card').forEach(el => {
    el.addEventListener('click', () => {
      open(el.dataset.type, el.dataset.id, el.dataset.src, el.dataset.portrait === '1');
    });
  });
}

// ===== BG VIDEO MANAGEMENT =====
function pauseAllBgVideos() {
  document.querySelectorAll('video:not([controls])').forEach(v => v.pause());
}
function resumeAllBgVideos() {
  document.querySelectorAll('video:not([controls])').forEach(v => {
    v.play().catch(() => {});
  });
}

// ===== HERO VIDEO START POINT =====
// best shots.mp4 starts where David Villa appears (~25.5s) the FIRST time,
// then the native `loop` plays the whole clip on repeat (0 -> end -> 0...).
function initHeroLoop() {
  const v = document.getElementById('heroVideo');
  if (!v) return;
  const START = 25.5;
  let seeked = false;
  const goStart = () => {
    if (seeked) return;
    try { v.currentTime = START; seeked = true; } catch (e) {}
  };
  v.addEventListener('loadedmetadata', goStart);
  if (v.readyState >= 1) goStart();
}

// ===== LAZY VIDEO LOADING =====
function initLazyVideos() {
  const videos = document.querySelectorAll('video.lazy-video');
  if (!videos.length) return;

  const io = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      const video = entry.target;
      const source = video.querySelector('source[data-src]');
      if (source && !source.src) {
        source.src = source.dataset.src;
        video.load();
        video.play().catch(() => {});
      }
      io.unobserve(video);
    });
  }, { rootMargin: '200px 0px', threshold: 0 });

  videos.forEach(v => io.observe(v));
}

// ===== SMOOTH PARALLAX ON IMMERSIVE (subtle) =====
function initParallax() {
  const blocks = document.querySelectorAll('.project-immersive');
  if (!blocks.length || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  window.addEventListener('scroll', () => {
    const sy = window.scrollY;
    blocks.forEach(block => {
      const rect = block.getBoundingClientRect();
      const center = rect.top + rect.height / 2 - window.innerHeight / 2;
      const video = block.querySelector('.project-bg-video');
      if (video) {
        video.style.transform = `translateY(${center * 0.04}px)`;
      }
    });
  }, { passive: true });
}

// ===== HERO ENTRANCE =====
function initHeroEntrance() {
  const eyebrow = document.querySelector('.hero-eyebrow');
  const title = document.querySelector('.hero-title');
  const cta = document.querySelector('.hero-cta');
  [eyebrow, title, cta].forEach((el, i) => {
    if (!el) return;
    el.style.transitionDelay = `${0.3 + i * 0.18}s`;
    setTimeout(() => el.classList.add('visible'), 100);
  });
}

// ===== INIT =====
document.addEventListener('DOMContentLoaded', () => {
  window.scrollTo(0, 0);
  initCursor();
  initNav();
  initReveal();
  initModal();
  initHeroLoop();
  initLazyVideos();
  initParallax();
  initHeroEntrance();
});

// Also force top after everything (videos/images) has loaded
window.addEventListener('load', () => window.scrollTo(0, 0));
