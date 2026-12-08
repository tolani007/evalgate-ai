export interface CustomerEconomicsInput {
  monthlyApiSpend: number;
  routineCallSharePct: number;
  loopWastePct: number;
  cheaperModelCompression: number;
}

export interface CustomerEconomicsResult {
  monthlyApiSpend: number;
  routineCallSharePct: number;
  loopWastePct: number;
  cheaperModelCompression: number;
  loopSavingsDollars: number;
  frontierRetainedSpend: number;
  routedBaselineSpend: number;
  routedOptimizedSpend: number;
  optimizedApiSpend: number;
  grossMonthlySavings: number;
  savingsRatePct: number;
  evalgateMonthlyFee: number;
  annualAcv: number;
  netBuyerMonthlyProfit: number;
  netBuyerAnnualProfit: number;
  netCashPerDollarFee: number;
  logosForOneMillionArr: number;
  isSelfFunding: boolean;
}

export type ScenarioId = 'conservative' | 'base' | 'pe_wedge' | 'custom';
export type InvestorLensId = 'vc' | 'pe' | 'sovereign';
export type SovereignRegionId = 'gcc' | 'na' | 'eu';
export type PainPointId = 'roi_baseline' | 'pain_17' | 'pain_6_21' | 'pain_30' | 'pain_89';

export interface InvestorModelInput {
  checkSize: number;
  postMoneyCap: number;
  pePartnerDeals: number;
  netDollarRetentionPct: number;
  exitMultiple: number;
  includeSeriesADilution: boolean;
  annualAcvPerLogo: number;
}

export interface QuarterPoint {
  index: number;
  quarterLabel: string;
  monthNumber: number;
  directLogos: number;
  pePortfolioLogos: number;
  totalLogos: number;
  directArr: number;
  pePortfolioArr: number;
  endingArr: number;
  quarterlyGrossProfit: number;
  quarterlyOpex: number;
  quarterlyNetCashFlow: number;
  cumulativeCashBalance: number;
  impliedEnterpriseValue: number;
  investorStakeValue: number;
  moic: number;
  milestone: string;
}

export interface InvestorTrajectoryResult {
  input: InvestorModelInput;
  initialOwnershipPct: number;
  finalOwnershipPct: number;
  seriesADilutionPct: number;
  year1Arr: number;
  year1Logos: number;
  year2Arr: number;
  year2Logos: number;
  year2DirectLogos: number;
  year2PeLogos: number;
  grossMarginPct: number;
  breakevenQuarter: string;
  lowestCashBalance: number;
  isSelfSustainingOnPreSeed: boolean;
  impliedYear2Valuation: number;
  investorYear2Value: number;
  investorNetGain: number;
  moic: number;
  annualizedIrrPct: number;
  quarters: QuarterPoint[];
}

export interface PainPointRecord {
  id: PainPointId;
  painCode: string;
  label: string;
  buyerCalls: number;
  tone: 'vermilion' | 'cobalt' | 'emerald' | 'slate';
  enterpriseSymptom: string;
  whyLegacyDashboardsFail: string;
  evalgateIntervention: string;
  quantifiedImpact: string;
}

export interface TraceCallItem {
  id: string;
  stepLabel: string;
  taskType: 'loop' | 'routine' | 'frontier';
  agentAction: string;
  directModel: string;
  directCostUsd: number;
  directLatencyMs: number;
  gatedAction: string;
  gatedModel: string;
  gatedCostUsd: number;
  gatedLatencyMs: number;
  rubricScore: string;
}

export interface WorkflowPreset {
  id: 'swe_agent' | 'support_mcp' | 'pe_erp';
  name: string;
  monthlyRequests: string;
  description: string;
  calls: TraceCallItem[];
}

export const PLATFORM_BASE_FEE_USD = 1_500;
export const GAIN_SHARE_RATE = 0.20;
export const DEFAULT_BENCHMARK_ACV_USD = 72_000;
export const PRE_SEED_ROUND_SIZE_USD = 500_000;
export const SOFTWARE_GROSS_MARGIN = 0.90;
export const SERIES_A_DILUTION_FRACTION = 0.18;

// Frontier reasoning calls carry ~1.8667x higher average token spend per request
// than routine classification/extraction sub-calls, matching the $50K → $22.5K deck baseline.
const FRONTIER_TOKEN_WEIGHT_RATIO = 28 / 15;

export function clamp(value: number, min: number, max: number, fallback: number): number {
  if (!Number.isFinite(value)) {
    return fallback;
  }
  return Math.min(max, Math.max(min, value));
}

