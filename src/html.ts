// Tagged template that escapes every value, except markup from another `html` or `raw`.
class Raw {
  constructor(readonly markup: string) {}
  toString(): string {
    return this.markup;
  }
}

export type Html = Raw;
type Value = Raw | Raw[] | string | number | null | undefined | false;

export const raw = (markup: string): Html => new Raw(markup);
export const escape = (value: string): string => Bun.escapeHTML(value);

function show(value: Value): string {
  if (value === null || value === undefined || value === false) return "";
  if (value instanceof Raw) return value.markup;
  if (Array.isArray(value)) return value.map(show).join("");
  return escape(String(value));
}

export function html(parts: TemplateStringsArray, ...values: Value[]): Html {
  return new Raw(
    parts.reduce((out, part, i) => out + show(values[i - 1]) + part),
  );
}
