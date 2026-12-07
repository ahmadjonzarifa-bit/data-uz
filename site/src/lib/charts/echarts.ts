// Только нужные части ECharts — грузится динамически на видах с графиками
import * as echarts from 'echarts/core';
import { LineChart, BarChart, PieChart, CandlestickChart, HeatmapChart, TreemapChart } from 'echarts/charts';
import {
	GridComponent,
	TooltipComponent,
	MarkLineComponent,
	MarkAreaComponent,
	MarkPointComponent,
	AxisPointerComponent,
	VisualMapComponent
} from 'echarts/components';
import { SVGRenderer } from 'echarts/renderers';
// @ts-expect-error — файл локали без типов
import langRU from 'echarts/i18n/langRU-obj.js';

echarts.registerLocale('RU', langRU);
echarts.use([
	LineChart,
	BarChart,
	PieChart,
	CandlestickChart,
	HeatmapChart,
	TreemapChart,
	GridComponent,
	TooltipComponent,
	MarkLineComponent,
	MarkAreaComponent,
	MarkPointComponent,
	AxisPointerComponent,
	VisualMapComponent,
	SVGRenderer
]);

export { echarts };
