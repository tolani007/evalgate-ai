import { describe, expect, it } from 'vitest';
import {
  calculateCustomerEconomics,
  calculateInvestorTrajectory,
  DEFAULT_BENCHMARK_ACV_USD,
  DEFAULT_URL_STATE,
  parseUrlState,
  SCENARIO_PRESETS,
  serializeUrlState,
  SOFTWARE_GROSS_MARGIN,
} from '../lib/economics';
import { formatCompactCurrency, formatCurrency, formatMultiple } from '../lib/format';

describe('calculateCustomerEconomics', () => {
  it('matches the exact Slide 4 Pre-Seed Deck baseline ($50K/mo -> $22.5K API + $7K Fee + $20.5K Net Profit)', () => {
    const res = calculateCustomerEconomics({
      monthlyApiSpend: 50_000,
      routineCallSharePct: 70,
      loopWastePct: 10,
      cheaperModelCompression: 10,
    });

    expect(Math.round(res.loopSavingsDollars)).toBe(5_000);
    expect(Math.round(res.routedBaselineSpend)).toBe(25_000);
    expect(Math.round(res.routedOptimizedSpend)).toBe(2_500);
    expect(Math.round(res.frontierRetainedSpend)).toBe(20_000);
    expect(Math.round(res.optimizedApiSpend)).toBe(22_500);
    expect(Math.round(res.grossMonthlySavings)).toBe(27_500);
    expect(res.savingsRatePct).toBeCloseTo(55.0, 2);
    expect(Math.round(res.evalgateMonthlyFee)).toBe(7_000);
    expect(Math.round(res.annualAcv)).toBe(84_000);
    expect(Math.round(res.netBuyerMonthlyProfit)).toBe(20_500);
    expect(res.netCashPerDollarFee).toBeCloseTo(20_500 / 7_000, 2);
    expect(res.isSelfFunding).toBe(true);
  });

  it('handles zero, negative, NaN, and Infinity inputs safely without NaN outputs', () => {
    const zeroRes = calculateCustomerEconomics({
      monthlyApiSpend: 0,
      routineCallSharePct: 70,
      loopWastePct: 10,
      cheaperModelCompression: 10,
    });
    expect(zeroRes.optimizedApiSpend).toBe(0);
    expect(zeroRes.evalgateMonthlyFee).toBe(0);
    expect(zeroRes.netCashPerDollarFee).toBe(0);
    expect(zeroRes.logosForOneMillionArr).toBe(0);

    const nanRes = calculateCustomerEconomics({
      monthlyApiSpend: Number.NaN,
      routineCallSharePct: Number.POSITIVE_INFINITY,
      loopWastePct: -50,
      cheaperModelCompression: Number.NaN,
    });
    expect(Number.isFinite(nanRes.optimizedApiSpend)).toBe(true);
    expect(Number.isFinite(nanRes.annualAcv)).toBe(true);
    expect(nanRes.loopWastePct).toBe(0);
  });

  it('flags non-self-funding edge case when zero routine routing and zero loop waste are configured', () => {
    const res = calculateCustomerEconomics({
      monthlyApiSpend: 20_000,
      routineCallSharePct: 0,
      loopWastePct: 0,
      cheaperModelCompression: 10,
    });
    expect(res.grossMonthlySavings).toBe(0);
    expect(res.evalgateMonthlyFee).toBe(1_500);
    expect(res.netBuyerMonthlyProfit).toBe(-1_500);
    expect(res.isSelfFunding).toBe(false);
  });
});

