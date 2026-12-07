export type IndividualPlanId = 'basic' | 'standard' | 'pro';
export type BillingCycle = 'monthly' | 'annually';

export interface IndividualPlanDefinition {
  id: IndividualPlanId;
  monthlyVnd: number;
  annualMonthlyVnd: number;
  annualTotalVnd: number;
  recommended: boolean;
}

export const INDIVIDUAL_PLANS: readonly IndividualPlanDefinition[] = [
  {
    id: 'basic',
    monthlyVnd: 0,
    annualMonthlyVnd: 0,
    annualTotalVnd: 0,
    recommended: false,
  },
  {
    id: 'standard',
    monthlyVnd: 99_000,
    annualMonthlyVnd: 66_000,
    annualTotalVnd: 792_000,
    recommended: false,
  },
  {
    id: 'pro',
    monthlyVnd: 148_500,
    annualMonthlyVnd: 99_000,
    annualTotalVnd: 1_188_000,
    recommended: true,
  },
] as const;

export interface ComputedIndividualPrice {
  planId: IndividualPlanId;
  billingCycle: BillingCycle;
  monthlyEquivalentVnd: number;
  annualTotalVnd: number;
  savingsPercent: number;
}

export function getIndividualPlanDefinition(
  planId: IndividualPlanId
): IndividualPlanDefinition {
  const found = INDIVIDUAL_PLANS.find((plan) => plan.id === planId);
  return found ?? INDIVIDUAL_PLANS[0]!;
}

export function getIndividualPlanPrice(
  planId: IndividualPlanId,
  billingCycle: BillingCycle
): ComputedIndividualPrice {
  const def = getIndividualPlanDefinition(planId);
  if (def.monthlyVnd === 0) {
    return {
      planId,
      billingCycle,
      monthlyEquivalentVnd: 0,
      annualTotalVnd: 0,
      savingsPercent: 0,
    };
  }

  const savingsPercent = Math.round(
    ((def.monthlyVnd - def.annualMonthlyVnd) / def.monthlyVnd) * 100
  );

  if (billingCycle === 'monthly') {
    return {
      planId,
      billingCycle,
      monthlyEquivalentVnd: def.monthlyVnd,
      annualTotalVnd: def.monthlyVnd * 12,
      savingsPercent,
    };
  }

  return {
    planId,
    billingCycle,
    monthlyEquivalentVnd: def.annualMonthlyVnd,
    annualTotalVnd: def.annualTotalVnd,
    savingsPercent,
  };
}

export interface SchoolSeatTier {
  index: number;
  key: '1' | '2' | '3' | '5' | '10' | '20' | '50' | 'more';
  seats: number | null;
  billedSeats: number | null;
  discountPercent: number;
  noteVi: string;
  noteEn: string;
}

export const SCHOOL_TEACHER_TIERS: readonly SchoolSeatTier[] = [
  {
    index: 0,
    key: '1',
    seats: 1,
    billedSeats: 1,
    discountPercent: 0,
    noteVi: 'Gói cá nhân thanh toán theo hóa đơn trường',
    noteEn: 'Single teacher billed via school invoice',
  },
  {
    index: 1,
    key: '2',
    seats: 2,
    billedSeats: 2,
    discountPercent: 0,
    noteVi: 'Quản lý tập trung cho 2 giáo viên',
    noteEn: 'Centralized billing for 2 teachers',
  },
  {
    index: 2,
    key: '3',
    seats: 3,
    billedSeats: 3,
    discountPercent: 0,
    noteVi: 'Phù hợp nhóm bộ môn nhỏ 3 giáo viên',
    noteEn: 'Ideal for small 3-teacher subject teams',
  },
  {
    index: 3,
    key: '5',
    seats: 5,
    billedSeats: 4,
    discountPercent: 20,
    noteVi: '5 giáo viên chỉ tính phí 4 suất (giảm 20%)',
    noteEn: '5 teachers for the price of 4 (20% off)',
  },
  {
    index: 4,
    key: '10',
    seats: 10,
    billedSeats: 7.5,
    discountPercent: 25,
    noteVi: 'Giảm 25% cho tổ bộ môn lên tới 10 giáo viên',
    noteEn: '25% volume discount for up to 10 teachers',
  },
  {
    index: 5,
    key: '20',
    seats: 20,
    billedSeats: 14,
    discountPercent: 30,
    noteVi: 'Giảm 30% cho quy mô trường tới 20 giáo viên',
    noteEn: '30% school-wide discount for up to 20 teachers',
  },
  {
    index: 6,
    key: '50',
    seats: 50,
    billedSeats: 32.5,
    discountPercent: 35,
    noteVi: 'Giảm 35% cho toàn trường lên tới 50 giáo viên',
    noteEn: '35% whole-school discount for up to 50 teachers',
  },
  {
    index: 7,
    key: 'more',
    seats: null,
    billedSeats: null,
    discountPercent: 40,
    noteVi: 'Chiết khấu đặc biệt cho cụm trường trên 50 giáo viên',
    noteEn: 'Custom district pricing for 50+ teachers',
  },
] as const;

export interface ComputedSchoolPricing {
  tier: SchoolSeatTier;
  isCustomQuote: boolean;
  standardAnnualVnd: number | null;
  proAnnualVnd: number | null;
  standardPerTeacherMonthVnd: number | null;
  proPerTeacherMonthVnd: number | null;
}

const STANDARD_BASE_ANNUAL_VND = 792_000;
const PRO_BASE_ANNUAL_VND = 1_188_000;

export function calculateSchoolPricing(stepIndex: number): ComputedSchoolPricing {
  const clamped = Math.max(
    0,
    Math.min(SCHOOL_TEACHER_TIERS.length - 1, Math.round(stepIndex))
  );
  const tier = SCHOOL_TEACHER_TIERS[clamped] ?? SCHOOL_TEACHER_TIERS[0]!;

  if (tier.seats === null || tier.billedSeats === null) {
    return {
      tier,
      isCustomQuote: true,
      standardAnnualVnd: null,
      proAnnualVnd: null,
      standardPerTeacherMonthVnd: null,
      proPerTeacherMonthVnd: null,
    };
  }

  const standardAnnualVnd = Math.round(
    STANDARD_BASE_ANNUAL_VND * tier.billedSeats
  );
  const proAnnualVnd = Math.round(PRO_BASE_ANNUAL_VND * tier.billedSeats);

  return {
    tier,
    isCustomQuote: false,
    standardAnnualVnd,
    proAnnualVnd,
    standardPerTeacherMonthVnd: Math.round(standardAnnualVnd / tier.seats / 12),
    proPerTeacherMonthVnd: Math.round(proAnnualVnd / tier.seats / 12),
  };
}
