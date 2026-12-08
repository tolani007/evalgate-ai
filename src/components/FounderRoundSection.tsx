export interface FounderRoundSectionProps {
  onOpenBriefingModal: () => void;
}

const USE_OF_FUNDS = [
  {
    label: 'Core Stateless Proxy, Loop-Breaker & Online Rubric Judge R&D',
    sharePct: 55,
    amount: '$275,000',
    color: 'var(--eg-emerald-bright)',
  },
  {
    label: 'Enterprise Design Partners & PE Operating Partner Channel GTM',
    sharePct: 30,
    amount: '$150,000',
    color: 'var(--eg-cobalt-bright)',
  },
  {
    label: 'SOC 2 Type II Fast-Track Audit & Multi-Region VPC Infra',
    sharePct: 15,
    amount: '$75,000',
    color: 'var(--eg-amber-bright)',
  },
] as const;

const CREDENTIALS = [
  {
    role: 'OpenAI — Post-Training & Frontier Evaluations',
    detail:
      'Trains and evaluates frontier reasoning and autonomous coding models; direct firsthand insight into multi-turn token waste and rubric verification.',
  },
  {
    role: 'Google DeepMind (Freelance) & Turing — Production Eval Pipelines',
    detail:
      'Architected automated rubric pipelines, golden evaluation datasets, and SWE agent verification gates at enterprise scale.',
  },
  {
    role: 'Stanford University — Ph.D. in Computer Science (2026)',
    detail:
      'Artificial Intelligence, World Modelling & Robotics; 7+ years building production ML systems and first-authored publications across NeurIPS, ICLR, CVPR, and CoRL.',
  },
] as const;

