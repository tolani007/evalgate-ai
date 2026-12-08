import { useState } from 'react';
import {
  DEFAULT_BENCHMARK_ACV_USD,
  SCENARIO_PRESETS,
  type InvestorTrajectoryResult,
  type ScenarioId,
} from '../lib/economics';
import {
  formatCompactCurrency,
  formatCurrency,
  formatInteger,
  formatMultiple,
  formatPercent,
} from '../lib/format';
import { useCompactViewport } from '../lib/useCompactViewport';
import { RangeControl } from './RangeControl';

export interface InvestorReturnEngineProps {
  scenario: ScenarioId;
  trajectory: InvestorTrajectoryResult;
  linkCustomerAcv: boolean;
  simulatedCustomerAcv: number;
  onSelectScenario: (scenario: Exclude<ScenarioId, 'custom'>) => void;
  onChangeCheckSize: (value: number) => void;
  onChangePostMoneyCap: (value: number) => void;
  onChangePeDeals: (value: number) => void;
  onChangeNdr: (value: number) => void;
  onChangeMultiple: (value: number) => void;
  onToggleDilution: (include: boolean) => void;
  onToggleLinkAcv: (link: boolean) => void;
  onShareModelLink: () => void;
  onOpenBriefingModal: () => void;
}

const MULTIPLE_OPTIONS = [12, 15, 18] as const;

