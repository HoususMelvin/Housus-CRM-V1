const STORAGE_KEY = 'housus-compare';

export function readCompareSelection(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    return JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? '[]');
  } catch {
    return [];
  }
}

export function toggleCompareSelection(propertyId: string): string[] {
  const current = readCompareSelection();
  const next = current.includes(propertyId)
    ? current.filter((id) => id !== propertyId)
    : [...current, propertyId].slice(-3);
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  return next;
}

export function removeFromCompareSelection(propertyId: string): string[] {
  const next = readCompareSelection().filter((id) => id !== propertyId);
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  return next;
}