export function calculateCustomerEconomics(raw: CustomerEconomicsInput): CustomerEconomicsResult {
  const monthlyApiSpend = clamp(raw.monthlyApiSpend, 0, 2_000_000, 50_000);
  const routineCallSharePct = clamp(raw.routineCallSharePct, 0, 95, 70);
  const loopWastePct = clamp(raw.loopWastePct, 0, 60, 10);
  const cheaperModelCompression = clamp(raw.cheaperModelCompression, 2, 25, 10);

  if (monthlyApiSpend <= 0) {
    return {
      monthlyApiSpend: 0,
      routineCallSharePct,
      loopWastePct,
      cheaperModelCompression,
      loopSavingsDollars: 0,
      frontierRetainedSpend: 0,
      routedBaselineSpend: 0,
      routedOptimizedSpend: 0,
      optimizedApiSpend: 0,
      grossMonthlySavings: 0,
      savingsRatePct: 0,
      evalgateMonthlyFee: 0,
      annualAcv: 0,
      netBuyerMonthlyProfit: 0,
      netBuyerAnnualProfit: 0,
      netCashPerDollarFee: 0,
      logosForOneMillionArr: 0,
      isSelfFunding: false,
    };
  }

  const loopSavingsDollars = monthlyApiSpend * (loopWastePct / 100);
  const productiveSpend = Math.max(0, monthlyApiSpend - loopSavingsDollars);

  const r = routineCallSharePct / 100;
  const weightedDenom = r + (1 - r) * FRONTIER_TOKEN_WEIGHT_RATIO;
  const routineDollarShare = weightedDenom > 0 ? r / weightedDenom : 0;

  const routedBaselineSpend = productiveSpend * routineDollarShare;
  const frontierRetainedSpend = productiveSpend - routedBaselineSpend;
  const routedOptimizedSpend = routedBaselineSpend / cheaperModelCompression;

  const optimizedApiSpend = frontierRetainedSpend + routedOptimizedSpend;
  const grossMonthlySavings = Math.max(0, monthlyApiSpend - optimizedApiSpend);
  const savingsRatePct = (grossMonthlySavings / monthlyApiSpend) * 100;

  const evalgateMonthlyFee = PLATFORM_BASE_FEE_USD + GAIN_SHARE_RATE * grossMonthlySavings;
  const annualAcv = evalgateMonthlyFee * 12;
  const netBuyerMonthlyProfit = grossMonthlySavings - evalgateMonthlyFee;
  const netBuyerAnnualProfit = netBuyerMonthlyProfit * 12;
  const netCashPerDollarFee = evalgateMonthlyFee > 0 ? netBuyerMonthlyProfit / evalgateMonthlyFee : 0;
  const logosForOneMillionArr = annualAcv > 0 ? Math.ceil(1_000_000 / annualAcv) : 0;

  return {
    monthlyApiSpend,
    routineCallSharePct,
    loopWastePct,
    cheaperModelCompression,
    loopSavingsDollars,
    frontierRetainedSpend,
    routedBaselineSpend,
    routedOptimizedSpend,
    optimizedApiSpend,
    grossMonthlySavings,
    savingsRatePct,
    evalgateMonthlyFee,
    annualAcv,
    netBuyerMonthlyProfit,
    netBuyerAnnualProfit,
    netCashPerDollarFee,
    logosForOneMillionArr,
    isSelfFunding: netBuyerMonthlyProfit > 0,
  };
}

const QUARTER_LABELS = [
  "Q1 '27",
  "Q2 '27",
  "Q3 '27",
  "Q4 '27",
  "Q1 '28",
  "Q2 '28",
  "Q3 '28",
  "Q4 '28",
] as const;

const QUARTER_MILESTONES = [
  'GA stateless VPC gateway + first 5 paying design partners live.',
  'SOC 2 Type II fast-track complete + initial PE portfolio operating agreements.',
  'Cross $1.0M+ ARR milestone & reach cash-flow self-sustainability.',
  'Year 1 exit: Series A readiness at >88% gross margin with proven NRR.',
  'GCC & EU sovereign GPU endpoint routing live across enterprise cohorts.',
  'Multi-portfolio PE rollouts compound via 1-line BASE_URL deployment.',
  'Automated domain rubric library covers 40+ enterprise agent workflows.',
  'Year 2 exit: High-multiple Series A / growth valuation inflection.',
] as const;

// New direct mid-market/enterprise logos added per quarter
const DIRECT_NEW_LOGOS_PER_QUARTER = [5, 3, 4, 4, 5, 6, 6, 7] as const;

// Incremental paying portfolio companies activated per signed PE Operating Partner deal per quarter
const PE_LOGOS_PER_DEAL_PER_QUARTER = [0, 1.5, 1.5, 2.0, 2.5, 2.5, 3.0, 3.0] as const;

// Lean core quarterly R&D, VPC infra, and SOC 2 schedule (USD); GTM hiring scales with gross profit
const CORE_QUARTERLY_OPEX_USD = [
  95_000,
  105_000,
  115_000,
  125_000,
  132_000,
  140_000,
  148_000,
  155_000,
] as const;

const GTM_REINVESTMENT_SHARE_OF_GROSS_PROFIT = 0.28;

