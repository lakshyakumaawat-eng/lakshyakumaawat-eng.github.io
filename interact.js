const find = (selector) => document.querySelector(selector);
const desert = find('.desert');
const ride = find('#ride');
const reduce = matchMedia('(prefers-reduced-motion: reduce)');
const trail = find('.trail');
const work = find('#work');
const canvas = find('#air');
const ctx = canvas.getContext('2d');
const videos = [...document.querySelectorAll('video')];

const song = find('#song');
const control = find('#chokro');
const silence = find('#silence');
let muted = false;
try { muted = localStorage.getItem('dhora-sound') === 'off'; } catch {}
let state, timer, visibleControl = true;
function soundUI(next) {
  state = control.dataset.state = next;
  control.querySelector('span').textContent = next === 'playing' ? 'Sound off' : 'Rajasthani Chokro';
  control.setAttribute('aria-label', next === 'pending' ? 'Play Rajasthani Chokro now' :
    next === 'playing' ? 'Turn sound off' : 'Play Rajasthani Chokro');
  silence.hidden = visibleControl || next !== 'playing';
}
function preference(off) {
  muted = off;
  try { localStorage.setItem('dhora-sound', off ? 'off' : 'on'); } catch {}
}
function stopSong() {
  clearInterval(timer);
  song.pause();
  soundUI('ready');
}
async function playSong() {
  clearInterval(timer);
  if (document.hidden) return stopSong();
  videos.forEach(video => video.pause());
  song.currentTime = 0;
  soundUI('playing');
  try { await song.play(); }
  catch (err) {
    if (state === 'playing') soundUI(err.name === 'NotAllowedError' ? 'blocked' : 'ready');
  }
}
function toggleSound() {
  if (state === 'playing') {
    preference(true);
    stopSong();
  } else {
    preference(false);
    playSong();
  }
}
control.addEventListener('click', toggleSound);
silence.addEventListener('click', toggleSound);
song.addEventListener('ended', stopSong);
document.addEventListener('visibilitychange', () => { if (document.hidden) stopSong(); });
new IntersectionObserver(([entry]) => {
  visibleControl = entry.isIntersecting;
  silence.hidden = visibleControl || state !== 'playing';
}, {threshold: 0.5}).observe(control);
desert.addEventListener('click', event => {
  if (state === 'blocked' && !muted && !event.target.closest('a,button:not(#ride)')) playSong();
});
soundUI('ready');
if (!muted && !document.hidden && (!location.hash || location.hash === '#top')) {
  let count = 3;
  soundUI('pending');
  control.querySelector('i').dataset.count = count;
  timer = setInterval(() => {
    control.querySelector('i').dataset.count = --count;
    if (count === 0) {
      if (desert.getBoundingClientRect().bottom > 0 && !document.querySelector('dialog[open]')) playSong();
      else stopSong();
    }
  }, 1000);
}
document.querySelectorAll('.still video').forEach((video) => {
  const play = document.createElement('button');
  play.className = 'project-play';
  play.setAttribute('aria-label', 'Play ' + video.getAttribute('aria-label'));
  video.controls = false;
  video.after(play);
  play.addEventListener('click', () => {
    stopSong();
    video.controls = true;
    play.hidden = true;
    video.play().catch(() => video.focus());
  });
  video.addEventListener('ended', () => {
    video.controls = false;
    play.hidden = false;
  });
});
videos.forEach((video) => {
  video.addEventListener('play', () => {
    stopSong();
    videos.filter((other) => other !== video).forEach((other) => other.pause());
  });
});
const appear = new IntersectionObserver(
  (entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add('revealed');
      appear.unobserve(entry.target);
    }
  },
  { threshold: 0.09 },
);
document.querySelectorAll('.chapter,.menu-head,.contact,.encore').forEach((node) => appear.observe(node));

let width,
  height,
  animation,
  inView = true;
