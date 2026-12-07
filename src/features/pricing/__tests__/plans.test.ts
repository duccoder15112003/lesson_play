import { describe, expect, it } from 'vitest';
import {
  calculateSchoolPricing,
  getIndividualPlanPrice,
  INDIVIDUAL_PLANS,
  SCHOOL_TEACHER_TIERS,
} from '../plans';

describe('pricing plans calculation', () => {
  it('computes individual monthly and annual pricing accurately', () => {
    expect(INDIVIDUAL_PLANS).toHaveLength(3);

    const basic = getIndividualPlanPrice('basic', 'annually');
    expect(basic.monthlyEquivalentVnd).toBe(0);
    expect(basic.annualTotalVnd).toBe(0);
    expect(basic.savingsPercent).toBe(0);

    const stdMonthly = getIndividualPlanPrice('standard', 'monthly');
    expect(stdMonthly.monthlyEquivalentVnd).toBe(99_000);
    expect(stdMonthly.annualTotalVnd).toBe(1_188_000);

    const stdAnnual = getIndividualPlanPrice('standard', 'annually');
    expect(stdAnnual.monthlyEquivalentVnd).toBe(66_000);
    expect(stdAnnual.annualTotalVnd).toBe(792_000);
    expect(stdAnnual.savingsPercent).toBeGreaterThanOrEqual(30);

    const proAnnual = getIndividualPlanPrice('pro', 'annually');
    expect(proAnnual.monthlyEquivalentVnd).toBe(99_000);
    expect(proAnnual.annualTotalVnd).toBe(1_188_000);
  });

  it('computes all 8 school slider steps including 5-for-4 discount and custom quote', () => {
    expect(SCHOOL_TEACHER_TIERS).toHaveLength(8);

    const oneTeacher = calculateSchoolPricing(0);
    expect(oneTeacher.isCustomQuote).toBe(false);
    expect(oneTeacher.tier.seats).toBe(1);
    expect(oneTeacher.standardAnnualVnd).toBe(792_000);
    expect(oneTeacher.proAnnualVnd).toBe(1_188_000);

    const fiveTeachers = calculateSchoolPricing(3);
    expect(fiveTeachers.tier.seats).toBe(5);
    expect(fiveTeachers.tier.discountPercent).toBe(20);
    expect(fiveTeachers.standardAnnualVnd).toBe(792_000 * 4);
    expect(fiveTeachers.proAnnualVnd).toBe(1_188_000 * 4);
    expect(fiveTeachers.standardPerTeacherMonthVnd).toBe(
      Math.round((792_000 * 4) / 5 / 12)
    );

    const fiftyTeachers = calculateSchoolPricing(6);
    expect(fiftyTeachers.tier.seats).toBe(50);
    expect(fiftyTeachers.tier.discountPercent).toBe(35);
    expect(fiftyTeachers.isCustomQuote).toBe(false);

    const moreTeachers = calculateSchoolPricing(7);
    expect(moreTeachers.isCustomQuote).toBe(true);
    expect(moreTeachers.standardAnnualVnd).toBeNull();
    expect(moreTeachers.proAnnualVnd).toBeNull();

    // Clamps out-of-range indices safely
    expect(calculateSchoolPricing(-5).tier.key).toBe('1');
    expect(calculateSchoolPricing(999).tier.key).toBe('more');
  });
});
