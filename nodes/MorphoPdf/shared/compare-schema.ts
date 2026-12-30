// Generated from web-app/src/lib/shared/pdf-compare.ts by node tests/compare-schema.mjs --write
export interface CompareLimits {
  maxFileSize: number;
  maxTotalSize: number;
  maxPages: number;
  maxJsonBodySize: number;
  maxOutputSize: number;
  timeoutMs: number;
}

// Rectangles are fractions of the visible page after crop and rotation, measured from the top left.
export interface CompareRect { x: number; y: number; width: number; height: number }
export interface CompareRegion {
  kind: 'added' | 'removed' | 'changed';
  original: CompareRect | null;
  revised: CompareRect | null;
}

export interface ComparePair {
  original: number | null;
  revised: number | null;
  status: 'unchanged' | 'changed' | 'added' | 'removed' | 'moved';
  regions: CompareRegion[];
}

export interface CompareResult {
  originalPages: number;
  revisedPages: number;
  pageCount: number;
  changedPages: number;
  changeCount: number;
  pairs: ComparePair[];
}

export const MAX_COMPARE_PAGES = 100;
export const MAX_COMPARE_JSON = 2 * 1024 * 1024;

function record(value: unknown, keys: string[]): value is Record<string, unknown> {
  return !!value && typeof value === 'object' && !Array.isArray(value) &&
    Object.keys(value).length === keys.length && keys.every(key => Object.hasOwn(value, key));
}

function rect(value: unknown) {
  if (!record(value, ['x', 'y', 'width', 'height'])) return false;
  const { x, y, width, height } = value;
  return typeof x === 'number' && x >= 0 && typeof y === 'number' && y >= 0 &&
    typeof width === 'number' && width > 0 && typeof height === 'number' && height > 0 &&
    x + width <= 1.000001 && y + height <= 1.000001;
}

function region(value: unknown) {
  if (!record(value, ['original', 'revised', 'kind'])) return false;
  if (value.kind === 'added') return value.original === null && rect(value.revised);
  if (value.kind === 'removed') return value.revised === null && rect(value.original);
  return value.kind === 'changed' && rect(value.original) && rect(value.revised);
}

function page(value: unknown, max: number): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value > 0 && value <= max;
}

// Validate review data before trusting the worker response or displaying a successful comparison.
export function isCompareResult(value: unknown): value is CompareResult {
  if (!record(value, ['originalPages', 'revisedPages', 'pageCount', 'changedPages', 'changeCount', 'pairs'])) return false;
  const { originalPages, revisedPages, pageCount, changedPages, changeCount, pairs } = value;
  if (!page(originalPages, MAX_COMPARE_PAGES) || !page(revisedPages, MAX_COMPARE_PAGES) ||
      !Array.isArray(pairs) || pageCount !== pairs.length || pairs.length > originalPages + revisedPages) return false;
  let differences = 0, changed = 0;
  const originals = new Set<number>();
  const revisions = new Set<number>();
  for (const pair of pairs) {
    if (!record(pair, ['original', 'revised', 'status', 'regions'])) return false;
    const { original, revised, status, regions } = pair;
    if (!Array.isArray(regions) || regions.length > 64 || !regions.every(region)) return false;
    if (original === null) {
      if (status !== 'added') return false;
    } else {
      if (status === 'added' || !page(original, originalPages) || originals.has(original)) return false;
      originals.add(original);
    }
    if (revised === null) {
      if (status !== 'removed') return false;
    } else {
      if (status === 'removed' || !page(revised, revisedPages) || revisions.has(revised)) return false;
      revisions.add(revised);
    }
    if (status === 'added' || status === 'removed') {
      if (regions.length !== 1 || regions[0].kind !== status) return false;
    } else if (status === 'changed') {
      if (!regions.length) return false;
    } else if ((status !== 'unchanged' && status !== 'moved') || regions.length) return false;
    if (status !== 'unchanged') {
      differences += Math.max(1, regions.length);
      changed++;
    }
  }
  return originals.size === originalPages && revisions.size === revisedPages &&
    differences === changeCount && changed === changedPages;
}
