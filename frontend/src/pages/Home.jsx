import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import './Home.css';

/* ── Logo SVG ────────────────────────────────────────────── */
const Logo = ({ size = 24 }) => (
  <svg width={size} height={size} viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg">
    <polygon points="20,2 38,20 20,38 2,20" fill="#000" stroke="rgba(255,255,255,0.08)" strokeWidth="1" />
    <path d="M20 3L14 13H26L20 3Z" fill="#8b82e8" opacity="0.9" />
    <path d="M37 20L27 14V26L37 20Z" fill="#d4900a" opacity="0.9" />
    <path d="M20 37L26 27H14L20 37Z" fill="#22b585" opacity="0.9" />
    <path d="M3 20L13 26V14L3 20Z" fill="#e0623a" opacity="0.9" />
    <circle cx="20" cy="20" r="3.5" fill="#edecea" />
  </svg>
);

/* ── Category icons ──────────────────────────────────────── */
const CatIcon = ({ id }) => {
  const icons = {
    A: (
      <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.3" width="18" height="18">
        <path d="M8 2v4l2.5 2.5" strokeLinecap="round" />
        <circle cx="8" cy="8" r="6" />
      </svg>
    ),
    B: (
      <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.3" width="18" height="18">
        <rect x="2" y="5" width="5" height="8" rx="1" />
        <rect x="9" y="2" width="5" height="11" rx="1" />
      </svg>
    ),
    C: (
      <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.3" width="18" height="18">
        <circle cx="8" cy="8" r="2" />
        <path d="M8 2v2M8 12v2M2 8h2M12 8h2" strokeLinecap="round" />
        <path d="M4.2 4.2l1.4 1.4M10.4 10.4l1.4 1.4M4.2 11.8l1.4-1.4M10.4 5.6l1.4-1.4" strokeLinecap="round" />
      </svg>
    ),
    D: (
      <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.3" width="18" height="18">
        <path d="M3 4h10M3 8h7M3 12h5" strokeLinecap="round" />
      </svg>
    ),
    E: (
      <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.3" width="18" height="18">
        <path d="M2 8h3l2-5 2 10 2-5h3" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    ),
  };
  return icons[id] || null;
};

/* ── Data ────────────────────────────────────────────────── */
const CATEGORIES = [
  {
    id: 'A', label: 'Speed', tagline: 'Real-time latency measurement',
    metrics: [
      { n: 1, name: 'Response Speed', sub: 'TTFT + total latency measured in real time via streaming API' },
    ],
  },
  {
    id: 'B', label: 'Tokens Used', tagline: 'Efficiency & verbosity',
    metrics: [
      { n: 2, name: 'Token Count', sub: 'Prompt + completion tokens from Groq API metadata' },
    ],
  },
  {
    id: 'C', label: 'Hallucination Rate', tagline: 'Fact reliability',
    metrics: [
      { n: 3, name: 'Hallucination Detection', sub: 'LLM-judged hallucination score — lower is safer' },
    ],
  },
  {
    id: 'D', label: 'Instruction Adherence', tagline: 'Format & constraint compliance',
    metrics: [
      { n: 4, name: 'Instruction Following', sub: 'Rule-based checks on format, length, tone & constraints' },
    ],
  },
  {
    id: 'E', label: 'Consistency', tagline: 'Reliability across runs',
    metrics: [
      { n: 5, name: 'Response Consistency', sub: 'Output variance across N runs of the same prompt' },
    ],
  },
];

const STEPS = [
  {
    num: '01', title: 'Write your prompt',
    desc: 'Enter any test prompt directly in the eval runner. Your prompt is sent to Groq (LLaMA 3.3 70B) and processed in real time via streaming.',
  },
  {
    num: '02', title: 'Groq responds',
    desc: 'LLaMA 3.3 70B via Groq generates a response with full streaming — capturing time-to-first-token, total latency, and token usage live.',
  },
  {
    num: '03', title: 'Five metrics scored',
    desc: 'Speed, tokens, hallucination risk, instruction adherence, and consistency are all scored — using LLM-as-judge and statistical methods.',
  },
];

const PILLARS = [
  { val: '5',    label: 'Metrics' },
  { val: '1',    label: 'Model' },
  { val: 'Free', label: 'API only' },
  { val: '<2s',  label: 'Avg eval time' },
];

const SCORES = [
  { label: 'Speed',              val: 96 },
  { label: 'Token efficiency',   val: 84 },
  { label: 'Hallucination risk', val: 91 },
  { label: 'Instr. adherence',   val: 88 },
  { label: 'Consistency',        val: 87 },
];

