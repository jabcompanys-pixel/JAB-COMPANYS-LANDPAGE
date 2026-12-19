/* ════════════════════════════════════════════════════════════════════════
   1) FONDO ANIMADO CON FRAMES (jpg) — video controlado por scroll
   · Sin scroll: loop ping-pong 1 → 118 → 1 a 24 fps
   · Con scroll: avanza 119 → 1080 según la posición de scroll
   · Caché LRU + precarga de vecinos (no se pueden decodificar 1080 a la vez)
   ════════════════════════════════════════════════════════════════════════ */
/* i18n: traductor con respaldo (ver js/i18n.js) */
function __t(key, dflt){ return (window.__i18n && window.__i18n.t) ? window.__i18n.t(key, dflt) : (dflt != null ? dflt : key); }

(function(){
const FRAME_DIR = 'framesJAB/';
const LOOP_START = 1, LOOP_END = 118;
const SCROLL_START = 119;
const TOTAL = 1080;
const FPS = 24;

const canvas = document.getElementById('gl');
const ctx = canvas.getContext('2d');
const boot = document.getElementById('boot');
const bootFill = document.getElementById('bootFill');

const cache = new Map();
const MAX_CACHE = window.innerWidth < 768 ? 6 : 10;
const inFlight = new Map();
let totalPx = 0;

function frameURL(n){ return FRAME_DIR + 'frame_' + String(n).padStart(4, '0') + '.jpg'; }

/* ── Guion de cámara (track de encuadre horizontal, js/track.js) ── */
const TRACK = (window.__JAB_TRACK && window.__JAB_TRACK.length) ? window.__JAB_TRACK : null;
function trackT(f){
  if (!TRACK) return 0.5;
  const x = Math.max(1, Math.min(TOTAL, f)) - 1;
  const i = Math.floor(x), j = Math.min(TRACK.length - 1, i + 1), k = x - i;
  return (TRACK[i] * (1 - k) + TRACK[j] * k) / 1000;
}

function loadFrame(n){
  if (cache.has(n)) return Promise.resolve(cache.get(n));
  if (inFlight.has(n)) return inFlight.get(n);
  const p = new Promise((resolve, reject) => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => {
      cache.set(n, img);
      inFlight.delete(n);
      totalPx++;
      if (bootFill) bootFill.style.width = Math.min(100, totalPx / 14 * 100) + '%';
      if (totalPx >= 1 && boot) boot.classList.add('hidden');
      resolve(img);
      trimCache();
    };
    img.onerror = () => { inFlight.delete(n); reject(new Error('frame ' + n)); };
    img.src = frameURL(n);
  });
  inFlight.set(n, p);
  return p;
}
function trimCache(){
  while (cache.size > MAX_CACHE) {
    const oldest = cache.keys().next().value;
    cache.delete(oldest);
  }
}
let lastPreload = -1;
function preloadAround(n, dir){
  if (Math.abs(n - lastPreload) < 3) return;
  lastPreload = n;
  const ahead = Math.min(TOTAL, n + 5), back = Math.max(1, n - 5);
  for (let i = 1; i <= 5; i++) {
    const a = n + i, b = n - i;
    if (a <= TOTAL) loadFrame(a).catch(()=>{});
    if (b >= 1) loadFrame(b).catch(()=>{});
  }
  for (let i = 1; i <= 3; i++) {
    const t = dir >= 0 ? n + i : n - i;
    if (t >= 1 && t <= TOTAL) loadFrame(t).catch(()=>{});
  }
}

/* Pinta el frame sobre el canvas.
   · Horizontal (escritorio): cover centrado, igual que siempre.
   · Vertical (celular): ventana de alto completo que sigue al sujeto según
     el guion de cámara (js/track.js → window.__JAB_TRACK).
   · Usa píxeles CSS (innerWidth/innerHeight). Antes usaba canvas.width
     (px de dispositivo) con el contexto ya escalado por dpr: en pantallas
     dpr>1 eso duplicaba el zoom y hacía perder el fondo en el celular. */
let curFrameF = LOOP_START;
function drawCover(img){
  const cw = innerWidth || canvas.clientWidth || canvas.width;
  const ch = innerHeight || canvas.clientHeight || canvas.height;
  const iw = img.naturalWidth || 1600, ih = img.naturalHeight || 900;
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'medium';
  ctx.clearRect(0, 0, cw, ch);
  if (cw / ch < 0.85) {                       // pantalla vertical: ventana con track
    const scale = ch / ih;                    // cover por altura
    const cropW = Math.min(iw, cw / scale);   // ancho de fuente visible
    const maxLeft = Math.max(0, iw - cropW);
    const t = Math.max(0, Math.min(1, trackT(curFrameF)));
    ctx.drawImage(img, t * maxLeft, 0, cropW, ih, 0, 0, cw, ch);
  } else {
    const scale = Math.max(cw / iw, ch / ih);
    const w = iw * scale, h = ih * scale;
    ctx.drawImage(img, (cw - w) / 2, (ch - h) / 2, w, h);
  }
}

let scrollY = 0, maxScroll = 1, lastY = 0;
let idlePos = LOOP_START, idleDir = 1;
let curFrame = LOOP_START, targetFrame = LOOP_START;
let lastIdleTime = performance.now();
let lastDrawn = null;

function onScroll(){
  scrollY = window.scrollY || window.pageYOffset || 0;
  document.body.classList.toggle('scrolled', scrollY > window.innerHeight * 0.15);
}
addEventListener('scroll', onScroll, { passive: true });

function resize(){
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(innerWidth * dpr);
  canvas.height = Math.round(innerHeight * dpr);
  canvas.style.width = innerWidth + 'px';
  canvas.style.height = innerHeight + 'px';
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  if (lastDrawn) drawCover(lastDrawn);
}
addEventListener('resize', resize);
resize();

function nearestLoaded(n){
  let best = null, bestD = Infinity;
  for (const k of cache.keys()) {
    const d = Math.abs(k - n);
    if (d < bestD) { bestD = d; best = cache.get(k); }
  }
  return best;
}

/* ── Mapa scroll→fotograma (SOLO MÓVIL) ─────────────────────────────────
   La historia móvil es más corta (hero 100vh + pasos 01–03 a 80vh) y las
   secciones tienen su propio aire. Para que el fondo siga encajando igual
   que antes (robot en 01, robot en el portátil en 02, portátil en 03 y los
   mismos tramos en las secciones), en móvil el fotograma se interpola entre
   anclas: pausa (tarjeta 100 % visible) de cada paso → mismos frames de
   siempre; inicio de #servicios / #paquetes / #catalogo → mismos frames;
   final de página → frame TOTAL. En escritorio FMAP = null (mapeo lineal). */
let FMAP = null, fmapSH = -1, fmapVW = -1;
function layoutTop(el){ let t = 0; while (el) { t += el.offsetTop; el = el.offsetParent; } return t; }
function buildFM(){
  if (!(window.matchMedia && window.matchMedia('(max-width:820px)').matches)) { FMAP = null; return; }
  const vh = innerHeight;
  const steps = [...document.querySelectorAll('#story .step')];
  if (steps.length < 4) { FMAP = null; return; }
  const SH = Math.max(document.documentElement.scrollHeight || 0, document.body.scrollHeight || 0);
  const mx = Math.max(1, SH - vh);
  const HOLD_FRAMES = [null, [218, 322], [378, 459], [498, 578]];
  const arr = [[0, SCROLL_START]];
  for (let i = 1; i < 4; i++) {
    const st = steps[i];
    if (!st || !HOLD_FRAMES[i]) continue;
    const top = layoutTop(st), h = st.offsetHeight;
    arr.push([top - 0.32 * vh, HOLD_FRAMES[i][0]]);
    arr.push([top + h - 0.82 * vh, HOLD_FRAMES[i][1]]);
  }
  [['servicios', 654.5], ['paquetes', 779.5], ['catalogo', 890.2]].forEach(([id, fr]) => {
    const el = document.getElementById(id);
    if (el) arr.push([layoutTop(el), fr]);
  });
  arr.push([mx, TOTAL]);
  arr.sort((a, b) => a[0] - b[0]);
  const out = [];
  for (const [yRaw, fr] of arr) {
    const y = Math.max(0, Math.min(mx, yRaw));
    if (!out.length) { out.push([y, fr]); continue; }
    const prev = out[out.length - 1];
    if (y <= prev[0] + 1 || fr <= prev[1]) continue;
    out.push([y, fr]);
  }
  FMAP = out;
}
function mapFrame(y){
  const a = FMAP;
  if (!a || !a.length) return SCROLL_START;
  if (y <= a[0][0]) return a[0][1];
  for (let i = 1; i < a.length; i++) {
    if (y <= a[i][0]) {
      const p = a[i - 1], q = a[i];
      return p[1] + (q[1] - p[1]) * (y - p[0]) / Math.max(1, q[0] - p[0]);
    }
  }
  return a[a.length - 1][1];
}

function update(){
  requestAnimationFrame(update);
  const now = performance.now();
  const SHnow = Math.max(document.documentElement.scrollHeight || 0, document.body.scrollHeight || 0);
  if (SHnow !== fmapSH || innerWidth !== fmapVW) { fmapSH = SHnow; fmapVW = innerWidth; buildFM(); }
  maxScroll = Math.max(1, SHnow - innerHeight);

  const inIdle = scrollY < innerHeight * 0.15;
  const dir = inIdle ? 1 : (scrollY > lastY ? 1 : -1);
  lastY = scrollY;

  if (inIdle) {
    const dt = now - lastIdleTime;
    const steps = Math.floor(dt / (1000 / FPS));
    if (steps > 0) {
      lastIdleTime = now - (dt % (1000 / FPS));
      for (let i = 0; i < Math.min(steps, 4); i++) {
        idlePos += idleDir;
        if (idlePos >= LOOP_END) { idlePos = LOOP_END; idleDir = -1; }
        if (idlePos <= LOOP_START) { idlePos = LOOP_START; idleDir = 1; }
      }
    }
    targetFrame = Math.round(idlePos);
  } else if (FMAP) {
    targetFrame = mapFrame(scrollY);
  } else {
    const prog = Math.min(1, Math.max(0, scrollY / maxScroll));
    targetFrame = SCROLL_START + (TOTAL - SCROLL_START) * prog;
  }

  // suavizado del fondo: el fotograma persigue al objetivo con inercia
  curFrame += (targetFrame - curFrame) * 0.08;
  curFrameF = curFrame;
  let n = Math.round(curFrame);
  n = Math.max(1, Math.min(TOTAL, n));

  const img = cache.get(n);
  if (img) {
    if (img !== lastDrawn) { drawCover(img); lastDrawn = img; }
  } else {
    loadFrame(n).then(im => { if (im) { drawCover(im); lastDrawn = im; } }).catch(()=>{});
    const near = nearestLoaded(n);
    if (near && near !== lastDrawn) { drawCover(near); lastDrawn = near; }
  }
  preloadAround(n, dir);
}

/* QA: estado del fondo */
window.__bg = {
  get frame(){ return curFrame; }, get target(){ return targetFrame; },
  get n(){ return Math.round(curFrame); }, get track(){ return trackT(curFrameF); },
  get portrait(){ return (innerWidth / innerHeight) < 0.85; }, get hasTrack(){ return !!TRACK; }
};

loadFrame(LOOP_START)
  .then(img => { drawCover(img); lastDrawn = img; update(); })
  .catch(() => { if (boot) boot.classList.add('hidden'); update(); });
})();

