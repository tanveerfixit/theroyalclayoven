import {
  PROMO_CODES,
  evaluatePromoCode,
  normalizeDiscountTiers,
  computeVoucherDiscount,
  formatVoucherSummary,
} from '../../src/utils/promoCodes.js';

/**
 * Evaluates a promo code or database voucher against the order subtotal.
 * Supports static PROMO_CODES (e.g. 10CLAYOVEN), single-tier DB vouchers, and tiered DB vouchers.
 *
 * @param {import('mysql2/promise').Pool | import('mysql2/promise').PoolConnection} db
 * @param {string | null | undefined} rawCode
 * @param {number} subtotal
 */
export async function evaluateVoucherOrPromo(db, rawCode, subtotal) {
  const normalized = typeof rawCode === 'string' ? rawCode.trim().toUpperCase() : '';
  if (!normalized) {
    return {
      valid: false,
      source: null,
      code: null,
      discountAmount: 0,
      discountType: 'percent',
      discountValue: 0,
      minSubtotal: 0,
      discountTiers: null,
      isOneTime: false,
      description: null,
      error: null,
    };
  }

  // 1. Check static promo registry first (e.g. 10CLAYOVEN)
  if (PROMO_CODES[normalized]) {
    const staticResult = evaluatePromoCode(normalized, subtotal);
    const rule = PROMO_CODES[normalized];
    return {
      valid: staticResult.valid,
      source: 'static',
      code: staticResult.code,
      discountAmount: staticResult.discountAmount,
      discountType: 'percent',
      discountValue: rule.discountPercent,
      minSubtotal: rule.minSubtotal,
      discountTiers: null,
      isOneTime: false,
      description: rule.description,
      error: staticResult.error,
    };
  }

  // 2. Check database vouchers table
  const [rows] = await db.query('SELECT * FROM vouchers WHERE code = ? LIMIT 1', [normalized]);
  if (rows.length === 0) {
    return {
      valid: false,
      source: 'db',
      code: null,
      discountAmount: 0,
      discountType: 'percent',
      discountValue: 0,
      minSubtotal: 0,
      discountTiers: null,
      isOneTime: false,
      description: null,
      error: `Voucher or promo code "${normalized}" is invalid.`,
    };
  }

  const voucher = rows[0];
  const discountTiers = normalizeDiscountTiers(voucher.discount_tiers);
  const baseMinSubtotal = discountTiers ? discountTiers[0].minSubtotal : (Number(voucher.min_subtotal) || 0);
  const baseDiscountType = discountTiers ? discountTiers[0].discountType : voucher.discount_type;
  const baseDiscountValue = discountTiers ? discountTiers[0].discountValue : Number(voucher.discount_value);

  if (!voucher.is_active) {
    return {
      valid: false,
      source: 'db',
      code: null,
      discountAmount: 0,
      discountType: baseDiscountType,
      discountValue: baseDiscountValue,
      minSubtotal: baseMinSubtotal,
      discountTiers,
      isOneTime: Boolean(voucher.is_one_time),
      description: null,
      error: `Voucher "${normalized}" is currently disabled.`,
    };
  }

  if (voucher.expires_at && new Date(voucher.expires_at).getTime() < Date.now()) {
    return {
      valid: false,
      source: 'db',
      code: null,
      discountAmount: 0,
      discountType: baseDiscountType,
      discountValue: baseDiscountValue,
      minSubtotal: baseMinSubtotal,
      discountTiers,
      isOneTime: Boolean(voucher.is_one_time),
      description: null,
      error: `Voucher "${normalized}" has expired.`,
    };
  }

  if (voucher.is_one_time && voucher.used_at !== null) {
    return {
      valid: false,
      source: 'db',
      code: null,
      discountAmount: 0,
      discountType: baseDiscountType,
      discountValue: baseDiscountValue,
      minSubtotal: baseMinSubtotal,
      discountTiers,
      isOneTime: true,
      description: null,
      error: `Voucher "${normalized}" has already been redeemed.`,
    };
  }

  const numericSubtotal = Number(subtotal) || 0;
  const computed = computeVoucherDiscount({
    subtotal: numericSubtotal,
    discountType: voucher.discount_type,
    discountValue: Number(voucher.discount_value) || 0,
    minSubtotal: Number(voucher.min_subtotal) || 0,
    discountTiers,
  });

  if (!computed.valid) {
    return {
      valid: false,
      source: 'db',
      code: null,
      discountAmount: 0,
      discountType: baseDiscountType,
      discountValue: baseDiscountValue,
      minSubtotal: computed.minSubtotal,
      discountTiers,
      isOneTime: Boolean(voucher.is_one_time),
      description: null,
      error: `Minimum menu subtotal of €${computed.minSubtotal.toFixed(2)} is required for voucher ${voucher.code} (current: €${numericSubtotal.toFixed(2)}).`,
    };
  }

  const activeTier = computed.activeTier;
  const label = discountTiers
    ? formatVoucherSummary({ discountTiers })
    : (activeTier.discountType === 'fixed'
        ? `€${activeTier.discountValue.toFixed(2)} off`
        : `${activeTier.discountValue}% off`);

  return {
    valid: true,
    source: 'db',
    voucherId: voucher.id,
    code: voucher.code,
    discountAmount: computed.discountAmount,
    discountType: activeTier.discountType,
    discountValue: activeTier.discountValue,
    minSubtotal: computed.minSubtotal,
    discountTiers,
    nextTier: computed.nextTier || null,
    isOneTime: Boolean(voucher.is_one_time),
    description: label,
    error: null,
  };
}