const stars = Array.from({ length: 130 }, () => ({
  x: Math.random(),
  y: Math.random(),
  size: Math.random() * 1.6 + 0.35,
  phase: Math.random() * 6.28,
}));
const clamp = (n) => Math.min(1, Math.max(0, n));
function resize() {
  const scale = Math.min(devicePixelRatio, 2);
  width = desert.clientWidth;
  height = desert.clientHeight;
  canvas.width = width * scale;
  canvas.height = height * scale;
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  onScroll();
  startSky();
}
function onScroll() {
  const progress = clamp((scrollY - work.offsetTop) / (work.offsetHeight - innerHeight));
  trail.style.setProperty('--miles', 2 + 96 * progress + '%');
  const t = reduce.matches ? 0 : clamp(scrollY / height);
  ride.style.setProperty('--move', -t * t * width * 0.5 + 'px');
  ride.style.setProperty('--lift', t * height * 0.16 + 'px');
}
// Expanding rings of sparks at three depths, drifting downward after the burst.
function fireworks(time) {
  for (let ring = 0; ring < 3; ring++) {
    const age = (time + ring * 1.65) % 5;
    if (age > 1.85) continue;
    const fade = 1 - age / 1.85;
    const x = width * [0.43, 0.89, 0.14][ring];
    const y = height * [0.2, 0.25, 0.51][ring] + age * age * 18;
    const radius = Math.min(130, width * 0.15) * (1 - Math.exp(-age * 2.5));
    ctx.strokeStyle = ['#ffdd96', '#faa5a1', '#ffe4b1'][ring];
    ctx.lineWidth = 1.5;
    ctx.globalAlpha = fade;
    for (let i = 0; i < 36; i++) {
      const angle = (i * Math.PI) / 18;
      const length = radius * (i % 2 ? 1 : 0.72);
      const dx = Math.cos(angle) * length;
      const dy = Math.sin(angle) * length;
      ctx.beginPath();
      ctx.moveTo(x + dx * 0.89, y + dy * 0.89);
      ctx.lineTo(x + dx, y + dy);
      ctx.stroke();
    }
  }
  ctx.globalAlpha = 1;
}
function drawSky(time) {
  const t = reduce.matches ? 0 : time / 1000;
  ctx.clearRect(0, 0, width, height);
  const night = desert.classList.contains('night');
  for (const dot of stars) {
    const y = dot.y * height;
    if (!night && dot.y < 0.64) continue;
    const x = ((dot.x + t * (night ? 0.002 : 0.02) * dot.size) % 1) * width;
    ctx.globalAlpha = 0.45 + 0.35 * Math.sin(t * 2.3 + dot.phase);
    ctx.fillStyle = night ? '#fff3cf' : '#ffe7a5';
    ctx.beginPath();
    ctx.arc(x, y + Math.sin(dot.phase + t) * 6, dot.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  if (night) {
    if (!reduce.matches) fireworks(t);
    const flight = (t % 4.2) / 1.8;
    if (flight < 1) {
      const x = width * (0.86 - flight * 0.65),
        y = height * (0.025 + flight * 0.31);
      const tail = ctx.createLinearGradient(x, y, x + 120, y - 44);
      tail.addColorStop(0, '#fff5c2');
      tail.addColorStop(1, 'transparent');
      ctx.strokeStyle = tail;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + 120, y - 44);
      ctx.stroke();
    }
  } else if (width > 800) {
    ctx.strokeStyle = '#763619';
    ctx.lineWidth = 2;
    for (let i = 0; i < 5; i++) {
      const x = width * (0.44 + 0.055 * Math.sin(t * 0.12) + i * 0.022);
      const y = height * (0.25 - 0.019 * i + 0.025 * Math.sin(i + t * 0.8));
      const flap = 4 + 3 * Math.sin(t * 4 + i);
      ctx.beginPath();
      ctx.moveTo(x - 9, y - flap);
      ctx.quadraticCurveTo(x - 4, y - flap, x, y);
      ctx.quadraticCurveTo(x + 3, y - flap, x + 9, y - flap);
      ctx.stroke();
    }
  }
  if (inView && !reduce.matches) animation = requestAnimationFrame(drawSky);
}
function startSky() {
  cancelAnimationFrame(animation);
  if (inView) drawSky(performance.now());
}
const visible = new IntersectionObserver(([entry]) => {
  inView = entry.isIntersecting;
  startSky();
});
visible.observe(desert);
ride.addEventListener('click', () => {
  const dark = desert.classList.toggle('night');
  ride.setAttribute('aria-pressed', String(dark));
  find('.hint').textContent = dark ? 'Phir se!' : 'Tap me!';
  if (!reduce.matches) {
    ride
      .querySelector('img')
      .animate(
        [
          { transform: 'translateY(0) rotate(0)' },
          { transform: 'translateY(-5%) rotate(5deg)', offset: 0.33 },
          { transform: 'translateY(1%) rotate(-2deg)', offset: 0.72 },
          { transform: 'translateY(0) rotate(0)' },
        ],
        { duration: 680, easing: 'ease-in-out' },
      );
  }
  startSky();
});
reduce.addEventListener('change', resize);
window.addEventListener('resize', resize);
window.addEventListener('scroll', onScroll, { passive: true });
resize();
