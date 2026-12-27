import type { IExecuteFunctions, INodeExecutionData } from 'n8n-workflow';
import { MorphoPdfError } from '../../shared/errors';
import { count, inlinePdf, invalidResponse } from '../../shared/inline-pdf';

function selection(range: string): Set<number> | undefined {
  if (!range || /^all$/i.test(range)) return undefined;
  const invalid = () => new MorphoPdfError('INVALID_PAGE_RANGE', 'Enter pages such as 1,3-5 or leave the range empty.');
  if (range.length > 4096) throw invalid();
  const pages = new Set<number>();
  for (const part of range.split(',')) {
    const match = /^\s*(\d+)(?:\s*[-–]\s*(\d+))?\s*$/.exec(part);
    if (!match) throw invalid();
    const start = Number(match[1]);
    const end = Number(match[2] ?? start);
    if (start < 1 || end < start || end > 150) throw invalid();
    for (let page = start; page <= end; page++) pages.add(page);
  }
  return pages;
}

export async function executeOcr(this: IExecuteFunctions, itemIndex: number): Promise<INodeExecutionData> {
  const range = String(this.getNodeParameter('pageRange', itemIndex, '')).trim();
  const pages = selection(range);
  const fields: Record<string, string> = {};
  if (pages) fields.pageRange = range;
  return inlinePdf.call(this, itemIndex, 'ocr', () => ({
    fields,
    verify(_pdf, headers, pageCount) {
      const selectedPages = count(headers, 'x-ocr-selected-pages', pageCount, 1);
      const processedPages = count(headers, 'x-ocr-processed-pages', selectedPages, 1);
      const skippedPages = count(headers, 'x-ocr-skipped-pages', selectedPages);
      const unreadablePages = count(headers, 'x-ocr-unreadable-pages', selectedPages);
      if (selectedPages !== (pages?.size ?? pageCount) ||
          (pages && Math.max(...pages) > pageCount) ||
          processedPages + skippedPages + unreadablePages !== selectedPages) {
        invalidResponse(headers);
      }
      return { selectedPages, processedPages, skippedPages, unreadablePages };
    },
  }));
}
