export function formatPrice(min: number | null, max?: number | null): string {
  if (min === null) return 'Price on request';
  const fmt = (n: number) => `RM ${(n / 1_000_000).toFixed(1)} mil`;
  if (max && max !== min) return `${fmt(min)} – ${fmt(max)}`;
  return fmt(min);
}

export function formatArea(sqft: number): string {
  return `${sqft.toLocaleString('en-US')} sqft`;
}

export function formatPricePerSqft(price: number | null, size: number | null): string {
  if (!price || !size) return '—';
  return `RM ${Math.round(price / size).toLocaleString('en-US')} psf`;
}

export function formatRelativeTime(iso: string): string {
  const diffMs = Date.now() - new Date(iso).getTime();
  const hours = Math.floor(diffMs / 3_600_000);
  if (hours < 1) return 'Just now';
  if (hours < 24) return `${hours} hr${hours === 1 ? '' : 's'} ago`;
  const days = Math.floor(hours / 24);
  if (days === 1) return 'Yesterday';
  return `${days} days ago`;
}
