import type { ChartOption } from './chart-engine';

export interface ChartRow {
  readonly label: string;
  readonly value: number;
  readonly comparison?: number;
}
export type ChartData =
  | { readonly kind: 'line' | 'donut'; readonly valueLabel: string; readonly rows: readonly ChartRow[]; readonly axisLabels?: readonly string[] }
  | { readonly kind: 'bar'; readonly valueLabel: string; readonly comparisonLabel: string; readonly rows: readonly ChartRow[] };

const defaults = {
  text: '#19213b', secondary: '#49546b', border: '#d6dbe7', surface: '#ffffff',
  primary: '#4f46e5', violet: '#7c3aed', success: '#15803d', warning: '#92400e', risk: '#b91c1c'
};

export function chartColors(style: Pick<CSSStyleDeclaration, 'getPropertyValue'>): typeof defaults {
  const token = (name: string, fallback: string): string => style.getPropertyValue(name).trim() || fallback;
  return {
    text: token('--text', defaults.text), secondary: token('--text-secondary', defaults.secondary),
    border: token('--border', defaults.border), surface: token('--surface', defaults.surface),
    primary: token('--primary', defaults.primary), violet: token('--brand-secondary', defaults.violet),
    success: token('--success-fg', defaults.success), warning: token('--warning-fg', defaults.warning),
    risk: token('--danger-fg', defaults.risk)
  };
}

function numeric(value: number | undefined): number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0 ? value : 0;
}

export function chartOptions(data: ChartData, colors: ReturnType<typeof chartColors>, animate: boolean): ChartOption {
  const values = data.rows.map(row => numeric(row.value));
  const labels = data.rows.map(row => row.label);
  const base: ChartOption = {
    animation: animate, animationDuration: 350, animationDurationUpdate: 250,
    backgroundColor: 'transparent', textStyle: { color: colors.text, fontFamily: 'Inter, system-ui, sans-serif' },
    aria: { enabled: true, decal: { show: data.kind === 'donut' } },
    tooltip: { renderMode: 'richText', confine: true, trigger: data.kind === 'donut' ? 'item' : 'axis',
      backgroundColor: colors.surface, borderColor: colors.border, textStyle: { color: colors.text } }
  };

  if (data.kind === 'donut') {
    const palette = [colors.success, colors.warning, colors.risk];
    return { ...base, series: [{ type: 'pie', name: data.valueLabel, radius: ['54%', '79%'],
      label: { show: false }, stillShowZeroSum: false,
      data: values.map((value, index) => ({
        value, name: labels[index], itemStyle: { color: palette[index % palette.length], borderColor: colors.surface, borderWidth: 2 }
      })) }] };
  }
  const category = { type: 'category' as const, data: labels, axisTick: { show: false },
    axisLabel: { color: colors.secondary, hideOverlap: true }, axisLine: { lineStyle: { color: colors.border } } };
  const amount = { type: 'value' as const, min: 0, minInterval: 1,
    axisLabel: { color: colors.secondary }, splitLine: { lineStyle: { color: colors.border } } };
  if (data.kind === 'bar') {
    return { ...base, grid: { top: 12, bottom: 12, left: '3%', right: '8%', outerBoundsMode: 'same' },
      xAxis: amount, yAxis: { ...category, inverse: true },
      series: [
        { type: 'bar', name: data.comparisonLabel, data: data.rows.map(row => numeric(row.comparison)),
          itemStyle: { color: colors.secondary }, barMaxWidth: 11 },
        { type: 'bar', name: data.valueLabel, data: values, itemStyle: { color: colors.primary }, barMaxWidth: 11 }
      ] };
  }
  return { ...base, grid: { top: 20, bottom: 14, left: '3%', right: '5%', outerBoundsMode: 'same' },
    xAxis: { ...category, boundaryGap: false, axisLabel: { ...category.axisLabel,
      formatter: (label: string, index: number) => data.axisLabels?.[index] ?? label } }, yAxis: amount,
    series: [{ type: 'line', name: data.valueLabel, data: values, symbolSize: 7,
      itemStyle: { color: colors.primary }, lineStyle: { color: colors.primary, width: 3 },
      areaStyle: { color: colors.violet, opacity: 0.12 } }] };
}
