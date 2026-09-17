import { supabase } from '../lib/supabase';

/**
 * Formats a sequence number into the standard RDxxx product code format.
 * E.g. 1 -> "RD001", 25 -> "RD025", 100 -> "RD100", 1200 -> "RD1200"
 */
export function formatProductCode(num: number): string {
  return `RD${String(num).padStart(3, '0')}`;
}

/**
 * Determines whether a string matches the standard RDxxx product code format.
 */
export function isProductCode(str: string | null | undefined): boolean {
  if (!str) return false;
  return /^RD\d+$/i.test(str.trim());
}

/**
 * Automatically calculates the next available unique short Product Code (e.g. RD001, RD002, RD006...).
 * Future-proof: inspects all products currently in the database to find the maximum existing sequence number.
 */
export async function generateNextProductCode(): Promise<string> {
  try {
    const { data, error } = await supabase
      .from('products')
      .select('id, sku');

    if (error || !data || data.length === 0) {
      return 'RD001';
    }

    const usedNumbers = new Set<number>();
    const usedCodes = new Set<string>();

    for (const item of data) {
      const candidates = [item.sku, item.id].filter(Boolean) as string[];
      for (const candidate of candidates) {
        const clean = candidate.trim().toUpperCase();
        usedCodes.add(clean);
        const match = clean.match(/^RD(\d+)$/);
        if (match && match[1]) {
          const num = parseInt(match[1], 10);
          if (!isNaN(num) && num > 0) {
            usedNumbers.add(num);
          }
        }
      }
    }

    let nextNum = usedNumbers.size > 0 ? Math.max(...Array.from(usedNumbers)) + 1 : 1;
    let candidate = formatProductCode(nextNum);

    // Guaranteed uniqueness: if by any edge case candidate code already exists, increment until free
    while (usedCodes.has(candidate.toUpperCase())) {
      nextNum++;
      candidate = formatProductCode(nextNum);
    }

    return candidate;
  } catch (err) {
    console.warn('[generateNextProductCode] Fallback error, defaulting to RD001:', err);
    return 'RD001';
  }
}