export function calculateInvestorTrajectory(raw: InvestorModelInput): InvestorTrajectoryResult {
  const checkSize = clamp(raw.checkSize, 10_000, 500_000, 500_000);
  const postMoneyCap = clamp(raw.postMoneyCap, 3_000_000, 15_000_000, 5_000_000);
  const pePartnerDeals = Math.round(clamp(raw.pePartnerDeals, 0, 6, 2));
  const netDollarRetentionPct = clamp(raw.netDollarRetentionPct, 100, 180, 135);
  const exitMultiple = clamp(raw.exitMultiple, 8, 25, 15);
  const includeSeriesADilution = Boolean(raw.includeSeriesADilution);
  const annualAcvPerLogo = clamp(raw.annualAcvPerLogo, 18_000, 500_000, DEFAULT_BENCHMARK_ACV_USD);

  const normalizedInput: InvestorModelInput = {
    checkSize,
    postMoneyCap,
    pePartnerDeals,
    netDollarRetentionPct,
    exitMultiple,
    includeSeriesADilution,
    annualAcvPerLogo,
  };

  const initialOwnershipFraction = Math.min(0.5, checkSize / postMoneyCap);
  const seriesADilutionPct = includeSeriesADilution ? SERIES_A_DILUTION_FRACTION * 100 : 0;
  const finalOwnershipFraction = includeSeriesADilution
    ? initialOwnershipFraction * (1 - SERIES_A_DILUTION_FRACTION)
    : initialOwnershipFraction;

  // Convert annual NDR into quarterly compounding retention/expansion factor on existing cohorts
  const quarterlyCohortExpansion = Math.pow(netDollarRetentionPct / 100, 0.25);

  let cumulativeDirectLogos = 0;
  let cumulativePeLogosFloat = 0;
  let directArr = 0;
  let pePortfolioArr = 0;
  let cashBalance = PRE_SEED_ROUND_SIZE_USD;
  let lowestCashBalance = cashBalance;
  let breakevenQuarter = 'Month 24+';
  let foundBreakeven = false;

  const quarters: QuarterPoint[] = QUARTER_LABELS.map((quarterLabel, idx) => {
    const newDirect = DIRECT_NEW_LOGOS_PER_QUARTER[idx];
    const newPeFloat = PE_LOGOS_PER_DEAL_PER_QUARTER[idx] * pePartnerDeals;

    const prevPeLogos = Math.round(cumulativePeLogosFloat);
    cumulativeDirectLogos += newDirect;
    cumulativePeLogosFloat += newPeFloat;

    const pePortfolioLogos = Math.round(cumulativePeLogosFloat);
    const netNewPeLogosThisQuarter = Math.max(0, pePortfolioLogos - prevPeLogos);
    const totalLogos = cumulativeDirectLogos + pePortfolioLogos;

    // Compound Direct and PE cohorts separately so earlier cohorts reflect multi-quarter NDR accurately
    const prevActiveArr = directArr + pePortfolioArr;
    directArr = directArr * quarterlyCohortExpansion + newDirect * annualAcvPerLogo;
    pePortfolioArr =
      pePortfolioArr * quarterlyCohortExpansion + netNewPeLogosThisQuarter * annualAcvPerLogo;
    const activeArr = directArr + pePortfolioArr;

    // Recognized quarterly revenue uses exact average of quarter-start and quarter-end ARR / 4
    const quarterlyRevenue = (prevActiveArr + activeArr) / 2 / 4;
    const quarterlyGrossProfit = quarterlyRevenue * SOFTWARE_GROSS_MARGIN;
    // Milestone-gated hiring: lean core R&D/infra + revenue-paced GTM reinvestment + PE channel support
    const peSupportOpex = pePartnerDeals * (idx >= 1 ? 12_000 : 0);
    const quarterlyOpex =
      CORE_QUARTERLY_OPEX_USD[idx] +
      quarterlyGrossProfit * GTM_REINVESTMENT_SHARE_OF_GROSS_PROFIT +
      peSupportOpex;
    const quarterlyNetCashFlow = quarterlyGrossProfit - quarterlyOpex;

    cashBalance += quarterlyNetCashFlow;
    if (cashBalance < lowestCashBalance) {
      lowestCashBalance = cashBalance;
    }
    if (!foundBreakeven && quarterlyNetCashFlow >= 0) {
      foundBreakeven = true;
      breakevenQuarter = `${quarterLabel} (Mo ${(idx + 1) * 3})`;
    }

    // Dilution applies in Year 2 (Q1 '28 onward) when Series A closes
    const effectiveOwnershipAtQuarter =
      includeSeriesADilution && idx >= 4
        ? initialOwnershipFraction * (1 - SERIES_A_DILUTION_FRACTION)
        : initialOwnershipFraction;

    const impliedEnterpriseValue = activeArr * exitMultiple;
    const investorStakeValue = impliedEnterpriseValue * effectiveOwnershipAtQuarter;
    const moic = checkSize > 0 ? investorStakeValue / checkSize : 0;

    return {
      index: idx,
      quarterLabel,
      monthNumber: (idx + 1) * 3,
      directLogos: cumulativeDirectLogos,
      pePortfolioLogos,
      totalLogos,
      directArr,
      pePortfolioArr,
      endingArr: activeArr,
      quarterlyGrossProfit,
      quarterlyOpex,
      quarterlyNetCashFlow,
      cumulativeCashBalance: cashBalance,
      impliedEnterpriseValue,
      investorStakeValue,
      moic,
      milestone: QUARTER_MILESTONES[idx],
    };
  });

  const q4Yr1 = quarters[3];
  const q4Yr2 = quarters[7];

  const impliedYear2Valuation = q4Yr2.impliedEnterpriseValue;
  const investorYear2Value = impliedYear2Valuation * finalOwnershipFraction;
  const investorNetGain = investorYear2Value - checkSize;
  const moic = checkSize > 0 ? investorYear2Value / checkSize : 0;
  const annualizedIrrPct = moic > 0 ? (Math.pow(moic, 0.5) - 1) * 100 : -100;

  return {
    input: normalizedInput,
    initialOwnershipPct: initialOwnershipFraction * 100,
    finalOwnershipPct: finalOwnershipFraction * 100,
    seriesADilutionPct,
    year1Arr: q4Yr1.endingArr,
    year1Logos: q4Yr1.totalLogos,
    year2Arr: q4Yr2.endingArr,
    year2Logos: q4Yr2.totalLogos,
    year2DirectLogos: q4Yr2.directLogos,
    year2PeLogos: q4Yr2.pePortfolioLogos,
    grossMarginPct: SOFTWARE_GROSS_MARGIN * 100,
    breakevenQuarter,
    lowestCashBalance,
    isSelfSustainingOnPreSeed: lowestCashBalance > 0 && foundBreakeven,
    impliedYear2Valuation,
    investorYear2Value,
    investorNetGain,
    moic,
    annualizedIrrPct,
    quarters,
  };
}