describe('calculateInvestorTrajectory', () => {
  it('produces >$1.2M Year-1 ARR, positive cash reserve throughout, and >10x 24-month MOIC in Base Case', () => {
    const base = SCENARIO_PRESETS.base;
    const res = calculateInvestorTrajectory({
      checkSize: 500_000,
      postMoneyCap: base.postMoneyCap,
      pePartnerDeals: base.pePartnerDeals,
      netDollarRetentionPct: base.netDollarRetentionPct,
      exitMultiple: base.exitMultiple,
      includeSeriesADilution: true,
      annualAcvPerLogo: DEFAULT_BENCHMARK_ACV_USD,
    });

    expect(res.quarters).toHaveLength(8);
    expect(res.year1Arr).toBeGreaterThan(1_200_000);
    expect(res.year2Arr).toBeGreaterThan(4_000_000);
    expect(res.lowestCashBalance).toBeGreaterThan(250_000);
    expect(res.initialOwnershipPct).toBeCloseTo(10.0, 2);
    expect(res.finalOwnershipPct).toBeCloseTo(8.2, 2);
    expect(res.moic).toBeGreaterThan(10);
  });

  it('uses exact quarter-average revenue ((prevActiveArr + activeArr) / 2) / 4 and activates 16 PE logos per deal over 24 months', () => {
    const singlePe = calculateInvestorTrajectory({
      checkSize: 500_000,
      postMoneyCap: 5_000_000,
      pePartnerDeals: 1,
      netDollarRetentionPct: 135,
      exitMultiple: 15,
      includeSeriesADilution: true,
      annualAcvPerLogo: DEFAULT_BENCHMARK_ACV_USD,
    });

    // 1 PE deal activates 5 paying portfolio logos in Year 1 and 11 in Year 2 (16 total)
    expect(singlePe.quarters[3].pePortfolioLogos).toBe(5);
    expect(singlePe.year2PeLogos).toBe(16);

    // Verify exact quarter-average revenue recognition across all 8 quarters
    for (let idx = 0; idx < singlePe.quarters.length; idx++) {
      const prevArr = idx === 0 ? 0 : singlePe.quarters[idx - 1].endingArr;
      const curArr = singlePe.quarters[idx].endingArr;
      const expectedQuarterRevenue = (prevArr + curArr) / 2 / 4;
      const expectedGrossProfit = expectedQuarterRevenue * SOFTWARE_GROSS_MARGIN;
      expect(singlePe.quarters[idx].quarterlyGrossProfit).toBeCloseTo(expectedGrossProfit, 6);
    }
  });

  it('maintains positive return multiple even in Conservative Floor with 0 PE deals and 18% dilution', () => {
    const cons = SCENARIO_PRESETS.conservative;
    const res = calculateInvestorTrajectory({
      checkSize: 250_000,
      postMoneyCap: cons.postMoneyCap,
      pePartnerDeals: cons.pePartnerDeals,
      netDollarRetentionPct: cons.netDollarRetentionPct,
      exitMultiple: cons.exitMultiple,
      includeSeriesADilution: true,
      annualAcvPerLogo: DEFAULT_BENCHMARK_ACV_USD,
    });

    expect(res.year1Arr).toBeGreaterThan(1_000_000);
    expect(res.year2PeLogos).toBe(0);
    expect(res.moic).toBeGreaterThan(4.0);
  });

  it('scales ownership linearly with checkSize and increases stake when Series A dilution is disabled', () => {
    const diluted = calculateInvestorTrajectory({
      checkSize: 250_000,
      postMoneyCap: 5_000_000,
      pePartnerDeals: 2,
      netDollarRetentionPct: 135,
      exitMultiple: 15,
      includeSeriesADilution: true,
      annualAcvPerLogo: DEFAULT_BENCHMARK_ACV_USD,
    });
    const undiluted = calculateInvestorTrajectory({
      checkSize: 250_000,
      postMoneyCap: 5_000_000,
      pePartnerDeals: 2,
      netDollarRetentionPct: 135,
      exitMultiple: 15,
      includeSeriesADilution: false,
      annualAcvPerLogo: DEFAULT_BENCHMARK_ACV_USD,
    });

    expect(undiluted.investorYear2Value).toBeGreaterThan(diluted.investorYear2Value);
    expect(diluted.moic).toBeCloseTo(undiluted.moic * 0.82, 2);
  });

  it('tracks cohort-compounded directArr and pePortfolioArr separately and stays solvent even at minimum linked ACV', () => {
    const res = calculateInvestorTrajectory({
      checkSize: 500_000,
      postMoneyCap: 5_000_000,
      pePartnerDeals: 3,
      netDollarRetentionPct: 145,
      exitMultiple: 15,
      includeSeriesADilution: true,
      annualAcvPerLogo: DEFAULT_BENCHMARK_ACV_USD,
    });

    for (const q of res.quarters) {
      expect(q.directArr + q.pePortfolioArr).toBeCloseTo(q.endingArr, 4);
    }
    const q8 = res.quarters[7];
    // Earlier Q1 direct logos compounded longer than later PE logos
    expect(q8.directArr / q8.endingArr).toBeGreaterThan(q8.directLogos / q8.totalLogos);

    // Extreme low-end customer spend ($15K/mo, 40% routine, 0% loop) linked into 0-PE floor
    const minCust = calculateCustomerEconomics({
      monthlyApiSpend: 15_000,
      routineCallSharePct: 40,
      loopWastePct: 0,
      cheaperModelCompression: 10,
    });
    const floorTrajectory = calculateInvestorTrajectory({
      checkSize: 250_000,
      postMoneyCap: 6_000_000,
      pePartnerDeals: 0,
      netDollarRetentionPct: 110,
      exitMultiple: 12,
      includeSeriesADilution: true,
      annualAcvPerLogo: minCust.annualAcv,
    });
    expect(floorTrajectory.lowestCashBalance).toBeGreaterThan(0);
  });
});

