export const GROUP_SEPARATOR = '\u202f';

/** Группирует целую часть, сохраняя знак, дробные знаки и единицы измерения. */
export function groupDigits(value: string | number): string {
  return String(value).replace(
    /^([+−-]?)(\d+(?:[ \u00a0\u202f]\d{3})*)/,
    (_, sign, digits: string) =>
      sign + digits.replace(/\s/g, '').replace(/\B(?=(\d{3})+$)/g, GROUP_SEPARATOR),
  );
}

export function narrowGroups(text: string): string {
  return text.replace(/(\d)[ \u00a0](?=\d{3}(?!\d))/g, '$1' + GROUP_SEPARATOR);
}
