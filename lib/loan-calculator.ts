export interface LoanCalculationInput {
  price: number;
  downpaymentPct: number;
  interestRatePct: number;
  tenureYears: number;
  builtUpSqFt?: number;
}

export interface LoanCalculationResult {
  price: number;
  downpaymentAmount: number;
  loanAmount: number;
  monthlyInstallment: number;
  totalInterest: number;
  totalPayable: number;
  pricePerSqFt: number | null;
  motStampDuty: number;
  loanStampDuty: number;
  totalUpfrontCash: number;
  recommendedMinIncome: number;
}

/**
 * Malaysian Memorandum of Transfer (MOT) tiered stamp duty:
 * - First RM 100,000: 1%
 * - RM 100,001 – RM 500,000: 2%
 * - RM 500,001 – RM 1,000,000: 3%
 * - Above RM 1,000,000: 4%
 */
export function calculateMalaysianMOTStampDuty(price: number): number {
  if (!Number.isFinite(price) || price <= 0) return 0;

  let duty = 0;
  const tiers: [number, number][] = [
    [100_000, 0.01],
    [400_000, 0.02],
    [500_000, 0.03],
  ];

  let remaining = price;
  for (const [cap, rate] of tiers) {
    if (remaining <= 0) break;
    const taxable = Math.min(remaining, cap);
    duty += taxable * rate;
    remaining -= taxable;
  }

  if (remaining > 0) {
    duty += remaining * 0.04;
  }

  return Math.round(duty);
}

/**
 * Compute Malaysian residential property pricing, mortgage installment,
 * stamp duties, and recommended minimum gross income.
 */
export function calculatePropertyLoan(input: LoanCalculationInput): LoanCalculationResult {
  const price = Math.max(0, Number.isFinite(input.price) ? input.price : 0);
  const downpaymentPct = Math.min(100, Math.max(0, Number.isFinite(input.downpaymentPct) ? input.downpaymentPct : 10));
  const interestRatePct = Math.max(0, Number.isFinite(input.interestRatePct) ? input.interestRatePct : 4.1);
  const tenureYears = Math.min(40, Math.max(1, Number.isFinite(input.tenureYears) ? Math.round(input.tenureYears) : 30));

  const downpaymentAmount = Math.round(price * (downpaymentPct / 100));
  const loanAmount = Math.max(0, price - downpaymentAmount);
  const months = tenureYears * 12;
  const monthlyRate = interestRatePct / 100 / 12;

  let monthlyInstallment = 0;
  if (loanAmount > 0) {
    if (monthlyRate === 0) {
      monthlyInstallment = loanAmount / months;
    } else {
      const factor = Math.pow(1 + monthlyRate, months);
      monthlyInstallment = (loanAmount * monthlyRate * factor) / (factor - 1);
    }
  }

  const roundedMonthly = Math.round(monthlyInstallment);
  const totalPayable = Math.round(monthlyInstallment * months);
  const totalInterest = Math.max(0, totalPayable - loanAmount);
  const motStampDuty = calculateMalaysianMOTStampDuty(price);
  const loanStampDuty = Math.round(loanAmount * 0.005);
  const totalUpfrontCash = downpaymentAmount + motStampDuty + loanStampDuty;
  const pricePerSqFt =
    input.builtUpSqFt && input.builtUpSqFt > 0 ? Math.round(price / input.builtUpSqFt) : null;
  const recommendedMinIncome = roundedMonthly > 0 ? roundedMonthly * 3 : 0;

  return {
    price,
    downpaymentAmount,
    loanAmount,
    monthlyInstallment: roundedMonthly,
    totalInterest,
    totalPayable,
    pricePerSqFt,
    motStampDuty,
    loanStampDuty,
    totalUpfrontCash,
    recommendedMinIncome,
  };
}