describe('URL state parsing & formatting resilience', () => {
  it('derives preset fallbacks for ?scenario=conservative and ?scenario=pe_wedge cleanly', () => {
    const cons = parseUrlState('?scenario=conservative');
    expect(cons.scenario).toBe('conservative');
    expect(cons.postMoneyCap).toBe(SCENARIO_PRESETS.conservative.postMoneyCap);
    expect(cons.pePartnerDeals).toBe(SCENARIO_PRESETS.conservative.pePartnerDeals);
    expect(cons.netDollarRetentionPct).toBe(SCENARIO_PRESETS.conservative.netDollarRetentionPct);
    expect(cons.exitMultiple).toBe(SCENARIO_PRESETS.conservative.exitMultiple);

    const wedge = parseUrlState('?scenario=pe_wedge');
    expect(wedge.scenario).toBe('pe_wedge');
    expect(wedge.postMoneyCap).toBe(SCENARIO_PRESETS.pe_wedge.postMoneyCap);
    expect(wedge.pePartnerDeals).toBe(SCENARIO_PRESETS.pe_wedge.pePartnerDeals);
    expect(wedge.netDollarRetentionPct).toBe(SCENARIO_PRESETS.pe_wedge.netDollarRetentionPct);
    expect(wedge.exitMultiple).toBe(SCENARIO_PRESETS.pe_wedge.exitMultiple);
  });

  it('coerces scenario to custom when explicit query parameters diverge from the preset', () => {
    // Passing ?pe=4 without scenario= diverges from Base Case (pe=2)
    const bareOverride = parseUrlState('?pe=4');
    expect(bareOverride.scenario).toBe('custom');
    expect(bareOverride.pePartnerDeals).toBe(4);
    expect(bareOverride.netDollarRetentionPct).toBe(SCENARIO_PRESETS.base.netDollarRetentionPct);

    // Passing ?scenario=pe_wedge&pe=1 diverges from pe_wedge (pe=4) while keeping pe_wedge fallbacks
    const presetOverride = parseUrlState('?scenario=pe_wedge&pe=1');
    expect(presetOverride.scenario).toBe('custom');
    expect(presetOverride.pePartnerDeals).toBe(1);
    expect(presetOverride.netDollarRetentionPct).toBe(
      SCENARIO_PRESETS.pe_wedge.netDollarRetentionPct
    );
    expect(presetOverride.exitMultiple).toBe(SCENARIO_PRESETS.pe_wedge.exitMultiple);
  });

  it('round-trips non-default state cleanly via serializeUrlState and parseUrlState', () => {
    const customState = {
      ...DEFAULT_URL_STATE,
      gateActive: false,
      workflowId: 'pe_erp' as const,
      painId: 'pain_6_21' as const,
      monthlyApiSpend: 120_000,
      scenario: 'pe_wedge' as const,
      checkSize: 250_000,
      postMoneyCap: SCENARIO_PRESETS.pe_wedge.postMoneyCap,
      pePartnerDeals: SCENARIO_PRESETS.pe_wedge.pePartnerDeals,
      netDollarRetentionPct: SCENARIO_PRESETS.pe_wedge.netDollarRetentionPct,
      exitMultiple: SCENARIO_PRESETS.pe_wedge.exitMultiple,
      includeSeriesADilution: false,
      linkCustomerAcv: true,
      lens: 'pe' as const,
      pePortfolioCount: 50,
      peAvgPortCoSpend: 65_000,
      sovereignRegion: 'eu' as const,
    };

    const query = serializeUrlState(customState);
    // Redundant preset values are omitted from the query when they match SCENARIO_PRESETS.pe_wedge
    expect(query).not.toContain('ndr=');
    expect(query).not.toContain('mult=');
    const parsed = parseUrlState(query);
    expect(parsed).toEqual(customState);
  });

  it('sanitizes malformed or out-of-range query parameters safely', () => {
    const parsed = parseUrlState(
      '?gate=invalid&wf=malicious&pain=unknown&spend=-99999&check=abc&cap=999999999&pe=-4&ndr=999&lens=foo&portcos=999&portcoSpend=-5&region=mars'
    );

    expect(parsed.gateActive).toBe(true);
    expect(parsed.workflowId).toBe('swe_agent');
    expect(parsed.painId).toBe('pain_17');
    expect(parsed.monthlyApiSpend).toBe(15_000);
    expect(parsed.checkSize).toBe(DEFAULT_URL_STATE.checkSize);
    expect(parsed.postMoneyCap).toBe(8_000_000);
    expect(parsed.pePartnerDeals).toBe(0);
    expect(parsed.netDollarRetentionPct).toBe(160);
    expect(parsed.scenario).toBe('custom');
    expect(parsed.lens).toBe('vc');
    expect(parsed.pePortfolioCount).toBe(80);
    expect(parsed.peAvgPortCoSpend).toBe(20_000);
    expect(parsed.sovereignRegion).toBe('gcc');
  });

  it('formats currencies and multiples safely even for non-finite numbers', () => {
    expect(formatCurrency(50_000)).toBe('$50,000');
    expect(formatCompactCurrency(5_420_000)).toBe('$5.42M');
    expect(formatMultiple(13.28)).toBe('13.3x');
    expect(formatCurrency(Number.NaN)).toBe('$0');
  });
});
