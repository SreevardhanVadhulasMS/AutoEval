import React, { useState, useRef, useCallback, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import './Eval.css';

const API = import.meta.env.VITE_API_URL || 'http://localhost:5000';

const METRICS = [
  { id: 'm1', category: 'A', name: 'Response Speed',         criteria: 'TTFT + total latency in real time' },
  { id: 'm2', category: 'B', name: 'Token Count',            criteria: 'Prompt + completion tokens from API metadata' },
  { id: 'm3', category: 'C', name: 'Hallucination Risk',     criteria: 'LLM-judged hallucination score (0 = safe)' },
  { id: 'm4', category: 'D', name: 'Instruction Adherence',  criteria: 'Rule-based checks on format, length, tone & constraints' },
  { id: 'm5', category: 'E', name: 'Response Consistency',   criteria: 'Output variance across N runs of the same prompt' },
];

const MODEL_COLOR = '#ffffff';

/* ── Score color ─────────────────────────────────────────── */
function scoreColor(s) {
  if (s >= 80) return '#ffffff';
  if (s >= 55) return '#cccccc';
  return '#888888';
}

/* ── Animated bar ────────────────────────────────────────── */
function Bar({ score, color }) {
  const [w, setW] = useState(0);
  useEffect(() => {
    const t = setTimeout(() => setW(score), 60);
    return () => clearTimeout(t);
  }, [score]);
  return (
    <div className="bar-track">
      <div className="bar-fill" style={{ width: `${w}%`, background: color || scoreColor(score) }} />
    </div>
  );
}

/* ── Single model bar ────────────────────────────────────── */
function SingleBar({ label, val, max }) {
  const [w, setW] = useState(0);
  useEffect(() => {
    const safeMax = max > 0 ? max : 1;
    const t = setTimeout(() => {
      setW(Math.min(100, Math.round((val / safeMax) * 100)));
    }, 60);
    return () => clearTimeout(t);
  }, [val, max]);
  return (
    <div className="dual-bar-wrap">
      <div className="dual-bar-row">
        <span className="dual-bar-label">{label}</span>
        <div className="bar-track" style={{ flex: 1 }}>
          <div className="bar-fill" style={{ width: `${w}%`, background: MODEL_COLOR }} />
        </div>
        <span className="dual-bar-val">{val}</span>
      </div>
    </div>
  );
}

/* ── Spinner ─────────────────────────────────────────────── */
function Spin({ size = 16 }) {
  return (
    <svg className="spin" width={size} height={size} viewBox="0 0 24 24"
         fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <circle cx="12" cy="12" r="10" strokeDasharray="40"
              strokeDashoffset="15" opacity="0.25" />
      <path d="M12 2a10 10 0 0 1 10 10" />
    </svg>
  );
}

/* ── Logout icon ─────────────────────────────────────────── */
function LogoutIcon({ size = 14 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none"
         stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
      <polyline points="16 17 21 12 16 7" />
      <line x1="21" y1="12" x2="9" y2="12" />
    </svg>
  );
}

/* ── Build sidebar scores from API result ────────────────── */
function buildSidebarScores(result) {
  if (!result) return {};
  const { groq, metrics: m } = result;
  const totalTokens = groq.promptTokens + groq.completionTokens;
  return {
    A: { type: 'single-bar', val: groq.totalLatency,  max: groq.totalLatency * 1.1, label: 'Groq' },
    B: { type: 'single-bar', val: totalTokens,         max: totalTokens * 1.1,       label: 'Groq' },
    C: { type: 'single', value: m.hallucinationRisk?.groq ?? 0, invert: true },
    D: { type: 'single', value: m.groqAdherence },
    E: null,
  };
}

/* ════════════════════════════════════════════════════════════
   MAIN COMPONENT
════════════════════════════════════════════════════════════ */
export default function Eval() {
  const [prompt,      setPrompt]      = useState('');
  const [phase,       setPhase]       = useState('idle');
  const [result,      setResult]      = useState(null);
  const [consistency, setConsistency] = useState(null);
  const [error,       setError]       = useState('');
  const [runs,        setRuns]        = useState(3);
  const [conLoading,  setConLoading]  = useState(false);
  const [showLogout,  setShowLogout]  = useState(false);
  const taRef = useRef(null);
  const nav   = useNavigate();

  const busy       = phase === 'running';
  const sideScores = buildSidebarScores(result);
  const m          = result?.metrics;

  /* ── Compare ─────────────────────────────────────────── */
  const runEval = useCallback(async () => {
    if (!prompt.trim() || busy) return;
    setPhase('running');
    setError('');
    setResult(null);
    setConsistency(null);
    try {
      const res = await fetch(`${API}/api/eval/compare`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ prompt }),
      });
      if (!res.ok) throw new Error((await res.json()).error || `Server error ${res.status}`);
      setResult(await res.json());
      setPhase('done');
    } catch (e) {
      setError(e.message);
      setPhase('error');
    }
  }, [prompt, busy]);

  /* ── Consistency ─────────────────────────────────────── */
  const runConsistency = useCallback(async () => {
    if (!prompt.trim() || conLoading) return;
    setConLoading(true);
    try {
      const res = await fetch(`${API}/api/eval/consistency`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ prompt, runs }),
      });
      if (!res.ok) throw new Error((await res.json()).error || `Server error ${res.status}`);
      setConsistency(await res.json());
    } catch (e) {
      setError(e.message);
    } finally {
      setConLoading(false);
    }
  }, [prompt, runs, conLoading]);

  const handleKey    = e => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) runEval(); };
  const reset        = () => { setPhase('idle'); setResult(null); setConsistency(null); setError(''); setPrompt(''); };
  const handleLogout = () => { localStorage.removeItem('token'); sessionStorage.clear(); nav('/'); };

  /* ── Sidebar score display for each metric ───────────── */
  function renderSidebarMetric(metric) {
    const sc = sideScores[metric.category];

    if (!sc) {
      return (
        <div key={metric.id} className="sb-metric">
          <div className="sb-metric-row">
            <span className="sb-cat">{metric.category}</span>
            <span className="sb-name">{metric.name}</span>
          </div>
        </div>
      );
    }

    // E — consistency (handled via consistency state)
    if (metric.category === 'E') {
      return (
        <div key={metric.id} className="sb-metric">
          <div className="sb-metric-row">
            <span className="sb-cat">E</span>
            <span className="sb-name">{metric.name}</span>
          </div>
          {consistency && (
            <div className="sb-bars">
              <SingleBar label="Groq" val={consistency.groqConsistency} max={100} />
            </div>
          )}
        </div>
      );
    }

    // Single-bar (A, B)
    if (sc.type === 'single-bar') {
      return (
        <div key={metric.id} className="sb-metric">
          <div className="sb-metric-row">
            <span className="sb-cat">{metric.category}</span>
            <span className="sb-name">{metric.name}</span>
          </div>
          <div className="sb-bars">
            <SingleBar label={sc.label} val={sc.val} max={sc.max} />
          </div>
        </div>
      );
    }

    // Single value (C, D)
    return (
      <div key={metric.id} className="sb-metric">
        <div className="sb-metric-row">
          <span className="sb-cat">{metric.category}</span>
          <span className="sb-name">{metric.name}</span>
          <span className="sb-score" style={{ color: scoreColor(sc.value) }}>
            {sc.value}
          </span>
        </div>
        <div className="sb-bars">
          <Bar
            score={sc.value}
            color={sc.invert
              ? (sc.value < 40 ? '#ffffff' : '#555555')
              : scoreColor(sc.value)}
          />
        </div>
      </div>
    );
  }

  /* ── Render ──────────────────────────────────────────── */
  return (
    <div className="eval-root">

      {/* ── Logout modal ── */}
      {showLogout && (
        <div className="eval-modal-overlay" onClick={() => setShowLogout(false)}>
          <div className="eval-modal" onClick={e => e.stopPropagation()}>
            <div className="eval-modal-icon"><LogoutIcon size={22} /></div>
            <h3 className="eval-modal-title">Sign out?</h3>
            <p className="eval-modal-body">
              You'll need to sign back in to run evaluations.
            </p>
            <div className="eval-modal-actions">
              <button className="eval-modal-cancel" onClick={() => setShowLogout(false)}>
                Cancel
              </button>
              <button className="eval-modal-confirm" onClick={handleLogout}>
                Sign out
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ════════ SIDEBAR ════════ */}
      <aside className="eval-sidebar">
        <div className="eval-sidebar-header">
          <div className="eval-brand">
            <span className="eval-logo-type">AutoEval</span>
          </div>
        </div>

        <div className="eval-sidebar-body">
          <div className="eval-sidebar-label">
            <span>Metrics</span>
            <span className="eval-sidebar-count">5 active</span>
          </div>

          <div className="sb-metric-list">
            {METRICS.map(renderSidebarMetric)}
          </div>

          <div className="sb-legend">
            <div className="sb-legend-item">
              <span className="sb-legend-dot sb-legend-dot--groq" />
              <span>Groq · LLaMA3-70B</span>
            </div>
          </div>
        </div>

        <div className="eval-sidebar-footer">
          <button className="eval-logout-btn" onClick={() => setShowLogout(true)}>
            <LogoutIcon size={14} />
            <span>Sign out</span>
          </button>
        </div>
      </aside>

      {/* ════════ MAIN ════════ */}
      <main className="eval-main">

        {/* ── Topbar ── */}
        <header className="eval-topbar">
          <div className="eval-topbar-left">
            <div className={`eval-status-dot${busy || conLoading ? ' eval-status-dot--busy' : ''}`} />
            <span className="eval-status-text">
              {busy        ? 'RUNNING EVAL…'         :
               conLoading  ? 'TESTING CONSISTENCY…'  :
               phase === 'done'  ? 'EVALUATION COMPLETE'  :
               phase === 'error' ? 'ERROR'               : 'READY'}
            </span>
          </div>
          <div className="eval-topbar-right">
            {m && (
              <span className="eval-overall">
                ADHERENCE&nbsp;
                <strong style={{ color: scoreColor(m.groqAdherence) }}>
                  {m.groqAdherence}
                </strong>
                <span className="eval-overall-denom">%</span>
              </span>
            )}
            {(phase === 'done' || phase === 'error') && (
              <button className="eval-btn-ghost" onClick={reset}>New eval</button>
            )}
          </div>
        </header>

        {/* ── Content ── */}
        <div className="eval-content">

          {/* idle */}
          {phase === 'idle' && (
            <div className="eval-empty">
              <div className="eval-empty-icon">
                <svg width="48" height="48" viewBox="0 0 24 24" fill="none"
                     stroke="currentColor" strokeWidth="1.5">
                  <path d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0
                           002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2
                           2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                  <line x1="9" y1="12" x2="15" y2="12" />
                  <line x1="9" y1="16" x2="13" y2="16" />
                </svg>
              </div>
              <h2 className="eval-empty-title">Evaluate Groq live</h2>
              <p className="eval-empty-sub">
                Enter a prompt to run Groq (LLaMA 3 70B) and score it
                across 5 evaluation metrics in real time.
              </p>
            </div>
          )}

          {/* loading */}
          {busy && (
            <div className="eval-loading">
              <div className="eval-loading-status">
                <Spin size={14} />
                <span>Running Groq evaluation…</span>
              </div>
              <div className="eval-loading-bars">
                {Array.from({ length: 10 }).map((_, i) => (
                  <div key={i} className="eval-loading-bar"
                       style={{ animationDelay: `${i * 80}ms` }} />
                ))}
              </div>
            </div>
          )}

          {/* error */}
          {phase === 'error' && !busy && (
            <div className="eval-error">{error}</div>
          )}

          {/* results */}
          {phase === 'done' && result && (
            <div className="eval-results">

              {/* Prompt */}
              <div className="eval-result-block">
                <div className="eval-section-label">PROMPT</div>
                <div className="eval-prompt-bubble">{prompt}</div>
              </div>

              {/* A + B */}
              <div className="eval-result-block">
                <div className="eval-section-label">SPEED & TOKENS</div>
                <div className="eval-metric-grid">

                  <div className="eval-metric-tile">
                    <div className="eval-tile-header">
                      <span className="eval-tile-cat">A</span>
                      <span className="eval-tile-name">Response Speed</span>
                    </div>
                    <div className="eval-tile-body">
                      <SingleBar label="Groq" val={result.groq.totalLatency} max={result.groq.totalLatency * 1.1} />
                      <div className="eval-ttft-row">
                        <span>TTFT: <strong>{result.groq.ttft}ms</strong></span>
                        <span>Total: <strong>{result.groq.totalLatency}ms</strong></span>
                      </div>
                    </div>
                  </div>

                  <div className="eval-metric-tile">
                    <div className="eval-tile-header">
                      <span className="eval-tile-cat">B</span>
                      <span className="eval-tile-name">Token Count</span>
                    </div>
                    <div className="eval-tile-body">
                      <SingleBar
                        label="Groq"
                        val={m.groqTotalTokens}
                        max={m.groqTotalTokens * 1.1}
                      />
                      <div className="eval-token-sub">
                        <span>Prompt: {result.groq.promptTokens}</span>
                        <span>Completion: {result.groq.completionTokens}</span>
                      </div>
                    </div>
                  </div>

                </div>
              </div>

              {/* C + D */}
              <div className="eval-result-block">
                <div className="eval-section-label">RELIABILITY METRICS</div>
                <div className="eval-metric-grid">

                  <div className="eval-metric-tile">
                    <div className="eval-tile-header">
                      <span className="eval-tile-cat">C</span>
                      <span className="eval-tile-name">Hallucination Risk</span>
                    </div>
                    <div className="eval-tile-body">
                      <div className="eval-big-score"
                           style={{ color: m.hallucinationRisk?.groq < 40 ? '#ffffff' : '#888888' }}>
                        {m.hallucinationRisk?.groq ?? 0}
                        <span className="eval-big-denom">%</span>
                      </div>
                      <Bar
                        score={m.hallucinationRisk?.groq ?? 0}
                        color={(m.hallucinationRisk?.groq ?? 0) < 40 ? '#ffffff' : '#555555'}
                      />
                      <p className="eval-tile-desc">
                        LLM-judged score — lower is better.
                      </p>
                    </div>
                  </div>

                  <div className="eval-metric-tile">
                    <div className="eval-tile-header">
                      <span className="eval-tile-cat">D</span>
                      <span className="eval-tile-name">Instruction Adherence</span>
                    </div>
                    <div className="eval-tile-body">
                      <div className="eval-big-score"
                           style={{ color: scoreColor(m.groqAdherence) }}>
                        {m.groqAdherence}
                        <span className="eval-big-denom">%</span>
                      </div>
                      <Bar score={m.groqAdherence} />
                      <p className="eval-tile-desc">
                        Rule-based checks on format, length, tone, and constraints.
                      </p>
                    </div>
                  </div>

                </div>
              </div>

              {/* E */}
              <div className="eval-result-block">
                <div className="eval-section-label-row">
                  <span className="eval-section-label">RESPONSE CONSISTENCY — E</span>
                  <div className="eval-con-controls">
                    <select
                      className="eval-runs-select"
                      value={runs}
                      onChange={e => setRuns(Number(e.target.value))}
                      disabled={conLoading}
                    >
                      {[2, 3, 4, 5].map(n => (
                        <option key={n} value={n}>{n} runs</option>
                      ))}
                    </select>
                    <button
                      className="eval-btn-ghost eval-con-btn"
                      onClick={runConsistency}
                      disabled={conLoading}
                    >
                      {conLoading && <Spin size={11} />}
                      {conLoading ? 'Testing…' : 'Test consistency →'}
                    </button>
                  </div>
                </div>
                <div className="eval-score-card" style={{ marginTop: 12 }}>
                  {consistency ? (
                    <>
                      <SingleBar label="Groq" val={consistency.groqConsistency} max={100} />
                      <p className="eval-tile-desc" style={{ marginTop: 12 }}>
                        Average pairwise overlap across {consistency.runs} runs.
                        Higher = more consistent.
                      </p>
                    </>
                  ) : (
                    <p className="eval-tile-desc eval-tile-desc--muted">
                      Click "Test consistency" above to measure output variance
                      across multiple runs of the same prompt.
                    </p>
                  )}
                </div>
              </div>

              {/* Model response */}
              <div className="eval-result-block">
                <div className="eval-section-label">MODEL RESPONSE</div>
                <div
                  className="eval-response-card"
                  style={{ '--model-accent': MODEL_COLOR }}
                >
                  <div className="eval-response-card-header">
                    <div className="eval-model-dot" />
                    <span className="eval-model-label">Groq · LLaMA3-70B</span>
                  </div>
                  <div className="eval-response-stats">
                    <div className="eval-stat">
                      <span>TTFT</span>
                      <strong>{result.groq.ttft}ms</strong>
                    </div>
                    <div className="eval-stat">
                      <span>Latency</span>
                      <strong>{result.groq.totalLatency}ms</strong>
                    </div>
                    <div className="eval-stat">
                      <span>Tokens</span>
                      <strong>{result.groq.promptTokens + result.groq.completionTokens}</strong>
                    </div>
                    <div className="eval-stat">
                      <span>Adherence</span>
                      <strong>{m.groqAdherence}%</strong>
                    </div>
                  </div>
                  <div className="eval-response-body">{result.groq.response}</div>
                </div>
              </div>

            </div>
          )}
        </div>

        {/* ── Input ── */}
        <div className="eval-input-wrap">
          <textarea
            ref={taRef}
            className="eval-textarea"
            value={prompt}
            onChange={e => setPrompt(e.target.value)}
            onKeyDown={handleKey}
            placeholder="Enter a prompt to evaluate… (⌘↵ to run)"
            rows={3}
            disabled={busy}
          />
          <div className="eval-input-footer">
            <span className="eval-input-hint">5 metrics active · Groq LLaMA3-70B</span>
            <button
              className={`eval-run-btn${busy || !prompt.trim() ? ' eval-run-btn--disabled' : ''}`}
              onClick={runEval}
              disabled={busy || !prompt.trim()}
            >
              {busy && <Spin size={13} />}
              {busy ? 'Running…' : 'Run eval →'}
            </button>
          </div>
          <div className="eval-powered-by">
            Powered by Groq · Scored across 5 evaluation metrics
          </div>
        </div>

      </main>
    </div>
  );
}