// Generated from web-app/src/lib/shared/pdf-form.ts by node tests/form-schema.mjs --write
/** Each widget uses normalized coordinates on the visible, rotated page. */
export interface FormField {
  type: 'text' | 'checkbox' | 'radio' | 'dropdown';
  name: string;
  page: number;
  x: number;
  y: number;
  width: number;
  height: number;
  required?: boolean;
  defaultValue?: string | boolean;
  options?: string[];
  /** Distinct export value of one radio widget. Widgets in a group share a name. */
  value?: string;
  fontSize?: number;
  color?: string;
  borderColor?: string;
  align?: 'left' | 'center' | 'right';
  multiline?: boolean;
  validation?: 'email' | 'date' | 'phone';
  maxLength?: number;
}

export const MAX_FORM_FIELDS = 250;
export const MAX_ARTWORK_ITEMS = 250;
export const MAX_ARTWORK_BYTES = 2 * 1024 * 1024;
export const MAX_FORM_IMAGE_BYTES = 1024 * 1024;
export const MAX_FORM_IMAGE_SIDE = 4096;
export const MAX_FORM_IMAGE_PIXELS = 8_000_000;
export const MAX_FORM_TOTAL_IMAGE_PIXELS = 24_000_000;
export const PAPER_SIZES = {
  a4: { title: 'A4', width: 595.28, height: 841.89 },
  letter: { title: 'US Letter', width: 612, height: 792 },
  legal: { title: 'US Legal', width: 612, height: 1008 },
} as const;

export type Paper = { size: keyof typeof PAPER_SIZES; orientation: 'portrait' | 'landscape'; pages: number };
export type PageLabel = Pick<FormField, 'page' | 'x' | 'y' | 'width' | 'height' | 'fontSize' | 'color' | 'align'> &
  { text: string; bold?: boolean; fieldIndex?: number };
export type PageArt = Omit<PageLabel, 'text'> & {
  type: 'line' | 'section' | 'image' | 'label';
  text?: string;
  src?: string;
};
export type BlankForm = Paper & { labels: PageLabel[] };

export function paperDimensions(paper: Paper) {
  const { width, height } = PAPER_SIZES[paper.size];
  return paper.orientation === 'portrait' ? { width, height } : { width: height, height: width };
}
export const MAX_FORM_FIELDS_BYTES = 224 * 1024;
const keys = new Set(['type', 'name', 'page', 'x', 'y', 'width', 'height', 'required',
  'defaultValue', 'options', 'value', 'fontSize', 'color', 'borderColor', 'align', 'multiline', 'validation', 'maxLength']);

function label(value: unknown, max = 80): value is string {
  return typeof value === 'string' && value.length >= 1 && value.length <= max &&
    value === value.trim() && !/[\p{Cc}\p{Cf}\p{Cs}]/u.test(value);
}

// The standard Helvetica font supports WinAnsi text. Reject unsupported
// characters before submitting rather than replacing them in the saved form.
function supported(value: string, multiline = false) {
  // A soft hyphen renders as '-' under WinAnsi and changes the saved answer.
  return /^[ -~\u00A0-\u00AC\u00AE-\u00FF€‚ƒ„…†‡ˆ‰Š‹ŒŽ‘’“”•–—˜™š›œžŸ]*$/u.test(multiline ? value.replace(/\r\n?|\n/g, '') : value);
}