const FEATURES = [
  { title: 'Groq streaming',            desc: '— LLaMA 3.3 70B responds via real-time streaming, capturing TTFT and latency live.' },
  { title: 'LLM-judged scoring',        desc: '— hallucination risk and instruction adherence are scored by the model itself at temperature 0.' },
  { title: 'Statistical consistency',   desc: '— re-run the same prompt N times and measure output variance using cosine word overlap.' },
  { title: 'No external judge bias',    desc: '— scoring uses the same model that answered, keeping evaluation self-contained.' },
];

/* ── Floating particles ──────────────────────────────────── */
function Particles() {
  const [particles, setParticles] = useState([]);

  useEffect(() => {
    let id = 0;
    const spawn = () => {
      const pid = id++;
      const p = {
        id: pid,
        size: 2 + Math.random() * 3,
        left: 10 + Math.random() * 80,
        dur: 3 + Math.random() * 4,
        delay: Math.random() * 1.5,
      };
      setParticles(prev => [...prev, p]);
      setTimeout(() => setParticles(prev => prev.filter(x => x.id !== pid)), (p.dur + p.delay + 1) * 1000);
    };
    for (let i = 0; i < 6; i++) setTimeout(spawn, i * 300);
    const interval = setInterval(spawn, 700);
    return () => clearInterval(interval);
  }, []);

  return (
    <>
      {particles.map(p => (
        <div
          key={p.id}
          className="particle"
          style={{
            width: p.size,
            height: p.size,
            left: `${p.left}%`,
            animationDuration: `${p.dur}s`,
            animationDelay: `${p.delay}s`,
          }}
        />
      ))}
    </>
  );
}

/* ── Animated hero bottom ────────────────────────────────── */
function HeroBottom() {
  const ref = useRef(null);
  const [visible, setVisible] = useState(false);
  const [barsGo, setBarsGo] = useState(false);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          setTimeout(() => setBarsGo(true), 450);
          observer.disconnect();
        }
      },
      { threshold: 0.15 }
    );
    if (ref.current) observer.observe(ref.current);
    return () => observer.disconnect();
  }, []);

  return (
    <div className="hero-inner" ref={ref}>
      <div className="hero-bottom">

        {/* ── Left column ── */}
        <div className="hero-left">
          <div className={`pillars-wrap${visible ? ' pillars-wrap--visible' : ''}`}>
            <div className="pillars">
              {PILLARS.map((p, i) => (
                <React.Fragment key={p.label}>
                  <div className="pillar">
                    <span className="pillar-val">{p.val}</span>
                    <span className="pillar-label">{p.label}</span>
                  </div>
                  {i < PILLARS.length - 1 && <div className="pillar-div" />}
                </React.Fragment>
              ))}
            </div>
          </div>

          <ul className="feat-list">
            {FEATURES.map((f, i) => (
              <li
                key={f.title}
                className={`feat-item${visible ? ' feat-item--visible' : ''}`}
                style={{ transitionDelay: visible ? `${200 + i * 110}ms` : '0ms' }}
              >
                <span className="feat-dot" />
                <p className="feat-text">
                  <strong>{f.title}</strong> {f.desc}
                </p>
              </li>
            ))}
          </ul>
        </div>

        {/* ── Right column: score card ── */}
        <div className={`hero-score-wrap${visible ? ' hero-score-wrap--visible' : ''}`}>
          <div className="hero-score-card">
            <div className="score-card-header">
              <span className="score-card-dot" />
              <span>Live eval result · Groq</span>
            </div>
            <div className="score-bars">
              {SCORES.map((s, i) => (
                <div className="score-row" key={s.label}>
                  <span className="score-label">{s.label}</span>
                  <div className="score-track">
                    <div
                      className={`score-fill${barsGo ? ' score-fill--visible' : ''}`}
                      style={{
                        '--target-w': `${s.val}%`,
                        transitionDelay: barsGo ? `${i * 80}ms` : '0ms',
                      }}
                    />
                  </div>
                  <span className="score-val">{s.val}</span>
                </div>
              ))}
            </div>
            <div className="score-overall">
              <span>Overall score</span>
              <span className="score-overall-val">89.2 / 100</span>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}

