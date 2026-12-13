export type Language = 'en' | 'hi';
export type ThemeId = 'mango' | 'mint' | 'coral' | 'rose' | 'jamun';
export type InventoryAge = '0-6h' | '12-20h' | '7d' | '1m' | '3m+';
export type ConditionGrade = 'A+' | 'A' | 'B';
export type UnitMode = 'lot_pieces' | 'weight';
export type UnitType = 'Pieces' | 'Lot / Bundle' | 'Kg' | 'Quintal' | 'Box' | 'Litre';

export interface AIPriceInput {
  purchaseCost: number;
  mrp: number;
  minFloor: number;
  maxCeiling: number;
  age: InventoryAge;
  grade: ConditionGrade;
}

export interface AIPriceResult {
  recommendedPrice: number;
  discountOffMrpPercent: number;
  profitMarginPercent: number;
  profitAmount: number;
  explanationEn: string;
  explanationHi: string;
}

export const FOUR_HOURS_MS = 4 * 60 * 60 * 1000;

/**
 * Clean numeric string sanitizer: strips non-digits and leading zeros (so "0600" -> "600", "" -> "").
 */
export function sanitizeNumericInput(raw: string): string {
  const digitsOnly = raw.replace(/[^0-9]/g, '');
  if (!digitsOnly) return '';
  const stripped = digitsOnly.replace(/^0+/, '');
  return stripped === '' ? '0' : stripped;
}

/**
 * Calculates discount percentage between selling price and MRP.
 */
export function calculateDiscountPercent(sellingPrice: number, mrp: number): number {
  if (mrp <= 0 || sellingPrice >= mrp) return 0;
  return Math.round(((mrp - sellingPrice) / mrp) * 100);
}

/**
 * Calculates a margin-safe AI recommended selling price strictly between minFloor and maxCeiling
 * based on Inventory Age and Condition Grade.
 */
export function calculateAIRecommendedPrice(input: AIPriceInput): AIPriceResult {
  const floor = Math.max(1, Math.min(input.minFloor, input.maxCeiling));
  const ceiling = Math.max(floor, Math.max(input.minFloor, input.maxCeiling));
  const cost = Math.max(0, input.purchaseCost);
  const mrp = Math.max(ceiling, input.mrp);

  // Position factor between 0.0 (floor) and 1.0 (ceiling)
  const ageFactorMap: Record<InventoryAge, number> = {
    '0-6h': 0.88,
    '12-20h': 0.68,
    '7d': 0.54,
    '1m': 0.36,
    '3m+': 0.18,
  };

  const gradeBonusMap: Record<ConditionGrade, number> = {
    'A+': 0.10,
    'A': 0.0,
    'B': -0.12,
  };

  const rawRatio = Math.min(0.95, Math.max(0.05, ageFactorMap[input.age] + gradeBonusMap[input.grade]));
  const rawPrice = Math.round(floor + (ceiling - floor) * rawRatio);

  // Ensure strictly clamped between floor and ceiling (and margin-safe above purchaseCost when floor >= cost)
  const safeFloor = cost > floor && cost <= ceiling ? cost : floor;
  const recommendedPrice = Math.min(ceiling, Math.max(safeFloor, rawPrice));

  const discountOffMrpPercent = calculateDiscountPercent(recommendedPrice, mrp);
  const profitAmount = recommendedPrice - cost;
  const profitMarginPercent = cost > 0 ? Math.round((profitAmount / cost) * 100) : 100;

  return {
    recommendedPrice,
    discountOffMrpPercent,
    profitMarginPercent,
    profitAmount,
    explanationEn: `Optimized at ₹${recommendedPrice} (${discountOffMrpPercent}% off MRP ₹${mrp}) strictly within ₹${floor}–₹${ceiling} band for Grade ${input.grade} (${input.age} age).`,
    explanationHi: `ग्रेड ${input.grade} (${input.age}) के लिए ₹${floor}–₹${ceiling} सीमा के भीतर ₹${recommendedPrice} (${discountOffMrpPercent}% छूट) की सुरक्षित AI कीमत।`,
  };
}

/**
 * Checks whether an order placed at `placedAt` is within the 4-hour cancellation window at `now`.
 */
export function isWithinCancellationWindow(placedAt: number, now: number = Date.now()): boolean {
  if (!placedAt || placedAt <= 0) return false;
  return now - placedAt <= FOUR_HOURS_MS;
}

/**
 * Validates the Step 1 cancellation reason and 1000-character review.
 */
export function validateCancellationInput(reason: string, reviewText: string): {
  valid: boolean;
  charCount: number;
  errorEn?: string;
  errorHi?: string;
} {
  const trimmedReview = reviewText.trim();
  const charCount = reviewText.length;

  if (!reason.trim()) {
    return {
      valid: false,
      charCount,
      errorEn: 'Please select a reason for cancellation.',
      errorHi: 'कृपया ऑर्डर कैंसिल करने का कारण चुनें।',
    };
  }
  if (trimmedReview.length < 15) {
    return {
      valid: false,
      charCount,
      errorEn: 'Please write at least 15 characters in your review.',
      errorHi: 'कृपया अपनी समीक्षा में कम से कम 15 अक्षर लिखें।',
    };
  }
  if (charCount > 1000) {
    return {
      valid: false,
      charCount,
      errorEn: 'Review cannot exceed 1000 characters.',
      errorHi: 'समीक्षा 1000 अक्षरों से अधिक नहीं हो सकती।',
    };
  }
  return { valid: true, charCount };
}