/* ════════════════════════════════════════════════════════════════════════
   2) CANVAS DE EFECTOS — constelaciones animadas (original) + flechas HUD
   · Puntos GRANDES (nodos): BLANCOS, con glow blanco y parpadeo suave.
   · Líneas blancas entre nodos cercanos (parpadeo/flicker como el original).
   · Puntos PEQUEÑOS entre las líneas: de colores de la paleta (verde, azul,
     fucsia, rosa) viajando por el enlace y con parpadeo propio.
   · Reaccionan suave al cursor. Flechas HUD ~8 s y se desvanecen.
   ════════════════════════════════════════════════════════════════════════ */
(function(){
const fx = document.getElementById('fxCanvas');
if (!fx) return;
const fctx = fx.getContext('2d');
const DPR = Math.min(window.devicePixelRatio || 1, 2);
let W = innerWidth, H = innerHeight;
function fxResize(){
  W = innerWidth; H = innerHeight;
  fx.width = W * DPR; fx.height = H * DPR;
  fx.style.width = W + 'px'; fx.style.height = H + 'px';
  fctx.setTransform(DPR, 0, 0, DPR, 0, 0);
}
fxResize();
addEventListener('resize', fxResize);

const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// ── Cursor ──
const m = { x: W / 2, y: H / 2, active: false };
addEventListener('pointermove', e => { m.x = e.clientX; m.y = e.clientY; m.active = true; }, { passive: true });
addEventListener('pointerdown', e => { m.x = e.clientX; m.y = e.clientY; m.active = true; }, { passive: true });
addEventListener('pointerleave', () => { m.active = false; });

// ── Colores de los puntitos entre líneas (los de la paleta original) ──
const LINK_COLORS = ['#00BE67', '#00A1D5', '#F500BD', '#FF86C9'];
const RGB = {};
for (const c of LINK_COLORS) RGB[c] = [parseInt(c.slice(1,3),16), parseInt(c.slice(3,5),16), parseInt(c.slice(5,7),16)];
const rgba = (hex, a) => { const [r,g,b] = RGB[hex]; return `rgba(${r},${g},${b},${a})`; };

// ── Constelaciones: nodos grandes blancos ──
const N = W < 768 ? 42 : 78;
const LINK_DIST = W < 768 ? 120 : 165;
const nodes = [];
for (let i = 0; i < N; i++) {
  const ang = Math.random() * Math.PI * 2;
  const sp = 0.05 + Math.random() * 0.16;
  nodes.push({
    x: Math.random() * W, y: Math.random() * H,
    vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp,
    r: 1.2 + Math.random() * 2.0,             // puntos grandes
    phase: Math.random() * Math.PI * 2,
    tw: 0.6 + Math.random() * 1.5,            // velocidad de parpadeo
  });
}

// Enlaces con propiedades estables por pareja (ph, sp, color) para que el
// parpadeo y el viaje de los puntitos sean continuos.
const links = [];
const linkProps = new Map();
function rebuildLinks(){
  links.length = 0;
  for (let i = 0; i < nodes.length; i++) {
    for (let j = i + 1; j < nodes.length; j++) {
      if (Math.hypot(nodes[i].x - nodes[j].x, nodes[i].y - nodes[j].y) < LINK_DIST) {
        const key = i + ':' + j;
        let pr = linkProps.get(key);
        if (!pr) {
          pr = { ph: Math.random(), sp: 0.25 + Math.random() * 0.55, col: LINK_COLORS[(Math.random() * LINK_COLORS.length) | 0], tw: 1.6 + Math.random() * 2.2 };
          linkProps.set(key, pr);
        }
        links.push({ a: i, b: j, ph: pr.ph, sp: pr.sp, col: pr.col, tw: pr.tw });
      }
    }
  }
}
rebuildLinks();

// ── Flechas HUD (se muestran ~8 s y desaparecen) ──
const ARROW_SHOW_MS = 8000, ARROW_FADE_MS = 900;
const arrowStart = performance.now();
const arrows = { x: W / 2, y: H * 0.46 };

// ── Bucle ──
let t = 0, last = performance.now(), lastRebuild = 0;
function __tick(now, dt){
  t += dt * (reduced ? 0.35 : 1);

  fctx.clearRect(0, 0, W, H);
  fctx.save();
  fctx.globalCompositeOperation = 'lighter';

  // 1) mover nodos (deriva orgánica + leve reacción al cursor)
  for (const n of nodes) {
    n.x += n.vx; n.y += n.vy;
    if (n.x < -20) n.x = W + 20; else if (n.x > W + 20) n.x = -20;
    if (n.y < -20) n.y = H + 20; else if (n.y > H + 20) n.y = -20;
    if (m.active) {
      const dx = n.x - m.x, dy = n.y - m.y, d = Math.hypot(dx, dy);
      if (d < 130 && d > 0.5) { const f = (1 - d / 130) * 0.6; n.x += (dx / d) * f; n.y += (dy / d) * f; }
    }
  }
  if (now - lastRebuild > 180) { lastRebuild = now; rebuildLinks(); }

  // 2) líneas blancas + puntitos de colores con parpadeo viajando por el enlace
  fctx.lineWidth = 1;
  for (const l of links) {
    const a = nodes[l.a], b = nodes[l.b];
    const d = Math.hypot(a.x - b.x, a.y - b.y);
    if (d > LINK_DIST) continue;
    const k = 1 - d / LINK_DIST;
    const base = 0.10 + k * 0.34;
    const flick = 0.12 * Math.sin(t * 1.6 + l.ph * 6.283);
    fctx.strokeStyle = `rgba(244,244,245,${Math.max(0.04, base + flick)})`;
    fctx.beginPath(); fctx.moveTo(a.x, a.y); fctx.lineTo(b.x, b.y); fctx.stroke();

    // puntito pequeño de color (paleta) viajando por la línea, con parpadeo
    const u = ((t * l.sp + l.ph) % 1);
    const px = a.x + (b.x - a.x) * u, py = a.y + (b.y - a.y) * u;
    const pu = Math.sin(u * Math.PI);                       // 0 en extremos, 1 al centro
    const twk = 0.45 + 0.55 * Math.sin(t * l.tw + l.ph * 6.283); // parpadeo
    const aDot = Math.max(0.05, pu * (0.55 + 0.45 * twk));
    fctx.fillStyle = rgba(l.col, aDot.toFixed(3));
    fctx.beginPath(); fctx.arc(px, py, 1.4 + 0.8 * pu, 0, Math.PI * 2); fctx.fill();
  }

  // 3) nodos grandes BLANCOS con glow + parpadeo
  for (const n of nodes) {
    const tw = 0.5 + 0.5 * Math.sin(t * n.tw + n.phase);
    const r = n.r;
    const g = fctx.createRadialGradient(n.x, n.y, 0, n.x, n.y, r * 6);
    g.addColorStop(0, 'rgba(255,255,255,0.95)');
    g.addColorStop(0.35, 'rgba(226,240,255,0.34)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    fctx.globalAlpha = 0.35 + 0.55 * tw;
    fctx.fillStyle = g;
    fctx.beginPath(); fctx.arc(n.x, n.y, r * 6, 0, Math.PI * 2); fctx.fill();
    fctx.globalAlpha = 0.6 + 0.4 * tw;
    fctx.fillStyle = '#FFFFFF';
    fctx.beginPath(); fctx.arc(n.x, n.y, r * 0.58, 0, Math.PI * 2); fctx.fill();
  }
  fctx.globalAlpha = 1;

  // 4) Flechas HUD cyberpunk (solo los primeros 8 s)
  const elapsed = now - arrowStart;
  let arrowAlpha = 0;
  if (elapsed < ARROW_SHOW_MS + ARROW_FADE_MS) {
    const fadeIn = Math.min(1, elapsed / 400);
    const fadeOut = Math.min(1, Math.max(0, (ARROW_SHOW_MS + ARROW_FADE_MS - elapsed) / ARROW_FADE_MS));
    arrowAlpha = fadeIn * fadeOut;
  }
  if (arrowAlpha > 0.001) {
    const tx = m.active ? m.x : W / 2, ty = m.active ? m.y : H * 0.46;
    arrows.x += (tx - arrows.x) * 0.12;
    arrows.y += (ty - arrows.y) * 0.12;
    const ax = arrows.x, ay = arrows.y;
    const grad = fctx.createLinearGradient(ax - 12, ay - 14, ax + 12, ay + 14);
    grad.addColorStop(0, '#00BE67');
    grad.addColorStop(1, '#F500BD');
    fctx.save();
    fctx.globalAlpha = arrowAlpha;
    fctx.strokeStyle = grad;
    fctx.fillStyle = grad;
    fctx.lineWidth = 1.6;
    fctx.lineCap = 'square';
    fctx.lineJoin = 'miter';
    fctx.shadowColor = 'rgba(0,161,213,0.85)';
    fctx.shadowBlur = 10;
    const chev = (cx, cy, dir) => {
      for (let k = 0; k < 2; k++) {
        const yy = cy + dir * (k * 5.5);
        fctx.beginPath();
        fctx.moveTo(cx - 6.5, yy + dir * 4);
        fctx.lineTo(cx, yy);
        fctx.lineTo(cx + 6.5, yy + dir * 4);
        fctx.stroke();
      }
    };
    chev(ax, ay - 14, -1);   // ↑
    chev(ax, ay + 14, 1);    // ↓
    fctx.globalAlpha = arrowAlpha * 0.5;
    fctx.lineWidth = 1;
    [-1, 1].forEach(sx => {
      fctx.beginPath(); fctx.moveTo(ax + sx * 15, ay - 4); fctx.lineTo(ax + sx * 15, ay + 4); fctx.stroke();
      fctx.beginPath(); fctx.moveTo(ax + sx * 20, ay); fctx.lineTo(ax + sx * 26, ay); fctx.stroke();
    });
    fctx.globalAlpha = arrowAlpha * 0.35;
    fctx.setLineDash([2, 6]);
    fctx.lineDashOffset = -t * 18;
    fctx.beginPath(); fctx.arc(ax, ay, 34, 0, Math.PI * 2); fctx.stroke();
    fctx.setLineDash([]);
    fctx.globalAlpha = arrowAlpha * 0.9;
    fctx.beginPath(); fctx.arc(ax, ay, 1.6, 0, Math.PI * 2); fctx.fill();
    fctx.restore();
  }

  fctx.restore();
}
function fxLoop(now){
  requestAnimationFrame(fxLoop);
  const dt = Math.min((now - last) / 1000, 0.05);
  last = now;
  __tick(now, dt);
}
// QA: fuerza fotogramas aunque la pestaña esté oculta (rAF pausado)
window.__fxNeural = { force(n = 40, dt = 1 / 60) { for (let i = 0; i < n; i++) __tick(performance.now() + i * dt * 1000, dt); } };
requestAnimationFrame(fxLoop);
})();

/* ════════════════════════════════════════════════════════════════════════
   3) ANIMACIONES DE INFORMACIÓN (GSAP + ScrollTrigger)
   ════════════════════════════════════════════════════════════════════════ */
document.getElementById('menuBtn').onclick = () => document.getElementById('nav').classList.toggle('open');
(function(){
  if (!window.gsap || !window.ScrollTrigger) return;
  gsap.registerPlugin(ScrollTrigger);
  try {
    // Pasos de la historia: UNA línea de tiempo con scrub por paso (entra → se
    // mantiene → sale). Al devolver el scroll, el paso (incluido el hero) vuelve
    // a aparecer porque el scrub revierte de forma determinista.
    // Los pasos 01–03 entran desde el lado CONTRARIO al que ocupan:
    // tarjeta a la derecha (.step.right) → entra desde la izquierda; a la
    // izquierda → entra desde la derecha.
    // Escritorio (>820px): exactamente igual que siempre
    //   (in 1 · hold 1.4 · out 1 · start 'top 82%' · end 'bottom 18%').
    // Móvil (≤820px): el hero mide 100vh y los pasos 01–03 80vh. Cada paso usa
    //   in 1 · hold 1 (hero) o 0.6 (80vh) · out 1 · start 'top 82%' · end 'bottom 32%'
    //   → los fundidos de entrada y salida duran 0.5vh cada uno y el centro del
    //   fundido de salida de una tarjeta coincide con el centro del de entrada
    //   de la siguiente: cuando una está al 50 %, la siguiente ya está al 50 %
    //   (relevo "fantasma" 50/50 entre hero→01, 01→02 y 02→03).
    const buildSteps = (isMob) => {
      gsap.utils.toArray('.step').forEach(step => {
        const esHome = step.classList.contains('homepage');
        const aLaDerecha = step.classList.contains('right');
        const signo = aLaDerecha ? -1 : 1;            // +1 → desde la derecha · -1 → desde la izquierda
        const desplazamiento = () => Math.min(360, window.innerWidth * 0.36);
        const xEntrada = () => signo * desplazamiento();
        // Móvil: hold = 2·(alto del paso / vh) − 1 → una unidad de timeline = 0.5vh,
        // así entrada y salida duran 0.5vh exactos aunque la tarjeta haga crecer
        // el paso (p. ej. en pantallas de 320 px). Hero 100vh → hold 1; 80vh → 0.6.
        const hold = isMob ? Math.max(0.2, 2 * (step.offsetHeight / innerHeight) - 1) : 1.4;
        // Posición de maquetación real (offsetTop encadenado): ignora el
        // transform y/x que GSAP aplica al paso, para que los fundidos queden
        // exactamente enfrentados (50/50) y alineados con el mapa de frames.
        const layTop = (el) => { let t = 0; while (el) { t += el.offsetTop; el = el.offsetParent; } return t; };
        const tl = gsap.timeline({
          scrollTrigger: isMob
            ? { trigger: step,
                start: () => layTop(step) - 0.82 * innerHeight,
                end: () => layTop(step) + step.offsetHeight - 0.32 * innerHeight,
                scrub: 0.6, invalidateOnRefresh: true }
            : { trigger: step, start: 'top 82%', end: 'bottom 18%', scrub: 0.6, invalidateOnRefresh: true }
        });
        if (esHome) {
          tl.fromTo(step, { autoAlpha: 0, y: 46 }, { autoAlpha: 1, y: 0, duration: 1, ease: 'none' })
            .to(step, { autoAlpha: 1, duration: hold })
            .to(step, { autoAlpha: 0, y: -46, duration: 1, ease: 'none' });
        } else {
          tl.fromTo(step, { autoAlpha: 0, x: xEntrada, y: 22 }, { autoAlpha: 1, x: 0, y: 0, duration: 1, ease: 'none' })
            .to(step, { autoAlpha: 1, duration: hold })
            .to(step, { autoAlpha: 0, y: -46, duration: 1, ease: 'none' });
        }
      });
    };
    if (typeof gsap.matchMedia === 'function') {
      const mm = gsap.matchMedia();
      mm.add('(max-width:820px)', () => { buildSteps(true); });
      mm.add('(min-width:821px)', () => { buildSteps(false); });
    } else {
      buildSteps(window.matchMedia('(max-width:820px)').matches);
    }

    // Servicios: dos columnas alternadas (izq/der). Cada rectángulo entra
    // deslizándose desde su lado y su borde se va iluminando con --lit 0→1.
    // Los rectángulos aparecen apenas asoman por el borde inferior (99 % → 89 %
    // del viewport), así que cuando la sección queda a media pantalla ya están
    // todos completos (incluido el 6.º). scrub:0.4 suaviza el avance.
    const srv = gsap.utils.toArray('.srv');
    const slide = () => Math.max(200, window.innerWidth * 0.28);
    srv.forEach((el, i) => {
      const dir = i % 2 === 0 ? -1 : 1;          // 0 → izquierda, 1 → derecha, 2 → izquierda…
      gsap.fromTo(el,
        { x: () => dir * slide(), autoAlpha: 0, '--lit': 0 },
        { x: 0, autoAlpha: 1, '--lit': 1, ease: 'none',
          scrollTrigger: { trigger: el, start: 'top 99%', end: 'top 89%', scrub: 0.4, invalidateOnRefresh: true } });
    });

    // Paquetes: cada tarjeta (BASIC, FREELANCE, FREELANCE + JAB, BUSINESS)
    // entra con un zoom (1.22x) y "cae" a su lugar con un pequeño rebote
    // (ease back.out) hasta su tamaño real. El scroll controla el avance y
    // cada tarjeta arranca al asomar por el borde inferior.
    const pkSmall = window.matchMedia('(max-width:820px)').matches;
    gsap.utils.toArray('#paquetes .pk').forEach((el) => {
      // Columna derecha: crece desde su borde derecho (hacia dentro);
      // columna izquierda: desde su borde izquierdo. Así no invade la zona segura.
      const inLeft = !!el.closest('.pcol-l');
      const origin = pkSmall ? '50% 55%' : (inLeft ? '0% 55%' : '100% 55%');
      gsap.fromTo(el,
        { scale: pkSmall ? 0.94 : 1.10, y: pkSmall ? -18 : -40, autoAlpha: 0, transformOrigin: origin },
        { scale: 1, y: 0, autoAlpha: 1, ease: 'back.out(1.8)',
          scrollTrigger: { trigger: el, start: 'top 96%', end: 'top 68%', scrub: 0.5, invalidateOnRefresh: true } });
    });

    // Recalcular posiciones cuando cargan las fuentes locales / vídeo
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => ScrollTrigger.refresh());
    addEventListener('load', () => ScrollTrigger.refresh());
  } catch (err) {
    console.warn('[JAB] ScrollTrigger:', err);
  }
})();

