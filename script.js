// ==================================================
//  BIRTHDAY CELEBRATION — MUSIC + FIREWORKS + MOBILE
// ==================================================

document.addEventListener('DOMContentLoaded', () => {

  // ---------- BACKGROUND MUSIC ----------
  const bgMusic     = document.getElementById('bgMusic');
  const musicToggle = document.getElementById('musicToggle');
  const musicIcon   = document.getElementById('musicIcon');
  const tapOverlay  = document.getElementById('tapOverlay');

  bgMusic.volume = 0.5;
  bgMusic.loop   = true;

  let musicStarted = false;

  function tryStartMusic() {
    if (musicStarted) return true;
    const p = bgMusic.play();
    if (p !== undefined) {
      p.then(() => {
        musicStarted = true;
        musicIcon.textContent = '🎵';
        musicToggle.classList.remove('muted');
        tapOverlay.classList.remove('show');
        tapOverlay.classList.add('hide');
      }).catch(() => {
        // blocked — wait for gesture
      });
    }
    return musicStarted;
  }

  // 1) Try immediately
  tryStartMusic();

  // 2) Try on any early gesture (mobile-friendly events)
  const gestureEvents = ['click', 'touchstart', 'touchend', 'pointerdown', 'keydown', 'mousemove', 'scroll'];
  const onFirstGesture = () => {
    tryStartMusic();
    if (musicStarted) {
      gestureEvents.forEach(ev =>
        document.removeEventListener(ev, onFirstGesture, true)
      );
    }
  };
  gestureEvents.forEach(ev =>
    document.addEventListener(ev, onFirstGesture, true)
  );

  // 3) Show "tap to start" overlay if still blocked
  setTimeout(() => {
    if (!musicStarted && bgMusic.paused) {
      tapOverlay.classList.add('show');
      tapOverlay.addEventListener('click', () => tryStartMusic(), { once: true });
      tapOverlay.addEventListener('touchstart', () => tryStartMusic(), { once: true });
    }
  }, 700);

  // 4) Manual toggle
  musicToggle.addEventListener('click', (e) => {
    e.stopPropagation();
    if (bgMusic.paused) {
      tryStartMusic();
    } else {
      bgMusic.pause();
      musicIcon.textContent = '🔇';
      musicToggle.classList.add('muted');
    }
  });

  // 5) Auto-pause on tab hide / page close
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      if (!bgMusic.paused) bgMusic.pause();
    } else {
      if (!musicToggle.classList.contains('muted')) {
        bgMusic.play().catch(() => {});
      }
    }
  });

  window.addEventListener('beforeunload', () => {
    bgMusic.pause();
    bgMusic.currentTime = 0;
  });
  window.addEventListener('pagehide', () => {
    bgMusic.pause();
  });

  // ---------- FIREWORKS ----------
  const canvas = document.getElementById('fireworksCanvas');
  const ctx    = canvas.getContext('2d');

  let width, height;
  let particles = [];
  let fireworks = [];

  // account for mobile browser address bar (dvh not always synced)
  function resizeCanvas() {
    width  = window.innerWidth;
    height = window.innerHeight;
    canvas.width  = width;
    canvas.height = height;
    // reset transform so drawing coords match CSS pixels
    ctx.setTransform(1, 0, 0, 1, 0, 0);
  }
  window.addEventListener('resize', resizeCanvas);
  window.addEventListener('orientationchange', () => {
    setTimeout(resizeCanvas, 200);
  });
  resizeCanvas();

  class Particle {
    constructor(x, y, color, velocity, size, life) {
      this.x = x; this.y = y; this.color = color;
      this.vx = velocity.x; this.vy = velocity.y;
      this.size = size; this.life = life; this.maxLife = life;
      this.gravity = 0.04; this.friction = 0.995; this.alpha = 1;
    }
    update() {
      this.vx *= this.friction;
      this.vy *= this.friction;
      this.vy += this.gravity;
      this.x += this.vx; this.y += this.vy;
      this.life--;
      this.alpha = Math.max(0, this.life / this.maxLife);
      this.size *= 0.995;
    }
    draw(ctx) {
      ctx.save();
      ctx.globalAlpha = this.alpha;
      ctx.shadowColor = this.color;
      ctx.shadowBlur = 12;
      ctx.beginPath();
      ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
      ctx.fillStyle = this.color;
      ctx.fill();
      ctx.restore();
    }
  }

  class Firework {
    constructor(targetX, targetY) {
      this.x = Math.random() * width * 0.8 + width * 0.1;
      this.y = height;
      this.targetX = targetX;
      this.targetY = targetY;
      const angle = Math.atan2(targetY - this.y, targetX - this.x);
      const speed = Math.random() * 6 + 9;
      this.vx = Math.cos(angle) * speed * (0.8 + Math.random() * 0.4);
      this.vy = Math.sin(angle) * speed * (0.8 + Math.random() * 0.4);
      this.exploded = false;
      this.life = 0;
      this.maxLife = 60 + Math.floor(Math.random() * 30);
      this.color = `hsl(${Math.random() * 360}, 90%, 65%)`;
    }
    update() {
      if (this.exploded) return;
      this.x += this.vx; this.y += this.vy;
      this.vy += 0.08; this.life++;
      const d = Math.hypot(this.x - this.targetX, this.y - this.targetY);
      if (d < 30 || this.life >= this.maxLife || this.y < this.targetY - 20) this.explode();
    }
    explode() {
      if (this.exploded) return;
      this.exploded = true;
      const n = 50 + Math.floor(Math.random() * 35);
      const base = Math.random() * 360;
      for (let i = 0; i < n; i++) {
        const a = Math.random() * Math.PI * 2;
        const s = Math.random() * 5.5 + 2.5;
        const hue = base + (Math.random() * 40 - 20);
        particles.push(new Particle(
          this.x, this.y, `hsl(${hue},90%,70%)`,
          { x: Math.cos(a) * s, y: Math.sin(a) * s },
          Math.random() * 4 + 2, 60 + Math.floor(Math.random() * 40)
        ));
      }
      for (let i = 0; i < 10; i++) {
        const a = Math.random() * Math.PI * 2;
        const s = Math.random() * 8 + 3;
        particles.push(new Particle(
          this.x, this.y, `hsl(${base},100%,85%)`,
          { x: Math.cos(a) * s, y: Math.sin(a) * s },
          3.5, 55
        ));
      }
    }
    draw(ctx) {
      if (this.exploded) return;
      ctx.save();
      ctx.shadowColor = this.color;
      ctx.shadowBlur = 22;
      ctx.beginPath();
      ctx.arc(this.x, this.y, 4, 0, Math.PI * 2);
      ctx.fillStyle = this.color;
      ctx.fill();
      ctx.restore();
    }
  }

  function spawnFirework() {
    if (fireworks.length > 6) return;
    fireworks.push(new Firework(
      Math.random() * width * 0.7 + width * 0.15,
      Math.random() * height * 0.5 + height * 0.2
    ));
  }

  // Reduce particle load on small / low-power phones for smoothness
  const isMobile = /Mobi|Android|iPhone|iPad|iPod/i.test(navigator.userAgent) || window.innerWidth < 600;
  const spawnChance   = isMobile ? 0.018 : 0.03;
  const maxFireworks  = isMobile ? 5 : 8;

  function animate() {
    ctx.clearRect(0, 0, width, height);
    if (Math.random() < spawnChance && fireworks.length < maxFireworks) spawnFirework();
    for (let i = fireworks.length - 1; i >= 0; i--) {
      const f = fireworks[i]; f.update(); f.draw(ctx);
      if (f.exploded) fireworks.splice(i, 1);
    }
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i]; p.update(); p.draw(ctx);
      if (p.life <= 0 || p.alpha <= 0.01 || p.size < 0.2) particles.splice(i, 1);
    }
    requestAnimationFrame(animate);
  }
  animate();

  window.addEventListener('click', (e) => {
    if (e.target.closest('.laugh-btn') || e.target.closest('.music-toggle') || e.target.closest('.tap-overlay')) return;
    if (fireworks.length < 10) fireworks.push(new Firework(e.clientX, e.clientY));
  });

  setTimeout(() => {
    for (let i = 0; i < 3; i++) {
      setTimeout(() => {
        if (fireworks.length < maxFireworks) fireworks.push(new Firework(
          Math.random() * width * 0.7 + width * 0.15,
          Math.random() * height * 0.4 + height * 0.15
        ));
      }, i * 300);
    }
  }, 500);

  setInterval(() => {
    if (fireworks.length < maxFireworks - 1 && Math.random() < 0.7) spawnFirework();
  }, 2200);

  // ---------- LAUGH BUTTON ----------
  const laughBtn    = document.getElementById('laughBtn');
  const surpriseMsg = document.getElementById('surpriseMessage');

  laughBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    surpriseMsg.classList.toggle('show');

    const emojis = ['🎉','🎊','✨','💖','🌟','😂','🤣','🥳'];
    const burstCount = isMobile ? 8 : 12;
    for (let i = 0; i < burstCount; i++) {
      setTimeout(() => {
        const emoji = document.createElement('span');
        emoji.textContent = emojis[Math.floor(Math.random() * emojis.length)];
        emoji.style.position = 'fixed';
        emoji.style.left = (e.clientX + (Math.random() - 0.5) * 160) + 'px';
        emoji.style.top  = (e.clientY + (Math.random() - 0.5) * 160) + 'px';
        emoji.style.fontSize = (Math.random() * 1.6 + 1.3) + 'rem';
        emoji.style.pointerEvents = 'none';
        emoji.style.zIndex = '9999';
        emoji.style.transition = 'all 1.2s cubic-bezier(0.25, 0.46, 0.45, 0.94)';
        emoji.style.opacity = '1';
        document.body.appendChild(emoji);
        requestAnimationFrame(() => {
          emoji.style.transform = `translate(${(Math.random()-0.5)*250}px, ${(Math.random()-0.5)*250}px) rotate(${Math.random()*720}deg) scale(0)`;
          emoji.style.opacity = '0';
        });
        setTimeout(() => emoji.remove(), 1300);
      }, i * 60);
    }
    if (fireworks.length < 10) fireworks.push(new Firework(e.clientX, e.clientY - 80));
  });

  // ---------- CAKE ----------
  const cake = document.getElementById('cakeBounce');
  cake.addEventListener('click', () => {
    cake.style.transition = 'transform 0.6s cubic-bezier(0.34, 1.56, 0.64, 1)';
    cake.style.transform = 'scale(1.4) rotate(360deg)';
    setTimeout(() => {
      cake.style.transform = 'scale(1) rotate(0deg)';
      cake.style.transition = 'transform 0.4s ease';
    }, 700);
    if (fireworks.length < 10) {
      const r = cake.getBoundingClientRect();
      fireworks.push(new Firework(r.left + r.width / 2, r.top));
    }
  });

  // ---------- FUNNY LINES ----------
  document.querySelectorAll('.funny-line').forEach((line, idx) => {
    line.style.transition = 'transform 0.2s ease, color 0.2s';
    line.addEventListener('mouseenter', () => {
      line.style.transform = `scale(1.05) rotate(${(idx % 2 === 0 ? -1 : 1)}deg)`;
      line.style.color = '#ffeaa6';
    });
    line.addEventListener('mouseleave', () => {
      line.style.transform = 'scale(1) rotate(0deg)';
      line.style.color = '#ffefc0';
    });
  });

});