export const SCENARIO_PRESETS: Record<
  Exclude<ScenarioId, 'custom'>,
  {
    label: string;
    tag: string;
    description: string;
    pePartnerDeals: number;
    netDollarRetentionPct: number;
    exitMultiple: number;
    postMoneyCap: number;
  }
> = {
  conservative: {
    label: 'Conservative Floor',
    tag: 'Direct Sales Only',
    description:
      'Zero PE portfolio channel deals, modest 118% token volume expansion, $6.0M entry cap, and 12x ARR multiple.',
    pePartnerDeals: 0,
    netDollarRetentionPct: 118,
    exitMultiple: 12,
    postMoneyCap: 6_000_000,
  },
  base: {
    label: 'Base Case (Deck Plan)',
    tag: '2 PE Deals + 135% NDR',
    description:
      'Matches Pre-Seed Deck milestones: 2 PE operating agreements signed in Q2 2027, 135% NDR as agent volumes scale, $5.0M cap, 15x ARR multiple.',
    pePartnerDeals: 2,
    netDollarRetentionPct: 135,
    exitMultiple: 15,
    postMoneyCap: 5_000_000,
  },
  pe_wedge: {
    label: 'PE Portfolio Wedge',
    tag: '4 PE Deals + Sovereign GPU',
    description:
      '4 PE operating partner rollouts across acquired software portfolios + GCC/NA sovereign endpoint routing at 148% NDR and 18x ARR multiple.',
    pePartnerDeals: 4,
    netDollarRetentionPct: 148,
    exitMultiple: 18,
    postMoneyCap: 5_000_000,
  },
};

