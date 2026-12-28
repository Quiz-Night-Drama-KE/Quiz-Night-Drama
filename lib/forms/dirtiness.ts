const ALWAYS_IGNORED = [/^\$ACTION/, /^cf-turnstile-response$/, /^[gh]-recaptcha-response$/, /^h-captcha-response$/];

export function formSnapshot(form: HTMLFormElement, ignore: readonly string[] = []): string {
  const entries: [string, string][] = [];
  new FormData(form).forEach((value, name) => {
    if (ignore.includes(name) || ALWAYS_IGNORED.some((pattern) => pattern.test(name))) return;
    entries.push([name, typeof value === "string" ? value : `file:${value.name}:${value.size}`]);
  });
  return JSON.stringify(entries);
}

export function valuesSnapshot(values: unknown): string {
  return JSON.stringify(values, (_key, value: unknown) =>
    value && typeof value === "object" && !Array.isArray(value)
      ? Object.fromEntries(Object.entries(value as Record<string, unknown>).sort(([a], [b]) => a.localeCompare(b)))
      : value,
  );
}

export function valuesDiffer(current: unknown, baseline: unknown): boolean {
  return valuesSnapshot(current) !== valuesSnapshot(baseline);
}
