import { BarChart, LineChart, PieChart } from 'echarts/charts';
import type { BarSeriesOption, LineSeriesOption, PieSeriesOption } from 'echarts/charts';
import { AriaComponent, GridComponent, TooltipComponent } from 'echarts/components';
import type { AriaComponentOption, GridComponentOption, TooltipComponentOption } from 'echarts/components';
import { init, use } from 'echarts/core';
import type { ComposeOption, EChartsType } from 'echarts/core';
import { CanvasRenderer } from 'echarts/renderers';

export type ChartOption = ComposeOption<BarSeriesOption | LineSeriesOption | PieSeriesOption |
  AriaComponentOption | GridComponentOption | TooltipComponentOption>;
export type ChartInstance = Pick<EChartsType, 'setOption' | 'resize' | 'dispose'>;

use([BarChart, LineChart, PieChart, AriaComponent, GridComponent, TooltipComponent, CanvasRenderer]);

export function createChart(host: HTMLElement): ChartInstance {
  return init(host, undefined, { renderer: 'canvas' });
}
