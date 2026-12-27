import { createHash } from 'node:crypto';
import type { IExecuteFunctions, INodeExecutionData } from 'n8n-workflow';
import { MorphoPdfError } from '../../shared/errors';
import { count, inlinePdf, invalidResponse } from '../../shared/inline-pdf';

const digest = (bytes: Buffer) => createHash('sha256').update(bytes).digest('hex');
const maxPlanBytes = 128 * 1024;

function exact(value: unknown, keys: string[]): value is Record<string, unknown> {
  return !!value && typeof value === 'object' && !Array.isArray(value) &&
    Object.keys(value).length === keys.length && keys.every(key => Object.hasOwn(value, key));
}

function within(value: unknown, min: number, max: number): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= min && value <= max;
}

function checkPlan(value: unknown, source: Buffer) {
  const invalid = () => new MorphoPdfError('INVALID_PLAN',
    'Use a reviewed version 1 plan with the source digest, every visible page and 1 to 500 valid rectangles.');
  let plan: unknown;
  let json: string;
  try {
    json = typeof value === 'string' ? value : JSON.stringify(value);
    if (Buffer.byteLength(json) > maxPlanBytes) throw invalid();
    plan = JSON.parse(json);
  } catch {
    throw invalid();
  }
  if (!exact(plan, ['version', 'sourceSha256', 'pages', 'marks']) || plan.version !== 1 ||
      typeof plan.sourceSha256 !== 'string' || !/^[a-f0-9]{64}$/.test(plan.sourceSha256) ||
      !Array.isArray(plan.pages) || !within(plan.pages.length, 1, 50) ||
      !Array.isArray(plan.marks) || !within(plan.marks.length, 1, 500)) {
    throw invalid();
  }
  for (const page of plan.pages) {
    if (!exact(page, ['width', 'height', 'rotation']) ||
        !within(page.width, 1, 8192) || !within(page.height, 1, 8192) ||
        !within(page.rotation, 0, 270) || page.rotation % 90 !== 0) throw invalid();
  }
  for (const mark of plan.marks) {
    if (!exact(mark, ['page', 'x0', 'y0', 'x1', 'y1']) ||
        !within(mark.page, 1, plan.pages.length) || !Number.isInteger(mark.page) ||
        !within(mark.x0, 0, 1) || !within(mark.y0, 0, 1) ||
        !within(mark.x1, 0, 1) || !within(mark.y1, 0, 1) ||
        mark.x0 >= mark.x1 || mark.y0 >= mark.y1) throw invalid();
  }
  if (plan.sourceSha256 !== digest(source)) {
    throw new MorphoPdfError('SOURCE_MISMATCH', 'The PDF differs from the reviewed file. Review it and create a new plan.');
  }
  return { json: JSON.stringify(plan), pages: plan.pages.length, marks: plan.marks.length };
}

export async function executeRedact(this: IExecuteFunctions, itemIndex: number): Promise<INodeExecutionData> {
  const value = this.getNodeParameter('redactionPlan', itemIndex);
  return inlinePdf.call(this, itemIndex, 'redact', source => {
    const plan = checkPlan(value, source);
    return {
      fields: { plan: plan.json },
      verify(pdf, headers, pageCount) {
        const redactedMarks = count(headers, 'x-redacted-marks', 500, 1);
        const sha256 = digest(pdf);
        if (pageCount !== plan.pages || redactedMarks !== plan.marks ||
            count(headers, 'x-output-size', 64 * 1024 * 1024) !== pdf.length ||
            headers['x-redacted-sha256'] !== sha256) {
          invalidResponse(headers);
        }
        return { redactedMarks, sha256 };
      },
    };
  });
}
