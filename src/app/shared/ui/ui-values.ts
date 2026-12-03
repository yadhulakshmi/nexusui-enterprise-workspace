export type SemanticTone = 'neutral' | 'info' | 'success' | 'warning' | 'danger';
export type UiSize = 'sm' | 'md' | 'lg';

export function percentage(value: number | null | undefined): number {
  return typeof value === 'number' && Number.isFinite(value) ? Math.min(100, Math.max(0, value)) : 0;
}