export const PAIN_STUDY_DATA: PainPointRecord[] = [
  {
    id: 'roi_baseline',
    painCode: 'ROI Baseline Gap',
    label: 'No ROI baseline to prove AI pays off',
    buyerCalls: 26,
    tone: 'cobalt',
    enterpriseSymptom:
      'Boards freeze AI expansions because engineering cannot tie monthly OpenAI/Anthropic invoices to feature-level gross margin.',
    whyLegacyDashboardsFail:
      'Observability tools log prompts passively without establishing a verified counterfactual cost or quality baseline.',
    evalgateIntervention:
      '48-hour stateless shadow mode measures exact dollar waste and rubric pass rates per tenant and workflow before switching a single route.',
    quantifiedImpact: 'Proves exact dollar savings within 48 hours; compresses pilot-to-close to <7 days.',
  },
  {
    id: 'pain_17',
    painCode: 'Pain #17',
    label: 'Token bill shock & runaway agent retry loops',
    buyerCalls: 18,
    tone: 'vermilion',
    enterpriseSymptom:
      'Autonomous coding and MCP tool-calling agents enter cyclic error retries while stuffing 100K+ context windows on every turn—turning $4K pilots into $60K monthly bills.',
    whyLegacyDashboardsFail:
      'FinOps dashboards alert engineering on Slack the next morning—after $18,000 of looping frontier tokens have already settled.',
    evalgateIntervention:
      'Deterministic Loop & Token Circuit Breaker fingerprints cyclic tool-call ASTs in <8ms, halts infinite retries in flight, and prunes redundant context.',
    quantifiedImpact: 'Eliminates 10%–25% pure runaway loop waste on Day 1 with zero app refactor.',
  },
  {
    id: 'pain_6_21',
    painCode: 'Pain #6 & #21',
    label: 'PE sponsors demanding fast portfolio EBITDA lift',
    buyerCalls: 16,
    tone: 'emerald',
    enterpriseSymptom:
      'Software PE operating partners oversee 30–80 acquired companies running incompatible legacy ERPs, all bleeding gross margin on unoptimized AI copilots.',
    whyLegacyDashboardsFail:
      'Consultancies and agent frameworks require 6-month code rewrites per portfolio company, missing annual EBITDA targets.',
    evalgateIntervention:
      'Deploys purely at the HTTP/MCP inference layer via a 1-line BASE_URL swap—rolling out across an entire PE software portfolio in days.',
    quantifiedImpact: 'Every $1 paid to EvalGate returns $2.93 in immediate net buyer EBITDA.',
  },
  {
    id: 'pain_30',
    painCode: 'Pain #30',
    label: 'Inability to forecast production AI unit COGS',
    buyerCalls: 13,
    tone: 'cobalt',
    enterpriseSymptom:
      'CFOs cannot price AI tiers because multi-step agent token consumption swings 15x between simple queries and edge-case reasoning.',
    whyLegacyDashboardsFail:
      'Provider billing aggregates spend by API key rather than customer tenant, feature ID, or portfolio company.',
    evalgateIntervention:
      'Real-time CFO & PE Cost Attribution tags every sub-call with tenant, workflow, and budget caps, enforcing predictable unit COGS ceilings.',
    quantifiedImpact: 'Restores SaaS-grade gross margin predictability across variable agent workloads.',
  },
  {
    id: 'pain_89',
    painCode: 'Pain #89',
    label: 'Missing live output evals to downgrade models safely',
    buyerCalls: 10,
    tone: 'slate',
    enterpriseSymptom:
      '70% of agent sub-calls are routine extraction, classification, or formatting, yet CTOs pay frontier rates out of fear of silent accuracy regressions.',
    whyLegacyDashboardsFail:
      'Blind model routers guess prompt difficulty heuristically without verifying output fidelity against domain rubrics.',
    evalgateIntervention:
      'Online Rubric Parity Judge runs continuous 5% live shadow sampling against frontier baselines—auto-reverting in <1s if prompt distribution shifts.',
    quantifiedImpact: 'Routes 70% of calls to 10x cheaper fast or sovereign models at 0.0% accuracy loss.',
  },
];

