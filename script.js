const $ = (id) => document.getElementById(id);

const formScreen = $("formScreen");
const resultScreen = $("resultScreen");
const form = $("loveForm");
const name1 = $("name1");
const name2 = $("name2");
const couple = $("couple");
const heartWrap = $("heartWrap");
const liquid = $("liquid");
const percentEl = $("percent");
const verdictEl = $("verdict");
const messageEl = $("message");
const againBtn = $("againBtn");

const HEART = new Path2D(
  "M50 88 C20 65 2 48 2 27 C2 12 14 2 28 2 C38 2 46 8 50 16 C54 8 62 2 72 2 C86 2 98 12 98 27 C98 48 80 65 50 88 Z"
);

function setupCanvas(canvas) {
  const ctx = canvas.getContext("2d");
  const resize = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = innerWidth * dpr;
    canvas.height = innerHeight * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  resize();
  addEventListener("resize", resize);
  return ctx;
}

function drawHeart(ctx, x, y, size, rotation) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rotation);
  ctx.scale(size / 100, size / 100);
  ctx.translate(-50, -45);
  ctx.fill(HEART);
  ctx.restore();
}

const rand = (min, max) => Math.random() * (max - min) + min;

// Background: glowing dust + faint drifting hearts
const bg = setupCanvas($("bg"));

const dust = Array.from({ length: 90 }, () => ({
  x: rand(0, innerWidth),
  y: rand(0, innerHeight),
  r: rand(0.3, 1.8),
  vy: rand(0.05, 0.35),
  vx: rand(-0.08, 0.08),
  tw: rand(0, Math.PI * 2),
  ts: rand(0.005, 0.025),
  color: Math.random() < 0.7 ? "255,110,160" : "255,235,240",
}));

const ghosts = Array.from({ length: 9 }, () => ({
  x: rand(0, innerWidth),
  y: rand(0, innerHeight),
  size: rand(18, 46),
  vy: rand(0.15, 0.4),
  rot: rand(-0.4, 0.4),
  sway: rand(0, Math.PI * 2),
  alpha: rand(0.05, 0.12),
}));

function drawBackground() {
  bg.clearRect(0, 0, innerWidth, innerHeight);

  for (const s of dust) {
    s.x += s.vx;
    s.y -= s.vy;
    s.tw += s.ts;
    if (s.y < -5) {
      s.y = innerHeight + 5;
      s.x = rand(0, innerWidth);
    }
    const alpha = 0.15 + 0.6 * (Math.sin(s.tw) * 0.5 + 0.5);
    bg.fillStyle = `rgba(${s.color},${alpha})`;
    bg.beginPath();
    bg.arc(s.x, s.y, s.r, 0, Math.PI * 2);
    bg.fill();
  }

  for (const g of ghosts) {
    g.y -= g.vy;
    g.sway += 0.01;
    if (g.y < -60) {
      g.y = innerHeight + 60;
      g.x = rand(0, innerWidth);
    }
    bg.fillStyle = `rgba(255,79,139,${g.alpha})`;
    drawHeart(bg, g.x + Math.sin(g.sway) * 20, g.y, g.size, g.rot);
  }

  requestAnimationFrame(drawBackground);
}
drawBackground();

// Heart burst particles
const fx = setupCanvas($("fx"));
const COLORS = ["#ff4f8b", "#e11d48", "#ffc2d4", "#ff8fb3", "#ffffff"];
let particles = [];
let fxRunning = false;

function burst(x, y, count) {
  for (let i = 0; i < count; i++) {
    const angle = rand(0, Math.PI * 2);
    const speed = rand(3, 12);
    particles.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 4,
      size: rand(8, 22),
      rot: rand(-0.6, 0.6),
      vr: rand(-0.08, 0.08),
      life: 1,
      decay: rand(0.008, 0.016),
      color: COLORS[Math.floor(Math.random() * COLORS.length)],
    });
  }
  if (!fxRunning) {
    fxRunning = true;
    requestAnimationFrame(tickFx);
  }
}

function tickFx() {
  fx.clearRect(0, 0, innerWidth, innerHeight);

  for (const p of particles) {
    p.vx *= 0.97;
    p.vy = p.vy * 0.97 + 0.2; // drag + gravity
    p.x += p.vx;
    p.y += p.vy;
    p.rot += p.vr;
    p.life -= p.decay;

    fx.globalAlpha = Math.max(p.life, 0);
    fx.fillStyle = p.color;
    drawHeart(fx, p.x, p.y, p.size, p.rot);
  }
  fx.globalAlpha = 1;

  particles = particles.filter((p) => p.life > 0);
  if (particles.length) requestAnimationFrame(tickFx);
  else fxRunning = false;
}