/* ── Home ────────────────────────────────────────────────── */
export default function Home() {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <div className="home">

      {/* ── Navbar ── */}
      <nav className="nav">
        <div className="nav-inner">
          <Link to="/" className="nav-logo">
            <Logo size={24} />
            <span className="nav-brand">AutoEval</span>
          </Link>
          <div className={`nav-links${menuOpen ? ' nav-links--open' : ''}`}>
            <a href="#metrics"      onClick={() => setMenuOpen(false)}>Metrics</a>
            <a href="#how-it-works" onClick={() => setMenuOpen(false)}>How it works</a>
          </div>
          <Link to="/auth" className="nav-cta" onClick={() => setMenuOpen(false)}>
            Start evaluating →
          </Link>
          <button className="nav-hamburger" onClick={() => setMenuOpen(o => !o)} aria-label="Toggle menu">
            <span /><span /><span />
          </button>
        </div>
      </nav>

      {/* ── Hero ── */}
      <section className="hero">
        <div className="hero-glow hero-glow--a" aria-hidden="true" />
        <div className="hero-glow hero-glow--b" aria-hidden="true" />
        <div className="hero-glow hero-glow--c" aria-hidden="true" />
        <div className="hero-light-line" aria-hidden="true" />
        <Particles />

        <div className="hero-top">
          <div className="hero-badge">
            <span className="hero-badge-pulse" />
            Groq · LLaMA 3.3 70B · 5 metrics · real-time
          </div>
          <h1 className="hero-title">
            Evaluate AI <br />
          </h1>
          <p className="hero-sub">
            AutoEval runs your prompt through Groq's LLaMA 3.3 70B —
            scoring speed, token usage, hallucination risk, instruction adherence,
            and consistency in real time.
          </p>
          <div className="hero-actions">
            <Link to="/auth" className="btn btn--primary">Run your first eval →</Link>
            <a href="#metrics" className="btn btn--ghost">Explore metrics</a>
          </div>
        </div>

        <HeroBottom />
      </section>

      {/* ── Categories ── */}
      <section className="categories" id="metrics">
        <div className="section-inner">
          <header className="section-header">
            <span className="section-tag">5 metrics · Groq LLaMA 3.3 70B · real-time</span>
            <h2 className="section-title">Complete evaluation coverage</h2>
            <p className="section-sub">
              Every dimension that matters — measured in real time against a single, fast, powerful model.
            </p>
          </header>
          <div className="cat-grid">
            {CATEGORIES.map(cat => (
              <article className="cat-card" key={cat.id}>
                <div className="cat-card-top">
                  <span className="cat-id">{cat.id}</span>
                  <div className="cat-icon-wrap" style={{ color: 'var(--acc)' }}>
                    <CatIcon id={cat.id} />
                  </div>
                </div>
                <h3 className="cat-name">{cat.label}</h3>
                <p className="cat-tagline">{cat.tagline}</p>
                <ul className="cat-list">
                  {cat.metrics.map(m => (
                    <li className="cat-item" key={m.n}>
                      <span className="cat-num">{String(m.n).padStart(2, '0')}</span>
                      <div className="cat-item-text">
                        <span className="cat-item-name">{m.name}</span>
                        <span className="cat-item-sub">{m.sub}</span>
                      </div>
                    </li>
                  ))}
                </ul>
                <div className="cat-footer">
                  <span className="cat-count">{cat.metrics.length} metric{cat.metrics.length > 1 ? 's' : ''}</span>
                  <span className="cat-arrow">→</span>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* ── How it works ── */}
      <section className="how" id="how-it-works">
        <div className="section-inner">
          <header className="section-header">
            <span className="section-tag">Workflow</span>
            <h2 className="section-title">One model. Five scores. One verdict.</h2>
          </header>
          <div className="steps">
            {STEPS.map((step, i) => (
              <div className="step" key={step.num}>
                <div className="step-left">
                  <span className="step-num">{step.num}</span>
                  {i < STEPS.length - 1 && <div className="step-line" />}
                </div>
                <div className="step-body">
                  <h3 className="step-title">{step.title}</h3>
                  <p className="step-desc">{step.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── CTA ── */}
      <section className="cta">
        <div className="section-inner">
          <div className="cta-box">
            <div className="cta-glow" aria-hidden="true" />
            <span className="section-tag">Get started</span>
            <h2 className="cta-title">Ready to evaluate?</h2>
            <p className="cta-sub">One prompt. One model. Five scores. No bias.</p>
            <Link to="/auth" className="btn btn--primary btn--lg" style={{ position: 'relative' }}>
              Launch eval runner →
            </Link>
          </div>
        </div>
      </section>

      {/* ── Footer ── */}
      <footer className="footer">
        <div className="footer-inner">
          <Link to="/" className="nav-logo">
            <Logo size={16} />
            <span className="nav-brand" style={{ fontSize: 13 }}>AutoEval</span>
          </Link>
          <p className="footer-copy">© 2025 AutoEval</p>
        </div>
      </footer>

    </div>
  );
}