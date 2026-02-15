/**
 * Format a number as USD currency with comma separators.
 * e.g. 12345.67 → "$12,346"  or  "$12,345.67" (with decimals)
 */
export function formatCurrency(value, decimals = 0) {
  return "$" + Number(value).toLocaleString(undefined, {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

/**
 * Format a number as compact USD currency.
 * e.g. 2000000 → "$2.0M",  85000 → "$85K"
 */
export function formatCurrencyCompact(value) {
  const abs = Math.abs(value);
  if (abs >= 1e6) {
    return "$" + (value / 1e6).toFixed(1) + "M";
  }
  if (abs >= 1e3) {
    return "$" + (value / 1e3).toFixed(0) + "K";
  }
  return "$" + Math.round(value).toLocaleString();
}