/* ════════════════════════════════════════════════════════════════════════
   4) CATÁLOGO (MODO DEMO ESTÁTICO — sin servidor)
   · GET  catalog.json → sectores + plantillas con su ruta pública (templates/…)
   · El puente de preview va ya inyectado en cada HTML de plantilla
     (tools/make_static.py) y hace el scroll / reporta por postMessage.
   · iframe sandbox="allow-scripts" (origen opaco, sin same-origin): el padre
     nunca accede al DOM del iframe.
   ════════════════════════════════════════════════════════════════════════ */
(function(){
const grid = document.getElementById('catGrid');
const statsEl = document.getElementById('catStats');
if (!grid) return;

const modal = document.getElementById('modal');
const pvViewport = document.getElementById('pvViewport');
const pvFrame = document.getElementById('pvFrame');
const pvHint = document.getElementById('pvHint');
const pvLoading = document.getElementById('pvLoading');
const mIco = document.getElementById('mIco');
const mCat = document.getElementById('mCat');
const mTitle = document.getElementById('mTitle');
const mSrc = document.getElementById('mSrc');
const mCounter = document.getElementById('mCounter');
const mUrl = document.getElementById('mUrl');
const mSelect = document.getElementById('mSelect');
const mPrev = document.getElementById('mPrev');
const mNext = document.getElementById('mNext');
const mClose = document.getElementById('mClose');
const deviceBtns = Array.prototype.slice.call(document.querySelectorAll('.m-device button'));

let CATEGORIES = [];
let byId = {};
let byUid = {};
let cur = { cat: null, list: [], idx: 0, uid: '', url: '' };
let view = 'desktop';
let scale = 1;
let frameState = { ready: false, y: 0, target: 0, maxY: 0 };
let requestSeq = 0;
let loadTimer = null, hintTimer = null;
let drag = null;
const tokenCache = new Map();

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const modalOpen = () => modal.classList.contains('open');

/* ── URL pública de la plantilla (modo estático: la da catalog.json) ── */
function requestPreview(uid, force){
  const t = byUid[uid];
  if (!t || !t.url) return Promise.reject(new Error('plantilla sin url'));
  return Promise.resolve(t.url);
}

function renderStats(){
  if (!statsEl) return;
  const total = CATEGORIES.reduce((a, c) => a + c.templates.length, 0);
  statsEl.innerHTML =
    '<span>' + total + ' ' + esc(__t('stats.templates', 'PLANTILLAS')) + '</span><span>' + CATEGORIES.length + ' ' + esc(__t('stats.sectors', 'SECTORES')) + '</span>' +
    '<span>' + esc(__t('stats.repos', '3 REPOS OPEN SOURCE')) + '</span><span>' + esc(__t('stats.live', 'PREVIEW EN VIVO')) + '</span>';
}

/* ── Tarjetas por sector (iframe real escalado, aislado) ── */
function buildCards(){
  grid.innerHTML = '';
  CATEGORIES.forEach(cat => {
    const n = cat.templates.length;
    const plural = n === 1 ? __t('cat.one', ' plantilla') : __t('cat.many', ' plantillas');
    const catName = __t('cat.' + cat.id + '.name', cat.name);
    const catDesc = __t('cat.' + cat.id + '.desc', cat.desc);
    const first = cat.templates[0];
    const card = document.createElement('article');
    card.className = 'glass tpl-card';
    card.dataset.cat = cat.id;
    card.innerHTML =
      '<div class="browser tpl-browser"><div class="b-bar"><span></span><span></span><span></span><em>' + esc(cat.id) + ' · preview</em></div>' +
      '<div class="tpl-shot" data-uid="' + esc(first.uid) + '">' +
      '<iframe tabindex="-1" aria-hidden="true" sandbox="allow-scripts" referrerpolicy="no-referrer" loading="lazy" scrolling="no" title="' + esc(__t('cat.previewTitle', 'Vista previa de ')) + esc(catName) + '"></iframe>' +
      '</div></div>' +
      '<h3><span class="tpl-ico">' + esc(cat.icon) + '</span>' + esc(catName) + '</h3>' +
      '<p>' + esc(catDesc) + '</p>' +
      '<div class="tpl-meta"><span class="tpl-count">' + n + plural + '</span>' +
      '<button class="btn ver-cat" type="button" data-cat="' + esc(cat.id) + '">' + esc(__t('cat.see', 'Ver demo scrolleable')) + '</button></div>';
    grid.appendChild(card);
  });
  initShots();
}

function scaleShot(shot){
  const ifr = shot.querySelector('iframe');
  if (!ifr) return;
  const w = shot.clientWidth, h = shot.clientHeight;
  if (!w || !h) return;
  const s = w / 1200;
  ifr.style.width = '1200px';
  ifr.style.height = Math.round(h / s) + 'px';
  ifr.style.transform = 'scale(' + s + ')';
}

let shotObserver = null;
function initShots(){
  const shots = grid.querySelectorAll('.tpl-shot');
  shots.forEach(s => scaleShot(s));
  if (!('IntersectionObserver' in window)) {
    shots.forEach(s => loadShot(s));
    return;
  }
  if (shotObserver) shotObserver.disconnect();
  shotObserver = new IntersectionObserver(entries => {
    entries.forEach(en => {
      if (!en.isIntersecting) return;
      shotObserver.unobserve(en.target);
      loadShot(en.target);
    });
  }, { rootMargin: '500px 0px' });
  shots.forEach(s => shotObserver.observe(s));
}

function loadShot(shot){
  if (shot.dataset.loading || shot.dataset.done) return;
  shot.dataset.loading = '1';
  const ifr = shot.querySelector('iframe');
  const uid = shot.dataset.uid;
  ifr.addEventListener('load', () => {
    ifr.classList.add('loaded');
    shot.classList.add('ready');
    scaleShot(shot);
  }, { once: true });
  requestPreview(uid).then(url => {
    ifr.src = url;
  }).catch(err => {
    console.warn('[JAB] preview:', err && err.message ? err.message : err);
    shot.dataset.loading = '';
    shot.classList.add('error');
  });
}

grid.addEventListener('click', e => {
  const card = e.target.closest('.tpl-card');
  if (!card) return;
  openModal(card.dataset.cat, 0);
});

/* ── Modal de demo scrolleable (aislada, sin acceso al DOM del iframe) ── */
function getFrameWin(){ try { return pvFrame.contentWindow; } catch (e) { return null; } }
function postCmd(obj){
  const w = getFrameWin();
  if (!w) return;
  try { w.postMessage(Object.assign({ __jab: 'cmd' }, obj), '*'); } catch (e) {}
}

window.addEventListener('message', e => {
  if (e.source !== pvFrame.contentWindow) return;
  const m = e.data;
  if (!m || m.__jab !== 'state') return;
  frameState.ready = true;
  frameState.y = Number(m.y) || 0;
  frameState.target = Number(m.target) || 0;
  frameState.maxY = Number(m.maxY) || 0;
  if (modalOpen() && frameState.maxY < 20) pvHint.classList.add('hide');
});

function updateScale(){
  const vw = pvViewport.clientWidth, vh = pvViewport.clientHeight;
  if (!vw || !vh) return;
  let fw, s, left = 0;
  if (view === 'mobile') {
    fw = 390;
    s = Math.min(1, (vw - 28) / fw);
    left = Math.max(0, (vw - fw * s) / 2);
  } else {
    fw = 1280;
    s = vw / fw;
  }
  scale = s;
  const fh = vh / s;
  pvFrame.style.width = fw + 'px';
  pvFrame.style.height = Math.round(fh) + 'px';
  pvFrame.style.left = left + 'px';
  pvFrame.style.transform = 'scale(' + s + ')';
}

function updateHintText(){
  pvHint.textContent = window.innerWidth <= 820
    ? __t('hint.mobile', '☝ DESLIZA PARA EXPLORAR · ‹ › OTRAS PLANTILLAS')
    : __t('hint.desktop', '🖱 RUEDA O ARRASTRA PARA DESLIZAR · ← → CAMBIAR PLANTILLA · ESC CERRAR');
}

function flashHint(){
  updateHintText();
  pvHint.classList.remove('hide');
  clearTimeout(hintTimer);
  hintTimer = setTimeout(() => pvHint.classList.add('hide'), 5000);
}

async function loadTemplate(i){
  if (!cur.list.length) return;
  cur.idx = ((i % cur.list.length) + cur.list.length) % cur.list.length;
  const t = cur.list[cur.idx];
  const seq = ++requestSeq;
  frameState = { ready: false, y: 0, target: 0, maxY: 0 };
  cur.uid = t.uid; cur.url = '';
  mSelect.value = String(cur.idx);
  mTitle.textContent = t.name;
  mSrc.textContent = __t('modal.source', 'Fuente: ') + (t.source || __t('modal.unknownSrc', 'repositorio open source')) + ' · ' + __t('cat.' + cur.cat.id + '.name', cur.cat.name);
  mCounter.textContent = (cur.idx + 1) + ' / ' + cur.list.length;
  mUrl.textContent = __t('modal.demoUrl', 'demo estática · ') + (t.url || '');
  pvLoading.classList.add('show');
  pvFrame.classList.remove('loaded');
  flashHint();
  clearTimeout(loadTimer);
  loadTimer = setTimeout(() => pvLoading.classList.remove('show'), 12000);
  let url;
  try {
    url = await requestPreview(t.uid, true);
  } catch (err) {
    if (seq !== requestSeq) return;
    pvLoading.classList.remove('show');
    mUrl.textContent = 'preview no disponible';
    pvFrame.src = 'about:blank';
    return;
  }
  if (seq !== requestSeq) return;
  cur.url = url;
  pvFrame.onload = () => {
    if (seq !== requestSeq) return;
    clearTimeout(loadTimer);
    pvLoading.classList.remove('show');
    pvFrame.classList.add('loaded');
    updateScale();
    postCmd({ cmd: 'jump', y: 0 });
  };
  pvFrame.src = url;
}

function setView(v){
  view = (v === 'mobile') ? 'mobile' : 'desktop';
  deviceBtns.forEach(b => b.classList.toggle('on', b.dataset.view === view));
  updateScale();
}

function openModal(catId, idx){
  const cat = byId[catId];
  if (!cat || !cat.templates.length) return;
  cur.cat = cat; cur.list = cat.templates; cur.idx = 0;
  mIco.textContent = cat.icon;
  mCat.textContent = __t('cat.' + cat.id + '.name', cat.name);
  mSelect.innerHTML = cat.templates.map((t, i) => '<option value="' + i + '">' + esc(t.name) + '</option>').join('');
  modal.classList.add('open');
  document.documentElement.classList.add('modal-open');
  document.body.classList.add('modal-open');
  view = window.innerWidth <= 820 ? 'mobile' : 'desktop';
  deviceBtns.forEach(b => b.classList.toggle('on', b.dataset.view === view));
  updateScale();
  loadTemplate(clamp(idx || 0, 0, cur.list.length - 1));
  try { mClose.focus({ preventScroll: true }); } catch (e) {}
}

function closeModal(){
  if (!modalOpen()) return;
  modal.classList.remove('open');
  document.documentElement.classList.remove('modal-open');
  document.body.classList.remove('modal-open');
  requestSeq++;
  clearTimeout(loadTimer); clearTimeout(hintTimer);
  pvFrame.onload = null;
  pvFrame.src = 'about:blank';
  pvLoading.classList.remove('show');
  frameState = { ready: false, y: 0, target: 0, maxY: 0 };
  cur.cat = null; cur.list = []; cur.url = ''; cur.uid = '';
}

/* ── Interacción en la preview: solo scroll (rueda / arrastre / teclado) ── */
pvViewport.addEventListener('wheel', e => {
  if (!modalOpen()) return;
  e.preventDefault();
  e.stopPropagation();
  let d = e.deltaY;
  if (e.deltaMode === 1) d *= 18;
  else if (e.deltaMode === 2) d *= pvViewport.clientHeight;
  d = clamp(d, -260, 260);
  postCmd({ cmd: 'scrollBy', d: d });
  pvHint.classList.add('hide');
}, { passive: false });

pvViewport.addEventListener('pointerdown', e => {
  if (!modalOpen()) return;
  if (e.pointerType === 'mouse' && e.button !== 0) return;
  drag = { id: e.pointerId, y: e.clientY, ty: frameState.target || frameState.y };
  pvViewport.classList.add('dragging');
  try { pvViewport.setPointerCapture(e.pointerId); } catch (err) {}
  pvHint.classList.add('hide');
});
pvViewport.addEventListener('pointermove', e => {
  if (!drag || e.pointerId !== drag.id) return;
  const dy = (e.clientY - drag.y) / (scale || 1);
  const y = clamp(drag.ty - dy, 0, frameState.maxY || 0);
  postCmd({ cmd: 'scrollTo', y: y });
});
function endDrag(){ drag = null; pvViewport.classList.remove('dragging'); }
pvViewport.addEventListener('pointerup', endDrag);
pvViewport.addEventListener('pointercancel', endDrag);

document.addEventListener('keydown', e => {
  if (!modalOpen()) return;
  const tag = (e.target && e.target.tagName || '').toLowerCase();
  if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); closeModal(); return; }
  if (tag === 'select' && e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
  if (e.key === 'ArrowLeft' && tag !== 'select') { e.preventDefault(); e.stopPropagation(); loadTemplate(cur.idx - 1); return; }
  if (e.key === 'ArrowRight' && tag !== 'select') { e.preventDefault(); e.stopPropagation(); loadTemplate(cur.idx + 1); return; }
  if (tag === 'select') return;
  let cmd = null;
  switch (e.key) {
    case 'ArrowDown': cmd = { cmd: 'scrollBy', d: 95 }; break;
    case 'ArrowUp': cmd = { cmd: 'scrollBy', d: -95 }; break;
    case 'PageDown': cmd = { cmd: 'page', dir: 1 }; break;
    case 'PageUp': cmd = { cmd: 'page', dir: -1 }; break;
    case ' ': cmd = { cmd: 'page', dir: e.shiftKey ? -1 : 1 }; break;
    case 'Home': cmd = { cmd: 'home' }; break;
    case 'End': cmd = { cmd: 'end' }; break;
    default: return;
  }
  e.preventDefault();
  e.stopPropagation();
  postCmd(cmd);
  pvHint.classList.add('hide');
}, true);

mPrev.addEventListener('click', () => loadTemplate(cur.idx - 1));
mNext.addEventListener('click', () => loadTemplate(cur.idx + 1));
mSelect.addEventListener('change', () => loadTemplate(parseInt(mSelect.value, 10) || 0));
mClose.addEventListener('click', closeModal);
deviceBtns.forEach(b => b.addEventListener('click', () => setView(b.dataset.view)));
modal.addEventListener('click', e => { if (e.target === modal) closeModal(); });

window.addEventListener('resize', () => {
  if (!grid) return;
  grid.querySelectorAll('.tpl-shot').forEach(scaleShot);
  updateHintText();
  if (modalOpen()) updateScale();
});

/* ── Carga del catálogo público (solo UIDs opacos, sin rutas) ── */
Promise.resolve(window.__JAB_CATALOG || fetch('catalog.json').then(r => {
    if (!r.ok) throw new Error('HTTP ' + r.status);
    return r.json();
  }))
  .then(data => {
    CATEGORIES = (data.categories || []).filter(c => c.templates && c.templates.length);
    byId = {}; byUid = {};
    CATEGORIES.forEach(c => { byId[c.id] = c; c.templates.forEach(t => { byUid[t.uid] = t; }); });
    renderStats();
    buildCards();
  })
  .catch(err => {
    console.warn('[JAB] catálogo:', err && err.message ? err.message : err);
    grid.innerHTML = '<div class="glass" style="padding:16px"><h3>' + esc(__t('err.title', 'No se pudo cargar el catálogo')) + '</h3>' +
      '<p>' + __t('err.body', 'No se pudo cargar <code>catalog.json</code>. Sirve la web por HTTP (GitHub Pages o un servidor estático), no con <code>file://</code>.') + '</p></div>';
  });

/* i18n: al cambiar de idioma, re-renderizar los textos dinámicos del catálogo/modal */
updateHintText();
if (window.__i18n && window.__i18n.onChange) window.__i18n.onChange(function(){
  renderStats();
  if (CATEGORIES.length) buildCards();
  updateHintText();
  if (cur.cat) {
    mCat.textContent = __t('cat.' + cur.cat.id + '.name', cur.cat.name);
    if (cur.list.length && cur.list[cur.idx]) {
      const tpl = cur.list[cur.idx];
      mSrc.textContent = __t('modal.source', 'Fuente: ') + (tpl.source || __t('modal.unknownSrc', 'repositorio open source')) + ' · ' + __t('cat.' + cur.cat.id + '.name', cur.cat.name);
      mUrl.textContent = __t('modal.demoUrl', 'demo estática · ') + (tpl.url || '');
    }
  }
});

/* QA / pruebas */
window.__catalogo = {
  open(catId, i){ openModal(catId, i || 0); },
  close(){ closeModal(); },
  next(){ if (cur.list.length) loadTemplate(cur.idx + 1); },
  prev(){ if (cur.list.length) loadTemplate(cur.idx - 1); },
  scroll(d){ postCmd({ cmd: 'scrollBy', d: d }); },
  end(){ postCmd({ cmd: 'end' }); },
  setView(v){ setView(v); },
  get state(){
    return { cat: cur.cat && cur.cat.id, idx: cur.idx, total: cur.list.length, uid: cur.uid,
      tokenUrl: cur.url ? cur.url.replace(/\/p\/[^/]+\//, '/p/<token>/') : '',
      view, scale, modalOpen: modalOpen(), title: mTitle.textContent,
      frameH: pvFrame.clientHeight, frameW: pvFrame.clientWidth,
      y: frameState.y, target: frameState.target, maxY: frameState.maxY, bridgeReady: frameState.ready,
      hint: pvHint.textContent, urlText: mUrl.textContent };
  }
};
})();

