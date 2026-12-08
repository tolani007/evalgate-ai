import { PAIN_STUDY_DATA, type PainPointId } from '../lib/economics';

export interface PainEvidenceExplorerProps {
  selectedPainId: PainPointId;
  onSelectPain: (id: PainPointId) => void;
}

export function PainEvidenceExplorer({
  selectedPainId,
  onSelectPain,
}: PainEvidenceExplorerProps) {
  const activePain = PAIN_STUDY_DATA.find((p) => p.id === selectedPainId) ?? PAIN_STUDY_DATA[1];
  const maxCalls = 30;

  const toneColor = (tone: (typeof PAIN_STUDY_DATA)[number]['tone']) => {
    switch (tone) {
      case 'vermilion':
        return 'var(--eg-vermilion)';
      case 'emerald':
        return 'var(--eg-emerald)';
      case 'cobalt':
        return 'var(--eg-cobalt)';
      default:
        return 'var(--eg-body)';
    }
  };

  return (
    <section id="evidence" className="eg-section" aria-labelledby="evidence-heading">
      <div className="eg-container">
        <div className="eg-section-head">
          <div className="eg-kicker">
            <span className="eg-kicker-bar" aria-hidden="true" />
            <span>Empirical Market Pull &middot; 103 Enterprise AI Pain Points</span>
          </div>
          <h2 id="evidence-heading" className="eg-h2">
            Runaway Agent Loops Burn Gross Margin While CTOs Fear Cheap Model Routing
          </h2>
          <p className="eg-lead">
            Multi-step agents multiply token consumption 15x over single-turn chat. Across Mark
            Ajzenstadt’s Dec&nbsp;2026 enterprise buyer discovery dataset of 103 operational
            blockers, unforecastable token spend, PE EBITDA mandates, and missing online evals rank
            at the top. Select any blocker below to inspect how{' '}
            <span translate="no">EvalGate AI</span> monetizes it.
          </p>
        </div>

        <div className="eg-two-col">
          {/* Left: Interactive Empirical Bar Selector */}
          <div className="eg-pain-list" role="group" aria-label="Enterprise buyer discovery frequency">
            {PAIN_STUDY_DATA.map((item) => {
              const isSelected = item.id === activePain.id;
              const widthPct = Math.min(100, (item.buyerCalls / maxCalls) * 100);
              const barColor = toneColor(item.tone);

              return (
                <button
                  key={item.id}
                  type="button"
                  className="eg-pain-btn"
                  aria-pressed={isSelected}
                  onClick={() => onSelectPain(item.id)}
                >
                  <div className="eg-pain-row-top">
                    <span className="eg-pain-title">
                      <span
                        className="mono"
                        style={{
                          fontSize: '0.78rem',
                          color: barColor,
                          marginInlineEnd: '0.45rem',
                        }}
                      >
                        [{item.painCode}]
                      </span>
                      {item.label}
                    </span>
                    <span className="eg-pain-count" style={{ color: barColor }}>
                      {item.buyerCalls} buyer calls
                    </span>
                  </div>
                  <div className="eg-bar-track" aria-hidden="true">
                    <div
                      className="eg-bar-fill"
                      style={{
                        width: `${widthPct}%`,
                        backgroundColor: barColor,
                      }}
                    />
                  </div>
                </button>
              );
            })}
          </div>

          {/* Right: Live Failure Anatomy & EvalGate Monetization Card */}
          <div className="eg-panel" aria-live="polite">
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: '0.5rem',
                paddingBlockEnd: '0.85rem',
                borderBlockEnd: '1px solid var(--eg-border)',
              }}
            >
              <div>
                <div
                  className="mono"
                  style={{
                    fontSize: '0.8rem',
                    fontWeight: 700,
                    color: toneColor(activePain.tone),
                  }}
                >
                  {activePain.painCode} &middot; {activePain.buyerCalls} Discovery Citations
                </div>
                <h3 className="eg-h3" style={{ marginBlockEnd: 0, marginBlockStart: '0.15rem' }}>
                  {activePain.label}
                </h3>
              </div>
            </div>

            <div className="eg-pain-detail-grid">
              <div className="eg-detail-item">
                <div className="eg-detail-heading">Production Failure Mode</div>
                <div style={{ fontSize: '0.92rem', color: 'var(--eg-ink)' }}>
                  {activePain.enterpriseSymptom}
                </div>
              </div>

              <div className="eg-detail-item">
                <div className="eg-detail-heading">Why Existing FinOps Dashboards Fail</div>
                <div style={{ fontSize: '0.92rem', color: 'var(--eg-body)' }}>
                  {activePain.whyLegacyDashboardsFail}
                </div>
              </div>

              <div className="eg-detail-item is-emerald">
                <div className="eg-detail-heading">Active EvalGate Proxy Intervention</div>
                <div style={{ fontSize: '0.93rem', color: 'var(--eg-ink)', fontWeight: 500 }}>
                  {activePain.evalgateIntervention}
                </div>
                <div
                  className="mono"
                  style={{
                    marginBlockStart: '0.6rem',
                    paddingBlockStart: '0.55rem',
                    borderBlockStart: '1px solid var(--eg-emerald-border)',
                    fontSize: '0.83rem',
                    fontWeight: 700,
                    color: 'var(--eg-emerald)',
                  }}
                >
                  Commercial Outcome: {activePain.quantifiedImpact}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
