export function reviewResourceId(value: string | null): string | null {
  return value && /^[A-Za-z0-9][A-Za-z0-9_-]{0,95}$/.test(value) ? value : null;
}
