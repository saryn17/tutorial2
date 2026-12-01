/**
 * 走った距離の画面の動き。
 *
 * サーバーからは、画面に出さない3要素の data 属性（年ごとの JSON、月ごとの JSON、基準日）だけを受け取る。
 * タブ切替・グラフ描画・選んだ項目の表示・「月ごと」の年切替は、すべてこのファイルで行う（サーバーには行かない）。
 * 表示ルールは run-log-rules.js にある。グラフは Chart.js（グローバルの Chart）で描く。
 *
 * 「これまでの合計」は折れ線、「年ごと」「月ごと」は棒で、各点・各棒の上に値を出す。
 */
import {
	EMPTY_MESSAGE,
	TAB_MONTHLY,
	TAB_TOTAL,
	buildMonthlySeries,
	buildYearlySeries,
	chartType,
	formatNumber,
	graphLabel,
	graphValue,
	initialIndex,
	monthlyYears,
	parseBaseDate,
	selectedItemText,
	yearOptions,
} from './run-log-rules.js';

/**
 * 「これまでの合計」「年ごと」の1項目あたりの最小幅(px)と、縦軸の分の幅(px)。
 * 20 年分で 40 × 20 + 60 = 860px。PC 幅なら収まり、スマホ幅では横スクロールになる。
 */
const MIN_SLOT_PX = 40;
const Y_AXIS_ALLOWANCE_PX = 60;
const ACCENT_COLOR = '#127a68';
const BAR_COLOR = '#2a9d8f';
const LABEL_COLOR = '#333333';
const GRID_COLOR = '#ececec';

/** 各点・各棒の上に値（カンマ区切り）を描く。Chart.js に同じ機能がないため自前で描く。 */
const valueLabelsPlugin = {
	id: 'valueLabels',
	afterDatasetsDraw(chart, _args, options) {
		const { ctx } = chart;
		const values = chart.data.datasets[0].data;
		ctx.save();
		ctx.font = `12px ${Chart.defaults.font.family}`;
		ctx.fillStyle = options.color;
		ctx.textAlign = 'center';
		ctx.textBaseline = 'bottom';
		chart.getDatasetMeta(0).data.forEach((element, index) => {
			const { x, y } = element.tooltipPosition();
			ctx.fillText(formatNumber(values[index]), x, y - 6);
		});
		ctx.restore();
	},
};

/**
 * 横スクロールになったとき、縦軸の部分をグラフの左端に重ねて描き、スクロールしても縦軸が見えるようにする。
 * 描画のたびに、グラフ本体の縦軸の範囲（chartArea の左側）を重ね表示用の canvas に写す。
 */
const stickyYAxisPlugin = {
	id: 'stickyYAxis',
	afterRender(chart) {
		const overlay = el.yAxis;
		const scrollable = el.graphScroll.scrollWidth > el.graphScroll.clientWidth + 1;
		overlay.hidden = !scrollable;
		if (!scrollable) {
			return;
		}
		const ratio = chart.currentDevicePixelRatio;
		const width = Math.ceil(chart.chartArea.left);
		const height = chart.height;
		overlay.width = width * ratio;
		overlay.height = height * ratio;
		overlay.style.width = `${width}px`;
		overlay.style.height = `${height}px`;
		const ctx = overlay.getContext('2d');
		ctx.fillStyle = '#ffffff';
		ctx.fillRect(0, 0, overlay.width, overlay.height);
		ctx.drawImage(chart.canvas, 0, 0, overlay.width, overlay.height, 0, 0, overlay.width, overlay.height);
	},
};

const yearlyRows = readJson('yearly-distance-data', 'yearly');
const monthlyRows = readJson('monthly-distance-data', 'monthly');
const baseDate = parseBaseDate((document.getElementById('base-date').dataset.baseDate ?? '').trim());

const yearlySeries = buildYearlySeries(yearlyRows, baseDate);
const years = monthlyYears(monthlyRows, baseDate);

const el = {
	tabs: document.querySelectorAll('.tab'),
	yearSwitch: document.querySelector('.year-switch'),
	yearSelect: document.querySelector('.year-switch__select'),
	yearArrows: document.querySelectorAll('.year-switch__arrow'),
	graphArea: document.querySelector('.graph-area'),
	graphScroll: document.querySelector('.graph-scroll'),
	graphInner: document.querySelector('.graph-inner'),
	canvas: document.getElementById('distance-canvas'),
	yAxis: document.querySelector('.graph-y-axis'),
	empty: document.querySelector('.empty-message'),
	selected: document.querySelector('.selected-item'),
	selectedLabel: document.querySelector('.selected-item__label'),
	selectedNumber: document.querySelector('.selected-item__number'),
	selectedUnit: document.querySelector('.selected-item__unit'),
	selectedNote: document.querySelector('.selected-item__note'),
};

const state = { tab: TAB_TOTAL, monthlyYear: baseDate.year, series: [], selectedIndex: -1 };
let chart = null;

Chart.defaults.font.family = getComputedStyle(document.body).fontFamily;
Chart.defaults.color = '#666666';

el.empty.textContent = EMPTY_MESSAGE;
for (const option of yearOptions(years)) {
	el.yearSelect.add(new Option(option.label, String(option.value)));
}
el.tabs.forEach((tab) => tab.addEventListener('click', () => showTab(tab.dataset.tab)));
el.yearArrows.forEach((arrow) => arrow.addEventListener('click', () => stepYear(Number(arrow.dataset.step))));
el.yearSelect.addEventListener('change', () => changeYear(Number(el.yearSelect.value)));