/* ════════════════════════════════════════════════════════════════════════
   5) SCROLL CON INERCIA (propio, estilo Lenis, sin librerías)
   · En Windows la rueda entrega saltos de ~100 px por muesca. Aquí se
     intercepta el wheel, se acumula el destino y un bucle rAF interpola el
     scroll real con lerp 0.10: el contenido avanza en pasos de ~4–10 px
     por frame (suave) en vez de brincar de golpe.
   · Solo ratón/trackpad en escritorio (pointer:fine y ancho > 820 px);
     en táctil/móvil queda el scroll nativo.
   · Respeta elementos con scroll propio (p. ej. el modal de demos) y
     re-sincroniza si el scroll cambia por otra vía (barra, táctil…).
   ════════════════════════════════════════════════════════════════════════ */
(function(){
  const LERP = 0.10;                                  // inercia (0-1): menor = más suave
  const finePointer = window.matchMedia('(hover:hover) and (pointer:fine)').matches;
  if (!finePointer || window.innerWidth <= 820) return;   // táctil / móvil: nativo

  const doc = document.documentElement;
  let target = window.scrollY, current = window.scrollY;
  let rafId = null, lastSet = window.scrollY;
  const maxScroll = () => Math.max(0, doc.scrollHeight - window.innerHeight);

  const apply = () => {
    lastSet = current;
    window.scrollTo({ top: current, behavior: 'instant' });   // ignora scroll-behavior:smooth
  };
  const tick = () => {
    current += (target - current) * LERP;
    if (Math.abs(target - current) < 0.35) { current = target; apply(); rafId = null; return; }
    apply();
    rafId = requestAnimationFrame(tick);
  };
  const start = () => { if (rafId == null) rafId = requestAnimationFrame(tick); };

  // Un contenedor con scroll propio (modal) no debe quedar secuestrado
  const insideScrollable = (e) => {
    let n = e.target;
    while (n && n.nodeType === 1 && n !== doc) {
      const oy = getComputedStyle(n).overflowY;
      if ((oy === 'auto' || oy === 'scroll') && n.scrollHeight > n.clientHeight + 2) {
        const atTop = n.scrollTop <= 0, atBottom = n.scrollTop + n.clientHeight >= n.scrollHeight - 1;
        if (!((e.deltaY < 0 && atTop) || (e.deltaY > 0 && atBottom))) return true;
      }
      n = n.parentElement;
    }
    return false;
  };
  const modalAbierto = () => {
    const m = document.getElementById('modal');
    return !!(m && m.classList.contains('open'));
  };

  window.addEventListener('wheel', e => {
    if (modalAbierto()) return;                        // la demo scrolleable manda
    if (e.ctrlKey || e.metaKey) return;               // zoom
    if (Math.abs(e.deltaY) < Math.abs(e.deltaX)) return; // gesto horizontal
    if (insideScrollable(e)) return;
    e.preventDefault();
    let d = e.deltaY;
    if (e.deltaMode === 1) d *= 18;                   // líneas → px
    else if (e.deltaMode === 2) d *= window.innerHeight; // páginas → px
    d = Math.max(-140, Math.min(140, d));             // nunca más de ~140 px por evento
    target = Math.max(0, Math.min(maxScroll(), target + d));
    start();
  }, { passive: false });

  // Si el scroll cambia por otra vía (barra, táctil, teclado nativo), re-sincronizar
  window.addEventListener('scroll', () => {
    if (rafId == null) { target = current = window.scrollY; lastSet = window.scrollY; }
    else if (Math.abs(window.scrollY - lastSet) > 2) {
      cancelAnimationFrame(rafId); rafId = null;
      target = current = window.scrollY; lastSet = window.scrollY;
    }
  }, { passive: true });

  // Anclas internas (#servicios, #paquetes, #catalogo…) con la misma inercia
  document.addEventListener('click', e => {
    if (modalAbierto()) return;
    const a = e.target && e.target.closest ? e.target.closest('a[href^="#"]') : null;
    if (!a) return;
    const href = a.getAttribute('href');
    if (!href || href.length < 2) return;
    const el = document.querySelector(href);
    if (!el) return;
    e.preventDefault();
    const mt = parseFloat(getComputedStyle(el).scrollMarginTop) || 0;
    target = Math.max(0, Math.min(maxScroll(), el.getBoundingClientRect().top + window.scrollY - mt));
    start();
  });

  // Teclado: flechas, PageUp/Down, Espacio, Home/End
  window.addEventListener('keydown', e => {
    if (modalAbierto()) return;
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.target && e.target.closest && e.target.closest('input,textarea,select,button,a,[contenteditable]')) return;
    const h = window.innerHeight; let d = 0;
    switch (e.key) {
      case 'ArrowDown': d = 90; break;
      case 'ArrowUp': d = -90; break;
      case 'PageDown': d = h * 0.85; break;
      case 'PageUp': d = -h * 0.85; break;
      case ' ': d = e.shiftKey ? -h * 0.85 : h * 0.85; break;
      case 'Home': e.preventDefault(); target = 0; start(); return;
      case 'End': e.preventDefault(); target = maxScroll(); start(); return;
      default: return;
    }
    e.preventDefault();
    target = Math.max(0, Math.min(maxScroll(), target + d));
    start();
  });

  window.addEventListener('resize', () => {
    const m = maxScroll(); target = Math.min(target, m); current = Math.min(current, m);
  });

  // QA
  window.__smoothScroll = {
    get target(){ return target; }, get current(){ return current; },
    get running(){ return rafId != null; }, get lerp(){ return LERP; }
  };
})();