export function FounderRoundSection({ onOpenBriefingModal }: FounderRoundSectionProps) {
  return (
    <section id="round" className="eg-section" aria-labelledby="round-heading">
      <div className="eg-container">
        <div className="eg-section-head">
          <div className="eg-kicker">
            <span className="eg-kicker-bar" aria-hidden="true" />
            <span>Founder-Market Fit &amp; $500,000 Pre-Seed Allocation</span>
          </div>
          <h2 id="round-heading" className="eg-h2">
            Built by a Frontier Evaluation Specialist Raising $500K to Cross $1.2M+ Year-1 ARR
          </h2>
          <p className="eg-lead">
            Anyone can build a token-counting dashboard. Only frontier evaluation infrastructure
            guarantees 0% accuracy regression when downgrading production enterprise traffic to 10x
            cheaper models.
          </p>
        </div>

        <div className="eg-equal-col">
          {/* Left Card: Founder Authority */}
          <div className="eg-panel" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
            <div>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.9rem',
                  marginBlockEnd: '1.1rem',
                }}
              >
                <div
                  style={{
                    width: '3.25rem',
                    height: '3.25rem',
                    borderRadius: '10px',
                    backgroundColor: 'var(--eg-slate)',
                    color: '#FFFFFF',
                    display: 'grid',
                    placeItems: 'center',
                    fontWeight: 800,
                    fontSize: '1.1rem',
                    border: '1.5px solid var(--eg-emerald-bright)',
                    flexShrink: 0,
                  }}
                  aria-hidden="true"
                >
                  TA
                </div>
                <div>
                  <h3 className="eg-h3" style={{ marginBlockEnd: '0.1rem' }}>
                    Akinbobola (Tolani) Akinola, Ph.D.
                  </h3>
                  <div style={{ fontSize: '0.85rem', color: 'var(--eg-emerald)', fontWeight: 700 }}>
                    Founder &amp; CEO &middot; 7+ Years Production AI &amp; Evaluation Systems
                  </div>
                </div>
              </div>

              <div style={{ display: 'grid', gap: '0.75rem' }}>
                {CREDENTIALS.map((cred) => (
                  <div
                    key={cred.role}
                    style={{
                      padding: '0.85rem 1rem',
                      borderRadius: 'var(--eg-radius-md)',
                      backgroundColor: 'var(--eg-paper)',
                      border: '1px solid var(--eg-border)',
                    }}
                  >
                    <div style={{ fontWeight: 700, fontSize: '0.9rem', color: 'var(--eg-ink)' }}>
                      {cred.role}
                    </div>
                    <div
                      style={{
                        fontSize: '0.84rem',
                        color: 'var(--eg-body)',
                        marginBlockStart: '0.2rem',
                      }}
                    >
                      {cred.detail}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div
              style={{
                marginBlockStart: '1.15rem',
                padding: '0.85rem 1rem',
                borderRadius: 'var(--eg-radius-md)',
                backgroundColor: 'var(--eg-cobalt-soft)',
                border: '1px solid var(--eg-cobalt-border)',
                fontSize: '0.85rem',
                color: 'var(--eg-ink)',
              }}
            >
              <strong>Defensible Technical Moat:</strong> Proprietary low-latency online rubric
              judges + deterministic AST tool-loop fingerprinting built from real frontier
              post-training experience.
            </div>
          </div>

          {/* Right Card: $500K Pre-Seed Use of Funds & Execution Roadmap */}
          <div
            className="eg-gate-console eg-dark-surface is-gated"
            style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}
          >
            <div>
              <div
                className="mono"
                style={{
                  fontSize: '0.78rem',
                  fontWeight: 700,
                  color: 'var(--eg-emerald-bright)',
                }}
              >
                Pre-Seed Round Structure
              </div>
              <h3
                className="eg-h2"
                style={{ fontSize: '1.55rem', marginBlock: '0.2rem 0.35rem', color: '#FFFFFF' }}
              >
                Raising $500,000 Pre-Seed
              </h3>
              <p
                style={{
                  fontSize: '0.86rem',
                  color: 'var(--eg-slate-muted)',
                  marginBlockStart: 0,
                  marginBlockEnd: '1.15rem',
                }}
              >
                18+ month base runway extended to cash-flow self-sustainability in Year 1 via
                week-one self-funding pilot revenue and non-dilutive compute credits.
              </p>

              {/* Use of Funds Bars */}
              <div style={{ display: 'grid', gap: '0.8rem', marginBlockEnd: '1.25rem' }}>
                {USE_OF_FUNDS.map((item) => (
                  <div key={item.label}>
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        gap: '0.75rem',
                        fontSize: '0.82rem',
                        fontWeight: 600,
                        marginBlockEnd: '0.3rem',
                      }}
                    >
                      <span>{item.label}</span>
                      <span className="mono" style={{ color: item.color, flexShrink: 0 }}>
                        {item.sharePct}% ({item.amount})
                      </span>
                    </div>
                    <div
                      style={{
                        height: '8px',
                        borderRadius: '999px',
                        backgroundColor: '#070D19',
                        overflow: 'hidden',
                      }}
                    >
                      <div
                        style={{
                          width: `${item.sharePct}%`,
                          height: '100%',
                          borderRadius: '999px',
                          backgroundColor: item.color,
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>

              {/* Sequential 12-Month Milestones */}
              <div
                style={{
                  padding: '0.9rem 1rem',
                  borderRadius: 'var(--eg-radius-md)',
                  backgroundColor: 'var(--eg-slate-elevated)',
                  border: '1px solid var(--eg-slate-border)',
                  fontSize: '0.83rem',
                }}
              >
                <div
                  className="mono"
                  style={{
                    color: 'var(--eg-emerald-bright)',
                    fontWeight: 700,
                    fontSize: '0.77rem',
                    marginBlockEnd: '0.45rem',
                  }}
                >
                  12-Month Milestones to Series A
                </div>
                <ol
                  style={{
                    margin: 0,
                    paddingInlineStart: '1.15rem',
                    display: 'grid',
                    gap: '0.38rem',
                    color: 'var(--eg-slate-text)',
                  }}
                >
                  <li>
                    <strong>Q1 2027:</strong> Ship GA stateless VPC gateway + 5 paying design
                    partners ($300K–$360K ARR).
                  </li>
                  <li>
                    <strong>Q2 2027:</strong> Sign 2 PE portfolio-wide operating agreements +
                    complete SOC 2 Type II.
                  </li>
                  <li>
                    <strong>Q4 2027:</strong> Scale past 20+ enterprise logos and $1.2M–$1.8M ARR at
                    ~90% gross margin.
                  </li>
                </ol>
              </div>
            </div>

            <div
              style={{
                marginBlockStart: '1.15rem',
                display: 'flex',
                flexWrap: 'wrap',
                gap: '0.65rem',
                alignItems: 'center',
                justifyContent: 'space-between',
                paddingBlockStart: '1rem',
                borderBlockStart: '1px solid var(--eg-slate-border)',
              }}
            >
              <div style={{ fontSize: '0.83rem' }}>
                <div style={{ fontWeight: 700 }}>Direct Founder Contact</div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.6rem', alignItems: 'center' }}>
                  <a
                    href="mailto:tolaniakinola@gmail.com?subject=EvalGate%20AI%20Pre-Seed%20Intro"
                    className="eg-inline-target mono"
                    style={{ color: 'var(--eg-emerald-bright)', textDecoration: 'none' }}
                    translate="no"
                  >
                    tolaniakinola@gmail.com
                  </a>
                  <span aria-hidden="true" style={{ color: 'var(--eg-slate-muted)' }}>&middot;</span>
                  <a
                    href="https://linkedin.com/in/tolani-akinola"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="eg-inline-target mono"
                    style={{ color: 'var(--eg-cobalt-bright)', textDecoration: 'none' }}
                    translate="no"
                  >
                    linkedin.com/in/tolani-akinola
                  </a>
                </div>
              </div>

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                <a
                  href="./EvalGate_AI_Pre_Seed_Overview_Deck.pdf"
                  download="EvalGate_AI_Pre_Seed_Overview_Deck.pdf"
                  className="eg-btn eg-btn-slate eg-btn-sm"
                >
                  5-Slide Deck PDF
                </a>
                <button
                  type="button"
                  className="eg-btn eg-btn-primary eg-btn-sm"
                  onClick={onOpenBriefingModal}
                >
                  Schedule 15-Min Live Demo
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
