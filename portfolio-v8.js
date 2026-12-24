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
const control=find('#ghoomar'), silence=find('#silence'), stage=find('#dancer');
const ghoomar=window.makeGhoomar(ride);
let show=false, ticket=0, raf=0, visibleControl=true;
function soundUI(next){
  control.dataset.state=next;
  control.querySelector('span').textContent=({ready:'Play Ghoomar',playing:'Stop Ghoomar',loading:'Loading…',failed:'Retry Ghoomar',end:'Dance again'})[next];
  control.setAttribute('aria-pressed',String(show));
  ride.setAttribute('aria-pressed',String(show));
  control.setAttribute('aria-label',show?'Stop Ghoomar':'Play Ghoomar and watch Lakshya dance');
  ride.setAttribute('aria-label',show?'Stop Ghoomar':'Tap the camel to start Ghoomar');
  silence.hidden=visibleControl || !show;
}
function stopSong(status='ready'){
  ++ticket;
  cancelAnimationFrame(raf);
  show=false;
  song.pause();
  soundUI(status);
  stage.hidden=true;
  ride.classList.remove('performing');
  desert.classList.remove('night');
  control.style.removeProperty('--played');
  find('.hint').textContent=status==='end'?'Phir se!':'Tap to dance!';
}
function renderDance(){
  if(!show)return;
  const t=song.currentTime;
  control.style.setProperty('--played',100*t/(song.duration||23.06)+'%');
  desert.classList.toggle('night',t>=14.79);
  ghoomar.frame(t);
  raf=requestAnimationFrame(renderDance);
}
async function toggleDance(){
  if(show)return stopSong();
  const mine=++ticket;
  videos.forEach(video=>video.pause());
  show=true;
  soundUI('loading');
  if(song.error)song.load();
  song.currentTime=0;
  try{
    await Promise.all([song.play(),ghoomar.ready]);
    if(mine!==ticket)return;
    soundUI('playing');
    ride.classList.add('performing');
    stage.hidden=false;
    ghoomar.fit();
    renderDance();
  }catch(err){if(mine===ticket)stopSong('failed');}
}
control.onclick=ride.onclick=toggleDance;
silence.onclick=()=>stopSong();
song.onended=()=>stopSong('end');
song.onpause=()=>{if(show && song.paused && !song.ended)stopSong()};
document.addEventListener('visibilitychange',()=>{if(document.hidden && show)stopSong();});
new IntersectionObserver(([e])=>{
  visibleControl=e.intersectionRatio>=.5;
  silence.hidden=visibleControl || !show;
},{threshold:[0,.5]}).observe(control);
soundUI('ready');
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
  trail.style.setProperty('--miles', 'calc(22px + ' + (100 * progress) + '% - ' + (44 * progress) + 'px)');
  const t = reduce.matches || show ? 0 : clamp(scrollY / height);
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
reduce.addEventListener('change', resize);
window.addEventListener('resize', resize);
window.addEventListener('scroll', onScroll, { passive: true });
resize();

function mapDishes(){
  const menu=find('.thali'), svg=menu.querySelector('svg'), plate=menu.querySelector('img');
  const w=menu.clientWidth,h=menu.clientHeight,r=plate.offsetWidth;
  if (!w||!r) return;
  const small=matchMedia('(max-width:720px)').matches;
  const plateX=(w-r)/2, plateY=(small?.48:.5)*h-r/2;
  svg.innerHTML=[...menu.querySelectorAll('a')].map((a,i)=>{
    const [u,v]=a.dataset.food.split(',').map(Number);
    const endX=plateX+r*u/100,endY=plateY+r*v/100;
    const side=i%2===0?1:-1,vertical=small && [0,1,2,3,4,5,6].includes(i);
    const x=a.offsetLeft+(vertical?a.offsetWidth/2:side>0?a.offsetWidth+10:-10);
    const y=a.offsetTop+(vertical?(i<4?1:-1)*(a.offsetHeight/2+5):0);
    const m=x+(endX-x)*.53, n=y+(endY-y)*.5+(i%3===0?-1:1)*r*.079;
    const length=Math.hypot(endX-m,endY-n), dx=(endX-m)/length,dy=(endY-n)/length;
    const lastX=endX-dx*r*.072,lastY=endY-dy*r*.072, tip=small?5:9;
    const path='M'+x+' '+y+' Q'+m+' '+n+' '+lastX+' '+lastY+' m'+((-dx+dy*.58)*tip)+' '+((-dy-dx*.58)*tip)+' L'+lastX+' '+lastY+' l'+((-dx-dy*.58)*tip)+' '+((-dy+dx*.58)*tip);
    return '<path stroke="#fff2c9" style="stroke:#fff2c9;stroke-width:'+(small?3.8:5)+';opacity:.9" d="'+path+'"/><path class="line" style="--delay:'+(i*.08+.24)+'s" pathLength="1" d="'+path+'"/>';
  }).join('');
}
new ResizeObserver(mapDishes).observe(find('.thali'));
document.fonts.ready.then(mapDishes);
const library=find('.library');
let spread=0,manual=false;
function setPage(page,byHand=true){
  manual=byHand;
  spread=Math.max(0,Math.min(2,page));
  library.dataset.page=spread;
  find('#page-label').textContent=['Issue 57','My review · 59','Pages 60 – 61'][spread];
  find('#book-back').disabled=spread===0;
  find('#book-next').disabled=spread===2;
  find('.inside .recto').inert=spread!==1;
  find('.inside .verso').inert=spread!==2;
  find('.rightpage').inert=spread!==2;
  find('#open-issue').inert=spread!==0;
}
setPage(0,false);
find('#book-next').onclick=()=>setPage(spread+1);
find('#book-back').onclick=()=>setPage(spread-1);
find('#open-issue').onclick=()=>setPage(1);
new IntersectionObserver(entries=>{
  const e=entries[0];
  if(e.intersectionRatio>=.36 && !manual && !spread)setPage(1,false);
  if(!e.isIntersecting && e.boundingClientRect.top>0)setPage(0,false);
},{threshold:[0,.36]}).observe(find('.book'));
// Hit-test the seven dishes against the same centres that anchor their labels.
const thali=find('.thali'),plate=thali.querySelector('img'),dishes=[...thali.querySelectorAll('a')];
function dishAt(e){
  const rect=plate.getBoundingClientRect();
  const x=(e.clientX-rect.left)*100/rect.width,y=(e.clientY-rect.top)*100/rect.height;
  const distances=dishes.map(a=>{
    const [dx,dy]=a.dataset.food.split(',').map(Number);
    return Math.hypot(dx-x,dy-y);
  });
  return dishes[distances.indexOf(Math.min(...distances))];
}
function highlightDish(current){
  for(const link of dishes)link.classList.toggle('hot',current===link);
}
plate.addEventListener('pointermove',e=>highlightDish(dishAt(e)));
plate.addEventListener('pointerleave',()=>highlightDish());
plate.addEventListener('click',e=>dishAt(e).click());
