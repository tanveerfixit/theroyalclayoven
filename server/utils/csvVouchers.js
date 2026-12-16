import { PROMO_CODES, normalizeDiscountTiers } from '../../src/utils/promoCodes.js';

const MAX_CSV_ROWS = 5000;
const CODE_PATTERN = /^[A-Z0-9_-]{3,50}$/;

const HEADER_ALIASES = {
  code: 'code',
  voucher: 'code',
  vouchercode: 'code',
  promocode: 'code',
  promo: 'code',
  coupon: 'code',
  couponcode: 'code',
  discounttype: 'discountType',
  type: 'discountType',
  discountvalue: 'discountValue',
  discount: 'discountValue',
  value: 'discountValue',
  amount: 'discountValue',
  minsubtotal: 'minSubtotal',
  minorder: 'minSubtotal',
  minimum: 'minSubtotal',
  min: 'minSubtotal',
  discounttiers: 'discountTiers',
  tiers: 'discountTiers',
  isonetime: 'isOneTime',
  onetime: 'isOneTime',
  singleuse: 'isOneTime',
  expiresat: 'expiresAt',
  expiry: 'expiresAt',
  expirydate: 'expiresAt',
  expires: 'expiresAt',
  note: 'note',
  notes: 'note',
  campaign: 'note',
  description: 'note',
};

