import React, { useEffect, useRef } from 'react';
import {
  PRE_SEED_ROUND_SIZE_USD,
  type InvestorLensId,
  type InvestorTrajectoryResult,
  type SovereignRegionId,
} from '../lib/economics';
import {
  formatCompactCurrency,
  formatCurrency,
  formatInteger,
  formatMultiple,
  formatPercent,
} from '../lib/format';
import { RangeControl } from './RangeControl';

export interface InvestorLensTabsProps {
  activeLens: InvestorLensId;
  trajectory: InvestorTrajectoryResult;
  pePortfolioCount: number;
  peAvgPortCoSpend: number;
  sovereignRegion: SovereignRegionId;
  onSelectLens: (lens: InvestorLensId) => void;
  onChangePePortfolioCount: (count: number) => void;
  onChangePeAvgPortCoSpend: (spend: number) => void;
  onSelectSovereignRegion: (region: SovereignRegionId) => void;
}

const LENS_TABS: { id: InvestorLensId; label: string }[] = [
  { id: 'vc', label: 'Pre-Seed & Seed Venture Funds' },
  { id: 'pe', label: 'Private Equity Operating Partners' },
  { id: 'sovereign', label: 'Sovereign Funds & Regional GPU Clouds' },
];

function scrollTabIntoView(el: HTMLElement | null) {
  if (!el || typeof el.scrollIntoView !== 'function') return;
  el.scrollIntoView({
    block: 'nearest',
    inline: 'nearest',
    container: 'nearest',
  } as ScrollIntoViewOptions);
}

