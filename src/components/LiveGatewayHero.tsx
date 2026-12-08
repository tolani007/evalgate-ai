import { useEffect, useState } from 'react';
import { WORKFLOW_PRESETS, type WorkflowPreset } from '../lib/economics';
import { formatCurrencyPrecise, formatMultiple, formatPercent } from '../lib/format';
import { useCompactViewport } from '../lib/useCompactViewport';

export interface LiveGatewayHeroProps {
  gateActive: boolean;
  workflowId: WorkflowPreset['id'];
  modeledMoic: number;
  modeledYear2ArrCompact: string;
  onToggleGate: (active: boolean) => void;
  onSelectWorkflow: (id: WorkflowPreset['id']) => void;
  onOpenBriefingModal: () => void;
  onAnnounce: (message: string) => void;
}

const ONE_LINE_SWAP_CMD = 'export OPENAI_BASE_URL="https://gate.evalgate.ai/v1"';
const DIRECT_API_CMD = 'export OPENAI_BASE_URL="https://api.openai.com/v1"';

export function LiveGatewayHero({
  gateActive,
  workflowId,
  modeledMoic,
  modeledYear2ArrCompact,
  onToggleGate,
  onSelectWorkflow,
  onOpenBriefingModal,
  onAnnounce,
}: LiveGatewayHeroProps) {
  const isCompact = useCompactViewport(560);
  const workflow = WORKFLOW_PRESETS.find((w) => w.id === workflowId) ?? WORKFLOW_PRESETS[0];
  const [activeStepIndex, setActiveStepIndex] = useState(0);
  const [isAutoPlaying, setIsAutoPlaying] = useState(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return false;
    }
    return !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });
  const [copiedSnippet, setCopiedSnippet] = useState(false);

  useEffect(() => {
    if (!isAutoPlaying) return;
    const timer = window.setInterval(() => {
      setActiveStepIndex((prev) => (prev + 1) % workflow.calls.length);
    }, 2800);
    return () => window.clearInterval(timer);
  }, [isAutoPlaying, workflow.calls.length]);

  const totalDirectCost = workflow.calls.reduce((acc, c) => acc + c.directCostUsd, 0);
  const totalGatedCost = workflow.calls.reduce((acc, c) => acc + c.gatedCostUsd, 0);
  const activeTotalCost = gateActive ? totalGatedCost : totalDirectCost;
  const traceSavingsPct =
    totalDirectCost > 0 ? ((totalDirectCost - activeTotalCost) / totalDirectCost) * 100 : 0;

  const selectedCall = workflow.calls[activeStepIndex] ?? workflow.calls[0];
  const selectedTurnSavedPct =
    selectedCall.directCostUsd > 0
      ? ((selectedCall.directCostUsd - selectedCall.gatedCostUsd) / selectedCall.directCostUsd) *
        100
      : 0;

  const handleCopySnippet = async () => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(ONE_LINE_SWAP_CMD);
      }
      setCopiedSnippet(true);
      onAnnounce('Copied one-line BASE_URL deployment command to clipboard.');
      window.setTimeout(() => setCopiedSnippet(false), 2200);
    } catch {
      onAnnounce('Copy unavailable in this browser context.');
    }
  };

  const turnVerdictHeadline = gateActive
    ? selectedCall.taskType === 'frontier'
      ? 'Frontier Quality Protected (0% Accuracy Risk)'
      : `EvalGate Saves ${formatCurrencyPrecise(
          selectedCall.directCostUsd - selectedCall.gatedCostUsd
        )} (-${formatPercent(selectedTurnSavedPct, 1)}) & ${
          selectedCall.directLatencyMs - selectedCall.gatedLatencyMs
        } ms`
    : selectedCall.taskType === 'loop'
      ? `Unprotected Loop Burn: +${formatCurrencyPrecise(selectedCall.directCostUsd)} Wasted (${selectedCall.directLatencyMs} ms Stalled)`
      : selectedCall.taskType === 'routine'
        ? `Unrouted Overpay: +${formatCurrencyPrecise(
            selectedCall.directCostUsd - selectedCall.gatedCostUsd
          )} Excess Spend (0 Rubric Evals)`
        : `Unverified Direct Call: ${formatCurrencyPrecise(
            selectedCall.directCostUsd
          )} Billed (0 Evals / No COGS Tag)`;

  return (
    <section className="eg-hero" aria-labelledby="hero-heading">
      <div className="eg-container">
        <div className="eg-hero-grid">
          {/* Left Column: Investor Pitch Narrative */}
          <div>
            <div className="eg-status-badge">
              <span className="eg-pulse-dot" aria-hidden="true" />
              <span>Raising $500K Pre-Seed &middot; Dec 2026 Briefing</span>
            </div>

            <h1 id="hero-heading" tabIndex={-1} className="eg-h1">
              Cut Enterprise AI Agent Token Bills by 50%+ Without Losing Accuracy
            </h1>

            <p className="eg-lead">
              <span translate="no">EvalGate AI</span> is the eval-verified AI FinOps and
              loop-breaker gateway. Engineering teams connect in 2&nbsp;minutes via a one-line{' '}
              <code className="mono" translate="no">
                BASE_URL
              </code>{' '}
              swap to halt runaway multi-agent retry loops in flight, attribute per-tenant COGS, and
              route 70% of routine sub-calls to 10x cheaper models at verified rubric parity.
            </p>

            <div className="eg-hero-actions">
              <a href="#investor-returns" className="eg-btn eg-btn-primary">
                Model 2-Year Investor Return
              </a>
              <button
                type="button"
                className="eg-btn eg-btn-secondary"
                onClick={onOpenBriefingModal}
              >
                Schedule 15-Min Intro &amp; Data Room
              </button>
              <a
                href="./EvalGate_AI_Pre_Seed_Overview_Deck.pdf"
                download="EvalGate_AI_Pre_Seed_Overview_Deck.pdf"
                className="eg-btn eg-btn-secondary"
              >
                Download 5-Slide Deck (PDF)
              </a>
            </div>

            <div className="eg-thesis-strip">
              <div className="eg-thesis-stat">
                <div className="eg-thesis-val">Week 1 ROI</div>
                <div className="eg-thesis-lbl">
                  Self-funding: $1.5K/mo + 20% of verified API savings
                </div>
              </div>
              <div className="eg-thesis-stat">
                <div className="eg-thesis-val">12–17 Logos</div>
                <div className="eg-thesis-lbl">
                  Crosses $1.0M+ ARR ($60K–$84K ACV at ~90% GM)
                </div>
              </div>
              <div className="eg-thesis-stat">
                <div className="eg-thesis-val" style={{ color: 'var(--eg-emerald)' }}>
                  {formatMultiple(modeledMoic)} MOIC
                </div>
                <div className="eg-thesis-lbl">
                  Modeled 24-month stake ({modeledYear2ArrCompact})
                </div>
              </div>
            </div>
          </div>

          {/* Right Column: Live Interactive Gateway & Loop-Breaker Simulator */}
          <div
            className={`eg-gate-console eg-dark-surface ${
              gateActive ? 'is-gated' : 'is-unprotected'
            }`}
          >
            <div className="eg-gate-header">
              <div>
                <div style={{ fontSize: '0.75rem', color: 'var(--eg-slate-muted)', fontWeight: 600 }}>
                  Interactive Inference Proxy Comparison
                </div>
                <div style={{ fontWeight: 700, fontSize: '0.95rem' }}>
                  {gateActive
                    ? 'EvalGate Control Plane Active (<8ms overhead)'
                    : 'Direct Provider Billing (Unprotected Baseline)'}
                </div>
              </div>

              <div className="eg-mode-switch" role="group" aria-label="Gateway routing mode">
                <button
                  type="button"
                  className="eg-mode-btn mode-gated"
                  aria-pressed={gateActive}
                  onClick={() => onToggleGate(true)}
                >
                  EvalGate Proxy
                </button>
                <button
                  type="button"
                  className="eg-mode-btn mode-direct"
                  aria-pressed={!gateActive}
                  onClick={() => onToggleGate(false)}
                >
                  Direct API (No Gate)
                </button>
              </div>
            </div>

            {/* Above-the-Fold Telemetry Rollup */}
            <div className="eg-gate-summary">
              <div>
                <div className="eg-gate-kpi-lbl">4-Call Trace Spend</div>
                <div className="eg-gate-kpi-val">{formatCurrencyPrecise(activeTotalCost)}</div>
              </div>
              <div>
                <div className="eg-gate-kpi-lbl">Verified Cost Cut</div>
                <div
                  className="eg-gate-kpi-val"
                  style={{
                    color: gateActive ? 'var(--eg-emerald-bright)' : 'var(--eg-vermilion-bright)',
                  }}
                >
                  {gateActive ? `-${formatPercent(traceSavingsPct, 1)}` : '0.0%'}
                </div>
              </div>
              <div>
                <div className="eg-gate-kpi-lbl">Task Rubric Parity</div>
                <div
                  className="eg-gate-kpi-val"
                  style={{
                    color: gateActive ? 'var(--eg-emerald-bright)' : 'var(--eg-vermilion-bright)',
                    fontSize: gateActive ? undefined : '0.88rem',
                  }}
                >
                  {gateActive ? '100.0%' : 'Unverified (0 Evals)'}
                </div>
              </div>
              <div>
                <div className="eg-gate-kpi-lbl">Proxy Overhead</div>
                <div className="eg-gate-kpi-val">{gateActive ? '+6.4 ms' : 'N/A'}</div>
              </div>
            </div>

            {/* 1-Line BASE_URL Swap Snippet (Exact Match with Clipboard Copy) */}
            <div className="eg-code-swap">
              <div className="eg-code-line" translate="no">
                {gateActive ? (
                  <>
                    <span className="eg-code-del">- {DIRECT_API_CMD}</span>
                    <span className="eg-code-add">+ {ONE_LINE_SWAP_CMD}</span>
                  </>
                ) : (
                  <>
                    <span
                      style={{
                        color: 'var(--eg-vermilion-bright)',
                        display: 'block',
                        fontWeight: 600,
                      }}
                    >
                      {DIRECT_API_CMD}
                    </span>
                    <span
                      style={{
                        color: 'var(--eg-slate-muted)',
                        display: 'block',
                        fontSize: '0.73rem',
                      }}
                    >
                      # Unprotected: 100% frontier rates + runaway retry loops
                    </span>
                  </>
                )}
              </div>
              <button
                type="button"
                className="eg-btn eg-btn-slate eg-btn-sm"
                onClick={handleCopySnippet}
              >
                {copiedSnippet ? 'Copied' : 'Copy 1-Line Swap'}
              </button>
            </div>

            {/* Workflow Preset Bar + Stream Controls */}
            <div className="eg-workflow-bar">
              <div className="eg-pill-group" role="group" aria-label="Enterprise agent workload">
                {WORKFLOW_PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    className="eg-pill-btn"
                    aria-pressed={workflow.id === preset.id}
                    onClick={() => {
                      onSelectWorkflow(preset.id);
                      setActiveStepIndex(0);
                    }}
                  >
                    {preset.name}
                  </button>
                ))}
              </div>

              <div style={{ display: 'flex', gap: '0.35rem' }}>
                <button
                  type="button"
                  className="eg-pill-btn"
                  onClick={() =>
                    setActiveStepIndex((prev) => (prev + 1) % workflow.calls.length)
                  }
                >
                  Step Turn
                </button>
                <button
                  type="button"
                  className="eg-pill-btn"
                  onClick={() => setIsAutoPlaying((prev) => !prev)}
                >
                  {isAutoPlaying ? 'Pause Stream' : 'Resume Stream'}
                </button>
              </div>
            </div>

            {/* Responsive SVG Routing Split Diagram */}
            <div className="eg-flow-diagram">
              {isCompact ? (
                <svg
                  className="eg-chart-svg"
                  viewBox="0 0 304 196"
                  role="img"
                  aria-label={
                    gateActive
                      ? 'EvalGate traffic split: runaway retry loops halted in gate, 70 percent routine sub-calls routed to 10x cheaper fast or sovereign models, 30 percent complex reasoning preserved on frontier models.'
                      : 'Unprotected direct API flow: 100 percent of calls including cyclic retry loops billed at frontier reasoning rates.'
                  }
                >
                  {/* Top Source Node */}
                  <rect
                    x="10"
                    y="6"
                    width="284"
                    height="36"
                    rx="7"
                    fill="#172542"
                    stroke="#38BDF8"
                    strokeWidth="1.3"
                  />
                  <text x="22" y="28" fill="#F8FAFC" fontSize="11.5" fontWeight="700">
                    MCP / SDK Agents
                  </text>
                  <text
                    x="282"
                    y="28"
                    textAnchor="end"
                    fill="#A3B3C9"
                    fontSize="10.5"
                    fontFamily="IBM Plex Mono, monospace"
                  >
                    {workflow.monthlyRequests}
                  </text>

                  {/* Down Arrow Source -> Gate */}
                  <line x1="152" y1="42" x2="152" y2="55" stroke="#38BDF8" strokeWidth="2.2" />
                  <polygon points="152,60 147.5,53 156.5,53" fill="#38BDF8" />

                  {/* Center Gate Node */}
                  <rect
                    x="10"
                    y="62"
                    width="284"
                    height="46"
                    rx="8"
                    fill={gateActive ? '#0A192E' : '#2A1219'}
                    stroke={gateActive ? '#10B981' : '#F87171'}
                    strokeWidth="1.7"
                  />
                  <text
                    x="22"
                    y="81"
                    fill={gateActive ? '#6EE7B7' : '#FCA5A5'}
                    fontSize="10.5"
                    fontWeight="700"
                    fontFamily="IBM Plex Mono, monospace"
                  >
                    {gateActive ? 'EvalGate Proxy (<8ms)' : 'Bypassed (No Gate)'}
                  </text>
                  <text x="22" y="98" fill="#F8FAFC" fontSize="11" fontWeight="700">
                    {gateActive
                      ? 'Loop Breaker + 5% Shadow Judge'
                      : 'Zero Loop Guard · Zero Rubric Evals'}
                  </text>

                  {/* Down Arrow Gate -> Outcomes */}
                  <line
                    x1="152"
                    y1="108"
                    x2="152"
                    y2="121"
                    stroke={gateActive ? '#10B981' : '#F87171'}
                    strokeWidth="2.2"
                  />
                  <polygon
                    points="152,126 147.5,119 156.5,119"
                    fill={gateActive ? '#10B981' : '#F87171'}
                  />

                  {gateActive ? (
                    <g>
                      <rect
                        x="10"
                        y="128"
                        width="138"
                        height="28"
                        rx="6"
                        fill="rgba(239, 68, 68, 0.16)"
                        stroke="#F87171"
                        strokeWidth="1.1"
                      />
                      <text x="18" y="146" fill="#FCA5A5" fontSize="10.5" fontWeight="700">
                        Loops Halted ($0)
                      </text>

                      <rect
                        x="156"
                        y="128"
                        width="138"
                        height="28"
                        rx="6"
                        fill="rgba(56, 189, 248, 0.14)"
                        stroke="#38BDF8"
                        strokeWidth="1.1"
                      />
                      <text x="164" y="146" fill="#7DD3FC" fontSize="10.5" fontWeight="700">
                        30% Frontier Tier
                      </text>

                      <rect
                        x="10"
                        y="162"
                        width="284"
                        height="28"
                        rx="6"
                        fill="rgba(16, 185, 129, 0.16)"
                        stroke="#10B981"
                        strokeWidth="1.4"
                      />
                      <text x="152" y="180" textAnchor="middle" fill="#6EE7B7" fontSize="11" fontWeight="700">
                        70% Fast / Sovereign (10x Cost Cut)
                      </text>
                    </g>
                  ) : (
                    <g>
                      <rect
                        x="10"
                        y="130"
                        width="284"
                        height="52"
                        rx="8"
                        fill="rgba(239, 68, 68, 0.18)"
                        stroke="#F87171"
                        strokeWidth="1.5"
                      />
                      <text x="22" y="152" fill="#FCA5A5" fontSize="11.5" fontWeight="700">
                        100% Unthrottled Frontier Billing
                      </text>
                      <text x="22" y="170" fill="#F8FAFC" fontSize="10.5">
                        Retry loops + routine calls pay max rate
                      </text>
                    </g>
                  )}
                </svg>
              ) : (
                <svg
                  className="eg-chart-svg"
                  viewBox="0 0 600 108"
                  role="img"
                  aria-label={
                    gateActive
                      ? 'EvalGate traffic split: runaway retry loops halted in gate, 70 percent routine sub-calls routed to 10x cheaper fast or sovereign models, 30 percent complex reasoning preserved on frontier models.'
                      : 'Unprotected direct API flow: 100 percent of calls including cyclic retry loops billed at frontier reasoning rates.'
                  }
                >
                  {/* Source Node */}
                  <rect
                    x="8"
                    y="28"
                    width="136"
                    height="52"
                    rx="8"
                    fill="#172542"
                    stroke="#38BDF8"
                    strokeWidth="1.3"
                  />
                  <text x="20" y="49" fill="#F8FAFC" fontSize="11.5" fontWeight="700">
                    MCP / SDK Agents
                  </text>
                  <text
                    x="20"
                    y="66"
                    fill="#A3B3C9"
                    fontSize="10"
                    fontFamily="IBM Plex Mono, monospace"
                  >
                    {workflow.monthlyRequests}
                  </text>

                  {/* Arrow Source -> Gate */}
                  <line
                    x1="144"
                    y1="54"
                    x2="188"
                    y2="54"
                    stroke="#38BDF8"
                    strokeWidth="2.2"
                  />
                  <polygon points="192,54 184,49.5 184,58.5" fill="#38BDF8" />

                  {/* Center Gate Node */}
                  <rect
                    x="194"
                    y="15"
                    width="172"
                    height="78"
                    rx="10"
                    fill={gateActive ? '#0A192E' : '#2A1219'}
                    stroke={gateActive ? '#10B981' : '#F87171'}
                    strokeWidth="1.8"
                  />
                  <text
                    x="208"
                    y="36"
                    fill={gateActive ? '#6EE7B7' : '#FCA5A5'}
                    fontSize="10"
                    fontWeight="700"
                    fontFamily="IBM Plex Mono, monospace"
                  >
                    {gateActive ? 'EvalGate Proxy (<8ms)' : 'Bypassed (No Gate)'}
                  </text>
                  <text x="208" y="54" fill="#F8FAFC" fontSize="11.5" fontWeight="700">
                    {gateActive ? 'Loop Breaker + Judge' : 'Zero Loop / Eval Guard'}
                  </text>
                  <text x="208" y="72" fill="#A3B3C9" fontSize="9.8">
                    {gateActive ? '5% live shadow parity check' : 'Silent loop burn & full COGS'}
                  </text>

                  {gateActive ? (
                    <g>
                      {/* Top Branch: Loop Halted */}
                      <path
                        d="M 366 33 C 392 33, 392 18, 418 18"
                        fill="none"
                        stroke="#F87171"
                        strokeWidth="2"
                      />
                      <rect
                        x="420"
                        y="4"
                        width="172"
                        height="27"
                        rx="6"
                        fill="rgba(239, 68, 68, 0.16)"
                        stroke="#F87171"
                        strokeWidth="1.1"
                      />
                      <text x="430" y="21" fill="#FCA5A5" fontSize="10.2" fontWeight="700">
                        Retry Loops Halted ($0 API)
                      </text>

                      {/* Middle Branch: 70% Fast/Sovereign */}
                      <line
                        x1="366"
                        y1="54"
                        x2="418"
                        y2="54"
                        stroke="#10B981"
                        strokeWidth="2.8"
                      />
                      <rect
                        x="420"
                        y="39"
                        width="172"
                        height="30"
                        rx="6"
                        fill="rgba(16, 185, 129, 0.16)"
                        stroke="#10B981"
                        strokeWidth="1.4"
                      />
                      <text x="430" y="58" fill="#6EE7B7" fontSize="10.4" fontWeight="700">
                        70% Fast / Sovereign (10x Cut)
                      </text>

                      {/* Bottom Branch: 30% Frontier */}
                      <path
                        d="M 366 75 C 392 75, 392 90, 418 90"
                        fill="none"
                        stroke="#38BDF8"
                        strokeWidth="2"
                      />
                      <rect
                        x="420"
                        y="77"
                        width="172"
                        height="27"
                        rx="6"
                        fill="rgba(56, 189, 248, 0.14)"
                        stroke="#38BDF8"
                        strokeWidth="1.1"
                      />
                      <text x="430" y="94" fill="#7DD3FC" fontSize="10.2" fontWeight="700">
                        30% Hard Frontier Reasoning
                      </text>
                    </g>
                  ) : (
                    <g>
                      <line
                        x1="366"
                        y1="54"
                        x2="418"
                        y2="54"
                        stroke="#F87171"
                        strokeWidth="3"
                      />
                      <rect
                        x="420"
                        y="28"
                        width="172"
                        height="52"
                        rx="8"
                        fill="rgba(239, 68, 68, 0.18)"
                        stroke="#F87171"
                        strokeWidth="1.5"
                      />
                      <text x="432" y="49" fill="#FCA5A5" fontSize="11" fontWeight="700">
                        100% Frontier Billing
                      </text>
                      <text x="432" y="66" fill="#F8FAFC" fontSize="9.8">
                        Loops + routine calls pay max rate
                      </text>
                    </g>
                  )}
                </svg>
              )}
            </div>

            {/* Live 4-Turn Trace Inspector (Keyboard-Accessible Buttons) */}
            <div className="eg-trace-list" role="group" aria-label="Inspect agent request trace turns">
              {workflow.calls.map((call, idx) => {
                const isSelected = idx === activeStepIndex;
                const costShown = gateActive ? call.gatedCostUsd : call.directCostUsd;
                const modelShown = gateActive ? call.gatedModel : call.directModel;
                const latencyShown = gateActive ? call.gatedLatencyMs : call.directLatencyMs;

                const badgeClass = !gateActive
                  ? 'badge-vermilion'
                  : call.taskType === 'loop'
                    ? 'badge-vermilion'
                    : call.taskType === 'routine'
                      ? 'badge-emerald'
                      : 'badge-cobalt';

                const badgeLabel = !gateActive ? 'Unthrottled Frontier' : call.rubricScore;

                return (
                  <button
                    key={call.id}
                    type="button"
                    aria-pressed={isSelected}
                    className={`eg-trace-row type-${call.taskType} ${
                      isSelected ? 'is-active' : ''
                    }`}
                    onClick={() => {
                      setActiveStepIndex(idx);
                      setIsAutoPlaying(false);
                    }}
                  >
                    <div style={{ minWidth: 0 }}>
                      <div className="eg-trace-meta">
                        <strong style={{ color: '#F8FAFC' }}>{call.stepLabel}</strong>
                        <span className={`eg-trace-badge ${badgeClass}`}>{badgeLabel}</span>
                        <span className="mono" translate="no">
                          {modelShown}
                        </span>
                      </div>
                      <div className="eg-trace-desc">
                        {gateActive ? call.gatedAction : call.agentAction}
                      </div>
                    </div>

                    <div className="eg-trace-cost">
                      <div
                        style={{
                          fontWeight: 700,
                          fontSize: '0.9rem',
                          color:
                            gateActive && call.taskType !== 'frontier'
                              ? 'var(--eg-emerald-bright)'
                              : !gateActive && call.taskType === 'loop'
                                ? 'var(--eg-vermilion-bright)'
                                : '#F8FAFC',
                        }}
                      >
                        {formatCurrencyPrecise(costShown)}
                      </div>
                      <div style={{ fontSize: '0.71rem', color: 'var(--eg-slate-muted)' }}>
                        {latencyShown} ms
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Selected Turn Gate Verdict & Cost Comparison Strip */}
            <div className="eg-turn-inspector">
              <div className="eg-turn-inspector-head">
                <span style={{ fontWeight: 700, color: '#F8FAFC' }}>
                  Inspecting {selectedCall.stepLabel}:
                </span>
                <span
                  className="mono"
                  style={{
                    color: gateActive
                      ? 'var(--eg-emerald-bright)'
                      : 'var(--eg-vermilion-bright)',
                    fontWeight: 700,
                  }}
                >
                  {turnVerdictHeadline}
                </span>
              </div>
              <div className="eg-turn-inspector-body">
                <span>
                  {gateActive ? 'Direct API:' : 'Current (Direct API):'}{' '}
                  <strong className="mono">{formatCurrencyPrecise(selectedCall.directCostUsd)}</strong> (
                  {selectedCall.directLatencyMs} ms on{' '}
                  <span className="mono" translate="no">
                    {selectedCall.directModel}
                  </span>
                  )
                </span>
                <span>
                  {gateActive ? 'With EvalGate:' : 'Counterfactual with EvalGate:'}{' '}
                  <strong
                    className="mono"
                    style={{ color: gateActive ? 'var(--eg-emerald-bright)' : '#CBD5E1' }}
                  >
                    {formatCurrencyPrecise(selectedCall.gatedCostUsd)}
                  </strong>{' '}
                  ({selectedCall.gatedLatencyMs} ms &middot;{' '}
                  {selectedCall.taskType === 'loop'
                    ? 'AST cyclic fingerprint tripped'
                    : selectedCall.taskType === 'routine'
                      ? '5% shadow rubric parity = 100%'
                      : 'Novel multi-step reasoning retained'}
                  )
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