function normalizeHeaderKey(raw) {
  return String(raw || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
}

function detectDelimiter(line) {
  const counts = {
    ',': (line.match(/,/g) || []).length,
    ';': (line.match(/;/g) || []).length,
    '\t': (line.match(/\t/g) || []).length,
  };
  let best = ',';
  if (counts[';'] > counts[best]) best = ';';
  if (counts['\t'] > counts[best]) best = '\t';
  return best;
}

/**
 * Parses CSV text into a 2D array of string cells, handling quotes and CRLF/LF.
 */
export function parseCsvRows(csvText) {
  const cleaned = String(csvText || '').replace(/^\uFEFF/, '');
  const firstNonEmptyLine = cleaned.split(/\r?\n/).find((l) => l.trim().length > 0) || '';
  const delimiter = detectDelimiter(firstNonEmptyLine);

  const rows = [];
  let row = [];
  let cell = '';
  let inQuotes = false;

  for (let i = 0; i < cleaned.length; i++) {
    const ch = cleaned[i];
    if (inQuotes) {
      if (ch === '"') {
        if (cleaned[i + 1] === '"') {
          cell += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        cell += ch;
      }
      continue;
    }

    if (ch === '"') {
      inQuotes = true;
    } else if (ch === delimiter) {
      row.push(cell.trim());
      cell = '';
    } else if (ch === '\r') {
      if (cleaned[i + 1] === '\n') i++;
      row.push(cell.trim());
      if (row.some((c) => c !== '')) rows.push(row);
      row = [];
      cell = '';
    } else if (ch === '\n') {
      row.push(cell.trim());
      if (row.some((c) => c !== '')) rows.push(row);
      row = [];
      cell = '';
    } else {
      cell += ch;
    }
  }

  if (cell.length > 0 || row.length > 0) {
    row.push(cell.trim());
    if (row.some((c) => c !== '')) rows.push(row);
  }

  return rows;
}

/**
 * Parses a tier specification from either JSON or shorthand like "35:5|70:10" or "35:10%|70:15%".
 */
export function parseTierSpec(raw) {
  if (!raw) return null;
  if (Array.isArray(raw)) return normalizeDiscountTiers(raw);
  const str = String(raw).trim();
  if (!str) return null;
  if (str.startsWith('[')) return normalizeDiscountTiers(str);

  const parts = str.split(/[|/]/).map((p) => p.trim()).filter(Boolean);
  const tiers = [];
  for (const part of parts) {
    const match = part.match(/^(\d+(?:\.\d+)?)\s*:\s*(\d+(?:\.\d+)?)(%?)$/);
    if (!match) return null;
    tiers.push({
      minSubtotal: parseFloat(match[1]),
      discountValue: parseFloat(match[2]),
      discountType: match[3] === '%' ? 'percent' : 'fixed',
    });
  }
  return normalizeDiscountTiers(tiers);
}

export function parseExpiryDate(raw) {
  if (raw == null || String(raw).trim() === '') return { valid: true, date: null };
  const s = String(raw).trim();
  const dateStr = /^\d{4}-\d{2}-\d{2}$/.test(s) ? `${s} 23:59:59` : s;
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) {
    return { valid: false, date: null };
  }
  return { valid: true, date: d };
}

function parseBoolFlag(raw, fallback) {
  if (raw == null || String(raw).trim() === '') return fallback;
  const s = String(raw).trim().toLowerCase();
  if (['1', 'true', 'yes', 'y'].includes(s)) return true;
  if (['0', 'false', 'no', 'n'].includes(s)) return false;
  return fallback;
}

/**
 * Parses and validates CSV voucher lines against default settings.
 * Supports either a headered CSV or a plain list of codes (1 code per line).
 */
export function prepareCsvVouchers(csvText, defaults = {}) {
  const rawRows = parseCsvRows(csvText);
  if (rawRows.length === 0) {
    return { error: 'CSV file is empty or contains no readable rows.' };
  }
  if (rawRows.length > MAX_CSV_ROWS + 1) {
    return { error: `CSV exceeds maximum of ${MAX_CSV_ROWS} rows per upload.` };
  }

  const firstRowKeys = rawRows[0].map(normalizeHeaderKey);
  const hasHeader = firstRowKeys.some((k) => Boolean(HEADER_ALIASES[k]));

  const colMap = {};
  let startIndex = 0;
  if (hasHeader) {
    firstRowKeys.forEach((k, idx) => {
      const canonical = HEADER_ALIASES[k];
      if (canonical && colMap[canonical] === undefined) {
        colMap[canonical] = idx;
      }
    });
    if (colMap.code === undefined) {
      colMap.code = 0;
    }
    startIndex = 1;
  } else {
    colMap.code = 0;
  }

  const defaultTiers = normalizeDiscountTiers(defaults.discountTiers);
  const defaultType = defaults.discountType === 'percent' ? 'percent' : 'fixed';
  const defaultValue = Number(defaults.discountValue) || 0;
  const defaultMinSubtotal = Math.max(0, Number(defaults.minSubtotal) || 0);
  const defaultIsOneTime = defaults.isOneTime !== undefined ? Boolean(defaults.isOneTime) : true;
  const defaultNote = defaults.note ? String(defaults.note).trim().slice(0, 255) : null;

  const defaultExpiryParsed = parseExpiryDate(defaults.expiresAt);
  if (!defaultExpiryParsed.valid) {
    return { error: 'Invalid default expiry date.' };
  }

  if (!defaultTiers && (!Number.isFinite(defaultValue) || defaultValue <= 0)) {
    return { error: 'Default discount value must be greater than 0.' };
  }
  if (!defaultTiers && defaultType === 'percent' && defaultValue > 100) {
    return { error: 'Default percentage discount cannot exceed 100%.' };
  }

  const seenCodes = new Set();
  const validRecords = [];
  const invalidRows = [];
  let inFileDuplicates = 0;

  for (let i = startIndex; i < rawRows.length; i++) {
    const row = rawRows[i];
    const rowNumber = i + 1;
    const rawCode = row[colMap.code] ?? '';
    const code = String(rawCode).trim().toUpperCase().replace(/\s+/g, '');

    if (!code) continue;

    if (!CODE_PATTERN.test(code)) {
      invalidRows.push({
        row: rowNumber,
        code,
        reason: 'Code must be 3-50 characters (letters, numbers, - or _)',
      });
      continue;
    }

    if (PROMO_CODES[code]) {
      invalidRows.push({
        row: rowNumber,
        code,
        reason: 'Matches built-in static promo code',
      });
      continue;
    }

    if (seenCodes.has(code)) {
      inFileDuplicates++;
      continue;
    }
    seenCodes.add(code);

    const rowTierRaw = colMap.discountTiers !== undefined ? row[colMap.discountTiers] : '';
    const rowTypeRaw = colMap.discountType !== undefined ? row[colMap.discountType] : '';
    const rowValRaw = colMap.discountValue !== undefined ? row[colMap.discountValue] : '';
    const rowMinRaw = colMap.minSubtotal !== undefined ? row[colMap.minSubtotal] : '';
    const rowOneTimeRaw = colMap.isOneTime !== undefined ? row[colMap.isOneTime] : '';
    const rowExpRaw = colMap.expiresAt !== undefined ? row[colMap.expiresAt] : '';
    const rowNoteRaw = colMap.note !== undefined ? row[colMap.note] : '';

    let rowTiers = defaultTiers;
    let rowType = defaultType;
    let rowVal = defaultValue;
    let rowMin = defaultMinSubtotal;

    if (rowTierRaw) {
      const parsedTiers = parseTierSpec(rowTierRaw);
      if (!parsedTiers) {
        invalidRows.push({ row: rowNumber, code, reason: `Invalid discount tiers "${rowTierRaw}"` });
        continue;
      }
      rowTiers = parsedTiers;
    } else if (rowValRaw !== undefined && rowValRaw !== '') {
      const parsedVal = parseFloat(rowValRaw);
      const parsedType = String(rowTypeRaw || defaultType).trim().toLowerCase() === 'percent' ? 'percent' : 'fixed';
      const parsedMin = rowMinRaw !== undefined && rowMinRaw !== '' ? Math.max(0, parseFloat(rowMinRaw) || 0) : defaultMinSubtotal;
      if (!Number.isFinite(parsedVal) || parsedVal <= 0 || (parsedType === 'percent' && parsedVal > 100)) {
        invalidRows.push({ row: rowNumber, code, reason: `Invalid discount value "${rowValRaw}"` });
        continue;
      }
      rowTiers = null;
      rowType = parsedType;
      rowVal = parsedVal;
      rowMin = parsedMin;
    }

    if (rowTiers) {
      rowType = rowTiers[0].discountType;
      rowVal = rowTiers[0].discountValue;
      rowMin = rowTiers[0].minSubtotal;
    }

    const rowExpiry = rowExpRaw ? parseExpiryDate(rowExpRaw) : defaultExpiryParsed;
    if (!rowExpiry.valid) {
      invalidRows.push({ row: rowNumber, code, reason: `Invalid expiry date "${rowExpRaw}"` });
      continue;
    }

    const rowIsOneTime = parseBoolFlag(rowOneTimeRaw, defaultIsOneTime);
    const rowNote = rowNoteRaw ? String(rowNoteRaw).trim().slice(0, 255) : defaultNote;

    validRecords.push({
      code,
      discountType: rowType,
      discountValue: Number(rowVal.toFixed(2)),
      minSubtotal: Number(rowMin.toFixed(2)),
      discountTiersJson: rowTiers ? JSON.stringify(rowTiers) : null,
      isOneTime: rowIsOneTime ? 1 : 0,
      expiresAt: rowExpiry.date,
      note: rowNote,
    });
  }

  return {
    totalRows: rawRows.length - startIndex,
    hasHeader,
    validRecords,
    invalidRows,
    inFileDuplicates,
  };
}
