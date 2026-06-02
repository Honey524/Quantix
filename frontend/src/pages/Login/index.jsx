import React, { useRef, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { FiArrowLeft, FiCheckSquare, FiEye, FiEyeOff, FiBarChart2 } from 'react-icons/fi';
import GoogleSignInButton from '../../components/auth/GoogleSignInButton';
import { useAuth } from '../../context/AuthContext';

/* ── Mini starfield for login (lighter than the full cosmic intro) ── */
function createStars(count, w, h, depth) {
  const stars = [];
  for (let i = 0; i < count; i++) {
    stars.push({
      x: (Math.random() - 0.5) * w, y: (Math.random() - 0.5) * h,
      z: Math.random() * depth, size: Math.random() * 1.6 + 0.3,
      twinkleSpeed: Math.random() * 0.03 + 0.005,
      twinklePhase: Math.random() * Math.PI * 2,
      hue: Math.random() > 0.7 ? 280 + Math.random() * 40 : 220 + Math.random() * 80,
    });
  }
  return stars;
}

function renderStars(ctx, w, h, stars, time) {
  ctx.clearRect(0, 0, w, h);
  const bg = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, Math.max(w, h) * 0.8);
  bg.addColorStop(0, '#0d0618'); bg.addColorStop(0.5, '#0a0312'); bg.addColorStop(1, '#020108');
  ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h);

  // Nebula blobs
  [{ x: w * 0.25, y: h * 0.4, r: 220, hue: 280 }, { x: w * 0.75, y: h * 0.6, r: 180, hue: 250 }].forEach(b => {
    const d = Math.sin(time * 0.0004) * 20;
    const g = ctx.createRadialGradient(b.x + d, b.y, 0, b.x + d, b.y, b.r);
    g.addColorStop(0, `hsla(${b.hue},80%,50%,0.07)`); g.addColorStop(1, 'transparent');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(b.x + d, b.y, b.r, 0, Math.PI * 2); ctx.fill();
  });

  const cx = w / 2, cy = h / 2, fov = 600;
  const rot = time * 0.00006, cosA = Math.cos(rot), sinA = Math.sin(rot);
  stars.forEach(s => {
    const rx = s.x * cosA - s.z * sinA, rz = s.x * sinA + s.z * cosA;
    const p = fov / (fov + rz), sx = cx + rx * p, sy = cy + s.y * p;
    const sz = Math.max(s.size * p, 0.3);
    const tw = 0.5 + 0.5 * Math.sin(time * s.twinkleSpeed + s.twinklePhase);
    const a = (0.4 + 0.6 * tw) * Math.min(p, 1);
    if (sx < -10 || sx > w + 10 || sy < -10 || sy > h + 10) return;
    if (sz > 0.8) {
      const gl = ctx.createRadialGradient(sx, sy, 0, sx, sy, sz * 4);
      gl.addColorStop(0, `hsla(${s.hue},90%,80%,${a * 0.25})`); gl.addColorStop(1, 'transparent');
      ctx.fillStyle = gl; ctx.beginPath(); ctx.arc(sx, sy, sz * 4, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = `hsla(${s.hue},80%,90%,${a})`;
    ctx.beginPath(); ctx.arc(sx, sy, sz, 0, Math.PI * 2); ctx.fill();
  });
}

const Login = () => {
  const { isAuthenticated, user, isGoogleReady, isGoogleConfigured, isLoading, authError, setAuthError, login, register } = useAuth();
  const location = useLocation();
  const [mode, setMode] = React.useState('register');
  const [showPassword, setShowPassword] = React.useState(false);
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [acceptedTerms, setAcceptedTerms] = React.useState(true);
  const [formState, setFormState] = React.useState({ first_name: '', last_name: '', email: '', password: '' });

  const canvasRef = useRef(null);
  const starsRef = useRef([]);
  const rafRef = useRef(null);

  const animate = useCallback(() => {
    const c = canvasRef.current; if (!c) return;
    const ctx = c.getContext('2d'), dpr = window.devicePixelRatio || 1;
    renderStars(ctx, c.width / dpr, c.height / dpr, starsRef.current, performance.now());
    rafRef.current = requestAnimationFrame(animate);
  }, []);

  useEffect(() => {
    const c = canvasRef.current; if (!c) return;
    const resize = () => {
      const dpr = window.devicePixelRatio || 1;
      c.width = window.innerWidth * dpr; c.height = window.innerHeight * dpr;
      c.style.width = window.innerWidth + 'px'; c.style.height = window.innerHeight + 'px';
      c.getContext('2d').setTransform(dpr, 0, 0, dpr, 0, 0);
      starsRef.current = createStars(900, window.innerWidth * 1.4, window.innerHeight * 1.4, 1000);
    };
    resize(); window.addEventListener('resize', resize);
    rafRef.current = requestAnimationFrame(animate);
    return () => { window.removeEventListener('resize', resize); if (rafRef.current) cancelAnimationFrame(rafRef.current); };
  }, [animate]);

  React.useEffect(() => { setAuthError(''); }, [mode, setAuthError]);

  if (!isLoading && isAuthenticated) {
    return <Navigate to={location.state?.from || '/app'} replace />;
  }

  const handleChange = (e) => setFormState(prev => ({ ...prev, [e.target.name]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault(); setAuthError('');
    if (!formState.email || !formState.password) { setAuthError('Email and password are required.'); return; }
    if (mode === 'register' && !formState.first_name) { setAuthError('First name is required.'); return; }
    if (mode === 'register' && !acceptedTerms) { setAuthError('Please accept the terms to continue.'); return; }
    setIsSubmitting(true);
    try {
      if (mode === 'register') await register(formState);
      else await login({ email: formState.email, password: formState.password });
    } catch (error) { setAuthError(error?.response?.data?.error || 'Authentication failed.'); }
    finally { setIsSubmitting(false); }
  };

  const inputClass = 'w-full rounded-xl border border-purple-500/20 bg-purple-950/30 backdrop-blur-sm px-4 py-3 text-sm text-white placeholder:text-purple-400/40 focus:border-purple-400/50 focus:outline-none focus:ring-1 focus:ring-purple-500/20 transition-all';

  return (
    <div className="relative min-h-screen overflow-hidden">
      {/* Starfield canvas */}
      <canvas ref={canvasRef} className="fixed inset-0 w-full h-full z-0" style={{ display: 'block' }} />

      {/* Floating ambient orbs */}
      <div className="pointer-events-none fixed inset-0 z-[1]">
        <motion.div className="absolute -left-32 top-1/4 h-96 w-96 rounded-full bg-purple-600/8 blur-[120px]"
          animate={{ x: [0, 50, 0], y: [0, -30, 0] }} transition={{ duration: 18, repeat: Infinity, ease: 'easeInOut' }} />
        <motion.div className="absolute right-[-10%] bottom-1/4 h-80 w-80 rounded-full bg-fuchsia-500/6 blur-[100px]"
          animate={{ x: [0, -40, 0], y: [0, 40, 0] }} transition={{ duration: 22, repeat: Infinity, ease: 'easeInOut' }} />
      </div>

      {/* Login card */}
      <div className="relative z-10 flex min-h-screen items-center justify-center px-4 py-8">
        <motion.div
          initial={{ opacity: 0, y: 30, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
          className="w-full max-w-lg rounded-2xl border border-purple-500/15 bg-purple-950/25 backdrop-blur-2xl shadow-[0_30px_100px_rgba(88,28,135,0.2)]"
        >
          <div className="p-7 sm:p-10">
            {/* Header */}
            <div className="flex items-center justify-between mb-8">
              <Link to="/" className="inline-flex items-center gap-2 text-xs text-purple-300/50 transition hover:text-purple-200">
                <FiArrowLeft className="h-3.5 w-3.5" /> Back
              </Link>
              <div className="flex items-center gap-2">
                <div className="flex h-7 w-7 items-center justify-center rounded-full border border-purple-500/30 bg-purple-500/10">
                  <FiBarChart2 className="h-3 w-3 text-purple-400" />
                </div>
                <span className="text-[10px] font-semibold uppercase tracking-[0.3em] text-purple-300/60" style={{ fontFamily: "'Orbitron', sans-serif" }}>Quantix</span>
              </div>
            </div>

            {/* Mode toggle */}
            <div className="mb-7 flex gap-1 rounded-xl border border-purple-500/15 bg-purple-950/40 p-1">
              {['register', 'login'].map(m => (
                <button key={m} type="button" onClick={() => setMode(m)}
                  className={`flex-1 rounded-lg px-4 py-2.5 text-xs uppercase tracking-[0.15em] font-medium transition-all ${
                    mode === m
                      ? 'bg-purple-500/25 text-purple-200 border border-purple-400/30 shadow-[0_0_20px_rgba(168,85,247,0.1)]'
                      : 'text-purple-400/40 hover:text-purple-300/60 border border-transparent'
                  }`}
                  style={{ fontFamily: "'Orbitron', sans-serif" }}>
                  {m === 'register' ? 'Create account' : 'Sign in'}
                </button>
              ))}
            </div>

            {/* Title */}
            <motion.h1 key={mode} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.4 }}
              className="text-2xl font-bold text-white" style={{ fontFamily: "'Syne', sans-serif" }}>
              {mode === 'register' ? 'Create an account' : 'Welcome back'}
            </motion.h1>
            <p className="mt-2 text-xs text-purple-300/40 leading-relaxed">
              {mode === 'register' ? 'Create your account with email and password, or continue with Google.' : 'Sign in with your account details, or continue with Google.'}
              <button type="button" onClick={() => setMode(mode === 'register' ? 'login' : 'register')} className="ml-1 text-purple-300/70 hover:text-purple-200 transition">
                {mode === 'register' ? 'Login' : 'Create one'}
              </button>
            </p>

            {/* Form */}
            <form onSubmit={handleSubmit} className="mt-7 space-y-3.5">
              {mode === 'register' && (
                <div className="grid gap-3.5 sm:grid-cols-2">
                  <input name="first_name" value={formState.first_name} onChange={handleChange} placeholder="First name" className={inputClass} />
                  <input name="last_name" value={formState.last_name} onChange={handleChange} placeholder="Last name" className={inputClass} />
                </div>
              )}
              <input name="email" type="email" value={formState.email} onChange={handleChange} placeholder="Email" className={inputClass} />
              <div className={`flex items-center justify-between rounded-xl border border-purple-500/20 bg-purple-950/30 backdrop-blur-sm px-4 py-3`}>
                <input name="password" type={showPassword ? 'text' : 'password'} value={formState.password} onChange={handleChange} placeholder="Enter your password"
                  className="w-full bg-transparent text-sm text-white placeholder:text-purple-400/40 focus:outline-none" />
                <button type="button" onClick={() => setShowPassword(p => !p)} className="ml-3 text-purple-400/40 hover:text-purple-300 transition" aria-label={showPassword ? 'Hide' : 'Show'}>
                  {showPassword ? <FiEye className="h-4 w-4" /> : <FiEyeOff className="h-4 w-4" />}
                </button>
              </div>

              {mode === 'register' && (
                <button type="button" onClick={() => setAcceptedTerms(p => !p)} className="flex items-center gap-2 text-xs text-purple-300/50 hover:text-purple-200 transition">
                  <FiCheckSquare className={`h-4 w-4 ${acceptedTerms ? 'text-purple-400' : 'text-purple-500/25'}`} />
                  <span>I agree to the Terms &amp; Conditions</span>
                </button>
              )}

              {authError && (
                <motion.div initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }}
                  className="rounded-xl border border-red-500/20 bg-red-950/20 backdrop-blur-sm px-4 py-3 text-sm text-red-300/80">
                  {authError}
                </motion.div>
              )}

              <motion.button type="submit" disabled={isSubmitting} whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}
                className="w-full rounded-xl border border-purple-400/30 bg-purple-500/25 px-4 py-3.5 text-sm font-semibold uppercase tracking-[0.15em] text-purple-100 backdrop-blur-sm transition-all hover:bg-purple-500/35 hover:border-purple-400/50 hover:shadow-[0_0_30px_rgba(168,85,247,0.15)] disabled:cursor-not-allowed disabled:opacity-50"
                style={{ fontFamily: "'Orbitron', sans-serif" }}>
                {isSubmitting ? 'Please wait...' : mode === 'register' ? 'Create account' : 'Sign in'}
              </motion.button>
            </form>

            {/* Divider */}
            <div className="mt-6 flex items-center gap-3">
              <div className="flex-1 h-px bg-purple-500/10" />
              <span className="text-[10px] uppercase tracking-[0.2em] text-purple-400/30" style={{ fontFamily: "'Orbitron', sans-serif" }}>or sign in with</span>
              <div className="flex-1 h-px bg-purple-500/10" />
            </div>

            <div className="mt-5">
              <GoogleSignInButton theme="filled_black" size="large" text="continue_with" width={360} />
            </div>

            {!isGoogleConfigured && (
              <div className="mt-4 rounded-xl border border-purple-500/15 bg-purple-950/20 px-4 py-3 text-xs text-purple-300/50">
                Add <code className="text-purple-300/70">VITE_GOOGLE_CLIENT_ID</code> to enable the Google button.
              </div>
            )}

            <div className="mt-4 flex items-center gap-3 rounded-xl border border-purple-500/15 bg-purple-950/20 px-4 py-3 text-xs text-purple-300/40">
              {isGoogleReady ? <FiEye className="h-3.5 w-3.5 text-purple-400/60" /> : <FiEyeOff className="h-3.5 w-3.5 text-purple-500/30" />}
              <span>{isGoogleReady ? 'Google sign-in is ready.' : 'Preparing Google sign-in...'}</span>
            </div>

            {user && <p className="mt-4 text-[10px] text-purple-400/30">Signed in as {user.email}</p>}
          </div>
        </motion.div>
      </div>
    </div>
  );
};

export default Login;
