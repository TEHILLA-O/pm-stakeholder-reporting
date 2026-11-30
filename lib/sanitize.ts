/** Clean model and template copy so the product never shows a dash or a hyphenated word. */

export function sanitizeCopy(input: string): string {
  let text = input.replace(/\r\n/g, "\n");
  text = text.replace(/[—–]/g, ", ");
  text = text.replace(/\s+-\s+/g, ", ");
  text = text.replace(/([A-Za-z])-([A-Za-z])/g, "$1 $2");
  text = text.replace(/\s+,/g, ",");
  text = text.replace(/\s+/g, " ").trim();
  return text;
}

export function sanitizeDeep<T>(value: T): T {
  if (typeof value === "string") return sanitizeCopy(value) as T;
  if (Array.isArray(value)) return value.map((item) => sanitizeDeep(item)) as T;
  if (value && typeof value === "object") {
    const output: Record<string, unknown> = {};
    for (const [key, item] of Object.entries(value)) {
      output[key] = sanitizeDeep(item);
    }
    return output as T;
  }
  return value;
}

const HYPHENATED = /[A-Za-z]-[A-Za-z]|[—–]/;

export function findHyphens(value: unknown, path = "root"): string[] {
  if (typeof value === "string") {
    return HYPHENATED.test(value) ? [`${path}: ${value}`] : [];
  }
  if (Array.isArray(value)) {
    return value.flatMap((item, index) => findHyphens(item, `${path}[${index}]`));
  }
  if (value && typeof value === "object") {
    return Object.entries(value).flatMap(([key, item]) => findHyphens(item, `${path}.${key}`));
  }
  return [];
}
