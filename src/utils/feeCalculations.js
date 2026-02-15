import { formatCurrency } from './formatCurrency';

export function calculateFinancingDetails(invoice, lenderSettings) {
  const faceValue = invoice.totalValue;
  const advanceRate = lenderSettings.advanceRate; // 0.90
  const discountRate = lenderSettings.discountFee; // 0.0125

  const advanceAmount = Math.round(faceValue * advanceRate * 100) / 100;
  const discountFee = Math.round(advanceAmount * discountRate * 100) / 100;
  const netAmount = Math.round((advanceAmount - discountFee) * 100) / 100;
  const deferredAmount = Math.round((faceValue - advanceAmount) * 100) / 100;

  // Financing period in days (from today to due date)
  const today = new Date();
  const dueDate = new Date(invoice.dueDate);
  const financingDays = Math.max(1, Math.ceil((dueDate - today) / (1000 * 60 * 60 * 24)));

  // Prorated fee based on actual days vs 30-day base
  const proratedFee = Math.round((discountRate / 30) * financingDays * advanceAmount * 100) / 100;

  return {
    faceValue,
    advanceAmount,
    discountFee: proratedFee, // use prorated fee as the actual fee
    netAmount: Math.round((advanceAmount - proratedFee) * 100) / 100,
    deferredAmount,
    financingDays,
    advanceRate,
    discountRate,
  };
}
