const currencyWholeFmt = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  maximumFractionDigits: 0,
});

const currencyTwoDecFmt = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const integerFmt = new Intl.NumberFormat('en-US', {
  maximumFractionDigits: 0,
});

const oneDecimalFmt = new Intl.NumberFormat('en-US', {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});

const twoDecimalFmt = new Intl.NumberFormat('en-US', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

function safeNum(value: number): number {
  return Number.isFinite(value) ? value : 0;
}

export function formatCurrency(value: number): string {
  return currencyWholeFmt.format(Math.round(safeNum(value)));
}

export function formatCurrencyPrecise(value: number): string {
  return currencyTwoDecFmt.format(safeNum(value));
}

export function formatCompactCurrency(value: number): string {
  const clean = safeNum(value);
  const abs = Math.abs(clean);
  const sign = clean < 0 ? '-' : '';

  if (abs >= 1_000_000_000) {
    return `${sign}$${twoDecimalFmt.format(abs / 1_000_000_000)}B`;
  }
  if (abs >= 1_000_000) {
    return `${sign}$${twoDecimalFmt.format(abs / 1_000_000)}M`;
  }
  if (abs >= 10_000) {
    return `${sign}$${integerFmt.format(Math.round(abs / 1_000))}K`;
  }
  return currencyWholeFmt.format(Math.round(clean));
}

export function formatInteger(value: number): string {
  return integerFmt.format(Math.round(safeNum(value)));
}

export function formatPercent(value: number, decimals: 0 | 1 = 1): string {
  const clean = safeNum(value);
  return `${decimals === 0 ? integerFmt.format(Math.round(clean)) : oneDecimalFmt.format(clean)}%`;
}

export function formatMultiple(value: number): string {
  const clean = safeNum(value);
  return `${oneDecimalFmt.format(clean)}x`;
}
