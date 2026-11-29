/** Number formatters. All output is en-US, matching the dataset's US dollar figures. */

const compactCurrency = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  notation: 'compact',
  maximumFractionDigits: 1,
})

const fullCurrency = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  maximumFractionDigits: 0,
})

const integer = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 })

/** $2.8B, $450M, $12K. */
export function currencyCompact(value: number): string {
  return compactCurrency.format(value)
}

/** $2,787,965,087. */
export function currency(value: number): string {
  return fullCurrency.format(value)
}

/** 5,285. */
export function number(value: number): string {
  return integer.format(value)
}

/** Fixed decimals with grouping: decimal(0.533, 2) is "0.53". */
export function decimal(value: number, digits: number): string {
  return new Intl.NumberFormat('en-US', {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(value)
}

/** A ratio as a multiple: multiple(3.24) is "3.2x". */
export function multiple(value: number, digits = 1): string {
  return `${decimal(value, digits)}x`
}

/** Share in 0..1 shown as a percent: percent(0.2956) is "29.6%". */
export function percent(share: number, digits = 1): string {
  return new Intl.NumberFormat('en-US', {
    style: 'percent',
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(share)
}