export const WORKFLOW_PRESETS: WorkflowPreset[] = [
  {
    id: 'swe_agent',
    name: 'Autonomous SWE Coding Agent',
    monthlyRequests: '1.4M calls/mo',
    description: 'Multi-turn repository search, AST patching, test execution, and PR formatting.',
    calls: [
      {
        id: 'swe-1',
        stepLabel: 'Turn 14 · Bash Tool Retry',
        taskType: 'loop',
        agentAction: 'MCP bash_exec repeated identical failing pytest command (cycle #14, 96K context)',
        directModel: 'claude-opus-4 (Unchecked Loop)',
        directCostUsd: 4.82,
        directLatencyMs: 6400,
        gatedAction: 'Circuit Breaker HALTED cyclic tool loop at Turn 3 + returned structured fallback hint',
        gatedModel: 'Halted in Gate (<8ms)',
        gatedCostUsd: 0.0,
        gatedLatencyMs: 6,
        rubricScore: 'Loop Stopped',
      },
      {
        id: 'swe-2',
        stepLabel: 'Turn 15 · AST File Locator',
        taskType: 'routine',
        agentAction: 'Extract target file paths & line ranges from stack trace JSON',
        directModel: 'claude-opus-4',
        directCostUsd: 0.44,
        directLatencyMs: 1850,
        gatedAction: 'Rubric parity 100% → Routed to 10x cheaper fast endpoint',
        gatedModel: 'haiku-fast / llama-3.3-70b-sov',
        gatedCostUsd: 0.04,
        gatedLatencyMs: 310,
        rubricScore: '100.0% Parity',
      },
      {
        id: 'swe-3',
        stepLabel: 'Turn 16 · Concurrency Fix Plan',
        taskType: 'frontier',
        agentAction: 'Synthesize lock-free state transition patch across 4 async modules',
        directModel: 'o3-pro / gpt-5',
        directCostUsd: 0.92,
        directLatencyMs: 3200,
        gatedAction: 'High reasoning complexity detected → Preserved on Frontier model',
        gatedModel: 'o3-pro / gpt-5 (Frontier Tier)',
        gatedCostUsd: 0.92,
        gatedLatencyMs: 3206,
        rubricScore: 'Frontier Protected',
      },
      {
        id: 'swe-4',
        stepLabel: 'Turn 17 · Diff Commit Formatter',
        taskType: 'routine',
        agentAction: 'Format conventional commit summary & PR checklist schema',
        directModel: 'o3-pro / gpt-5',
        directCostUsd: 0.38,
        directLatencyMs: 1420,
        gatedAction: 'Rubric parity 100% → Routed to 10x cheaper fast endpoint',
        gatedModel: 'gpt-4.1-mini / sovereign-v3',
        gatedCostUsd: 0.038,
        gatedLatencyMs: 240,
        rubricScore: '100.0% Parity',
      },
    ],
  },
  {
    id: 'support_mcp',
    name: 'Enterprise Customer MCP Copilot',
    monthlyRequests: '2.8M calls/mo',
    description: 'CRM lookup, policy classification, refund eligibility verification, and response drafting.',
    calls: [
      {
        id: 'sup-1',
        stepLabel: 'Step 1 · Intent & PII Triage',
        taskType: 'routine',
        agentAction: 'Classify ticket urgency, language, and redact account numbers into JSON',
        directModel: 'gpt-5',
        directCostUsd: 0.28,
        directLatencyMs: 1120,
        gatedAction: 'Rubric parity 100% → Routed to 10x cheaper VPC endpoint',
        gatedModel: 'qwen-2.5-72b-vpc',
        gatedCostUsd: 0.026,
        gatedLatencyMs: 195,
        rubricScore: '100.0% Parity',
      },
      {
        id: 'sup-2',
        stepLabel: 'Step 2 · CRM Pagination Loop',
        taskType: 'loop',
        agentAction: 'Agent re-queried empty CRM cursor `page=null` 19 times with full chat history',
        directModel: 'gpt-5 (Unchecked Loop)',
        directCostUsd: 3.15,
        directLatencyMs: 5900,
        gatedAction: 'Circuit Breaker HALTED duplicate MCP tool args + trimmed 74K stale context',
        gatedModel: 'Halted in Gate (<8ms)',
        gatedCostUsd: 0.0,
        gatedLatencyMs: 7,
        rubricScore: 'Loop Stopped',
      },
      {
        id: 'sup-3',
        stepLabel: 'Step 3 · Policy Exception Judge',
        taskType: 'frontier',
        agentAction: 'Adjudicate multi-jurisdiction SLA credit dispute with ambiguous contract clause',
        directModel: 'claude-opus-4',
        directCostUsd: 0.64,
        directLatencyMs: 2450,
        gatedAction: 'Multi-clause legal synthesis → Preserved on Frontier model',
        gatedModel: 'claude-opus-4 (Frontier Tier)',
        gatedCostUsd: 0.64,
        gatedLatencyMs: 2457,
        rubricScore: 'Frontier Protected',
      },
      {
        id: 'sup-4',
        stepLabel: 'Step 4 · Localization & Tone',
        taskType: 'routine',
        agentAction: 'Format approved resolution into bilingual customer email template',
        directModel: 'claude-opus-4',
        directCostUsd: 0.34,
        directLatencyMs: 1380,
        gatedAction: '5% shadow eval verified → Routed to 10x cheaper fast tier',
        gatedModel: 'haiku-fast / sovereign-gcc',
        gatedCostUsd: 0.034,
        gatedLatencyMs: 225,
        rubricScore: '100.0% Parity',
      },
    ],
  },
  {
    id: 'pe_erp',
    name: 'PE Portfolio ERP & Invoice Rollout',
    monthlyRequests: '4.1M calls/mo',
    description: 'Cross-portfolio procurement extraction, SKU normalization, and anomaly audit across 45 B2B apps.',
    calls: [
      {
        id: 'erp-1',
        stepLabel: 'Job 1 · PDF Line-Item Schema',
        taskType: 'routine',
        agentAction: 'Extract 48 invoice line items into normalized NetSuite/SAP JSON schema',
        directModel: 'gpt-5',
        directCostUsd: 0.52,
        directLatencyMs: 1740,
        gatedAction: 'Strict JSON rubric 100% match → Routed to sovereign GPU cluster',
        gatedModel: 'mistral-small-sov',
        gatedCostUsd: 0.05,
        gatedLatencyMs: 260,
        rubricScore: '100.0% Parity',
      },
      {
        id: 'erp-2',
        stepLabel: 'Job 2 · Tax & Tariff Reconciliation',
        taskType: 'frontier',
        agentAction: 'Resolve cross-border customs discrepancy across 3 conflicting purchase orders',
        directModel: 'o3-pro',
        directCostUsd: 0.78,
        directLatencyMs: 2900,
        gatedAction: 'Novel multi-document discrepancy → Preserved on Frontier model',
        gatedModel: 'o3-pro (Frontier Tier)',
        gatedCostUsd: 0.78,
        gatedLatencyMs: 2906,
        rubricScore: 'Frontier Protected',
      },
      {
        id: 'erp-3',
        stepLabel: 'Job 3 · ERP Connector Retry Storm',
        taskType: 'loop',
        agentAction: 'Legacy SOAP ERP returned HTTP 502; agent retried 110K XML payload 22 times',
        directModel: 'o3-pro (Unchecked Loop)',
        directCostUsd: 5.60,
        directLatencyMs: 8200,
        gatedAction: 'Circuit Breaker tripped on 3rd identical 502 upstream signature (<6ms)',
        gatedModel: 'Halted in Gate (<8ms)',
        gatedCostUsd: 0.0,
        gatedLatencyMs: 6,
        rubricScore: 'Loop Stopped',
      },
      {
        id: 'erp-4',
        stepLabel: 'Job 4 · GL Code Classification',
        taskType: 'routine',
        agentAction: 'Map normalized vendor descriptions to standard PE chart-of-accounts codes',
        directModel: 'gpt-5',
        directCostUsd: 0.31,
        directLatencyMs: 1180,
        gatedAction: 'Rubric parity 100% → Routed to 10x cheaper distilled endpoint',
        gatedModel: 'llama-3.3-70b-sov',
        gatedCostUsd: 0.031,
        gatedLatencyMs: 185,
        rubricScore: '100.0% Parity',
      },
    ],
  },
];

