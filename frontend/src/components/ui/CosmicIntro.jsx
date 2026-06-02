import React, { useRef, useEffect, useCallback } from 'react';
import { motion, useScroll, useTransform } from 'framer-motion';

/* ────────────────────────────────────────────────────────────
   COSMIC INTRO — persistent 3-D starfield background
   Phase 1: Full-screen QUANTIX title with 3-D scroll-away
   Phase 2: Starfield persists as a living background behind
            the transparent landing page content
   ──────────────────────────────────────────────────────────── */

/* ---------- star helpers ---------- */
function createStars(count, width, height, depth) {
  const stars = [];
  for (let i = 0; i < count; i++) {
    stars.push({
      x: (Math.random() - 0.5) * width,
      y: (Math.random() - 0.5) * height,
      z: Math.random() * depth,
      size: Math.random() * 1.8 + 0.3,
      twinkleSpeed: Math.random() * 0.03 + 0.005,
      twinklePhase: Math.random() * Math.PI * 2,
      hue: Math.random() > 0.7 ? 280 + Math.random() * 40 : 220 + Math.random() * 80,
    });
  }
  return stars;
}

function drawNebula(ctx, w, h, time) {
  const blobs = [
    { x: w * 0.3, y: h * 0.4, r: 260, hue: 280, speed: 0.0004 },
    { x: w * 0.7, y: h * 0.6, r: 200, hue: 240, speed: 0.0006 },
    { x: w * 0.5, y: h * 0.25, r: 180, hue: 310, speed: 0.0003 },
    { x: w * 0.2, y: h * 0.75, r: 160, hue: 260, speed: 0.0005 },
    { x: w * 0.85, y: h * 0.3, r: 140, hue: 300, speed: 0.00035 },
  ];
  blobs.forEach((b) => {
    const drift = Math.sin(time * b.speed) * 30;
    const grad = ctx.createRadialGradient(
      b.x + drift, b.y + drift * 0.6, 0,
      b.x + drift, b.y + drift * 0.6, b.r
    );
    grad.addColorStop(0, `hsla(${b.hue}, 80%, 50%, 0.08)`);
    grad.addColorStop(0.5, `hsla(${b.hue}, 60%, 30%, 0.04)`);
    grad.addColorStop(1, 'transparent');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(b.x + drift, b.y + drift * 0.6, b.r, 0, Math.PI * 2);
    ctx.fill();
  });
}