// 初期表示は「これまでの合計」
showTab(TAB_TOTAL);

function showTab(tab) {
	state.tab = tab;
	el.tabs.forEach((t) => t.setAttribute('aria-selected', String(t.dataset.tab === tab)));
	if (tab === TAB_MONTHLY) {
		state.monthlyYear = baseDate.year;
	}
	render();
}

/** ＜ ＞ で前の年・次の年へ */
function stepYear(step) {
	const next = years.indexOf(state.monthlyYear) + step;
	if (next >= 0 && next < years.length) {
		changeYear(years[next]);
	}
}

function changeYear(year) {
	state.monthlyYear = year;
	render();
}

function currentSeries() {
	if (state.tab === TAB_MONTHLY) {
		return years.length === 0 ? [] : buildMonthlySeries(monthlyRows, state.monthlyYear, baseDate);
	}
	return yearlySeries;
}

function render() {
	state.series = currentSeries();
	const isEmpty = state.series.length === 0;

	el.empty.hidden = !isEmpty;
	el.graphArea.hidden = isEmpty;
	el.selected.hidden = isEmpty;
	renderYearSwitch(isEmpty);

	if (isEmpty) {
		destroyChart();
		return;
	}
	state.selectedIndex = initialIndex(state.series);
	drawChart();
	renderSelected();
	if (state.tab !== TAB_MONTHLY) {
		scrollToLatest();
	}
}

function renderYearSwitch(isEmpty) {
	const visible = state.tab === TAB_MONTHLY && !isEmpty;
	el.yearSwitch.hidden = !visible;
	if (!visible) {
		return;
	}
	el.yearSelect.value = String(state.monthlyYear);
	const current = years.indexOf(state.monthlyYear);
	el.yearArrows.forEach((arrow) => {
		const next = current + Number(arrow.dataset.step);
		arrow.disabled = next < 0 || next >= years.length;
	});
}

function drawChart() {
	destroyChart();
	const { tab, series } = state;
	const isLine = chartType(tab) === 'line';
	el.graphInner.style.minWidth =
		tab === TAB_MONTHLY ? '' : `${series.length * MIN_SLOT_PX + Y_AXIS_ALLOWANCE_PX}px`;

	const dataset = isLine
		? {
			borderColor: ACCENT_COLOR,
			backgroundColor: ACCENT_COLOR,
			pointBackgroundColor: ACCENT_COLOR,
			pointRadius: 4,
			pointHoverRadius: 6,
			borderWidth: 2,
			tension: 0,
		}
		: {
			backgroundColor: BAR_COLOR,
			hoverBackgroundColor: BAR_COLOR,
			barPercentage: 0.5,
			maxBarThickness: 28,
		};

	chart = new Chart(el.canvas, {
		type: chartType(tab),
		data: {
			labels: series.map((item) => graphLabel(tab, item)),
			datasets: [{ ...dataset, data: series.map((item) => graphValue(tab, item)) }],
		},
		options: {
			responsive: true,
			maintainAspectRatio: false,
			animation: false,
			layout: { padding: { top: 4, right: 8 } },
			interaction: { mode: 'index', intersect: false },
			plugins: {
				legend: { display: false },
				tooltip: { enabled: false },
				valueLabels: { color: isLine ? ACCENT_COLOR : LABEL_COLOR },
			},
			scales: {
				// 両端の点・棒の値ラベルが切れないよう、両端に余白を取る
				// ラベルは間引かずに全部出す。「これまでの合計」「年ごと」は1項目あたりの幅を確保しているので水平のまま、
				// 「月ごと」はスマホ幅で収まらないときだけ斜めにする
				x: {
					offset: true,
					grid: { display: false },
					ticks: { autoSkip: false, maxRotation: tab === TAB_MONTHLY ? 45 : 0, font: { size: 11 } },
				},
				// 一番上の値ラベルが入るよう、上に余白を取る
				y: {
					beginAtZero: true,
					grace: '15%',
					border: { display: false },
					grid: { color: GRID_COLOR },
					ticks: { precision: 0, callback: (value) => formatNumber(value) },
				},
			},
			onClick: (_event, elements) => {
				if (elements.length > 0) {
					select(elements[0].index);
				}
			},
		},
		plugins: [valueLabelsPlugin, stickyYAxisPlugin],
	});
}

function select(index) {
	if (!state.series[index]) {
		return;
	}
	state.selectedIndex = index;
	renderSelected();
}

function renderSelected() {
	const text = selectedItemText(state.tab, state.series[state.selectedIndex], baseDate);
	el.selectedLabel.textContent = text.label;
	el.selectedNumber.textContent = text.number;
	el.selectedUnit.textContent = text.unit;
	el.selectedNote.textContent = text.note;
}

/** 横スクロールになったときは、最新の年（右端）を見せる */
function scrollToLatest() {
	requestAnimationFrame(() => {
		el.graphScroll.scrollLeft = el.graphScroll.scrollWidth;
	});
}

function destroyChart() {
	if (chart) {
		chart.destroy();
		chart = null;
	}
	el.yAxis.hidden = true;
}

/**
 * サーバーが th:attr で data 属性に入れた JSON 配列を読む。
 * key は dataset のキー（data-yearly なら 'yearly'）。
 */
function readJson(id, key) {
	return JSON.parse(document.getElementById(id).dataset[key] || '[]');
}