/* ════════════════════════════════════════════════════════════════════════
   6) TIPO DE CAMBIO USD/COP — actualización automática (gateway /api/fx)
   · El gateway consulta Yahoo Finance y, si falla, la TRM oficial y
     ExchangeRate-API; guarda la tasa en caché y la refresca cada 6 h.
   · Aquí solo se pinta: referencia COP/USD y los precios en USD de cada plan
     se recalculan con el precio en COP (data-cop) dividido por la tasa.
   ════════════════════════════════════════════════════════════════════════ */
(function(){
  /* ref y vals se consultan en cada applyFx: al cambiar de idioma el HTML se
     reemplaza y los nodos de #fxRef / .usd-val son nuevos */
  let ref = null, vals = [];
  const fmtCop = new Intl.NumberFormat('es-CO');
  const fmtUsd = new Intl.NumberFormat('en-US');
  const fmtRate = new Intl.NumberFormat('es-CO', { maximumFractionDigits: 4 });
  function applyFx(d){
    ref = document.getElementById('fxRef');
    vals = Array.from(document.querySelectorAll('.usd-val[data-cop]'));
    const rate = Number(d && d.rate);
    if (!isFinite(rate) || rate <= 0) return false;
    if (ref) ref.textContent = '~$' + fmtCop.format(Math.round(rate));
    let tip = 'USD/COP ' + fmtRate.format(rate);
    if (d.source) tip += ' · ' + d.source;
    if (d.fetchedAt) { const f = new Date(d.fetchedAt); if (!isNaN(f)) tip += ' · ' + f.toLocaleString('es-CO'); }
    if (d.stale) tip += ' (último valor disponible)';
    if (ref) ref.title = tip;
    vals.forEach(el => {
      const cop = Number(el.dataset.cop);
      if (!isFinite(cop) || cop <= 0) return;
      el.textContent = 'USD $' + fmtUsd.format(Math.round(cop / rate));
      el.title = tip;
    });
    window.__fx = { rate, source: d.source || '', fetchedAt: d.fetchedAt || null, stale: !!d.stale };
    window.__fxApply = applyFx;
    return true;
  }
  Promise.resolve(window.__JAB_FX || fetch('fx.json', { cache: 'no-store', headers: { 'Accept': 'application/json' } })
    .then(r => r.ok ? r.json() : null))
    .then(d => { if (d) applyFx(d); })
    .catch(() => {});
})();
