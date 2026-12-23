export const percentFromFraction = (value: string) => {
  const [whole, fraction = ''] = value.split('.');
  const digits = BigInt(whole + fraction) * 100n;
  const scale = fraction.length;
  const scaled = digits.toString().padStart(scale + 1, '0');
  if (!scale) return scaled;
  const split = scaled.length - scale;
  return `${scaled.slice(0, split)},${scaled.slice(split)}`.replace(/,?0+$/, '');
};
