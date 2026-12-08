import { type CustomerEconomicsResult } from '../lib/economics';
import {
  formatCompactCurrency,
  formatCurrency,
  formatInteger,
  formatPercent,
} from '../lib/format';
import { useCompactViewport } from '../lib/useCompactViewport';
import { RangeControl } from './RangeControl';

export interface UnitEconomicsWaterfallProps {
  economics: CustomerEconomicsResult;
  onChangeSpend: (value: number) => void;
  onChangeRoutineShare: (value: number) => void;
  onChangeLoopWaste: (value: number) => void;
}

const BUYER_ARCHETYPES = [
  { label: 'Series B AI SaaS ($25K/mo)', spend: 25_000, routine: 65, loop: 8 },
  { label: 'Mid-Market ICP ($50K/mo Deck Baseline)', spend: 50_000, routine: 70, loop: 10 },
  { label: 'Enterprise / PE Rollup ($150K/mo)', spend: 150_000, routine: 75, loop: 14 },
] as const;

export function UnitEconomicsWaterfall({
  economics,
  onChangeSpend,
  onChangeRoutineShare,
  onChangeLoopWaste,
}: UnitEconomicsWaterfallProps) {
  const isCompact = useCompactViewport(560);
  const {
    monthlyApiSpend,
    routineCallSharePct,
    loopWastePct,
    optimizedApiSpend,
    grossMonthlySavings,
    savingsRatePct,
    evalgateMonthlyFee,
    annualAcv,
    netBuyerMonthlyProfit,
    netBuyerAnnualProfit,
    netCashPerDollarFee,
    logosForOneMillionArr,
    loopSavingsDollars,
    frontierRetainedSpend,
    routedOptimizedSpend,
    isSelfFunding,
  } = economics;

  // Responsive SVG Waterfall Geometry (desktop vs compact <560px mobile)
  const svgWidth = isCompact ? 344 : 564;
  const svgHeight = isCompact ? 262 : 304;
  const chartBaseY = isCompact ? 214 : 246;
  const maxBarH = isCompact ? 164 : 192;
  const gridLeft = isCompact ? 48 : 66;
  const gridRight = isCompact ? 336 : 494;
  const barW = isCompact ? 92 : 132;
  const bar1X = isCompact ? 58 : 106;
  const bar2X = isCompact ? 172 : 306;
  const bar1Center = bar1X + barW / 2;
  const bar2Center = bar2X + barW / 2;
  const ticks = isCompact ? [0, 0.5, 1] : [0, 0.25, 0.5, 0.75, 1];

  const safeBase = Math.max(1, monthlyApiSpend);
  const hApi = Math.max(0, (optimizedApiSpend / safeBase) * maxBarH);
  const hFee = Math.max(0, Math.min(maxBarH - hApi, (evalgateMonthlyFee / safeBase) * maxBarH));
  const hNetProfit = Math.max(0, maxBarH - hApi - hFee);

  return (
    <section id="unit-economics" className="eg-section" aria-labelledby="economics-heading">
      <div className="eg-container">
        <div className="eg-section-head">
          <div className="eg-kicker">
            <span className="eg-kicker-bar" aria-hidden="true" />
            <span>Self-Funding Unit Economics &middot; Zero New Budget Required</span>
          </div>
          <h2 id="economics-heading" className="eg-h2">
            Gain-Share Pricing Delivers Week-One Buyer Profit and Reaches $1M ARR in{' '}
            {formatInteger(logosForOneMillionArr)} Logos
          </h2>
          <p className="eg-lead">
            Modeled on cloud FinOps category leaders (ProsperOps): customers pay{' '}
            <strong style={{ color: 'var(--eg-ink)' }}>$1,500/mo platform base + 20%</strong> of
            verified monthly API cost savings directly out of existing LLM OpEx. Drag the customer
            workload sliders to stress-test ACV and buyer payback.
          </p>
        </div>

        {/* 4 Live Unit-Economics KPIs */}
        <div className="eg-kpi-grid-4">
          <div className="eg-kpi-box highlight-emerald">
            <div className="eg-kpi-label">EvalGate Annual ACV</div>
            <div className="eg-kpi-value" style={{ color: 'var(--eg-emerald)' }}>
              {formatCurrency(annualAcv)}
            </div>
            <div className="eg-kpi-sub">{formatCurrency(evalgateMonthlyFee)}/mo gain-share fee</div>
          </div>

          <div className="eg-kpi-box">
            <div className="eg-kpi-label">Net Customer Profit Lift</div>
            <div className="eg-kpi-value">
              +{formatCurrency(Math.max(0, netBuyerAnnualProfit))}/yr
            </div>
            <div className="eg-kpi-sub">
              +{formatCurrency(Math.max(0, netBuyerMonthlyProfit))}/mo net of EvalGate fee
            </div>
          </div>

          <div className="eg-kpi-box">
            <div className="eg-kpi-label">CFO Return per $1 Fee</div>
            <div className="eg-kpi-value" style={{ color: 'var(--eg-cobalt)' }}>
              ${netCashPerDollarFee.toFixed(2)}
            </div>
            <div className="eg-kpi-sub">Immediate net cash savings in Week 1</div>
          </div>

          <div className="eg-kpi-box">
            <div className="eg-kpi-label">Logos to Cross $1.0M ARR</div>
            <div className="eg-kpi-value">{formatInteger(logosForOneMillionArr)} logos</div>
            <div className="eg-kpi-sub">12–17 logos across $60K–$84K mid-market ICP</div>
          </div>
        </div>

        <div className="eg-two-col">
          {/* Left Panel: Customer Workload Sliders */}
          <div className="eg-panel">
            <h3 className="eg-h3">Configure Customer AI Spend Profile</h3>
            <p style={{ fontSize: '0.84rem', color: 'var(--eg-muted)', marginBlockStart: 0 }}>
              Select a buyer preset or tune monthly API spend, routine sub-call ratio, and loop
              waste:
            </p>

            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                gap: '0.45rem',
                marginBlockEnd: '1.25rem',
              }}
              role="group"
              aria-label="Customer archetype presets"
            >
              {BUYER_ARCHETYPES.map((preset) => {
                const isMatch =
                  monthlyApiSpend === preset.spend &&
                  routineCallSharePct === preset.routine &&
                  loopWastePct === preset.loop;
                return (
                  <button
                    key={preset.label}
                    type="button"
                    className="eg-btn eg-btn-secondary eg-btn-sm"
                    aria-pressed={isMatch}
                    style={
                      isMatch
                        ? {
                            borderColor: 'var(--eg-emerald)',
                            backgroundColor: 'var(--eg-emerald-soft)',
                            color: 'var(--eg-emerald)',
                          }
                        : undefined
                    }
                    onClick={() => {
                      onChangeSpend(preset.spend);
                      onChangeRoutineShare(preset.routine);
                      onChangeLoopWaste(preset.loop);
                    }}
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>

            <RangeControl
              label="Monthly Unoptimized LLM API Bill"
              name="monthly-api-spend"
              min={15_000}
              max={250_000}
              step={5_000}
              value={monthlyApiSpend}
              formattedValue={`${formatCurrency(monthlyApiSpend)}/mo`}
              ariaValueText={`${formatCurrency(monthlyApiSpend)} per month`}
              hint="Total OpenAI, Anthropic, Bedrock, or Vertex agent spend before EvalGate."
              onChange={onChangeSpend}
            />

            <RangeControl
              label="Routine Sub-Calls Eligible for 10x Cheaper Routing"
              name="routine-call-share"
              min={40}
              max={85}
              step={5}
              value={routineCallSharePct}
              formattedValue={formatPercent(routineCallSharePct, 0)}
              ariaValueText={`${routineCallSharePct} percent of calls`}
              hint="Extraction, classification, formatting, and tool routing verified by 5% live shadow judge."
              onChange={onChangeRoutineShare}
            />

            <RangeControl
              label="Runaway Retry Loop & Redundant Context Waste"
              name="loop-waste-pct"
              min={0}
              max={35}
              step={1}
              value={loopWastePct}
              formattedValue={formatPercent(loopWastePct, 0)}
              ariaValueText={`${loopWastePct} percent loop waste`}
              hint="Cyclic MCP tool retries and repeated 100K-token context payloads halted in <8ms."
              onChange={onChangeLoopWaste}
            />

            <div
              style={{
                marginBlockStart: '1rem',
                padding: '0.85rem 1rem',
                borderRadius: 'var(--eg-radius-md)',
                backgroundColor: 'var(--eg-paper)',
                border: '1px solid var(--eg-border)',
                fontSize: '0.83rem',
              }}
            >
              <strong>Monthly Savings Breakdown ({formatPercent(savingsRatePct, 1)} total cut):</strong>
              <ul style={{ margin: '0.45rem 0 0 1.1rem', padding: 0, color: 'var(--eg-body)' }}>
                <li>
                  Loop &amp; context circuit breaker saves{' '}
                  <strong className="mono">{formatCurrency(loopSavingsDollars)}/mo</strong>
                </li>
                <li>
                  10x cheaper fast/sovereign routing compresses routine spend to{' '}
                  <strong className="mono">{formatCurrency(routedOptimizedSpend)}/mo</strong>
                </li>
                <li>
                  Hard frontier reasoning + 5% shadow parity judge retains{' '}
                  <strong className="mono">{formatCurrency(frontierRetainedSpend)}/mo</strong>
                </li>
              </ul>
            </div>
          </div>

          {/* Right Panel: Interactive Stacked SVG Waterfall Comparison */}
          <div className="eg-panel">
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'baseline',
                flexWrap: 'wrap',
                gap: '0.5rem',
                marginBlockEnd: '0.75rem',
              }}
            >
              <div>
                <h3 className="eg-h3" style={{ marginBlockEnd: '0.15rem' }}>
                  Monthly Cash Flow Waterfall ({formatCompactCurrency(monthlyApiSpend)}/mo Baseline)
                </h3>
                <div style={{ fontSize: '0.82rem', color: 'var(--eg-muted)' }}>
                  Gross monthly API reduction: <strong>{formatCurrency(grossMonthlySavings)}/mo</strong> (
                  {formatPercent(savingsRatePct, 1)})
                </div>
              </div>
              <span
                className="mono"
                style={{
                  fontSize: '0.78rem',
                  fontWeight: 700,
                  padding: '0.25rem 0.55rem',
                  borderRadius: '6px',
                  backgroundColor: 'var(--eg-emerald-soft)',
                  color: 'var(--eg-emerald)',
                  border: '1px solid var(--eg-emerald-border)',
                }}
              >
                &lt;7 Day Shadow-to-Close
              </span>
            </div>

            <svg
              className="eg-chart-svg"
              viewBox={`0 0 ${svgWidth} ${svgHeight}`}
              role="img"
              aria-label={`Monthly spend comparison: Before EvalGate ${formatCurrency(
                monthlyApiSpend
              )}. With EvalGate: ${formatCurrency(
                optimizedApiSpend
              )} optimized API spend, ${formatCurrency(
                evalgateMonthlyFee
              )} EvalGate fee, and ${formatCurrency(
                netBuyerMonthlyProfit
              )} net monthly buyer profit.`}
            >
              {/* Horizontal Grid Lines */}
              {ticks.map((tick) => {
                const y = chartBaseY - tick * maxBarH;
                const dollarTick = monthlyApiSpend * tick;
                return (
                  <g key={tick}>
                    <line
                      x1={gridLeft}
                      y1={y}
                      x2={gridRight}
                      y2={y}
                      stroke="#E2E8F0"
                      strokeDasharray={tick === 0 ? undefined : '4 3'}
                    />
                    <text
                      x={gridLeft - 6}
                      y={y + 4}
                      textAnchor="end"
                      fill="#526277"
                      fontSize="10.5"
                      fontFamily="IBM Plex Mono, monospace"
                    >
                      {formatCompactCurrency(dollarTick)}
                    </text>
                  </g>
                );
              })}

              {/* Bar 1: Unoptimized Baseline (#B91C1C gives 5.36:1 WCAG AA contrast with #FEE2E2) */}
              <rect
                x={bar1X}
                y={chartBaseY - maxBarH}
                width={barW}
                height={maxBarH}
                rx="6"
                fill="#B91C1C"
              />
              <text
                x={bar1Center}
                y={chartBaseY - maxBarH / 2 - 4}
                textAnchor="middle"
                fill="#FFFFFF"
                fontSize={isCompact ? '12' : '14'}
                fontWeight="700"
                fontFamily="IBM Plex Mono, monospace"
              >
                {isCompact ? formatCompactCurrency(monthlyApiSpend) : formatCurrency(monthlyApiSpend)}
              </text>
              <text
                x={bar1Center}
                y={chartBaseY - maxBarH / 2 + 13}
                textAnchor="middle"
                fill="#FEE2E2"
                fontSize={isCompact ? '10' : '10.5'}
              >
                {isCompact ? 'Unoptimized' : 'Unoptimized LLM Bill'}
              </text>
              <text
                x={bar1Center}
                y={chartBaseY + 20}
                textAnchor="middle"
                fill="#0F172A"
                fontSize={isCompact ? '10.5' : '12'}
                fontWeight="700"
              >
                Before EvalGate
              </text>
              <text
                x={bar1Center}
                y={chartBaseY + 35}
                textAnchor="middle"
                fill="#526277"
                fontSize={isCompact ? '9.8' : '10.5'}
              >
                {isCompact ? '100% Frontier' : '100% Frontier + Loops'}
              </text>

              {/* Bar 2 Bottom: Optimized Provider API Spend */}
              <rect
                x={bar2X}
                y={chartBaseY - hApi}
                width={barW}
                height={hApi}
                fill="#0369A1"
              />
              {hApi >= 28 ? (
                <>
                  <text
                    x={bar2Center}
                    y={chartBaseY - hApi / 2 - 2}
                    textAnchor="middle"
                    fill="#FFFFFF"
                    fontSize={isCompact ? '11.5' : '12.5'}
                    fontWeight="700"
                    fontFamily="IBM Plex Mono, monospace"
                  >
                    {isCompact
                      ? formatCompactCurrency(optimizedApiSpend)
                      : formatCurrency(optimizedApiSpend)}
                  </text>
                  <text
                    x={bar2Center}
                    y={chartBaseY - hApi / 2 + 12}
                    textAnchor="middle"
                    fill="#E0F2FE"
                    fontSize="9.8"
                  >
                    {isCompact ? 'Optimized API' : 'Optimized API Spend'}
                  </text>
                </>
              ) : null}

              {/* Bar 2 Middle: EvalGate AI Gain-Share Fee */}
              <rect
                x={bar2X}
                y={chartBaseY - hApi - hFee}
                width={barW}
                height={Math.max(4, hFee)}
                fill="#0B1324"
              />
              {hFee >= 18 ? (
                <text
                  x={bar2Center}
                  y={chartBaseY - hApi - hFee / 2 + 3.5}
                  textAnchor="middle"
                  fill="#6EE7B7"
                  fontSize="10"
                  fontWeight="700"
                  fontFamily="IBM Plex Mono, monospace"
                >
                  {isCompact
                    ? `${formatCompactCurrency(evalgateMonthlyFee)} Fee`
                    : `${formatCurrency(evalgateMonthlyFee)} Fee`}
                </text>
              ) : (
                <g>
                  <line
                    x1={bar2X + barW + 2}
                    y1={chartBaseY - hApi - Math.max(4, hFee) / 2}
                    x2={bar2X + barW + 12}
                    y2={chartBaseY - hApi - Math.max(4, hFee) / 2}
                    stroke="#0B1324"
                    strokeWidth="1.4"
                  />
                  <text
                    x={bar2X + barW + 15}
                    y={chartBaseY - hApi - Math.max(4, hFee) / 2 + 3.5}
                    textAnchor="start"
                    fill="#0F172A"
                    fontSize="10"
                    fontWeight="700"
                    fontFamily="IBM Plex Mono, monospace"
                  >
                    {isCompact
                      ? `${formatCompactCurrency(evalgateMonthlyFee)} Fee`
                      : `${formatCurrency(evalgateMonthlyFee)} Fee`}
                  </text>
                </g>
              )}

              {/* Bar 2 Top: Net Customer Profit Lift */}
              {hNetProfit > 4 ? (
                <g>
                  <rect
                    x={bar2X}
                    y={chartBaseY - maxBarH}
                    width={barW}
                    height={hNetProfit}
                    rx="5"
                    fill="#ECFDF5"
                    stroke="#047857"
                    strokeWidth="1.5"
                    strokeDasharray="5 3"
                  />
                  {hNetProfit >= 30 ? (
                    <>
                      <text
                        x={bar2Center}
                        y={chartBaseY - maxBarH + hNetProfit / 2 - 2}
                        textAnchor="middle"
                        fill="#047857"
                        fontSize={isCompact ? '11.5' : '13'}
                        fontWeight="700"
                        fontFamily="IBM Plex Mono, monospace"
                      >
                        +
                        {isCompact
                          ? formatCompactCurrency(netBuyerMonthlyProfit)
                          : formatCurrency(netBuyerMonthlyProfit)}
                      </text>
                      <text
                        x={bar2Center}
                        y={chartBaseY - maxBarH + hNetProfit / 2 + 12}
                        textAnchor="middle"
                        fill="#065F46"
                        fontSize="9.8"
                        fontWeight="600"
                      >
                        {isCompact ? 'Net Profit/mo' : 'Net Buyer Profit / mo'}
                      </text>
                    </>
                  ) : (
                    <text
                      x={bar2Center}
                      y={chartBaseY - maxBarH - 7}
                      textAnchor="middle"
                      fill="#047857"
                      fontSize="10"
                      fontWeight="700"
                      fontFamily="IBM Plex Mono, monospace"
                    >
                      +{formatCompactCurrency(netBuyerMonthlyProfit)}/mo Net
                    </text>
                  )}
                </g>
              ) : null}

              <text
                x={bar2Center}
                y={chartBaseY + 20}
                textAnchor="middle"
                fill="#0F172A"
                fontSize={isCompact ? '10.5' : '12'}
                fontWeight="700"
              >
                With EvalGate AI
              </text>
              <text
                x={bar2Center}
                y={chartBaseY + 35}
                textAnchor="middle"
                fill="#047857"
                fontSize={isCompact ? '9.8' : '10.5'}
                fontWeight="700"
                fontFamily="IBM Plex Mono, monospace"
              >
                {isCompact ? `${formatCompactCurrency(annualAcv)} ACV` : `${formatCurrency(annualAcv)} Annual ACV`}
              </text>
            </svg>

            <div
              style={{
                marginBlockStart: '0.5rem',
                padding: '0.75rem 0.95rem',
                borderRadius: 'var(--eg-radius-sm)',
                backgroundColor: isSelfFunding ? 'var(--eg-emerald-soft)' : 'var(--eg-paper)',
                border: `1px solid ${
                  isSelfFunding ? 'var(--eg-emerald-border)' : 'var(--eg-border)'
                }`,
                fontSize: '0.84rem',
                color: 'var(--eg-ink)',
                fontWeight: 600,
              }}
            >
              {isSelfFunding ? (
                <>
                  Zero-Friction CFO Approval: Every $1 paid to{' '}
                  <span translate="no">EvalGate AI</span> returns{' '}
                  <span className="mono">${netCashPerDollarFee.toFixed(2)}</span> in net verified
                  cash savings—funding our {formatCurrency(annualAcv)} ACV immediately out of
                  existing cloud OpEx.
                </>
              ) : (
                <>
                  Minimum ICP Guidance: <span translate="no">EvalGate AI</span> targets teams
                  spending $15K+/mo on agent APIs where routine routing and loop protection self-fund
                  the $1,500/mo platform base in Week 1.
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
