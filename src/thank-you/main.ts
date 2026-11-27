import '../styles/tokens.css';
import './thank-you.css';

const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* Reveal blocks as they rise into view. */
const revealables = document.querySelectorAll<HTMLElement>('[data-reveal]');
if (reduceMotion || !('IntersectionObserver' in window)) {
  revealables.forEach(el => el.classList.add('is-in'));
} else {
  const io = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-in');
        io.unobserve(entry.target);
      }
    }
  }, { threshold: 0.15 });
  revealables.forEach(el => io.observe(el));
}

/* Depth gauge: the page starts at the bottom of the dive (400 m) and reaches
 * the surface (0 m) at the end of the scroll. */
const MAX_DEPTH = 400;
const depthEl = document.querySelector<HTMLElement>('[data-depth]');
const gauge = document.querySelector<HTMLElement>('.ty-gauge');
function updateDepth(): void {
  const max = document.documentElement.scrollHeight - window.innerHeight;
  const progress = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 1;
  const depth = Math.round(MAX_DEPTH * (1 - progress));
  if (depthEl) depthEl.textContent = String(depth).padStart(4, '0');
  gauge?.style.setProperty('--ascent', `${(progress * 100).toFixed(1)}%`);
}
window.addEventListener('scroll', updateDepth, { passive: true });
window.addEventListener('resize', updateDepth);
updateDepth();

/* Rising bubbles and drifting bioluminescent motes. */
const canvas = document.querySelector<HTMLCanvasElement>('.ty-water');
const ctx = canvas?.getContext('2d');
if (canvas && ctx) {
  type Mote = { x: number; y: number; r: number; vy: number; phase: number; bubble: boolean; a: number };
  let w = 0;
  let h = 0;
  let motes: Mote[] = [];
  const dpr = Math.min(window.devicePixelRatio || 1, 2);

  const spawn = (anywhere: boolean): Mote => {
    const bubble = Math.random() < 0.35;
    return {
      x: Math.random() * w,
      y: anywhere ? Math.random() * h : h + 10,
      r: bubble ? 1.5 + Math.random() * 3.5 : 0.6 + Math.random() * 1.4,
      vy: bubble ? 0.35 + Math.random() * 0.7 : 0.05 + Math.random() * 0.18,
      phase: Math.random() * Math.PI * 2,
      bubble,
      a: 0.25 + Math.random() * 0.6
    };
  };

  const resize = (): void => {
    w = window.innerWidth;
    h = window.innerHeight;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const count = Math.round(Math.min(110, (w * h) / 14000));
    motes = Array.from({ length: count }, () => spawn(true));
  };

  const draw = (t: number): void => {
    ctx.clearRect(0, 0, w, h);
    for (let i = 0; i < motes.length; i++) {
      const m = motes[i];
      const x = m.x + Math.sin(t / 1600 + m.phase) * (m.bubble ? 6 : 14);
      if (m.bubble) {
        ctx.beginPath();
        ctx.arc(x, m.y, m.r, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(184, 242, 252, ${m.a * 0.55})`;
        ctx.lineWidth = 0.8;
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(x - m.r * 0.35, m.y - m.r * 0.35, m.r * 0.25, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255, 255, 255, ${m.a * 0.6})`;
        ctx.fill();
      } else {
        const flicker = 0.6 + 0.4 * Math.sin(t / 700 + m.phase * 3);
        ctx.beginPath();
        ctx.arc(x, m.y, m.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(42, 241, 250, ${m.a * flicker})`;
        ctx.shadowColor = 'rgba(42, 241, 250, 0.9)';
        ctx.shadowBlur = 8;
        ctx.fill();
        ctx.shadowBlur = 0;
      }
      if (!reduceMotion) {
        m.y -= m.vy;
        if (m.y < -10) motes[i] = spawn(false);
      }
    }
    if (!reduceMotion) requestAnimationFrame(draw);
  };

  resize();
  window.addEventListener('resize', resize);
  requestAnimationFrame(draw);
}