function renderFrame(ctx, w, h, stars, time, rotAngle) {
  ctx.clearRect(0, 0, w, h);

  const bgGrad = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, Math.max(w, h) * 0.8);
  bgGrad.addColorStop(0, '#0d0618');
  bgGrad.addColorStop(0.5, '#0a0312');
  bgGrad.addColorStop(1, '#020108');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, w, h);

  drawNebula(ctx, w, h, time);

  const cx = w / 2;
  const cy = h / 2;
  const fov = 600;
  const cosA = Math.cos(rotAngle);
  const sinA = Math.sin(rotAngle);

  stars.sort((a, b) => b.z - a.z);

  stars.forEach((star) => {
    const rx = star.x * cosA - star.z * sinA;
    const rz = star.x * sinA + star.z * cosA;
    const perspective = fov / (fov + rz);
    const sx = cx + rx * perspective;
    const sy = cy + star.y * perspective;
    const sz = Math.max(star.size * perspective, 0.3);
    const twinkle = 0.5 + 0.5 * Math.sin(time * star.twinkleSpeed + star.twinklePhase);
    const alpha = (0.4 + 0.6 * twinkle) * Math.min(perspective, 1);

    if (sx < -10 || sx > w + 10 || sy < -10 || sy > h + 10) return;

    if (sz > 0.8) {
      const glowR = sz * 4;
      const glow = ctx.createRadialGradient(sx, sy, 0, sx, sy, glowR);
      glow.addColorStop(0, `hsla(${star.hue}, 90%, 80%, ${alpha * 0.3})`);
      glow.addColorStop(1, 'transparent');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(sx, sy, glowR, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = `hsla(${star.hue}, 80%, 90%, ${alpha})`;
    ctx.beginPath();
    ctx.arc(sx, sy, sz, 0, Math.PI * 2);
    ctx.fill();
  });
}

/* ────────────────────────────── Component ────────────────────────────── */

const CosmicIntro = ({ children }) => {
  const canvasRef = useRef(null);
  const scrollZoneRef = useRef(null);
  const starsRef = useRef([]);
  const rafRef = useRef(null);

  /* Scroll progress across the scroll-zone spacer */
  const { scrollYProgress } = useScroll({
    target: scrollZoneRef,
    offset: ['start start', 'end start'],
  });

  /* 3-D intro transforms — fully reversible */
  const introRotateX = useTransform(scrollYProgress, [0, 0.6], [0, 85]);
  const introScale   = useTransform(scrollYProgress, [0, 0.6], [1, 0.5]);
  const introOpacity = useTransform(scrollYProgress, [0, 0.4, 0.6], [1, 0.7, 0]);
  const introY       = useTransform(scrollYProgress, [0, 0.6], [0, -160]);

  /* Hard visibility cutoff — guarantees QUANTIX is gone once scrolled past */
  const introVisibility = useTransform(scrollYProgress, (v) => v >= 0.58 ? 'hidden' : 'visible');

  /* Scroll indicator fades out as you begin scrolling */
  const scrollIndicatorOpacity = useTransform(scrollYProgress, [0, 0.15], [1, 0]);

  /* ---------- Canvas animation ---------- */
  const animate = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const dpr = window.devicePixelRatio || 1;
    const w = canvas.width / dpr;
    const h = canvas.height / dpr;
    const time = performance.now();
    const rotAngle = time * 0.00008;
    renderFrame(ctx, w, h, starsRef.current, time, rotAngle);
    rafRef.current = requestAnimationFrame(animate);
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const resize = () => {
      const dpr = window.devicePixelRatio || 1;
      canvas.width = window.innerWidth * dpr;
      canvas.height = window.innerHeight * dpr;
      canvas.style.width = window.innerWidth + 'px';
      canvas.style.height = window.innerHeight + 'px';
      const ctx = canvas.getContext('2d');
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      starsRef.current = createStars(1400, window.innerWidth * 1.6, window.innerHeight * 1.6, 1200);
    };

    resize();
    window.addEventListener('resize', resize);
    rafRef.current = requestAnimationFrame(animate);

    return () => {
      window.removeEventListener('resize', resize);
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [animate]);

  return (
    <div className="relative min-h-screen">
      {/* ═══════ PERSISTENT STARFIELD BACKGROUND ═══════ */}
      <canvas
        ref={canvasRef}
        className="fixed inset-0 w-full h-full z-0"
        style={{ display: 'block' }}
      />

      {/* ═══════ SCROLL ZONE — creates scroll distance for the intro ═══════ */}
      <div
        ref={scrollZoneRef}
        style={{ height: '150vh', position: 'relative', zIndex: 10 }}
      >
        {/* Fixed intro overlay — hidden via visibility once scrolled past */}
        <motion.div
          className="fixed inset-0 z-50 overflow-hidden"
          style={{ perspective: '1200px', pointerEvents: 'none', opacity: introOpacity, visibility: introVisibility }}
        >
          <motion.div
            className="absolute inset-0"
            style={{
              rotateX: introRotateX,
              scale: introScale,
              y: introY,
              transformOrigin: 'center bottom',
            }}
          >
            {/* Dark overlay so title reads clearly */}
            <div className="absolute inset-0 bg-[#060212]/60" />

            {/* Quantix title overlay */}
            <div className="absolute inset-0 z-20 flex flex-col items-center justify-center pointer-events-none">
              <motion.p
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.8, duration: 1 }}
                className="text-[11px] sm:text-xs uppercase tracking-[0.5em] text-purple-300/50 mb-4 font-medium"
                style={{ fontFamily: "'Orbitron', sans-serif" }}
              >
                Intelligence Redefined
              </motion.p>

              <motion.h1
                initial={{ opacity: 0, scale: 0.7, filter: 'blur(30px)' }}
                animate={{ opacity: 1, scale: 1, filter: 'blur(0px)' }}
                transition={{ delay: 0.3, duration: 1.6, ease: [0.16, 1, 0.3, 1] }}
                className="quantix-title select-none"
              >
                {'QUANTIX'.split('').map((letter, i) => (
                  <motion.span
                    key={i}
                    initial={{ opacity: 0, y: 60 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{
                      delay: 0.6 + i * 0.1,
                      duration: 0.8,
                      ease: [0.16, 1, 0.3, 1],
                    }}
                    className="inline-block"
                  >
                    {letter}
                  </motion.span>
                ))}
              </motion.h1>

              <motion.div
                initial={{ scaleX: 0 }}
                animate={{ scaleX: 1 }}
                transition={{ delay: 1.8, duration: 1.2, ease: 'easeOut' }}
                className="mt-6 h-[1px] w-40 sm:w-56 origin-center"
                style={{
                  background: 'linear-gradient(90deg, transparent, rgba(200,130,240,0.6), transparent)',
                }}
              />

              <motion.p
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 2, duration: 1.2 }}
                className="mt-5 text-xs sm:text-sm tracking-[0.25em] text-purple-200/40 uppercase font-light"
                style={{ fontFamily: "'Orbitron', sans-serif" }}
              >
                AI-Powered Financial Analysis
              </motion.p>
            </div>
          </motion.div>

          {/* ─── Scroll indicator ─── */}
          <motion.div
            className="fixed z-[60] flex flex-col items-center gap-3"
            style={{
              bottom: '40px',
              left: '50%',
              transform: 'translateX(-50%)',
              pointerEvents: 'none',
              opacity: scrollIndicatorOpacity,
            }}
          >
            <motion.span
              className="scroll-explore-text select-none"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 2.5, duration: 1 }}
            >
              <motion.span
                animate={{
                  textShadow: [
                    '0 0 8px rgba(192,132,252,0.0)',
                    '0 0 20px rgba(192,132,252,0.4)',
                    '0 0 8px rgba(192,132,252,0.0)',
                  ],
                }}
                transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
              >
                Scroll to Explore
              </motion.span>
            </motion.span>
            <motion.div
              className="w-[22px] h-[36px] rounded-full flex items-start justify-center pt-[6px]"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 2.5, duration: 1 }}
              style={{
                border: '1.5px solid rgba(192,132,252,0.35)',
                background: 'rgba(192,132,252,0.04)',
              }}
            >
              <motion.div
                className="w-[3px] h-[8px] rounded-full"
                style={{ background: 'rgba(192,132,252,0.7)' }}
                animate={{ y: [0, 12, 0], opacity: [0.9, 0.15, 0.9] }}
                transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
              />
            </motion.div>
          </motion.div>
        </motion.div>
      </div>

      {/* ═══════ LANDING PAGE CONTENT — transparent over the starfield ═══════ */}
      <div className="relative z-20">
        {children}
      </div>
    </div>
  );
};

export default CosmicIntro;
