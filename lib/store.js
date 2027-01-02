// Small things remembered on this device, to show something at once on the next visit.
export function recall(key) {
  try { return JSON.parse(localStorage.getItem(`kyolex-${key}`)); } catch { return null; }
}
export function remember(key, value) {
  try { localStorage.setItem(`kyolex-${key}`, JSON.stringify(value)); } catch {} // storage is off or full
}