export interface UrlSyncedState {
  gateActive: boolean;
  workflowId: WorkflowPreset['id'];
  painId: PainPointId;
  monthlyApiSpend: number;
  routineCallSharePct: number;
  loopWastePct: number;
  scenario: ScenarioId;
  checkSize: number;
  postMoneyCap: number;
  pePartnerDeals: number;
  netDollarRetentionPct: number;
  exitMultiple: number;
  includeSeriesADilution: boolean;
  linkCustomerAcv: boolean;
  lens: InvestorLensId;
  pePortfolioCount: number;
  peAvgPortCoSpend: number;
  sovereignRegion: SovereignRegionId;
}

export const DEFAULT_URL_STATE: UrlSyncedState = {
  gateActive: true,
  workflowId: 'swe_agent',
  painId: 'pain_17',
  monthlyApiSpend: 50_000,
  routineCallSharePct: 70,
  loopWastePct: 10,
  scenario: 'base',
  checkSize: 500_000,
  postMoneyCap: 5_000_000,
  pePartnerDeals: 2,
  netDollarRetentionPct: 135,
  exitMultiple: 15,
  includeSeriesADilution: true,
  linkCustomerAcv: false,
  lens: 'vc',
  pePortfolioCount: 35,
  peAvgPortCoSpend: 40_000,
  sovereignRegion: 'gcc',
};

const VALID_PAIN_IDS: readonly PainPointId[] = [
  'roi_baseline',
  'pain_17',
  'pain_6_21',
  'pain_30',
  'pain_89',
];

export function parseUrlState(search: string): UrlSyncedState {
  const params = new URLSearchParams(search);

  const parseNum = (key: string, min: number, max: number, fallback: number): number => {
    const raw = params.get(key);
    if (raw === null || raw.trim() === '') return fallback;
    const parsed = Number(raw);
    return clamp(parsed, min, max, fallback);
  };

  const gateParam = params.get('gate');
  const gateActive = gateParam === '0' ? false : DEFAULT_URL_STATE.gateActive;

  const wfParam = params.get('wf');
  const workflowId: WorkflowPreset['id'] =
    wfParam === 'swe_agent' || wfParam === 'support_mcp' || wfParam === 'pe_erp'
      ? wfParam
      : DEFAULT_URL_STATE.workflowId;

  const painParam = params.get('pain');
  const painId: PainPointId =
    painParam !== null && (VALID_PAIN_IDS as readonly string[]).includes(painParam)
      ? (painParam as PainPointId)
      : DEFAULT_URL_STATE.painId;

  const scParam = params.get('scenario');
  const requestedScenario: ScenarioId =
    scParam === 'conservative' ||
    scParam === 'base' ||
    scParam === 'pe_wedge' ||
    scParam === 'custom'
      ? scParam
      : DEFAULT_URL_STATE.scenario;

  const presetFallback =
    requestedScenario !== 'custom' ? SCENARIO_PRESETS[requestedScenario] : DEFAULT_URL_STATE;

  const postMoneyCap = parseNum('cap', 4_000_000, 8_000_000, presetFallback.postMoneyCap);
  const pePartnerDeals = Math.round(parseNum('pe', 0, 5, presetFallback.pePartnerDeals));
  const netDollarRetentionPct = Math.round(
    parseNum('ndr', 110, 160, presetFallback.netDollarRetentionPct)
  );
  const exitMultiple = Math.round(parseNum('mult', 10, 22, presetFallback.exitMultiple));

  const matchesRequestedPreset =
    requestedScenario !== 'custom' &&
    postMoneyCap === SCENARIO_PRESETS[requestedScenario].postMoneyCap &&
    pePartnerDeals === SCENARIO_PRESETS[requestedScenario].pePartnerDeals &&
    netDollarRetentionPct === SCENARIO_PRESETS[requestedScenario].netDollarRetentionPct &&
    exitMultiple === SCENARIO_PRESETS[requestedScenario].exitMultiple;

  const scenario: ScenarioId = matchesRequestedPreset ? requestedScenario : 'custom';

  const lensParam = params.get('lens');
  const lens: InvestorLensId =
    lensParam === 'vc' || lensParam === 'pe' || lensParam === 'sovereign'
      ? lensParam
      : DEFAULT_URL_STATE.lens;

  const regionParam = params.get('region');
  const sovereignRegion: SovereignRegionId =
    regionParam === 'gcc' || regionParam === 'na' || regionParam === 'eu'
      ? regionParam
      : DEFAULT_URL_STATE.sovereignRegion;

  const dilParam = params.get('dilution');
  const includeSeriesADilution =
    dilParam === '0' ? false : dilParam === '1' ? true : DEFAULT_URL_STATE.includeSeriesADilution;

  const linkAcvParam = params.get('linkAcv');
  const linkCustomerAcv = linkAcvParam === '1';

  return {
    gateActive,
    workflowId,
    painId,
    monthlyApiSpend: parseNum('spend', 15_000, 250_000, DEFAULT_URL_STATE.monthlyApiSpend),
    routineCallSharePct: parseNum('routine', 40, 85, DEFAULT_URL_STATE.routineCallSharePct),
    loopWastePct: parseNum('loop', 0, 35, DEFAULT_URL_STATE.loopWastePct),
    scenario,
    checkSize: parseNum('check', 25_000, 500_000, DEFAULT_URL_STATE.checkSize),
    postMoneyCap,
    pePartnerDeals,
    netDollarRetentionPct,
    exitMultiple,
    includeSeriesADilution,
    linkCustomerAcv,
    lens,
    pePortfolioCount: Math.round(
      parseNum('portcos', 10, 80, DEFAULT_URL_STATE.pePortfolioCount)
    ),
    peAvgPortCoSpend: Math.round(
      parseNum('portcoSpend', 20_000, 120_000, DEFAULT_URL_STATE.peAvgPortCoSpend)
    ),
    sovereignRegion,
  };
}

