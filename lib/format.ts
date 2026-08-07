export function formatPrice(min: number | null, max?: number | null): string {
  if (min === null) return 'Price on request';
  const fmt = (n: number) => `RM ${(n / 1_000_000).toFixed(1)} mil`;
  if (max && max !== min) return `${fmt(min)} – ${fmt(max)}`;
  return fmt(min);
}

export function formatArea(sqft: number): string {
  return `${sqft.toLocaleString('en-US')} sqft`;
}