export function InvestorLensTabs({
  activeLens,
  trajectory,
  pePortfolioCount,
  peAvgPortCoSpend,
  sovereignRegion,
  onSelectLens,
  onChangePePortfolioCount,
  onChangePeAvgPortCoSpend,
  onSelectSovereignRegion,
}: InvestorLensTabsProps) {
  const tablistRef = useRef<HTMLDivElement | null>(null);
  const tabRefs = useRef<Record<InvestorLensId, HTMLButtonElement | null>>({
    vc: null,
    pe: null,
    sovereign: null,
  });
  const panelRefs = useRef<Record<InvestorLensId, HTMLDivElement | null>>({
    vc: null,
    pe: null,
    sovereign: null,
  });

  // Conditionally load focusgroup polyfill when native support is absent
  useEffect(() => {
    if (typeof HTMLElement !== 'undefined' && !Object.hasOwn(HTMLElement.prototype, 'focusGroup')) {
      import('@microsoft/focusgroup-polyfill')
        .then((mod) => {
          const maybePolyfill = (mod as unknown as { polyfill?: () => void }).polyfill;
          if (typeof maybePolyfill === 'function') {
            maybePolyfill();
          }
        })
        .catch(() => {
          // Graceful fallback handled by explicit ArrowLeft/ArrowRight keyboard handler below
        });
    }
  }, []);

  // IntersectionObserver fallback for horizontal tablist edge fades ONLY when scroll-driven animations are unavailable
  useEffect(() => {
    if (
      typeof CSS !== 'undefined' &&
      typeof CSS.supports === 'function' &&
      CSS.supports('animation-timeline', 'scroll()')
    ) {
      return;
    }
    const scroller = tablistRef.current;
    if (!scroller || typeof IntersectionObserver === 'undefined') return;
    const first = scroller.firstElementChild;
    const last = scroller.lastElementChild;
    if (!first || !last) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const { target, intersectionRatio } of entries) {
          if (target === first) {
            scroller.classList.toggle('more-start', intersectionRatio < 1);
          }
          if (target === last) {
            scroller.classList.toggle('more-end', intersectionRatio < 1);
          }
        }
      },
      { root: scroller, threshold: 1, rootMargin: '1px' }
    );

    observer.observe(first);
    observer.observe(last);
    return () => observer.disconnect();
  }, []);

  // Sync beforematch listeners for find-in-page support with hidden="until-found" per Modern Web Guidance
  useEffect(() => {
    const cleanups: (() => void)[] = [];

    for (const tab of LENS_TABS) {
      const panel = panelRefs.current[tab.id];
      if (!panel) continue;

      if (tab.id === activeLens) {
        panel.removeAttribute('hidden');
      } else {
        panel.setAttribute('hidden', 'until-found');
      }

      const handleBeforeMatch = () => {
        onSelectLens(tab.id);
        scrollTabIntoView(tabRefs.current[tab.id]);
      };
      panel.addEventListener('beforematch', handleBeforeMatch);
      cleanups.push(() => panel.removeEventListener('beforematch', handleBeforeMatch));
    }

    return () => {
      for (const fn of cleanups) fn();
    };
  }, [activeLens, onSelectLens]);

  const handleTabKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>, idx: number) => {
    let nextIdx: number | null = null;
    if (e.key === 'ArrowRight') {
      nextIdx = (idx + 1) % LENS_TABS.length;
    } else if (e.key === 'ArrowLeft') {
      nextIdx = (idx - 1 + LENS_TABS.length) % LENS_TABS.length;
    } else if (e.key === 'Home') {
      nextIdx = 0;
    } else if (e.key === 'End') {
      nextIdx = LENS_TABS.length - 1;
    }

    if (nextIdx !== null) {
      e.preventDefault();
      const targetTab = LENS_TABS[nextIdx];
      onSelectLens(targetTab.id);
      tabRefs.current[targetTab.id]?.focus();
      scrollTabIntoView(tabRefs.current[targetTab.id]);
    }
  };

  // Dynamic VC efficiency metrics synchronized with active 24-month trajectory
  const arrToCapitalMultiple = trajectory.year1Arr / PRE_SEED_ROUND_SIZE_USD;
  const year1Moic = trajectory.quarters[3]?.moic ?? 0;
  const evalgateEfficiencyBarPct = Math.min(96, Math.max(35, (arrToCapitalMultiple / 4.5) * 90));

  // PE Portfolio Math (55% gross savings, $1.5K + 20% fee)
  const perCoGrossSavings = peAvgPortCoSpend * 0.55;
  const perCoFee = 1_500 + 0.2 * perCoGrossSavings;
  const perCoNetMonthlyEbitda = Math.max(0, perCoGrossSavings - perCoFee);
  const totalPortfolioAnnualEbitda = pePortfolioCount * perCoNetMonthlyEbitda * 12;
  const totalPortfolioExitValueLift = totalPortfolioAnnualEbitda * 14; // 14x software buyout EBITDA multiple
  const evalgateSingleDealArr = pePortfolioCount * perCoFee * 12;

  const regionDetails = {
    gcc: {
      name: 'UAE / Saudi / Qatar Sovereign Clusters (Hub71 · Abu Dhabi · Riyadh · Doha)',
      endpoint: 'falcon-sov / llama-3.3-70b-gcc-vpc',
      residency: '100% GCC in-country inference for 70% routine workloads; zero prompt retention.',
      advantage:
        'Unlocks sovereign cloud GPU utilization mandates across financial, energy, and government enterprises without sacrificing frontier reasoning quality.',
    },
    na: {
      name: 'North America Dedicated VPC (AWS Bedrock · Azure · On-Prem H100)',
      endpoint: 'qwen-2.5-72b-vpc / haiku-bedrock-us',
      residency: 'Stateless Rust/Go container inside customer VPC; HIPAA & SOC 2 Type II boundary.',
      advantage:
        'Eliminates per-seat SaaS margin erosion for high-volume US & Canadian AI software companies in <48 hours.',
    },
    eu: {
      name: 'European Sovereign & GDPR Boundary (Frankfurt · Paris · Zurich)',
      endpoint: 'mistral-small-eu-sov / llama-70b-eu',
      residency:
        'Strict EU data-residency routing with automated PII scrubbing at the HTTP proxy layer.',
      advantage:
        'Satisfies EU AI Act auditability via deterministic online rubric logs on every routed transaction.',
    },
  }[sovereignRegion];

  return (
    <section id="distribution" className="eg-section" aria-labelledby="distribution-heading">
      <div className="eg-container">
        <div className="eg-section-head">
          <div className="eg-kicker">
            <span className="eg-kicker-bar" aria-hidden="true" />
            <span>Unfair Distribution Wedge &amp; Capital Allocator Thesis</span>
          </div>
          <h2 id="distribution-heading" className="eg-h2">
            Why Venture Funds, Private Equity Sponsors, and Sovereign Ecosystems Back EvalGate
          </h2>
          <p className="eg-lead">
            Select your investment mandate below to inspect the structural moat, wholesale
            distribution multiplier, and 24-month value creation mechanics.
          </p>
        </div>

        <div className="eg-tabs">
          <div
            ref={tablistRef}
            role="tablist"
            aria-label="Investor thesis by allocator type"
            className="eg-tablist"
            {...({ focusgroup: 'tablist nomemory' } as Record<string, string>)}
          >
            {LENS_TABS.map((tab, idx) => {
              const isSelected = activeLens === tab.id;
              const focusGroupAttrs = isSelected
                ? ({ focusgroupstart: '' } as Record<string, string>)
                : {};

              return (
                <button
                  key={tab.id}
                  ref={(el) => {
                    tabRefs.current[tab.id] = el;
                  }}
                  type="button"
                  role="tab"
                  id={`lens-tab-${tab.id}`}
                  className="eg-tab-btn"
                  aria-selected={isSelected}
                  tabIndex={isSelected ? 0 : -1}
                  onClick={(e) => {
                    onSelectLens(tab.id);
                    scrollTabIntoView(e.currentTarget);
                  }}
                  onKeyDown={(e) => handleTabKeyDown(e, idx)}
                  {...focusGroupAttrs}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          {/* Panel 1: Venture Capital Thesis */}
          <div
            ref={(el) => {
              panelRefs.current.vc = el;
            }}
            role="tabpanel"
            aria-labelledby="lens-tab-vc"
            tabIndex={activeLens === 'vc' ? 0 : undefined}
            {...(activeLens !== 'vc' ? ({ hidden: 'until-found' } as Record<string, string>) : {})}
          >
            <div className="eg-tabpanel-inner">
              <div className="eg-two-col">
                <div>
                  <h3 className="eg-h3">
                    Infra-Grade ~90% Gross Margins + Automatic Token-Volume NRR
                  </h3>
                  <p style={{ fontSize: '0.92rem', color: 'var(--eg-body)', marginBlockStart: 0 }}>
                    Most AI startups resell frontier tokens at 40%–55% gross margins and fight
                    9-month security &amp; budget cycles. <span translate="no">EvalGate AI</span>{' '}
                    sits as a stateless control plane with software-pure unit economics:
                  </p>
                  <ul
                    style={{
                      fontSize: '0.9rem',
                      color: 'var(--eg-ink)',
                      display: 'grid',
                      gap: '0.55rem',
                      paddingInlineStart: '1.15rem',
                    }}
                  >
                    <li>
                      <strong>Self-Funding Sales Motion:</strong> 48-hour shadow proof demonstrates
                      exact dollar savings first, compressing enterprise close cycles to &lt;7 days.
                    </li>
                    <li>
                      <strong>
                        Compounding {formatPercent(trajectory.input.netDollarRetentionPct, 0)} Net
                        Dollar Retention:
                      </strong>{' '}
                      As customers scale from 1 copilot to 12 autonomous MCP workflows, our 20%
                      gain-share fee scales automatically without upsell friction.
                    </li>
                    <li>
                      <strong>Frontier Eval Moat:</strong> Heuristic routers break silently on
                      prompt drift. Our 5% continuous online rubric judge auto-reverts in &lt;1
                      second if parity dips below 100%.
                    </li>
                  </ul>
                </div>

                <div
                  style={{
                    backgroundColor: 'var(--eg-paper)',
                    border: '1px solid var(--eg-border)',
                    borderRadius: 'var(--eg-radius-md)',
                    padding: '1.15rem',
                  }}
                >
                  <div style={{ fontWeight: 700, fontSize: '0.92rem', marginBlockEnd: '0.8rem' }}>
                    Pre-Seed Capital Efficiency Benchmark (Live Modeled Trajectory)
                  </div>

                  <div style={{ display: 'grid', gap: '0.95rem' }}>
                    <div>
                      <div
                        style={{
                          display: 'flex',
                          flexWrap: 'wrap',
                          justifyContent: 'space-between',
                          gap: '0.35rem',
                          fontSize: '0.82rem',
                          fontWeight: 700,
                          marginBlockEnd: '0.3rem',
                        }}
                      >
                        <span>
                          EvalGate AI ($500K Pre-Seed &rarr;{' '}
                          {formatCompactCurrency(trajectory.year1Arr)} Yr-1 ARR)
                        </span>
                        <span className="mono" style={{ color: 'var(--eg-emerald)' }}>
                          {formatMultiple(arrToCapitalMultiple)} ARR / Capital &middot; 90% GM
                        </span>
                      </div>
                      <div className="eg-bar-track">
                        <div
                          className="eg-bar-fill"
                          style={{
                            width: `${evalgateEfficiencyBarPct.toFixed(1)}%`,
                            backgroundColor: 'var(--eg-emerald)',
                          }}
                        />
                      </div>
                    </div>

                    <div>
                      <div
                        style={{
                          display: 'flex',
                          flexWrap: 'wrap',
                          justifyContent: 'space-between',
                          gap: '0.35rem',
                          fontSize: '0.82rem',
                          fontWeight: 600,
                          color: 'var(--eg-muted)',
                          marginBlockEnd: '0.3rem',
                        }}
                      >
                        <span>Median AI Wrapper Seed ($3.0M Raised &rarr; $450K ARR)</span>
                        <span className="mono" style={{ color: 'var(--eg-vermilion)' }}>
                          0.15x ARR / Capital &middot; 48% GM
                        </span>
                      </div>
                      <div className="eg-bar-track">
                        <div
                          className="eg-bar-fill"
                          style={{ width: '18%', backgroundColor: 'var(--eg-vermilion)' }}
                        />
                      </div>
                    </div>

                    <div
                      style={{
                        padding: '0.75rem',
                        backgroundColor: 'var(--eg-sheet)',
                        border: '1px solid var(--eg-border)',
                        borderRadius: 'var(--eg-radius-sm)',
                        fontSize: '0.82rem',
                        color: 'var(--eg-body)',
                      }}
                    >
                      <strong>Series A Step-Up Catalyst:</strong> Reaching{' '}
                      <strong className="mono" style={{ color: 'var(--eg-ink)' }}>
                        {formatCompactCurrency(trajectory.year1Arr)}
                      </strong>{' '}
                      Year-1 ARR ({trajectory.year1Logos} logos) on a $500K Pre-Seed models a{' '}
                      <strong className="mono" style={{ color: 'var(--eg-emerald)' }}>
                        {formatMultiple(year1Moic)}
                      </strong>{' '}
                      stake multiple at Month 12 and{' '}
                      <strong className="mono" style={{ color: 'var(--eg-emerald)' }}>
                        {formatMultiple(trajectory.moic)}
                      </strong>{' '}
                      ({formatCompactCurrency(trajectory.year2Arr)} Yr-2 ARR) by Month 24.
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Panel 2: Private Equity Operating Partner Simulator */}
          <div
            ref={(el) => {
              panelRefs.current.pe = el;
            }}
            role="tabpanel"
            aria-labelledby="lens-tab-pe"
            {...(activeLens !== 'pe' ? ({ hidden: 'until-found' } as Record<string, string>) : {})}
          >
            <div className="eg-tabpanel-inner">
              <div className="eg-two-col">
                <div>
                  <h3 className="eg-h3">
                    1 Operating Partner Intro = 30 to 80 Portfolio Companies Live in Days
                  </h3>
                  <p style={{ fontSize: '0.9rem', color: 'var(--eg-body)', marginBlockStart: 0 }}>
                    Software PE funds rank fast EBITDA expansion as their #1 mandate, yet every
                    acquired company runs a different legacy ERP or codebase. Because{' '}
                    <span translate="no">EvalGate AI</span> operates purely at the HTTP/MCP proxy
                    layer, one portfolio-wide operating agreement rolls out across dozens of B2B
                    software companies without touching legacy code.
                  </p>

                  <RangeControl
                    label="Portfolio Software Companies Activated"
                    name="pe-portfolio-companies"
                    min={10}
                    max={80}
                    step={5}
                    value={pePortfolioCount}
                    formattedValue={`${formatInteger(pePortfolioCount)} companies`}
                    ariaValueText={`${pePortfolioCount} portfolio companies`}
                    onChange={onChangePePortfolioCount}
                  />

                  <RangeControl
                    label="Average Monthly LLM Spend per Portfolio Company"
                    name="pe-avg-portco-spend"
                    min={20_000}
                    max={120_000}
                    step={5_000}
                    value={peAvgPortCoSpend}
                    formattedValue={`${formatCurrency(peAvgPortCoSpend)}/mo`}
                    ariaValueText={`${formatCurrency(peAvgPortCoSpend)} per month`}
                    onChange={onChangePeAvgPortCoSpend}
                  />
                </div>

                <div
                  className="eg-dark-surface"
                  style={{
                    backgroundColor: 'var(--eg-slate)',
                    color: 'var(--eg-slate-text)',
                    borderRadius: 'var(--eg-radius-md)',
                    padding: '1.25rem',
                    border: '1px solid var(--eg-emerald-bright)',
                  }}
                >
                  <div
                    className="mono"
                    style={{
                      fontSize: '0.78rem',
                      color: 'var(--eg-emerald-bright)',
                      fontWeight: 700,
                    }}
                  >
                    Portfolio-Wide EBITDA &amp; Exit Value Simulator
                  </div>

                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))',
                      gap: '0.9rem',
                      marginBlock: '1rem',
                    }}
                  >
                    <div
                      style={{
                        padding: '0.85rem',
                        borderRadius: '8px',
                        backgroundColor: 'var(--eg-slate-elevated)',
                        border: '1px solid var(--eg-slate-border)',
                      }}
                    >
                      <div style={{ fontSize: '0.76rem', color: 'var(--eg-slate-muted)' }}>
                        Net Annual Portfolio EBITDA Lift
                      </div>
                      <div
                        className="mono"
                        style={{
                          fontSize: '1.35rem',
                          fontWeight: 700,
                          color: 'var(--eg-emerald-bright)',
                          marginBlockStart: '0.2rem',
                        }}
                      >
                        +{formatCompactCurrency(totalPortfolioAnnualEbitda)}/yr
                      </div>
                    </div>

                    <div
                      style={{
                        padding: '0.85rem',
                        borderRadius: '8px',
                        backgroundColor: 'var(--eg-slate-elevated)',
                        border: '1px solid var(--eg-slate-border)',
                      }}
                    >
                      <div style={{ fontSize: '0.76rem', color: 'var(--eg-slate-muted)' }}>
                        Exit EV Created (at 14x EBITDA)
                      </div>
                      <div
                        className="mono"
                        style={{
                          fontSize: '1.35rem',
                          fontWeight: 700,
                          color: 'var(--eg-cobalt-bright)',
                          marginBlockStart: '0.2rem',
                        }}
                      >
                        +{formatCompactCurrency(totalPortfolioExitValueLift)}
                      </div>
                    </div>
                  </div>

                  <div
                    style={{
                      padding: '0.85rem',
                      borderRadius: '8px',
                      backgroundColor: 'rgba(16, 185, 129, 0.12)',
                      border: '1px solid rgba(16, 185, 129, 0.35)',
                      fontSize: '0.84rem',
                    }}
                  >
                    <strong>Full-Rollout Wholesale ARR Potential (1 PE Partner):</strong>{' '}
                    <span className="mono" style={{ color: 'var(--eg-emerald-bright)' }}>
                      {formatCompactCurrency(evalgateSingleDealArr)} ARR
                    </span>{' '}
                    across {pePortfolioCount} activated portfolio logos (our 24-month financial
                    plan conservatively models phased activation of 16 paying logos per signed PE
                    deal).
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Panel 3: Sovereign Wealth & Regional GPU Cloud Thesis */}
          <div
            ref={(el) => {
              panelRefs.current.sovereign = el;
            }}
            role="tabpanel"
            aria-labelledby="lens-tab-sovereign"
            {...(activeLens !== 'sovereign'
              ? ({ hidden: 'until-found' } as Record<string, string>)
              : {})}
          >
            <div className="eg-tabpanel-inner">
              <div className="eg-two-col">
                <div>
                  <h3 className="eg-h3">
                    Safe Enterprise Onboarding onto Sovereign &amp; Regional GPU Clusters
                  </h3>
                  <p style={{ fontSize: '0.9rem', color: 'var(--eg-body)', marginBlockStart: 0 }}>
                    Sovereign AI ecosystems across Abu Dhabi, Riyadh, Doha, Toronto, and Europe have
                    invested billions in domestic GPU capacity—yet enterprises hesitate to migrate
                    off US frontier APIs without objective quality proof.{' '}
                    <span translate="no">EvalGate AI</span> acts as the verification bridge:
                  </p>

                  <div
                    style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', marginBlock: '1rem' }}
                    role="group"
                    aria-label="Select regional sovereign deployment zone"
                  >
                    <button
                      type="button"
                      className="eg-btn eg-btn-secondary eg-btn-sm"
                      aria-pressed={sovereignRegion === 'gcc'}
                      onClick={() => onSelectSovereignRegion('gcc')}
                    >
                      GCC / MENA Sovereign Cloud
                    </button>
                    <button
                      type="button"
                      className="eg-btn eg-btn-secondary eg-btn-sm"
                      aria-pressed={sovereignRegion === 'na'}
                      onClick={() => onSelectSovereignRegion('na')}
                    >
                      North America Stateless VPC
                    </button>
                    <button
                      type="button"
                      className="eg-btn eg-btn-secondary eg-btn-sm"
                      aria-pressed={sovereignRegion === 'eu'}
                      onClick={() => onSelectSovereignRegion('eu')}
                    >
                      European GDPR Sovereign Zone
                    </button>
                  </div>
                </div>

                <div
                  style={{
                    backgroundColor: 'var(--eg-paper)',
                    border: '1px solid var(--eg-border)',
                    borderRadius: 'var(--eg-radius-md)',
                    padding: '1.15rem',
                  }}
                  aria-live="polite"
                >
                  <div style={{ fontWeight: 700, fontSize: '0.95rem', color: 'var(--eg-ink)' }}>
                    {regionDetails.name}
                  </div>
                  <div
                    className="mono"
                    style={{
                      fontSize: '0.8rem',
                      color: 'var(--eg-emerald)',
                      marginBlock: '0.35rem 0.75rem',
                    }}
                    translate="no"
                  >
                    Target Route: {regionDetails.endpoint}
                  </div>
                  <p style={{ fontSize: '0.86rem', color: 'var(--eg-body)', margin: '0 0 0.65rem 0' }}>
                    <strong>Data Residency &amp; Privacy:</strong> {regionDetails.residency}
                  </p>
                  <p style={{ fontSize: '0.86rem', color: 'var(--eg-ink)', margin: 0 }}>
                    <strong>Strategic Multiplier:</strong> {regionDetails.advantage}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
