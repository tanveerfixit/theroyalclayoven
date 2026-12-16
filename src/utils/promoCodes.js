/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Registry of supported checkout promo codes.
 * Add new codes here to make them available on both frontend and backend.
 */
export const PROMO_CODES = {
  '10CLAYOVEN': {
    code: '10CLAYOVEN',
    discountPercent: 10,
    minSubtotal: 15.0,
    description: '10% off orders with a €15.00+ menu subtotal',
  },
};

/**
 * Validates a promo code against the menu subtotal and computes the discount amount.
 *
 * @param {string | null | undefined} rawCode
 * @param {number} subtotal
 * @returns {{ valid: boolean, code: string | null, discountAmount: number, discountPercent: number, error: string | null }}
 */
export function evaluatePromoCode(rawCode, subtotal) {
  const normalized = typeof rawCode === 'string' ? rawCode.trim().toUpperCase() : '';
  if (!normalized) {
    return { valid: false, code: null, discountAmount: 0, discountPercent: 0, error: null };
  }

  const rule = PROMO_CODES[normalized];
  if (!rule) {
    return {
      valid: false,
      code: null,
      discountAmount: 0,
      discountPercent: 0,
      error: `Promo code "${normalized}" is invalid.`,
    };
  }

  const numericSubtotal = Number(subtotal) || 0;
  if (numericSubtotal < rule.minSubtotal) {
    return {
      valid: false,
      code: null,
      discountAmount: 0,
      discountPercent: 0,
      error: `Minimum menu subtotal of €${rule.minSubtotal.toFixed(2)} is required for code ${rule.code} (current: €${numericSubtotal.toFixed(2)}).`,
    };
  }

  const discountAmount = Number(((numericSubtotal * rule.discountPercent) / 100).toFixed(2));
  return {
    valid: true,
    code: rule.code,
    discountAmount,
    discountPercent: rule.discountPercent,
    error: null,
  };
}

/**
 * Normalizes a raw tier list (JSON string or array) into a sorted array of valid discount tiers.
 *
 * @param {string | Array<any> | null | undefined} rawTiers
 * @returns {Array<{ minSubtotal: number, discountType: 'percent' | 'fixed', discountValue: number }> | null}
 */
export function normalizeDiscountTiers(rawTiers) {
  if (!rawTiers) return null;
  let parsed = rawTiers;
  if (typeof rawTiers === 'string') {
    const trimmed = rawTiers.trim();
    if (!trimmed) return null;
    try {
      parsed = JSON.parse(trimmed);
    } catch {
      return null;
    }
  }
  if (!Array.isArray(parsed) || parsed.length === 0) return null;

  const normalized = [];
  for (const t of parsed) {
    if (!t || typeof t !== 'object') continue;
    const minSubtotal = Math.max(0, Number(t.minSubtotal ?? t.min_subtotal ?? 0));
    const discountType = t.discountType === 'percent' || t.discount_type === 'percent' ? 'percent' : 'fixed';
    const discountValue = Number(t.discountValue ?? t.discount_value ?? 0);
    if (!Number.isFinite(minSubtotal) || !Number.isFinite(discountValue) || discountValue <= 0) continue;
    if (discountType === 'percent' && discountValue > 100) continue;
    normalized.push({
      minSubtotal: Number(minSubtotal.toFixed(2)),
      discountType,
      discountValue: Number(discountValue.toFixed(2)),
    });
  }

  if (normalized.length === 0) return null;
  normalized.sort((a, b) => a.minSubtotal - b.minSubtotal);
  return normalized;
}

/**
 * Computes discount amount for either a tiered voucher or a single-rule voucher.
 *
 * @param {{ subtotal: number, discountType?: 'percent' | 'fixed', discountValue?: number, minSubtotal?: number, discountTiers?: any }} params
 */
export function computeVoucherDiscount({
  subtotal,
  discountType = 'fixed',
  discountValue = 0,
  minSubtotal = 0,
  discountTiers = null,
}) {
  const numericSubtotal = Number(subtotal) || 0;
  const tiers = normalizeDiscountTiers(discountTiers);

  const calcAmount = (type, value) => {
    const numVal = Number(value) || 0;
    if (type === 'fixed') {
      return Number(Math.min(numericSubtotal, numVal).toFixed(2));
    }
    return Number(((numericSubtotal * numVal) / 100).toFixed(2));
  };

  if (tiers && tiers.length > 0) {
    const lowestMin = tiers[0].minSubtotal;
    if (numericSubtotal < lowestMin) {
      return {
        valid: false,
        discountAmount: 0,
        activeTier: null,
        nextTier: tiers[0],
        minSubtotal: lowestMin,
        tiers,
      };
    }

    let bestTier = null;
    let bestAmount = -1;
    let nextTier = null;
    for (const tier of tiers) {
      if (numericSubtotal >= tier.minSubtotal) {
        const amt = calcAmount(tier.discountType, tier.discountValue);
        if (amt > bestAmount || (amt === bestAmount && (!bestTier || tier.minSubtotal > bestTier.minSubtotal))) {
          bestTier = tier;
          bestAmount = amt;
        }
      } else if (!nextTier) {
        nextTier = tier;
      }
    }

    return {
      valid: true,
      discountAmount: Math.max(0, bestAmount),
      activeTier: bestTier,
      nextTier,
      minSubtotal: lowestMin,
      tiers,
    };
  }

  const numericMin = Math.max(0, Number(minSubtotal) || 0);
  if (numericSubtotal < numericMin) {
    return {
      valid: false,
      discountAmount: 0,
      activeTier: null,
      nextTier: null,
      minSubtotal: numericMin,
      tiers: null,
    };
  }

  const normalizedType = discountType === 'percent' ? 'percent' : 'fixed';
  const numericVal = Number(discountValue) || 0;
  return {
    valid: true,
    discountAmount: calcAmount(normalizedType, numericVal),
    activeTier: {
      minSubtotal: numericMin,
      discountType: normalizedType,
      discountValue: numericVal,
    },
    nextTier: null,
    minSubtotal: numericMin,
    tiers: null,
  };
}

/**
 * Formats a human-readable summary for a single or tiered voucher.
 */
export function formatVoucherSummary({ discountType = 'fixed', discountValue = 0, minSubtotal = 0, discountTiers = null }) {
  const tiers = normalizeDiscountTiers(discountTiers);
  if (tiers && tiers.length > 0) {
    return tiers
      .map((t) => {
        const amt = t.discountType === 'fixed' ? `€${t.discountValue.toFixed(2)}` : `${t.discountValue}%`;
        return t.minSubtotal > 0 ? `${amt} off €${t.minSubtotal.toFixed(0)}+` : `${amt} off`;
      })
      .join(' / ');
  }
  const amt = discountType === 'fixed' ? `€${Number(discountValue).toFixed(2)}` : `${Number(discountValue)}%`;
  return Number(minSubtotal) > 0 ? `${amt} off €${Number(minSubtotal).toFixed(2)}+` : `${amt} off`;
}
