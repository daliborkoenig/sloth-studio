const written = (value: string | number) =>
  typeof value === 'number' ? Math.round(value * 10_000) / 10_000 : value

/**
 * Writes SVG, HTML and CSS values with numbers in them. More than four decimals nobody can see. `String.raw` could put
 * the text together too, but takes about twice as long, and this runs many times for every picture.
 */
export const markup = (parts: TemplateStringsArray, ...values: readonly (string | number)[]) =>
  values.reduce<string>(
    (text, value, i) => text + String(written(value)) + (parts[i + 1] ?? ''),
    parts[0] ?? '',
  )