export function serializeUrlState(state: UrlSyncedState): string {
  const params = new URLSearchParams();
  if (!state.gateActive) params.set('gate', '0');
  if (state.workflowId !== DEFAULT_URL_STATE.workflowId) params.set('wf', state.workflowId);
  if (state.painId !== DEFAULT_URL_STATE.painId) params.set('pain', state.painId);
  if (state.monthlyApiSpend !== DEFAULT_URL_STATE.monthlyApiSpend) {
    params.set('spend', String(Math.round(state.monthlyApiSpend)));
  }
  if (state.routineCallSharePct !== DEFAULT_URL_STATE.routineCallSharePct) {
    params.set('routine', String(Math.round(state.routineCallSharePct)));
  }
  if (state.loopWastePct !== DEFAULT_URL_STATE.loopWastePct) {
    params.set('loop', String(Math.round(state.loopWastePct)));
  }

  const baseForScenario =
    state.scenario !== 'custom' ? SCENARIO_PRESETS[state.scenario] : DEFAULT_URL_STATE;
  if (state.scenario !== DEFAULT_URL_STATE.scenario) params.set('scenario', state.scenario);
  if (state.checkSize !== DEFAULT_URL_STATE.checkSize) {
    params.set('check', String(Math.round(state.checkSize)));
  }
  if (state.postMoneyCap !== baseForScenario.postMoneyCap) {
    params.set('cap', String(Math.round(state.postMoneyCap)));
  }
  if (state.pePartnerDeals !== baseForScenario.pePartnerDeals) {
    params.set('pe', String(Math.round(state.pePartnerDeals)));
  }
  if (state.netDollarRetentionPct !== baseForScenario.netDollarRetentionPct) {
    params.set('ndr', String(Math.round(state.netDollarRetentionPct)));
  }
  if (state.exitMultiple !== baseForScenario.exitMultiple) {
    params.set('mult', String(Math.round(state.exitMultiple)));
  }
  if (!state.includeSeriesADilution) params.set('dilution', '0');
  if (state.linkCustomerAcv) params.set('linkAcv', '1');
  if (state.lens !== DEFAULT_URL_STATE.lens) params.set('lens', state.lens);
  if (state.pePortfolioCount !== DEFAULT_URL_STATE.pePortfolioCount) {
    params.set('portcos', String(Math.round(state.pePortfolioCount)));
  }
  if (state.peAvgPortCoSpend !== DEFAULT_URL_STATE.peAvgPortCoSpend) {
    params.set('portcoSpend', String(Math.round(state.peAvgPortCoSpend)));
  }
  if (state.sovereignRegion !== DEFAULT_URL_STATE.sovereignRegion) {
    params.set('region', state.sovereignRegion);
  }

  const str = params.toString();
  return str ? `?${str}` : '';
}