function emailAddress(value: string) {
  if (value.length > 254) return false;
  const parts = value.split('@');
  if (parts.length !== 2) return false;
  const [local, domain] = parts;
  if (!local || local.length > 64 || local.startsWith('.') || local.endsWith('.') ||
      local.includes('..') || /[^a-z0-9.!#$%&'*+/=?^_\x60{|}~-]/i.test(local)) return false;
  const labels = domain.split('.');
  return labels.length > 1 && /^[a-z]{2,63}$/i.test(labels[labels.length - 1]) &&
    labels.every(part => /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/i.test(part));
}

function calendarDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || value.startsWith('0000')) return false;
  const date = new Date(value + 'T00:00:00Z');
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

function phoneNumber(value: string) {
  if (value.length > 32 || !/^\+?[\d(][\d(). -]*[\d)]$/.test(value)) return false;
  const digits = value.replace(/\D/g, '').length;
  const ungrouped = value.replace(/\(\d+\)/g, '0');
  return digits >= 7 && digits <= 15 && !/[()]|[.-]{2}/.test(ungrouped);
}

/** Shared by preview and default answers. A required field can still start empty. */
export function validateTextAnswer(field: FormField, value: string): string | null {
  if (!value) return null;
  if (field.maxLength !== undefined && value.replace(/\r\n/g, '\n').length > field.maxLength) {
    return 'Use at most ' + field.maxLength + (field.maxLength === 1 ? ' character.' : ' characters.');
  }
  switch (field.validation) {
    case 'email': return emailAddress(value) ? null : 'Enter an email address such as name@example.com.';
    case 'date': return calendarDate(value) ? null : 'Enter a real date in YYYY-MM-DD format.';
    case 'phone': return phoneNumber(value) ? null : 'Enter a phone number with 7–15 digits and an optional leading +.';
    default: return null;
  }
}

function validateWidget(field: FormField, pages: number) {
  if (Object.keys(field).some(key => !keys.has(key))) return 'Remove unsupported field settings.';
  if (!['text', 'checkbox', 'radio', 'dropdown'].includes(field.type)) return 'Choose a supported field type.';
  if (!label(field.name) || field.name.includes('.')) return 'Use a field name of 1–80 characters without periods or surrounding spaces.';
  if (!Number.isInteger(field.page) || field.page < 1 || field.page > pages) return 'Choose a page in this document.';
  const { x, y, width, height } = field;
  if (![x, y, width, height].every(Number.isFinite) || x < 0 || y < 0 || width <= 0 || height <= 0 ||
    width > 1 || height > 1 || x + width > 1 + 1e-9 || y + height > 1 + 1e-9) {
    return 'Place the whole field inside the page.';
  }
  if (field.required !== undefined && typeof field.required !== 'boolean') return 'Use true or false for required.';
  if (field.multiline !== undefined && (field.type !== 'text' || typeof field.multiline !== 'boolean')) {
    return 'Use multiline only with a text field.';
  }
  if (field.validation !== undefined && (field.type !== 'text' || field.multiline ||
      !['email', 'date', 'phone'].includes(field.validation))) {
    return 'Use email, date or phone validation on a single-line text field.';
  }
  if (field.maxLength !== undefined) {
    if (field.type !== 'text' || !Number.isInteger(field.maxLength) || field.maxLength < 1 || field.maxLength > 2000) {
      return 'Use a character limit of 1–2,000 on a text field.';
    }
    const minimum = { email: 6, date: 10, phone: 7 };
    if (field.validation && field.maxLength < minimum[field.validation]) {
      return 'Allow at least ' + minimum[field.validation] + ' characters for this format.';
    }
  }
  if (field.fontSize !== undefined && (!Number.isInteger(field.fontSize) || field.fontSize < 6 || field.fontSize > 48)) {
    return 'Use a whole font size between 6 and 48 points.';
  }
  for (const color of [field.color, field.borderColor]) {
    if (color !== undefined && (typeof color !== 'string' || !/^#[a-f\d]{6}$/i.test(color))) return 'Use #RRGGBB colors.';
  }
  if (field.align !== undefined && !['left', 'center', 'right'].includes(field.align)) return 'Choose left, center or right alignment.';
  if (field.type !== 'radio' && field.value !== undefined) return 'Use an export value only with a radio button.';
  if (field.type !== 'dropdown' && field.options !== undefined) return 'Use choices only with a dropdown.';
  const initial = field.defaultValue;
  if (field.type === 'checkbox' || field.type === 'radio') {
    if (initial !== undefined && typeof initial !== 'boolean') return 'Use true or false for the default selection.';
    if (field.type === 'radio' && (!label(field.value) || field.value === 'Off' || !/^[ -~]+$/.test(field.value))) {
      return 'Choose an export value of 1–80 printable ASCII characters other than Off.';
    }
  } else {
    if (initial !== undefined && (typeof initial !== 'string' || initial.length > 2000 || !supported(initial, field.multiline))) {
      return 'Use up to 2,000 characters supported by Helvetica. Enable multiline for line breaks.';
    }
    if (field.type === 'text' && typeof initial === 'string') return validateTextAnswer(field, initial);
    if (field.type === 'dropdown') {
      const choices = field.options;
      if (!Array.isArray(choices) || choices.length < 1 || choices.length > 100 ||
        choices.some(choice => !label(choice, 100) || !supported(choice)) || new Set(choices).size !== choices.length) {
        return 'Provide 1–100 distinct dropdown choices of 1–100 characters supported by Helvetica.';
      }
      if (initial && !choices.includes(initial)) return 'Select a default from this dropdown’s choices.';
    }
  }
  return null;
}

const boxKeys = ['page', 'x', 'y', 'width', 'height'];
const labelKeys = new Set([...boxKeys, 'text', 'fontSize', 'color', 'bold', 'align', 'fieldIndex']);
const imageKeys = new Set([...boxKeys, 'src']);
const shapeKeys = new Set([...boxKeys, 'color']);

function validLabel(item: PageLabel, pages: number) {
  if (!item || typeof item !== 'object' || Object.keys(item).some(key => !labelKeys.has(key))) return false;
  const { text, bold, fieldIndex, ...geometry } = item;
  return typeof text === 'string' && !!text.trim() && text.length <= 500 && supported(text, true) &&
    (bold === undefined || typeof bold === 'boolean') &&
    (fieldIndex === undefined || (Number.isInteger(fieldIndex) && fieldIndex >= 0 && fieldIndex < MAX_FORM_FIELDS)) &&
    !validateWidget({ ...geometry, type: 'text', name: 'Label' }, pages);
}

function imageSource(value: unknown) {
  if (typeof value !== 'string' || value.length > Math.ceil(MAX_FORM_IMAGE_BYTES / 3) * 4 + 24) return false;
  if (!value.startsWith('data:image/png;base64,iVBORw0KGg') && !value.startsWith('data:image/jpeg;base64,/9j/')) return false;
  const b64 = value.slice(value.indexOf(',') + 1);
  if (b64.length % 4 !== 0 || !/^[a-z0-9+/]+={0,2}$/i.test(b64)) return false;
  const bytes = b64.length * 3 / 4 - (b64.endsWith('==') ? 2 : Number(b64.endsWith('=')));
  return bytes >= 12 && bytes <= MAX_FORM_IMAGE_BYTES;
}

export function validateArtwork(value: unknown, pages = 1000): string | null {
  if (!Array.isArray(value) || value.length > MAX_ARTWORK_ITEMS) return 'Use up to 250 artwork items.';
  if (new TextEncoder().encode(JSON.stringify(value)).length > MAX_ARTWORK_BYTES) {
    return 'Keep the combined artwork within 2 MiB.';
  }
  for (const [index, item] of value.entries()) {
    const prefix = 'Artwork ' + (index + 1) + '. ';
    if (!item || typeof item !== 'object' || Array.isArray(item)) return prefix + 'Use an artwork object.';
    const { type, ...props } = item;
    if (type === 'label') {
      if (!validLabel(props, pages)) return prefix + 'Check the label text, style and position.';
      continue;
    }
    if (type !== 'line' && type !== 'section' && type !== 'image') return prefix + 'Choose a supported artwork type.';
    const keys = type === 'image' ? imageKeys : shapeKeys;
    if (Object.keys(props).some(key => !keys.has(key))) return prefix + 'Remove unsupported artwork settings.';
    const { src, ...geometry } = props;
    if (validateWidget({ ...geometry, type: 'text', name: 'Artwork' }, pages)) {
      return prefix + 'Check the page, bounds and color.';
    }
    if (type === 'image' && !imageSource(src)) return prefix + 'Use a PNG or JPEG data URL up to 1 MiB.';
  }
  return null;
}

export function readBlankForm(value: unknown): BlankForm | null {
  if (!value || typeof value !== 'object' || Array.isArray(value) ||
      Object.keys(value).some(key => !['size', 'orientation', 'pages', 'labels'].includes(key))) return null;
  const { size = 'a4', orientation = 'portrait', pages = 1, labels = [] } = value as Partial<BlankForm>;
  if (typeof size !== 'string' || !Object.hasOwn(PAPER_SIZES, size) ||
      (orientation !== 'portrait' && orientation !== 'landscape') || !Number.isInteger(pages) ||
      pages < 1 || pages > 1000 || !Array.isArray(labels) || labels.length > MAX_FORM_FIELDS) return null;
  if (!labels.every(item => validLabel(item, pages))) return null;
  const blank = { size, orientation, pages, labels };
  if (new TextEncoder().encode(JSON.stringify(blank)).length > MAX_FORM_FIELDS_BYTES) return null;
  return blank;
}

/** Run after validating the three components of a saved design individually. */
export function validateLabelLinks(fields: FormField[], blank?: BlankForm, artwork?: PageArt[]): string | null {
  const seen = new Set<number>();
  for (const { fieldIndex, page } of [...(blank?.labels ?? []), ...(artwork ?? [])]) {
    if (fieldIndex === undefined) continue;
    if (fields[fieldIndex]?.page !== page || seen.has(fieldIndex)) {
      return 'Link each question to a different field on the same page.';
    }
    seen.add(fieldIndex);
  }
  return null;
}

/** Returns a displayable error without echoing a name, answer or other private text. */
export function validateFormFields(fields: unknown, pageCount = 1000): string | null {
  if (!Array.isArray(fields) || fields.length < 1 || fields.length > MAX_FORM_FIELDS) {
    return 'Add between 1 and 250 fields. Each radio button counts toward the limit.';
  }
  const names = new Map<string, { required: boolean; values: Set<string>; checked: boolean }>();
  for (const [index, field] of fields.entries()) {
    if (!field || typeof field !== 'object' || Array.isArray(field)) return 'Provide a list of field objects.';
    const error = validateWidget(field, pageCount);
    if (error) return 'Field ' + (index + 1) + '. ' + error;
    const group = names.get(field.name) ?? { required: !!field.required, values: new Set<string>(), checked: false };
    if (names.has(field.name) && (field.type !== 'radio' || !group.values.size)) return 'Give each field or radio group a unique name.';
    if (field.type === 'radio') {
      if (group.values.has(field.value)) return 'Give each radio button in a group a different export value.';
      if (group.required !== !!field.required) return 'Use the same required setting throughout each radio group.';
      if (group.checked && field.defaultValue) return 'Choose only one default per radio group.';
      group.values.add(field.value);
      group.checked ||= !!field.defaultValue;
    }
    names.set(field.name, group);
  }
  if ([...names.values()].some(group => group.values.size === 1)) return 'Add at least two buttons to each radio group.';
  if (new TextEncoder().encode(JSON.stringify(fields)).length > MAX_FORM_FIELDS_BYTES) {
    return 'The field list exceeds 224 KB. Shorten the choices or defaults.';
  }
  return null;
}
