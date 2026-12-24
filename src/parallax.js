const SPARK_COLORS = ['#ffd94a', '#5ef2ff', '#ff5f85', '#52ffad', '#ffffff'];

export function initParallaxAndSnow({ heroEl, canvasEl, getReducedMotion }) {
  const layers = heroEl ? Array.from(heroEl.querySelectorAll('[data-parallax-depth]')) : [];
  let pointerX = 0;
  let pointerY = 0;
  let scrollY = window.scrollY || 0;
  let targetWind = 0.25;
  let wind = 0.25;
  let stormBoost = 1;
  let rafId = null;

  const ctx = canvasEl ? canvasEl.getContext('2d') : null;
  let width = 0;
  let height = 0;
  let flakes = [];
  let particles = [];

  function resize() {
    if (!canvasEl) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = window.innerWidth;
    height = window.innerHeight;
    canvasEl.width = Math.floor(width * dpr);
    canvasEl.height = Math.floor(height * dpr);
    canvasEl.style.width = `${width}px`;
    canvasEl.style.height = `${height}px`;
    if (ctx) ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const count = width < 640 ? 48 : 85;
    flakes = Array.from({ length: count }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      size: Math.random() < 0.35 ? 4 : Math.random() < 0.7 ? 3 : 2,
      speedY: 0.45 + Math.random() * 1.1,
      drift: (Math.random() - 0.5) * 0.4,
      alpha: 0.4 + Math.random() * 0.55,
      layer: 0.6 + Math.random() * 1.1,
    }));
  }

  function applyParallax() {
    const reduced = getReducedMotion();
    for (const el of layers) {
      if (reduced) {
        el.style.transform = '';
        continue;
      }
      const depth = Number(el.dataset.parallaxDepth || 0);
      const px = pointerX * depth * 32;
      const py = pointerY * depth * 18 + Math.min(scrollY, 900) * depth * 0.32;
      el.style.transform = `translate3d(${px.toFixed(1)}px, ${py.toFixed(1)}px, 0)`;
    }
  }

  function spawnBurst(clientX, clientY, count = 18, palette = SPARK_COLORS) {
    if (getReducedMotion()) return;
    for (let i = 0; i < count; i += 1) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
      const speed = 1.6 + Math.random() * 4.2;
      particles.push({
        x: clientX,
        y: clientY,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 1.5,
        size: Math.random() < 0.5 ? 5 : 3,
        color: palette[Math.floor(Math.random() * palette.length)],
        life: 1,
        decay: 0.018 + Math.random() * 0.02,
      });
    }
    if (particles.length > 180) {
      particles = particles.slice(-180);
    }
  }

  function tick() {
    const reduced = getReducedMotion();
    applyParallax();

    if (ctx && canvasEl) {
      ctx.clearRect(0, 0, width, height);
      wind += (targetWind - wind) * 0.04;

      if (!reduced) {
        for (const f of flakes) {
          f.y += f.speedY * stormBoost * f.layer;
          f.x += (wind * f.layer + f.drift) * stormBoost;
          if (f.y > height + 8) {
            f.y = -8;
            f.x = Math.random() * width;
          }
          if (f.x > width + 8) f.x = -8;
          if (f.x < -8) f.x = width + 8;

          ctx.fillStyle = `rgba(244, 250, 255, ${f.alpha.toFixed(2)})`;
          ctx.fillRect(Math.round(f.x), Math.round(f.y), f.size, f.size);
        }

        const nextParticles = [];
        for (const p of particles) {
          p.x += p.vx;
          p.y += p.vy;
          p.vy += 0.12;
          p.life -= p.decay;
          if (p.life > 0) {
            ctx.globalAlpha = Math.max(0, p.life);
            ctx.fillStyle = p.color;
            ctx.fillRect(Math.round(p.x), Math.round(p.y), p.size, p.size);
            nextParticles.push(p);
          }
        }
        ctx.globalAlpha = 1;
        particles = nextParticles;
      }
    }

    rafId = window.requestAnimationFrame(tick);
  }

  function handlePointerMove(event) {
    const nx = (event.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
    const ny = (event.clientY / Math.max(1, window.innerHeight)) * 2 - 1;
    pointerX = nx;
    pointerY = ny;
    targetWind = nx * 1.1;

    if (!getReducedMotion() && Math.random() < 0.25 && event.pointerType === 'mouse') {
      particles.push({
        x: event.clientX,
        y: event.clientY,
        vx: (Math.random() - 0.5) * 0.8,
        vy: 0.4 + Math.random() * 0.6,
        size: 3,
        color: SPARK_COLORS[Math.floor(Math.random() * SPARK_COLORS.length)],
        life: 0.85,
        decay: 0.032,
      });
    }
  }

  function handleScroll() {
    scrollY = window.scrollY || 0;
  }

  resize();
  window.addEventListener('resize', resize, { passive: true });
  window.addEventListener('scroll', handleScroll, { passive: true });
  window.addEventListener('pointermove', handlePointerMove, { passive: true });
  rafId = window.requestAnimationFrame(tick);

  return {
    spawnBurst,
    setStorm(enabled) {
      stormBoost = enabled ? 2.4 : 1;
    },
    destroy() {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('pointermove', handlePointerMove);
    },
  };
}
