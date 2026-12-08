import { useCallback, useEffect, useRef, useState } from 'react';
import { FounderRoundSection } from './components/FounderRoundSection';
import { InvestorBriefingModal } from './components/InvestorBriefingModal';
import { InvestorLensTabs } from './components/InvestorLensTabs';
import { InvestorReturnEngine } from './components/InvestorReturnEngine';
import { LiveGatewayHero } from './components/LiveGatewayHero';
import { PainEvidenceExplorer } from './components/PainEvidenceExplorer';
import { UnitEconomicsWaterfall } from './components/UnitEconomicsWaterfall';
import {
  calculateCustomerEconomics,
  calculateInvestorTrajectory,
  DEFAULT_BENCHMARK_ACV_USD,
  DEFAULT_URL_STATE,
  parseUrlState,
  SCENARIO_PRESETS,
  serializeUrlState,
  type ScenarioId,
  type UrlSyncedState,
} from './lib/economics';
import { formatCompactCurrency, formatMultiple } from './lib/format';

export function App() {
  const [state, setState] = useState<UrlSyncedState>(() => {
    if (typeof window === 'undefined') {
      return DEFAULT_URL_STATE;
    }
    return parseUrlState(window.location.search);
  });

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const announce = useCallback((message: string) => {
    setToastMessage(message);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage(null);
    }, 3200);
  }, []);

  const openModal = useCallback(() => {
    // Clear background page toast so live announcements are never trapped behind inert <dialog>::backdrop
    setToastMessage(null);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
      toastTimerRef.current = null;
    }
    setIsModalOpen(true);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  // Sync deep-linkable URL query parameters without flooding browser history
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const query = serializeUrlState(state);
    const nextUrl = `${window.location.pathname}${query}${window.location.hash}`;
    window.history.replaceState(null, '', nextUrl);
  }, [state]);

  // Derived calculations during render (no redundant effects)
  const customerEconomics = calculateCustomerEconomics({
    monthlyApiSpend: state.monthlyApiSpend,
    routineCallSharePct: state.routineCallSharePct,
    loopWastePct: state.loopWastePct,
    cheaperModelCompression: 10,
  });

  const effectiveAcvPerLogo = state.linkCustomerAcv
    ? customerEconomics.annualAcv
    : DEFAULT_BENCHMARK_ACV_USD;

  const investorTrajectory = calculateInvestorTrajectory({
    checkSize: state.checkSize,
    postMoneyCap: state.postMoneyCap,
    pePartnerDeals: state.pePartnerDeals,
    netDollarRetentionPct: state.netDollarRetentionPct,
    exitMultiple: state.exitMultiple,
    includeSeriesADilution: state.includeSeriesADilution,
    annualAcvPerLogo: effectiveAcvPerLogo,
  });

  const handleSelectScenario = useCallback((scenarioId: Exclude<ScenarioId, 'custom'>) => {
    const preset = SCENARIO_PRESETS[scenarioId];
    setState((prev) => ({
      ...prev,
      scenario: scenarioId,
      pePartnerDeals: preset.pePartnerDeals,
      netDollarRetentionPct: preset.netDollarRetentionPct,
      exitMultiple: preset.exitMultiple,
      postMoneyCap: preset.postMoneyCap,
    }));
  }, []);

  const handleShareModelLink = useCallback(async () => {
    const url = window.location.href;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(url);
      }
      announce('Copied deep-linked 24-month investor model URL to clipboard.');
    } catch {
      announce('Shareable URL updated in browser address bar.');
    }
  }, [announce]);

  return (
    <div className="eg-shell">
      <a href="#hero-heading" className="eg-skip-link">
        Skip to main investor briefing
      </a>

      {/* Sticky Top Institutional Briefing Bar */}
      <header className="eg-topbar">
        <div className="eg-container eg-topbar-inner">
          <a href="#" className="eg-brand">
            <span className="eg-brand-mark" aria-hidden="true" translate="no">
              EG
            </span>
            <span className="eg-brand-text">
              <span className="eg-brand-name" translate="no">
                EvalGate AI
              </span>
              <span className="eg-brand-round">$500K Pre-Seed Briefing</span>
            </span>
          </a>

          <nav className="eg-nav-links" aria-label="Investor briefing sections">
            <a href="#evidence" className="eg-nav-link">
              Market Pull
            </a>
            <a href="#unit-economics" className="eg-nav-link">
              Unit ROI
            </a>
            <a href="#investor-returns" className="eg-nav-link">
              2-Yr Returns ({formatMultiple(investorTrajectory.moic)})
            </a>
            <a href="#distribution" className="eg-nav-link">
              PE &amp; Sovereign
            </a>
            <a href="#round" className="eg-nav-link">
              Founder &amp; Ask
            </a>
          </nav>

          <div className="eg-topbar-actions">
            <a
              href="./EvalGate_AI_Pre_Seed_Overview_Deck.pdf"
              download="EvalGate_AI_Pre_Seed_Overview_Deck.pdf"
              className="eg-btn eg-btn-secondary eg-btn-sm eg-topbar-deck-link"
            >
              Deck PDF
            </a>
            <button
              type="button"
              className="eg-btn eg-btn-primary eg-btn-sm"
              onClick={openModal}
            >
              Request Data Room
            </button>
          </div>
        </div>
      </header>

      <main id="main-content">
        <LiveGatewayHero
          gateActive={state.gateActive}
          workflowId={state.workflowId}
          modeledMoic={investorTrajectory.moic}
          modeledYear2ArrCompact={`${formatCompactCurrency(investorTrajectory.year2Arr)} Yr-2 ARR`}
          onToggleGate={(gateActive) => setState((prev) => ({ ...prev, gateActive }))}
          onSelectWorkflow={(workflowId) => setState((prev) => ({ ...prev, workflowId }))}
          onOpenBriefingModal={openModal}
          onAnnounce={announce}
        />

        <PainEvidenceExplorer
          selectedPainId={state.painId}
          onSelectPain={(painId) => setState((prev) => ({ ...prev, painId }))}
        />

        <UnitEconomicsWaterfall
          economics={customerEconomics}
          onChangeSpend={(monthlyApiSpend) =>
            setState((prev) => ({ ...prev, monthlyApiSpend }))
          }
          onChangeRoutineShare={(routineCallSharePct) =>
            setState((prev) => ({ ...prev, routineCallSharePct }))
          }
          onChangeLoopWaste={(loopWastePct) =>
            setState((prev) => ({ ...prev, loopWastePct }))
          }
        />

        <InvestorReturnEngine
          scenario={state.scenario}
          trajectory={investorTrajectory}
          linkCustomerAcv={state.linkCustomerAcv}
          simulatedCustomerAcv={customerEconomics.annualAcv}
          onSelectScenario={handleSelectScenario}
          onChangeCheckSize={(checkSize) =>
            setState((prev) => ({ ...prev, checkSize }))
          }
          onChangePostMoneyCap={(postMoneyCap) =>
            setState((prev) => ({ ...prev, scenario: 'custom', postMoneyCap }))
          }
          onChangePeDeals={(pePartnerDeals) =>
            setState((prev) => ({ ...prev, scenario: 'custom', pePartnerDeals }))
          }
          onChangeNdr={(netDollarRetentionPct) =>
            setState((prev) => ({ ...prev, scenario: 'custom', netDollarRetentionPct }))
          }
          onChangeMultiple={(exitMultiple) =>
            setState((prev) => ({ ...prev, scenario: 'custom', exitMultiple }))
          }
          onToggleDilution={(includeSeriesADilution) =>
            setState((prev) => ({ ...prev, includeSeriesADilution }))
          }
          onToggleLinkAcv={(linkCustomerAcv) =>
            setState((prev) => ({ ...prev, linkCustomerAcv }))
          }
          onShareModelLink={handleShareModelLink}
          onOpenBriefingModal={openModal}
        />

        <InvestorLensTabs
          activeLens={state.lens}
          trajectory={investorTrajectory}
          pePortfolioCount={state.pePortfolioCount}
          peAvgPortCoSpend={state.peAvgPortCoSpend}
          sovereignRegion={state.sovereignRegion}
          onSelectLens={(lens) => setState((prev) => ({ ...prev, lens }))}
          onChangePePortfolioCount={(pePortfolioCount) =>
            setState((prev) => ({ ...prev, pePortfolioCount }))
          }
          onChangePeAvgPortCoSpend={(peAvgPortCoSpend) =>
            setState((prev) => ({ ...prev, peAvgPortCoSpend }))
          }
          onSelectSovereignRegion={(sovereignRegion) =>
            setState((prev) => ({ ...prev, sovereignRegion }))
          }
        />

        <FounderRoundSection onOpenBriefingModal={openModal} />
      </main>

      <footer
        style={{
          borderBlockStart: '1px solid var(--eg-border)',
          backgroundColor: 'var(--eg-sheet)',
          paddingBlock: '1.75rem',
          fontSize: '0.83rem',
          color: 'var(--eg-muted)',
        }}
      >
        <div
          className="eg-container"
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '0.75rem',
          }}
        >
          <div>
            <strong style={{ color: 'var(--eg-ink)' }} translate="no">
              EvalGate AI
            </strong>{' '}
            &middot; Confidential Pre-Seed Investor Briefing &middot; Akinbobola (Tolani) Akinola,
            Ph.D.
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem', alignItems: 'center' }}>
            <a
              href="mailto:tolaniakinola@gmail.com"
              className="eg-inline-target mono"
              style={{ color: 'var(--eg-emerald)', textDecoration: 'none', fontWeight: 600 }}
              translate="no"
            >
              tolaniakinola@gmail.com
            </a>
            <a
              href="./EvalGate_AI_Pre_Seed_Overview_Deck.pdf"
              download="EvalGate_AI_Pre_Seed_Overview_Deck.pdf"
              className="eg-inline-target"
              style={{ color: 'var(--eg-ink)', fontWeight: 600 }}
            >
              Download 5-Slide Pre-Seed Deck
            </a>
          </div>
        </div>
      </footer>

      <InvestorBriefingModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        trajectory={investorTrajectory}
        activeLens={state.lens}
      />

      {/* Polite live region for non-modal async confirmations */}
      {!isModalOpen ? (
        <div aria-live="polite" aria-atomic="true">
          {toastMessage ? <div className="eg-toast">{toastMessage}</div> : null}
        </div>
      ) : null}
    </div>
  );
}