// Same two names always give the same score, in any order
function analyze(a, b) {
  const key = [a, b]
    .map((n) => n.trim().toLowerCase().replace(/\s+/g, ""))
    .sort()
    .join("+");

  let hash = 0;
  for (const char of key) {
    hash = (Math.imul(hash, 31) + char.codePointAt(0)) >>> 0;
  }

  const score = 50 + (hash % 51); // always 50 to 100

  // Stats stay close to the main score
  const stat = (shift) =>
    Math.min(100, Math.max(35, score + ((hash >>> shift) % 25) - 12));

  return {
    score,
    chemistry: stat(3),
    trust: stat(9),
    passion: stat(15),
  };
}

function getVerdict(score) {
  if (score >= 90) return ["Soulmates.", "Written in the stars. Start planning the wedding."];
  if (score >= 75) return ["A perfect match.", "You two just click. Don't overthink it."];
  if (score >= 60) return ["There's a spark.", "Something real is here. Keep it glowing."];
  return ["It's complicated.", "But love has always enjoyed a challenge."];
}

const capitalize = (s) =>
  s.trim().replace(/\s+/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());

// Liquid level inside the heart: 94 = empty, -4 = full
const EMPTY_Y = 94;
const FULL_Y = -4;

function setFill(percent) {
  const y = EMPTY_Y - (percent / 100) * (EMPTY_Y - FULL_Y);
  liquid.setAttribute("transform", `translate(0 ${y})`);
  percentEl.textContent = Math.round(percent);
}

function animateFill(target, duration, onDone) {
  const start = performance.now();
  const ease = (t) => 1 - Math.pow(1 - t, 4);

  function frame(now) {
    const t = Math.min((now - start) / duration, 1);
    setFill(target * ease(t));
    if (t < 1) requestAnimationFrame(frame);
    else onDone();
  }
  requestAnimationFrame(frame);
}

function setStat(id, value) {
  $(id + "Bar").style.width = value + "%";
  $(id + "Val").textContent = value;
}

function showScreen(screen) {
  [formScreen, resultScreen].forEach((s) => s.classList.remove("active"));
  screen.classList.add("active");
}

function shake(input) {
  const field = input.closest(".field");
  field.classList.remove("shake");
  void field.offsetWidth; // restart the shake animation
  field.classList.add("shake");
  input.focus();
}

function setLoading(text) {
  verdictEl.className = "verdict loading";
  verdictEl.textContent = text;
}

form.addEventListener("submit", (e) => {
  e.preventDefault();

  const a = name1.value.trim();
  const b = name2.value.trim();
  if (!a) return shake(name1);
  if (!b) return shake(name2);

  const amp = document.createElement("em");
  amp.textContent = "&";
  couple.replaceChildren(capitalize(a), amp, capitalize(b));

  const result = analyze(a, b);
  resultScreen.classList.remove("done");
  ["chemistry", "trust", "passion"].forEach((id) => setStat(id, 0));
  setFill(0);
  setLoading("Reading the stars");
  heartWrap.className = "heart-wrap calculating";

  showScreen(resultScreen);

  // Short suspense, then fill the heart
  setTimeout(() => {
    heartWrap.className = "heart-wrap";
    setLoading("Measuring chemistry");

    animateFill(result.score, 2600, () => {
      const [verdict, message] = getVerdict(result.score);

      heartWrap.className = "heart-wrap beat";
      verdictEl.className = "verdict";
      verdictEl.textContent = verdict;
      messageEl.textContent = message;
      resultScreen.classList.add("done");

      setTimeout(() => {
        setStat("chemistry", result.chemistry);
        setStat("trust", result.trust);
        setStat("passion", result.passion);
      }, 250);

      const rect = heartWrap.getBoundingClientRect();
      burst(
        rect.left + rect.width / 2,
        rect.top + rect.height * 0.45,
        result.score >= 80 ? 70 : 30
      );
    });
  }, 1800);
});

againBtn.addEventListener("click", () => {
  name1.value = "";
  name2.value = "";
  showScreen(formScreen);
  name1.focus();
});
