import { describe, expect, it } from 'vitest';
import { calculateMalaysianMOTStampDuty, calculatePropertyLoan } from '@/lib/loan-calculator';

describe('calculateMalaysianMOTStampDuty', () => {
  it('computes tiered stamp duty for RM 1,500,000', () => {
    // 100k*1% (1,000) + 400k*2% (8,000) + 500k*3% (15,000) + 500k*4% (20,000) = 44,000
    expect(calculateMalaysianMOTStampDuty(1_500_000)).toBe(44_000);
  });

  it('returns 0 for non-positive prices', () => {
    expect(calculateMalaysianMOTStampDuty(0)).toBe(0);
    expect(calculateMalaysianMOTStampDuty(-100)).toBe(0);
  });
});

describe('calculatePropertyLoan', () => {
  it('calculates principal, installment, stamp duties, and psf', () => {
    const res = calculatePropertyLoan({
      price: 1_500_000,
      downpaymentPct: 10,
      interestRatePct: 4.1,
      tenureYears: 30,
      builtUpSqFt: 1_200,
    });

    expect(res.downpaymentAmount).toBe(150_000);
    expect(res.loanAmount).toBe(1_350_000);
    expect(res.monthlyInstallment).toBeGreaterThan(6_400);
    expect(res.monthlyInstallment).toBeLessThan(6_600);
    expect(res.pricePerSqFt).toBe(1_250);
    expect(res.motStampDuty).toBe(44_000);
    expect(res.loanStampDuty).toBe(6_750);
    expect(res.totalUpfrontCash).toBe(150_000 + 44_000 + 6_750);
    expect(res.recommendedMinIncome).toBe(res.monthlyInstallment * 3);
  });

  it('handles 0% interest cleanly', () => {
    const res = calculatePropertyLoan({
      price: 1_200_000,
      downpaymentPct: 0,
      interestRatePct: 0,
      tenureYears: 10,
    });
    expect(res.monthlyInstallment).toBe(10_000);
    expect(res.totalInterest).toBe(0);
  });
});
