import React from 'react';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { FiArrowRight, FiBarChart2, FiSearch, FiMessageSquare, FiFileText, FiShield, FiZap, FiTrendingUp } from 'react-icons/fi';
import Button from '../../components/ui/Button';
import CosmicIntro from '../../components/ui/CosmicIntro';

const navItems = [
  { label: 'Home', href: '#home' },
  { label: 'About', href: '#about' },
  { label: 'Service', href: '#service' },
  { label: 'Testimonials', href: '#testimonials' },
  { label: 'Contact', href: '#contact' },
];

const headlineWords = ['Financial', 'analysis', 'for', 'a', 'better', 'workflow.'];

const serviceCards = [
  { title: 'Annual report parsing', copy: 'Upload filings and turn complex reports into structured sections you can actually work with.', icon: FiFileText },
  { title: 'AI-led deep analysis', copy: 'Generate summaries, detect growth signals, and surface risks with guided analysis workflows.', icon: FiZap },
  { title: 'Research chat and search', copy: 'Ask questions over indexed reports and move through exact excerpts with grounded answers.', icon: FiMessageSquare },
];

const featureCards = [
  { title: 'Smart Search', desc: 'Semantic search across all your documents.', icon: FiSearch },
  { title: 'Risk Detection', desc: 'AI-powered risk signal identification.', icon: FiShield },
  { title: 'Growth Tracking', desc: 'Track financial growth patterns over time.', icon: FiTrendingUp },
];

const testimonials = [
  { quote: 'This makes annual-report review feel like using a modern product instead of digging through PDFs.', author: 'Equity Research Intern' },
  { quote: 'The workflow is quick, clear, and strong enough to present from during project reviews.', author: 'Finance Project Lead' },
];

const stats = [
  { value: '10K+', label: 'Reports Analyzed' },
  { value: '99.2%', label: 'Accuracy Rate' },
  { value: '<2s', label: 'Avg Response' },
  { value: '24/7', label: 'Availability' },
];

/* Reusable glass card style */
const glass = 'rounded-2xl border border-purple-500/15 bg-purple-950/20 backdrop-blur-xl';
const glassHover = 'hover:border-purple-400/30 hover:bg-purple-900/25 transition-all duration-500';

/* Section fade-in wrapper */
const FadeIn = ({ children, delay = 0, className = '' }) => (
  <motion.div
    initial={{ opacity: 0, y: 30 }}
    whileInView={{ opacity: 1, y: 0 }}
    viewport={{ once: true, amount: 0.2 }}
    transition={{ duration: 0.7, delay, ease: [0.16, 1, 0.3, 1] }}
    className={className}
  >
    {children}
  </motion.div>
);