export function InvestorReturnEngine({
  scenario,
  trajectory,
  linkCustomerAcv,
  simulatedCustomerAcv,
  onSelectScenario,
  onChangeCheckSize,
  onChangePostMoneyCap,
  onChangePeDeals,
  onChangeNdr,
  onChangeMultiple,
  onToggleDilution,
  onToggleLinkAcv,
  onShareModelLink,
  onOpenBriefingModal,
}: InvestorReturnEngineProps) {
  const isCompact = useCompactViewport(560);
  const [focusedQuarterIdx, setFocusedQuarterIdx] = useState<number>(7);
  const { input, quarters } = trajectory;
  const activeQuarter = quarters[focusedQuarterIdx] ?? quarters[7];

  // Chart scaling: Left Y-Axis = Company Ending ARR; Right Y-Axis = Investor Stake Value
  const headroom = isCompact ? 1.18 : 1.14;
  const maxArrChart = Math.max(2_500_000, ...quarters.map((q) => q.endingArr)) * headroom;
  const svgWidth = isCompact ? 356 : 616;
  const svgHeight = isCompact ? 246 : 266;
  const chartLeft = isCompact ? 46 : 64;
  const chartRight = isCompact ? 306 : 542;
  const chartTop = isCompact ? 28 : 24;
  const chartBase = isCompact ? 208 : 232;
  const plotW = chartRight - chartLeft;
  const plotH = chartBase - chartTop;
  const slotW = plotW / quarters.length;
  const yTicks = isCompact ? [0, 0.5, 1] : [0, 0.25, 0.5, 0.75, 1];

  // Anchor Right Y-Axis so changing Check Size, Cap, or Multiple visibly moves the Stake curve
  // while keeping the amber stake polyline cleanly below the bar-top ARR text labels
  const rightAxisMaxStake = Math.max(
    maxArrChart * 2.1,
    ...quarters.map((q) => q.investorStakeValue * 1.32)
  );
  const stakePoints = quarters
    .map((q, idx) => {
      const cx = chartLeft + idx * slotW + slotW / 2;
      const cy = chartBase - (q.investorStakeValue / rightAxisMaxStake) * plotH;
      return `${cx.toFixed(1)},${cy.toFixed(1)}`;
    })
    .join(' ');

  const oneMillionY = chartBase - (1_000_000 / maxArrChart) * plotH;

  const shouldRenderBarLabel = (idx: number) => {
    if (!isCompact) return true;
    if (idx === focusedQuarterIdx) return true;
    if (idx === 7 && Math.abs(focusedQuarterIdx - 7) >= 2) return true;
    if (idx === 3 && Math.abs(focusedQuarterIdx - 3) >= 2) return true;
    if (idx === 0 && Math.abs(focusedQuarterIdx - 0) >= 2) return true;
    return false;
  };

  return (
    <section
      id="investor-returns"
      className="eg-section eg-section-dark eg-dark-surface"
      aria-labelledby="returns-heading"
    >
      <div className="eg-container">
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'flex-end',
            gap: '1rem',
            marginBlockEnd: '1.75rem',
          }}
        >
          <div className="eg-section-head" style={{ marginBlockEnd: 0 }}>
            <div className="eg-kicker">
              <span className="eg-kicker-bar" aria-hidden="true" />
              <span>24-Month Investor Return &amp; ARR Expansion Simulator</span>
            </div>
            <h2 id="returns-heading" className="eg-h2">
              How a {formatCompactCurrency(input.checkSize)} Pre-Seed Check Compounds Over 24 Months
            </h2>
            <p className="eg-lead">
              Because gain-share revenue scales automatically as enterprise customers deploy more
              agents—and 1&nbsp;PE operating partner unlocks 30–80 portfolio software companies—
              <span translate="no">EvalGate AI</span> compounds net dollar retention{' '}
              {trajectory.isSelfSustainingOnPreSeed
                ? `while reaching cash-flow breakeven in ${trajectory.breakevenQuarter} on $500K raised.`
                : `while maintaining positive cash reserves (${formatCompactCurrency(
                    trajectory.lowestCashBalance
                  )} floor) across all 8 quarters.`}
            </p>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.6rem' }}>
            <button
              type="button"
              className="eg-btn eg-btn-slate"
              onClick={onShareModelLink}
            >
              Copy Shareable IC Model Link
            </button>
            <button
              type="button"
              className="eg-btn eg-btn-primary"
              onClick={onOpenBriefingModal}
            >
              Reserve Pre-Seed Allocation
            </button>
          </div>
        </div>

        {/* 3 Scenario Presets */}
        <div className="eg-scenario-bar" role="group" aria-label="24-month financial scenarios">
          {(
            Object.entries(SCENARIO_PRESETS) as [
              Exclude<ScenarioId, 'custom'>,
              (typeof SCENARIO_PRESETS)['base'],
            ][]
          ).map(([id, preset]) => {
            const isSelected = scenario === id;
            return (
              <button
                key={id}
                type="button"
                className="eg-scenario-btn"
                aria-pressed={isSelected}
                onClick={() => onSelectScenario(id)}
              >
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: '0.5rem',
                    marginBlockEnd: '0.3rem',
                  }}
                >
                  <strong style={{ fontSize: '0.96rem' }}>{preset.label}</strong>
                  <span className="eg-trace-badge badge-emerald">{preset.tag}</span>
                </div>
                <div style={{ fontSize: '0.8rem', color: 'var(--eg-slate-muted)', lineHeight: 1.4 }}>
                  {preset.description}
                </div>
              </button>
            );
          })}
        </div>

        {/* 4 Investor Return Headline Readouts */}
        <div className="eg-kpi-grid-4">
          <div className="eg-kpi-box highlight-emerald">
            <div className="eg-kpi-label">Your 24-Month Stake Value</div>
            <div className="eg-kpi-value" style={{ color: 'var(--eg-emerald-bright)' }}>
              {formatCompactCurrency(trajectory.investorYear2Value)}
            </div>
            <div className="eg-kpi-sub">
              Net gain: +{formatCompactCurrency(trajectory.investorNetGain)} (
              {formatPercent(trajectory.finalOwnershipPct, 1)} ownership)
            </div>
          </div>

          <div className="eg-kpi-box highlight-emerald">
            <div className="eg-kpi-label">24-Month Return (MOIC &amp; IRR)</div>
            <div className="eg-kpi-value" style={{ color: 'var(--eg-emerald-bright)' }}>
              {formatMultiple(trajectory.moic)}
            </div>
            <div className="eg-kpi-sub">
              {formatPercent(trajectory.annualizedIrrPct, 0)} annualized IRR{' '}
              {input.includeSeriesADilution ? '(net of 18% Series A)' : '(pre-Series A dilution)'}
            </div>
          </div>

          <div className="eg-kpi-box">
            <div className="eg-kpi-label">Year 1 &rarr; Year 2 Ending ARR</div>
            <div className="eg-kpi-value">
              {formatCompactCurrency(trajectory.year1Arr)} &rarr;{' '}
              {formatCompactCurrency(trajectory.year2Arr)}
            </div>
            <div className="eg-kpi-sub">
              {trajectory.year1Logos} Yr-1 logos &rarr; {trajectory.year2Logos} Yr-2 logos (
              {trajectory.year2PeLogos} via PE)
            </div>
          </div>

          <div className="eg-kpi-box">
            <div className="eg-kpi-label">Implied Month-24 Valuation</div>
            <div className="eg-kpi-value" style={{ color: 'var(--eg-cobalt-bright)' }}>
              {formatCompactCurrency(trajectory.impliedYear2Valuation)}
            </div>
            <div className="eg-kpi-sub">
              At {input.exitMultiple}x ARR &middot; Breakeven: {trajectory.breakevenQuarter}
            </div>
          </div>
        </div>

        {/* Two-Column Controls + 8-Quarter Interactive Chart */}
        <div className="eg-two-col">
          {/* Left: Investor Deal & Growth Controls */}
          <div className="eg-panel-dark">
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: '0.5rem',
                marginBlockEnd: '0.9rem',
              }}
            >
              <h3 className="eg-h3" style={{ marginBlockEnd: 0 }}>
                Stress-Test Deal Terms &amp; Growth Drivers
              </h3>
              <span
                className={`eg-trace-badge ${
                  scenario === 'custom' || linkCustomerAcv ? 'badge-cobalt' : 'badge-emerald'
                }`}
              >
                {scenario === 'custom'
                  ? 'Custom Terms'
                  : SCENARIO_PRESETS[scenario].label}
                {linkCustomerAcv ? ' · Linked ACV' : ''}
              </span>
            </div>

            <RangeControl
              label="Your Pre-Seed Investment Check"
              name="investor-check-size"
              min={25_000}
              max={500_000}
              step={25_000}
              value={input.checkSize}
              formattedValue={formatCurrency(input.checkSize)}
              ariaValueText={formatCurrency(input.checkSize)}
              hint="Total Pre-Seed round is $500,000 (lead or syndicate allocation)."
              onChange={onChangeCheckSize}
            />

            <RangeControl
              label="Pre-Seed Post-Money Valuation Cap"
              name="post-money-cap"
              min={4_000_000}
              max={8_000_000}
              step={250_000}
              value={input.postMoneyCap}
              formattedValue={formatCompactCurrency(input.postMoneyCap)}
              ariaValueText={formatCurrency(input.postMoneyCap)}
              hint={`Initial Pre-Seed ownership: ${formatPercent(trajectory.initialOwnershipPct, 1)}.`}
              onChange={onChangePostMoneyCap}
            />

            <RangeControl
              label="PE Operating Partner Portfolio Deals (24-Mo)"
              name="pe-partner-deals"
              min={0}
              max={5}
              step={1}
              value={input.pePartnerDeals}
              formattedValue={`${input.pePartnerDeals} PE ${
                input.pePartnerDeals === 1 ? 'deal' : 'deals'
              }`}
              ariaValueText={`${input.pePartnerDeals} Private Equity portfolio operating agreements`}
              hint="Each PE deal activates 16 paying portfolio companies over 24 months (5 in Yr 1 + 11 in Yr 2; phased rollout across a 30–80 company PE portfolio)."
              onChange={onChangePeDeals}
            />

            <RangeControl
              label="Annual Net Dollar Retention (Token Growth)"
              name="net-dollar-retention"
              min={110}
              max={160}
              step={5}
              value={input.netDollarRetentionPct}
              formattedValue={formatPercent(input.netDollarRetentionPct, 0)}
              ariaValueText={`${input.netDollarRetentionPct} percent net dollar retention`}
              hint="Gain-share fees expand automatically as existing customers ship new agent workflows."
              onChange={onChangeNdr}
            />

            {/* ARR Multiple Toggle */}
            <div style={{ marginBlockStart: '0.9rem' }}>
              <div style={{ fontSize: '0.84rem', fontWeight: 600, marginBlockEnd: '0.45rem' }}>
                Month-24 Series A / Growth ARR Multiple
              </div>
              <div className="eg-pill-group" role="group" aria-label="Month 24 ARR valuation multiple">
                {MULTIPLE_OPTIONS.map((mult) => (
                  <button
                    key={mult}
                    type="button"
                    className="eg-pill-btn"
                    aria-pressed={input.exitMultiple === mult}
                    onClick={() => onChangeMultiple(mult)}
                  >
                    {mult}x ARR {mult === 15 ? '(Benchmark)' : ''}
                  </button>
                ))}
              </div>
            </div>

            {/* Institutional Toggles: Series A Dilution & ACV Link */}
            <div
              style={{
                marginBlockStart: '1.1rem',
                paddingBlockStart: '0.95rem',
                borderBlockStart: '1px solid var(--eg-slate-border)',
                display: 'grid',
                gap: '0.5rem',
                fontSize: '0.83rem',
              }}
            >
              <label className="eg-check-label">
                <input
                  type="checkbox"
                  className="eg-checkbox"
                  name="include-series-a-dilution"
                  checked={input.includeSeriesADilution}
                  onChange={(e) => onToggleDilution(e.currentTarget.checked)}
                />
                <span>
                  Deduct <strong>18% Series A dilution</strong> in Year 2 (institutional net MOIC)
                </span>
              </label>

              <label className="eg-check-label">
                <input
                  type="checkbox"
                  className="eg-checkbox"
                  name="link-customer-acv"
                  checked={linkCustomerAcv}
                  onChange={(e) => onToggleLinkAcv(e.currentTarget.checked)}
                />
                <span>
                  Link per-logo ACV to Unit Economics slider (
                  <strong
                    className="mono"
                    style={{ color: linkCustomerAcv ? 'var(--eg-emerald-bright)' : undefined }}
                  >
                    {formatCurrency(simulatedCustomerAcv)}/logo
                  </strong>{' '}
                  live vs.{' '}
                  <strong
                    className="mono"
                    style={{ color: !linkCustomerAcv ? 'var(--eg-emerald-bright)' : undefined }}
                  >
                    {formatCurrency(DEFAULT_BENCHMARK_ACV_USD)}/logo
                  </strong>{' '}
                  blended $60K–$84K ICP midpoint)
                </span>
              </label>
            </div>
          </div>

          {/* Right: 8-Quarter SVG ARR & Stake Trajectory + Quarter Inspector */}
          <div className="eg-panel-dark">
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: '0.6rem',
                marginBlockEnd: '0.65rem',
              }}
            >
              <div>
                <h3 className="eg-h3" style={{ marginBlockEnd: '0.1rem' }}>
                  8-Quarter ARR &amp; Investor Stake Expansion (Q1 ’27 – Q4 ’28)
                </h3>
                <div style={{ fontSize: '0.8rem', color: 'var(--eg-slate-muted)' }}>
                  Active ACV:{' '}
                  <strong className="mono" style={{ color: 'var(--eg-slate-text)' }}>
                    {formatCurrency(input.annualAcvPerLogo)}/logo
                  </strong>{' '}
                  ({linkCustomerAcv ? 'Linked to Unit ROI slider' : 'Blended 12–17 logo ICP midpoint'})
                </div>
              </div>

              <div
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  gap: '0.75rem',
                  fontSize: '0.74rem',
                  color: 'var(--eg-slate-muted)',
                }}
              >
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
                  <span
                    style={{
                      width: 10,
                      height: 10,
                      borderRadius: 2,
                      backgroundColor: '#0284C7',
                      display: 'inline-block',
                    }}
                  />
                  Direct ARR (Left)
                </span>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
                  <span
                    style={{
                      width: 10,
                      height: 10,
                      borderRadius: 2,
                      backgroundColor: '#10B981',
                      display: 'inline-block',
                    }}
                  />
                  PE Wedge ARR
                </span>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
                  <span
                    style={{
                      width: 12,
                      height: 0,
                      borderBlockStart: '2px dashed #6EE7B7',
                      display: 'inline-block',
                    }}
                  />
                  $1M ARR Gate
                </span>
                <span
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.35rem',
                    color: '#FCD34D',
                  }}
                >
                  <span
                    style={{
                      width: 12,
                      height: 3,
                      backgroundColor: '#F59E0B',
                      display: 'inline-block',
                    }}
                  />
                  Your Stake (Right)
                </span>
              </div>
            </div>

            <svg
              className="eg-chart-svg"
              viewBox={`0 0 ${svgWidth} ${svgHeight}`}
              role="img"
              aria-label={`8-quarter ARR projection reaching ${formatCompactCurrency(
                trajectory.year1Arr
              )} at Month 12 and ${formatCompactCurrency(
                trajectory.year2Arr
              )} at Month 24, valuing your stake at ${formatCompactCurrency(
                trajectory.investorYear2Value
              )}.`}
            >
              {/* Left Y-Axis (Company ARR) & Right Y-Axis (Your Stake Value) Gridlines */}
              {yTicks.map((t) => {
                const y = chartBase - t * plotH;
                const arrVal = maxArrChart * t;
                const stakeVal = rightAxisMaxStake * t;
                return (
                  <g key={t}>
                    <line
                      x1={chartLeft}
                      y1={y}
                      x2={chartRight}
                      y2={y}
                      stroke="#243659"
                      strokeDasharray={t === 0 ? undefined : '4 3'}
                    />
                    <text
                      x={chartLeft - 6}
                      y={y + 4}
                      textAnchor="end"
                      fill="#A3B3C9"
                      fontSize={isCompact ? '9.8' : '9.5'}
                      fontFamily="IBM Plex Mono, monospace"
                    >
                      {formatCompactCurrency(arrVal)}
                    </text>
                    <text
                      x={chartRight + 6}
                      y={y + 4}
                      textAnchor="start"
                      fill="#FCD34D"
                      fontSize={isCompact ? '9.8' : '9.5'}
                      fontFamily="IBM Plex Mono, monospace"
                    >
                      {formatCompactCurrency(stakeVal)}
                    </text>
                  </g>
                );
              })}

              {/* $1.0M Series A Threshold Dashed Line */}
              {oneMillionY >= chartTop + 8 && oneMillionY <= chartBase - 10 ? (
                <line
                  x1={chartLeft}
                  y1={oneMillionY}
                  x2={chartRight}
                  y2={oneMillionY}
                  stroke="#6EE7B7"
                  strokeWidth="1.2"
                  strokeDasharray="4 3"
                />
              ) : null}

              {/* Stacked Quarterly ARR Bars (Cohort-Compounded Direct vs PE Wedge ARR) */}
              {quarters.map((q, idx) => {
                const cx = chartLeft + idx * slotW + slotW / 2;
                const barW = isCompact ? 18 : 32;
                const x = cx - barW / 2;
                const totalBarH = Math.max(3, (q.endingArr / maxArrChart) * plotH);
                const directShare = q.endingArr > 0 ? q.directArr / q.endingArr : 1;
                const directH = totalBarH * directShare;
                const peH = Math.max(0, totalBarH - directH);
                const isSelected = idx === focusedQuarterIdx;

                return (
                  <g
                    key={q.quarterLabel}
                    style={{ cursor: 'pointer' }}
                    onClick={() => setFocusedQuarterIdx(idx)}
                  >
                    {isSelected ? (
                      <rect
                        x={cx - slotW / 2 + 1.5}
                        y={chartTop}
                        width={slotW - 3}
                        height={plotH}
                        rx="6"
                        fill="rgba(56, 189, 248, 0.08)"
                        stroke="rgba(56, 189, 248, 0.35)"
                      />
                    ) : null}

                    {/* Direct Logos ARR Segment */}
                    <rect
                      x={x}
                      y={chartBase - directH}
                      width={barW}
                      height={directH}
                      rx={peH < 1 ? 4 : 0}
                      fill="#0284C7"
                    />

                    {/* PE Wedge Logos ARR Segment */}
                    {peH >= 1 ? (
                      <rect
                        x={x}
                        y={chartBase - directH - peH}
                        width={barW}
                        height={peH}
                        rx="4"
                        fill="#10B981"
                      />
                    ) : null}

                    {/* X-Axis Quarter Label */}
                    <text
                      x={cx}
                      y={chartBase + 17}
                      textAnchor="middle"
                      fill={isSelected ? '#6EE7B7' : '#A3B3C9'}
                      fontSize="9.8"
                      fontWeight={isSelected ? '700' : '500'}
                      fontFamily="IBM Plex Mono, monospace"
                    >
                      {isCompact ? `Q${(idx % 4) + 1}` : q.quarterLabel}
                    </text>
                  </g>
                );
              })}

              {isCompact ? (
                <g>
                  <text
                    x={chartLeft + plotW * 0.25}
                    y={chartBase + 32}
                    textAnchor="middle"
                    fill="#A3B3C9"
                    fontSize="9.5"
                    fontWeight="600"
                  >
                    2027 (Yr 1)
                  </text>
                  <text
                    x={chartLeft + plotW * 0.75}
                    y={chartBase + 32}
                    textAnchor="middle"
                    fill="#A3B3C9"
                    fontSize="9.5"
                    fontWeight="600"
                  >
                    2028 (Yr 2)
                  </text>
                </g>
              ) : null}

              {/* Investor Stake Overlay Line (Scaled to Right Y-Axis) */}
              <polyline
                fill="none"
                stroke="#F59E0B"
                strokeWidth="2.5"
                points={stakePoints}
              />
              {quarters.map((q, idx) => {
                const cx = chartLeft + idx * slotW + slotW / 2;
                const cy = chartBase - (q.investorStakeValue / rightAxisMaxStake) * plotH;
                return (
                  <circle
                    key={`pt-${q.quarterLabel}`}
                    cx={cx}
                    cy={cy}
                    r={idx === focusedQuarterIdx ? 5.2 : 3.4}
                    fill="#F59E0B"
                    stroke="#0B1324"
                    strokeWidth="1.6"
                    style={{ cursor: 'pointer' }}
                    onClick={() => setFocusedQuarterIdx(idx)}
                  />
                );
              })}

              {/* ARR Labels Painted on Top Layer with Halo Stroke for Guaranteed Legibility */}
              {quarters.map((q, idx) => {
                if (!shouldRenderBarLabel(idx)) return null;
                const cx = chartLeft + idx * slotW + slotW / 2;
                const totalBarH = Math.max(3, (q.endingArr / maxArrChart) * plotH);
                const isSelected = idx === focusedQuarterIdx;
                return (
                  <text
                    key={`lbl-${q.quarterLabel}`}
                    x={cx}
                    y={chartBase - totalBarH - 6}
                    textAnchor="middle"
                    fill={isSelected ? '#FFFFFF' : '#CBD5E1'}
                    stroke="#121E36"
                    strokeWidth="3"
                    strokeLinejoin="round"
                    style={{ paintOrder: 'stroke', pointerEvents: 'none' }}
                    fontSize={isCompact ? '9.8' : '9'}
                    fontWeight={isSelected ? '700' : '600'}
                    fontFamily="IBM Plex Mono, monospace"
                  >
                    {formatCompactCurrency(q.endingArr)}
                  </text>
                );
              })}
            </svg>

            {/* Keyboard-Accessible Quarter Selector Buttons */}
            <div className="eg-quarter-strip" role="group" aria-label="Inspect individual quarter">
              {quarters.map((q, idx) => (
                <button
                  key={q.quarterLabel}
                  type="button"
                  className="eg-q-btn"
                  aria-pressed={idx === focusedQuarterIdx}
                  onClick={() => setFocusedQuarterIdx(idx)}
                >
                  {q.quarterLabel}
                </button>
              ))}
            </div>

            {/* Active Quarter Detail Strip */}
            <div
              style={{
                marginBlockStart: '0.9rem',
                padding: '0.85rem 1rem',
                borderRadius: 'var(--eg-radius-md)',
                backgroundColor: 'var(--eg-slate-card)',
                border: '1px solid var(--eg-slate-border)',
              }}
              aria-live="polite"
            >
              <div
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  justifyContent: 'space-between',
                  gap: '0.5rem',
                  marginBlockEnd: '0.35rem',
                }}
              >
                <strong className="mono" style={{ color: 'var(--eg-emerald-bright)' }}>
                  {activeQuarter.quarterLabel} (Month {activeQuarter.monthNumber}) &middot;{' '}
                  {activeQuarter.totalLogos} Active Logos ({activeQuarter.directLogos} Direct +{' '}
                  {activeQuarter.pePortfolioLogos} PE)
                </strong>
                <span className="mono" style={{ fontWeight: 700 }}>
                  Stake: {formatCompactCurrency(activeQuarter.investorStakeValue)} (
                  {formatMultiple(activeQuarter.moic)})
                </span>
              </div>
              <div style={{ fontSize: '0.84rem', color: 'var(--eg-slate-text)' }}>
                {activeQuarter.milestone}
              </div>
              <div
                className="mono"
                style={{
                  fontSize: '0.76rem',
                  color: 'var(--eg-slate-muted)',
                  marginBlockStart: '0.4rem',
                }}
              >
                Ending ARR: {formatCurrency(activeQuarter.endingArr)} &middot; Qtr Net Cashflow:{' '}
                {activeQuarter.quarterlyNetCashFlow >= 0 ? '+' : ''}
                {formatCurrency(activeQuarter.quarterlyNetCashFlow)} &middot; Operating Cash
                Reserve: {formatCurrency(activeQuarter.cumulativeCashBalance)}
              </div>
            </div>
          </div>
        </div>

        {/* Accessible Responsive 8-Quarter Financial Ledger Table */}
        <div
          tabIndex={0}
          role="region"
          aria-labelledby="quarter-ledger-caption"
          className="eg-table-region"
        >
          <table className="eg-ledger-table tabular-nums">
            <caption id="quarter-ledger-caption">
              24-Month Quarter-by-Quarter ARR, Cash Solvency &amp; Investor Stake Schedule —
              Operating Cash Reserve (Excl. Series A Proceeds), Floor:{' '}
              {formatCurrency(trajectory.lowestCashBalance)}
            </caption>
            <thead>
              <tr>
                <th scope="col">Quarter</th>
                <th scope="col">Active Logos</th>
                <th scope="col">Ending ARR</th>
                <th scope="col">Qtr Net Cashflow</th>
                <th scope="col">Operating Cash Reserve</th>
                <th scope="col">Implied Valuation ({input.exitMultiple}x)</th>
                <th scope="col">Your Stake (MOIC)</th>
              </tr>
            </thead>
            <tbody>
              {quarters.map((q, idx) => (
                <tr
                  key={q.quarterLabel}
                  className={idx === focusedQuarterIdx ? 'is-highlighted' : undefined}
                  onClick={() => setFocusedQuarterIdx(idx)}
                  style={{ cursor: 'pointer' }}
                >
                  <th scope="row">
                    {q.quarterLabel} (Mo {q.monthNumber})
                  </th>
                  <td className="mono">
                    {formatInteger(q.totalLogos)} ({q.directLogos}D / {q.pePortfolioLogos}PE)
                  </td>
                  <td className="mono" style={{ fontWeight: 700 }}>
                    {formatCompactCurrency(q.endingArr)}
                  </td>
                  <td
                    className="mono"
                    style={{
                      color:
                        q.quarterlyNetCashFlow >= 0
                          ? 'var(--eg-emerald-bright)'
                          : 'var(--eg-slate-muted)',
                    }}
                  >
                    {q.quarterlyNetCashFlow >= 0 ? '+' : ''}
                    {formatCompactCurrency(q.quarterlyNetCashFlow)}
                  </td>
                  <td className="mono">{formatCompactCurrency(q.cumulativeCashBalance)}</td>
                  <td className="mono">{formatCompactCurrency(q.impliedEnterpriseValue)}</td>
                  <td
                    className="mono"
                    style={{ fontWeight: 700, color: 'var(--eg-emerald-bright)' }}
                  >
                    {formatCompactCurrency(q.investorStakeValue)} ({formatMultiple(q.moic)})
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
