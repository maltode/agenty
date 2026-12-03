// Эффекты кабинета: медленно падающие светящиеся частицы на фоне, салют из конфетти
// (тест сдан, клиент передан) и плавный счёт суммы. При «уменьшить движение» всё выключено.
(() => {
  'use strict';
  const calm = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const DPR = Math.min(window.devicePixelRatio || 1, 2);
  const rnd = (a, b) => a + Math.random() * (b - a);

  // Заготовка «светлячка»: мягкое пятно, рисуется один раз и потом копируется (так быстрее, чем тени)
  function glowSprite(rgb) {
    const c = document.createElement('canvas');
    c.width = c.height = 32;
    const g = c.getContext('2d');
    const gr = g.createRadialGradient(16, 16, 0, 16, 16, 16);
    gr.addColorStop(0, `rgba(${rgb},1)`);
    gr.addColorStop(0.25, `rgba(${rgb},.55)`);
    gr.addColorStop(1, `rgba(${rgb},0)`);
    g.fillStyle = gr;
    g.fillRect(0, 0, 32, 32);
    return c;
  }

  // ---------- фон: падающие частицы ----------
  function ambient() {
    const cv = document.getElementById('fx');
    if (!cv || calm) return;
    const ctx = cv.getContext('2d');
    const sprites = [glowSprite('126,240,179'), glowSprite('214,250,229'), glowSprite('62,190,124')];
    let W = 0, H = 0, parts = [], last = 0, raf = 0;

    function spawn(atTop) {
      return {
        x: rnd(0, W), y: atTop ? rnd(-40, -8) : rnd(0, H),
        r: rnd(3, 9),                 // размер пятна вместе со свечением
        vy: rnd(9, 26),               // скорость падения, пикс./с
        sway: rnd(6, 18), freq: rnd(0.25, 0.7), ph: rnd(0, 6.28),
        a: rnd(0.18, 0.6), tw: rnd(0.6, 1.6),
        s: sprites[Math.random() < 0.55 ? 0 : Math.random() < 0.6 ? 1 : 2],
      };
    }
    function resize() {
      W = innerWidth; H = innerHeight;
      cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR);
      ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
      const n = Math.min(42, Math.max(16, Math.round(W * H / 12000)));
      while (parts.length < n) parts.push(spawn(false));
      parts.length = n;
    }
    function frame(t) {
      const dt = Math.min(0.05, (t - (last || t)) / 1000);
      last = t;
      ctx.clearRect(0, 0, W, H);
      const sec = t / 1000;
      for (const p of parts) {
        p.y += p.vy * dt;
        if (p.y > H + 16) Object.assign(p, spawn(true));
        const x = p.x + Math.sin(sec * p.freq + p.ph) * p.sway;
        ctx.globalAlpha = p.a * (0.65 + 0.35 * Math.sin(sec * p.tw + p.ph));
        ctx.drawImage(p.s, x - p.r, p.y - p.r, p.r * 2, p.r * 2);
      }
      ctx.globalAlpha = 1;
      raf = requestAnimationFrame(frame);
    }
    resize();
    addEventListener('resize', resize);
    // Вкладка скрыта: не тратим батарею
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) { cancelAnimationFrame(raf); raf = 0; }
      else if (!raf) { last = 0; raf = requestAnimationFrame(frame); }
    });
    raf = requestAnimationFrame(frame);
  }

  // ---------- салют из конфетти ----------
  const COLORS = ['#5EE19B', '#A6F5CB', '#EAF5EE', '#1F9A5E', '#0B3D27'];
  function burst(x, y, count = 56) {
    if (calm) return;
    const cv = document.createElement('canvas');
    cv.className = 'fx-top';
    document.body.appendChild(cv);
    const W = innerWidth, H = innerHeight;
    cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR);
    const ctx = cv.getContext('2d');
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    const bits = Array.from({ length: count }, () => {
      const ang = rnd(-Math.PI * 0.92, -Math.PI * 0.08);   // веером вверх
      const sp = rnd(220, 520);
      return {
        x, y, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp,
        w: rnd(4, 8), h: rnd(8, 14), rot: rnd(0, 6.28), vr: rnd(-9, 9),
        life: rnd(1.1, 1.8), t: 0, c: COLORS[(Math.random() * COLORS.length) | 0],
        round: Math.random() < 0.3,
      };
    });
    let last = 0;
    function frame(t) {
      const dt = Math.min(0.04, (t - (last || t)) / 1000);
      last = t;
      ctx.clearRect(0, 0, W, H);
      let alive = 0;
      for (const b of bits) {
        b.t += dt;
        if (b.t > b.life) continue;
        alive++;
        b.vy += 720 * dt;          // притяжение
        b.vx *= 0.985; b.vy *= 0.985;
        b.x += b.vx * dt; b.y += b.vy * dt; b.rot += b.vr * dt;
        ctx.globalAlpha = Math.min(1, (b.life - b.t) / 0.4);
        ctx.fillStyle = b.c;
        ctx.save();
        ctx.translate(b.x, b.y); ctx.rotate(b.rot);
        if (b.round) { ctx.beginPath(); ctx.arc(0, 0, b.w / 2, 0, 6.28); ctx.fill(); }
        else ctx.fillRect(-b.w / 2, -b.h / 2, b.w, b.h * Math.abs(Math.cos(b.rot * 0.7)) + 2);
        ctx.restore();
      }
      if (alive) requestAnimationFrame(frame); else cv.remove();
    }
    requestAnimationFrame(frame);
  }
  // Салют из центра элемента
  function burstAt(el) {
    if (!el) return;
    const r = el.getBoundingClientRect();
    burst(r.left + r.width / 2, r.top + r.height / 2);
  }

  // ---------- плавный счёт суммы ----------
  function countUp(el, to, fmt, ms = 900) {
    if (!el || !(to > 0) || calm) return;
    const t0 = performance.now();
    const step = (t) => {
      // Время кадра бывает чуть раньше t0: без нижней границы сумма уходила в минус
      const k = Math.max(0, Math.min(1, (t - t0) / ms));
      const e = 1 - Math.pow(1 - k, 3);       // быстро в начале, мягко в конце
      el.textContent = fmt(to * e);
      if (k < 1) requestAnimationFrame(step);
    };
    el.textContent = fmt(0);
    requestAnimationFrame(step);
  }

  window.FX = { burst, burstAt, countUp };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ambient);
  else ambient();
})();