const LandingContent = () => (
  <div className="relative text-white overflow-hidden" style={{ background: 'transparent' }}>
    {/* ─── Floating ambient orbs ─── */}
    <div className="pointer-events-none fixed inset-0 z-[1]">
      <motion.div
        className="absolute -left-20 top-[30%] h-80 w-80 rounded-full bg-purple-600/8 blur-[100px]"
        animate={{ x: [0, 40, 0], y: [0, -30, 0], scale: [1, 1.15, 1] }}
        transition={{ duration: 16, repeat: Infinity, ease: 'easeInOut' }}
      />
      <motion.div
        className="absolute right-[-5%] top-[60%] h-72 w-72 rounded-full bg-fuchsia-500/6 blur-[100px]"
        animate={{ x: [0, -50, 0], y: [0, 40, 0] }}
        transition={{ duration: 20, repeat: Infinity, ease: 'easeInOut' }}
      />
    </div>

    {/* ═══════════════ NAVBAR ═══════════════ */}
    <motion.div
      initial={{ opacity: 0, y: -20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.8 }}
      className="sticky top-0 z-40 flex items-center justify-between border-b border-purple-500/15 px-6 py-4 sm:px-10 backdrop-blur-2xl"
      style={{ background: 'rgba(13,6,24,0.55)' }}
    >
      <div className="flex items-center gap-3">
        <motion.div
          className="flex h-10 w-10 items-center justify-center rounded-full border border-purple-500/40"
          style={{ background: 'rgba(88,28,135,0.3)', boxShadow: '0 0 20px rgba(168,85,247,0.15)' }}
          whileHover={{ scale: 1.1, boxShadow: '0 0 30px rgba(168,85,247,0.3)' }}
        >
          <FiBarChart2 className="h-4 w-4 text-purple-300" />
        </motion.div>
        <span className="text-sm font-semibold uppercase tracking-[0.3em] text-purple-200/80" style={{ fontFamily: "'Orbitron', sans-serif" }}>
          Quantix
        </span>
      </div>
      <nav className="hidden items-center gap-7 md:flex">
        {navItems.map((item) => (
          <motion.a key={item.label} href={item.href} className="text-[11px] uppercase tracking-[0.22em] text-purple-300/50 transition-colors hover:text-purple-200" whileHover={{ y: -1 }}>
            {item.label}
          </motion.a>
        ))}
      </nav>
      <Link to="/login">
        <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.97 }}>
          <Button size="sm" className="rounded-lg border border-purple-400/50 bg-purple-500/20 px-5 text-[11px] uppercase tracking-[0.18em] text-purple-200 backdrop-blur-sm hover:bg-purple-500/35 hover:border-purple-400/70 transition-all">
            Login
          </Button>
        </motion.div>
      </Link>
    </motion.div>

    {/* ═══════════════ HERO ═══════════════ */}
    <section id="home" className="relative z-10 grid min-h-[calc(100vh-65px)] gap-10 px-6 py-16 sm:px-10 lg:grid-cols-[0.9fr_1.1fr] lg:items-center lg:px-14">
      {/* Left: animated rings */}
      <FadeIn className="relative flex min-h-[320px] items-center justify-center">
        <motion.div className="absolute h-72 w-72 rounded-full bg-purple-600/10 blur-[80px]" animate={{ scale: [1, 1.2, 1], opacity: [0.4, 0.7, 0.4] }} transition={{ duration: 6, repeat: Infinity }} />
        {[18, 14, 10].map((size, i) => (
          <motion.div key={i} className="absolute rounded-full border" style={{ height: `${size}rem`, width: `${size}rem`, borderColor: `rgba(168,85,247,${0.12 + i * 0.08})` }}
            animate={{ rotate: i % 2 === 0 ? 360 : -360 }} transition={{ duration: 20 + i * 6, repeat: Infinity, ease: 'linear' }} />
        ))}
        <motion.div className="absolute h-5 w-5 rounded-full bg-purple-400/60 blur-[2px]" style={{ left: '26%', top: '12%' }} animate={{ y: [0, -16, 0], opacity: [0.5, 1, 0.5] }} transition={{ duration: 3, repeat: Infinity }} />
        <motion.div className="absolute h-3 w-3 rounded-full bg-fuchsia-400/50 blur-[1px]" style={{ right: '20%', bottom: '18%' }} animate={{ y: [0, 12, 0], opacity: [0.4, 0.9, 0.4] }} transition={{ duration: 4, repeat: Infinity }} />
        <div className="relative flex flex-col gap-6">
          {[16, 20].map((dur, i) => (
            <motion.div key={i} className="h-28 w-28 rounded-full" style={{ border: '10px solid rgba(192,132,252,0.35)', boxShadow: '0 0 30px rgba(168,85,247,0.15), inset 0 0 20px rgba(168,85,247,0.08)' }}
              animate={{ rotate: i === 0 ? 360 : -360 }} transition={{ duration: dur, repeat: Infinity, ease: 'linear' }} />
          ))}
        </div>
      </FadeIn>

      {/* Right: headline */}
      <div className="max-w-xl relative z-10">
        <motion.p initial={{ opacity: 0, x: 18 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.5, delay: 0.15 }}
          className="text-sm font-semibold uppercase tracking-[0.28em] text-purple-400/70" style={{ fontFamily: "'Orbitron', sans-serif" }}>
          AI finance workspace
        </motion.p>
        <h1 className="mt-4 text-4xl font-semibold uppercase leading-tight tracking-[0.02em] text-white sm:text-5xl lg:text-6xl" style={{ fontFamily: "'Syne', sans-serif" }}>
          {headlineWords.map((word, i) => (
            <motion.span key={word} initial={{ opacity: 0, y: 26, filter: 'blur(10px)' }} animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
              transition={{ duration: 0.55, delay: 0.18 + i * 0.08 }} className="mr-3 inline-block">
              {word}
            </motion.span>
          ))}
        </h1>
        <motion.p initial={{ opacity: 0, x: 22 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.6, delay: 0.3 }}
          className="mt-5 max-w-lg text-base leading-8 text-purple-200/50">
          Search annual reports, map risk signals, run AI analysis, and move from raw filings to clean decisions in one purple-black research environment.
        </motion.p>
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, delay: 0.4 }}
          className="mt-8 flex w-full max-w-md flex-col gap-3 sm:flex-row">
          <motion.div className={`flex-1 rounded-lg px-4 py-3 text-sm text-purple-300/50 ${glass}`}
            animate={{ boxShadow: ['0 0 0 rgba(168,85,247,0)', '0 0 30px rgba(168,85,247,0.1)', '0 0 0 rgba(168,85,247,0)'] }}
            transition={{ duration: 4, repeat: Infinity }}>
            Explore reports, summaries, and chat
          </motion.div>
          <Link to="/login" className="sm:flex-none">
            <motion.div whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.97 }}>
              <Button className="w-full rounded-lg border border-purple-400/50 bg-purple-500/25 px-6 text-sm font-semibold uppercase tracking-[0.16em] text-purple-100 backdrop-blur-sm hover:bg-purple-500/40 transition-all" icon={FiArrowRight}>
                Sign in
              </Button>
            </motion.div>
          </Link>
        </motion.div>
      </div>
    </section>

    {/* ═══════════════ STATS BAR ═══════════════ */}
    <section className="relative z-10 px-6 py-12 sm:px-10 lg:px-14">
      <FadeIn>
        <div className={`mx-auto max-w-5xl grid grid-cols-2 md:grid-cols-4 gap-4 p-6 ${glass}`}>
          {stats.map((s, i) => (
            <motion.div key={s.label} className="text-center py-4" initial={{ opacity: 0, scale: 0.8 }} whileInView={{ opacity: 1, scale: 1 }}
              viewport={{ once: true }} transition={{ delay: i * 0.1, duration: 0.5 }}>
              <p className="text-3xl font-bold text-purple-300" style={{ fontFamily: "'Orbitron', sans-serif" }}>{s.value}</p>
              <p className="mt-1 text-xs uppercase tracking-[0.2em] text-purple-400/50">{s.label}</p>
            </motion.div>
          ))}
        </div>
      </FadeIn>
    </section>

    {/* ═══════════════ ABOUT ═══════════════ */}
    <section id="about" className="relative z-10 px-6 py-20 sm:px-10 lg:px-14">
      <div className="mx-auto max-w-6xl">
        <div className={`${glass} ${glassHover} p-8 sm:p-12`}>
          <div className="grid gap-10 lg:grid-cols-[0.9fr_1.1fr]">
            <FadeIn>
              <p className="text-xs uppercase tracking-[0.28em] text-purple-400/70" style={{ fontFamily: "'Orbitron', sans-serif" }}>About</p>
              <h2 className="mt-4 text-3xl font-semibold text-white sm:text-4xl" style={{ fontFamily: "'Syne', sans-serif" }}>
                Built for finance projects that need more than a pretty dashboard.
              </h2>
            </FadeIn>
            <FadeIn delay={0.15}>
              <div className="space-y-5 text-purple-200/50">
                <p className="text-base leading-8">This platform is designed to help students, analysts, and project teams explore annual reports in a way that feels structured and modern.</p>
                <p className="text-base leading-8">Instead of jumping between PDFs, notes, and random spreadsheets, you get one workspace for ingestion, analysis, search, and AI-backed interpretation.</p>
              </div>
            </FadeIn>
          </div>
        </div>
      </div>
    </section>

    {/* ═══════════════ FEATURES MINI-GRID ═══════════════ */}
    <section className="relative z-10 px-6 pb-10 sm:px-10 lg:px-14">
      <div className="mx-auto max-w-6xl grid gap-4 md:grid-cols-3">
        {featureCards.map((f, i) => (
          <FadeIn key={f.title} delay={i * 0.1}>
            <motion.div className={`${glass} ${glassHover} p-6 flex items-start gap-4 group cursor-default`}
              whileHover={{ y: -4, boxShadow: '0 8px 40px rgba(168,85,247,0.12)' }}>
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-purple-500/25 bg-purple-500/10 group-hover:bg-purple-500/20 transition-colors">
                <f.icon className="h-5 w-5 text-purple-400" />
              </div>
              <div>
                <h3 className="font-semibold text-white text-sm" style={{ fontFamily: "'Orbitron', sans-serif" }}>{f.title}</h3>
                <p className="mt-1 text-xs text-purple-300/45 leading-relaxed">{f.desc}</p>
              </div>
            </motion.div>
          </FadeIn>
        ))}
      </div>
    </section>

    {/* ═══════════════ SERVICES ═══════════════ */}
    <section id="service" className="relative z-10 px-6 py-20 sm:px-10 lg:px-14">
      <div className="mx-auto max-w-6xl">
        <FadeIn>
          <p className="text-xs uppercase tracking-[0.28em] text-purple-400/70" style={{ fontFamily: "'Orbitron', sans-serif" }}>Service</p>
          <h2 className="mt-4 text-3xl font-semibold text-white sm:text-4xl" style={{ fontFamily: "'Syne', sans-serif" }}>What you can actually do here</h2>
        </FadeIn>
        <div className="mt-10 grid gap-6 lg:grid-cols-3">
          {serviceCards.map((card, i) => (
            <FadeIn key={card.title} delay={i * 0.1}>
              <motion.div className={`${glass} ${glassHover} p-7 group cursor-default relative overflow-hidden`}
                whileHover={{ y: -6, boxShadow: '0 12px 50px rgba(168,85,247,0.15)' }}>
                {/* Glow accent on hover */}
                <div className="absolute -top-12 -right-12 h-32 w-32 rounded-full bg-purple-500/0 group-hover:bg-purple-500/10 blur-2xl transition-all duration-700" />
                <div className="relative z-10">
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-purple-500/20 bg-purple-500/10 mb-5 group-hover:border-purple-400/40 transition-colors">
                    <card.icon className="h-5 w-5 text-purple-400" />
                  </div>
                  <h3 className="text-xl font-semibold text-white">{card.title}</h3>
                  <p className="mt-4 text-sm leading-7 text-purple-200/45">{card.copy}</p>
                </div>
              </motion.div>
            </FadeIn>
          ))}
        </div>
      </div>
    </section>

    {/* ═══════════════ TESTIMONIALS ═══════════════ */}
    <section id="testimonials" className="relative z-10 px-6 py-20 sm:px-10 lg:px-14">
      <div className="mx-auto max-w-6xl">
        <FadeIn>
          <p className="text-xs uppercase tracking-[0.28em] text-purple-400/70" style={{ fontFamily: "'Orbitron', sans-serif" }}>Testimonials</p>
          <h2 className="mt-4 text-3xl font-semibold text-white sm:text-4xl" style={{ fontFamily: "'Syne', sans-serif" }}>How it feels to use the workflow</h2>
        </FadeIn>
        <div className="mt-10 grid gap-6 lg:grid-cols-2">
          {testimonials.map((item, i) => (
            <FadeIn key={item.author} delay={i * 0.1}>
              <motion.blockquote className={`${glass} ${glassHover} p-7 relative overflow-hidden group`}
                whileHover={{ y: -4 }}>
                <div className="absolute top-4 left-6 text-6xl text-purple-500/10 font-serif leading-none select-none">"</div>
                <p className="relative z-10 text-lg leading-8 text-purple-100/80 mt-4">"{item.quote}"</p>
                <footer className="relative z-10 mt-5 text-sm uppercase tracking-[0.2em] text-purple-400/60" style={{ fontFamily: "'Orbitron', sans-serif", fontSize: '0.65rem' }}>
                  {item.author}
                </footer>
              </motion.blockquote>
            </FadeIn>
          ))}
        </div>
      </div>
    </section>

    {/* ═══════════════ CONTACT / CTA ═══════════════ */}
    <section id="contact" className="relative z-10 px-6 py-20 sm:px-10 lg:px-14 mb-10">
      <FadeIn>
        <div className={`mx-auto max-w-6xl ${glass} ${glassHover} p-8 sm:p-12`}>
          <div className="grid gap-8 lg:grid-cols-[1fr_auto] lg:items-end">
            <div>
              <p className="text-xs uppercase tracking-[0.28em] text-purple-400/70" style={{ fontFamily: "'Orbitron', sans-serif" }}>Contact</p>
              <h2 className="mt-4 text-3xl font-semibold text-white sm:text-4xl" style={{ fontFamily: "'Syne', sans-serif" }}>Ready to enter the analyzer workspace?</h2>
              <p className="mt-5 max-w-2xl text-base leading-8 text-purple-200/45">Start with your email and password or continue with Google. Everything after login stays inside the full project workspace.</p>
            </div>
            <Link to="/login">
              <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.97 }}>
                <Button className="rounded-lg border border-purple-400/50 bg-purple-500/25 px-8 py-3 text-sm font-semibold uppercase tracking-[0.16em] text-purple-100 backdrop-blur-sm hover:bg-purple-500/40 transition-all" icon={FiArrowRight}>
                  Open login
                </Button>
              </motion.div>
            </Link>
          </div>
        </div>
      </FadeIn>
    </section>

    {/* ═══════════════ FOOTER ═══════════════ */}
    <footer className="relative z-10 border-t border-purple-500/10 px-6 py-8 sm:px-10">
      <div className="mx-auto max-w-6xl flex flex-col sm:flex-row items-center justify-between gap-4">
        <span className="text-[10px] uppercase tracking-[0.3em] text-purple-400/30" style={{ fontFamily: "'Orbitron', sans-serif" }}>
          © 2026 Quantix — All rights reserved
        </span>
        <span className="text-[10px] tracking-wider text-purple-400/20">Built with intelligence</span>
      </div>
    </footer>
  </div>
);

const Landing = () => (
  <CosmicIntro>
    <LandingContent />
  </CosmicIntro>
);

export default Landing;
