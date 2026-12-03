// 実行: node --test src/test/js/run-log-rules.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// run-log-rules.js はブラウザ向けの ES モジュール。
// 上位フォルダの package.json が "type": "commonjs" だと、Node は .js を CommonJS として読んでしまう。
// どの環境でも ES モジュールとして読むよう、中身を data: URL にして import する。
const source = readFileSync(new URL('../../main/resources/static/js/run-log-rules.js', import.meta.url), 'utf8');
const {
	TAB_MONTHLY,
	TAB_TOTAL,
	TAB_YEARLY,
	buildMonthlySeries,
	buildYearlySeries,
	chartType,
	firstMonth,
	formatNumber,
	graphLabel,
	graphValue,
	initialIndex,
	lastMonth,
	monthlyKeepStart,
	monthlyYears,
	parseBaseDate,
	selectedItemText,
	yearOptions,
} = await import(`data:text/javascript;charset=utf-8,${encodeURIComponent(source)}`);

const base = parseBaseDate('2026-03-15');

test('基準日の文字列を年月日に分ける', () => {
	assert.deepEqual(parseBaseDate('2026-11-26'), { year: 2026, month: 11, day: 26 });
});

test('行のない年は、その年の距離は0、合計は直前の年の値を引き継ぐ', () => {
	const rows = [
		{ year: 2022, distance: 100, totalDistance: 100 },
		{ year: 2024, distance: 300, totalDistance: 400 },
	];
	const series = buildYearlySeries(rows, base);

	assert.deepEqual(series.map((s) => s.year), [2022, 2023, 2024, 2025, 2026]);
	assert.deepEqual(series.map((s) => s.distance), [100, 0, 300, 0, 0]);
	assert.deepEqual(series.map((s) => s.totalDistance), [100, 100, 400, 400, 400]);
});

test('「これまでの合計」「年ごと」の範囲は最初の年から基準日の年までで、基準日の年より後の行は使わない', () => {
	const rows = [
		{ year: 2025, distance: 10, totalDistance: 10 },
		{ year: 2026, distance: 20, totalDistance: 30 },
		{ year: 2027, distance: 40, totalDistance: 70 },
	];
	const series = buildYearlySeries(rows, base);

	assert.deepEqual(series.map((s) => s.year), [2025, 2026]);
	assert.equal(series.at(-1).totalDistance, 30);
});

test('20年の中に記録がないユーザーにサーバーが作る行（20年の最初の年・距離0）から、合計は横ばい、年ごとは0になる', () => {
	// 基準日 2026-03-15 → 20年は 2007〜2026 年。2005 年に走ったきりで合計 3520 のユーザー
	const rows = [{ year: 2007, distance: 0, totalDistance: 3520 }];
	const series = buildYearlySeries(rows, base);

	assert.equal(series.length, 20);
	assert.equal(series[0].year, 2007);
	assert.equal(series.at(-1).year, 2026);
	assert.ok(series.every((s) => s.totalDistance === 3520));
	assert.ok(series.every((s) => s.distance === 0));
});

test('年ごとの行が範囲に1件もなければ空配列', () => {
	assert.deepEqual(buildYearlySeries([], base), []);
	assert.deepEqual(buildYearlySeries([{ year: 2030, distance: 1, totalDistance: 1 }], base), []);
});

test('「月ごと」の基準日の年は1月から基準日の月までで、行のない月は0', () => {
	const rows = [
		{ year: 2026, month: 1, distance: 30 },
		{ year: 2026, month: 3, distance: 50 },
		{ year: 2026, month: 4, distance: 70 },
		{ year: 2025, month: 2, distance: 999 },
	];
	const series = buildMonthlySeries(rows, 2026, base);

	assert.deepEqual(series.map((s) => s.month), [1, 2, 3]);
	assert.deepEqual(series.map((s) => s.distance), [30, 0, 50]);
});

test('「月ごと」の基準日より前の年は1月から12月まで', () => {
	const series = buildMonthlySeries([{ year: 2025, month: 12, distance: 5 }], 2025, base);

	assert.deepEqual(series.map((s) => s.month), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
	assert.deepEqual(series.map((s) => s.distance), [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 5]);
});

test('「月ごと」で切り替えられる年は最初にデータがある年から基準日の年まで', () => {
	const rows = [
		{ year: 2024, month: 6, distance: 1 },
		{ year: 2025, month: 1, distance: 1 },
	];
	assert.deepEqual(monthlyYears(rows, base), [2024, 2025, 2026]);
});

test('「月ごと」で基準日より後の行しかなければ切り替えられる年はない', () => {
	assert.deepEqual(monthlyYears([], base), []);
	assert.deepEqual(monthlyYears([{ year: 2026, month: 4, distance: 1 }], base), []);
});

/** from（"yyyy-MM"）から count か月分、1 か月 1 行の月ごとの行を作る */
function monthlyRows(from, count) {
	const [y, m] = from.split('-').map(Number);
	return Array.from({ length: count }, (_, i) => {
		const index = y * 12 + (m - 1) + i;
		return { year: Math.floor(index / 12), month: (index % 12) + 1, distance: 1 };
	});
}

test('月ごとの記録が残っている最初の月は、基準日の月を含めて37か月さかのぼった月', () => {
	assert.deepEqual(monthlyKeepStart(parseBaseDate('2028-09-15')), { year: 2025, month: 9 });
	assert.deepEqual(monthlyKeepStart(parseBaseDate('2026-11-26')), { year: 2023, month: 11 });
	assert.deepEqual(monthlyKeepStart(parseBaseDate('2026-12-31')), { year: 2023, month: 12 });
	assert.deepEqual(monthlyKeepStart(parseBaseDate('2027-01-01')), { year: 2024, month: 1 });
});

test('「月ごと」で、37か月の最初の月がある年も選べて、横軸はその月から（基準日 2028-09）', () => {
	const base2028 = parseBaseDate('2028-09-15');
	const rows = monthlyRows('2025-09', 37); // 2025年9月〜2028年9月
	assert.equal(rows.at(-1).year, 2028);
	assert.equal(rows.at(-1).month, 9);

	assert.deepEqual(monthlyYears(rows, base2028), [2025, 2026, 2027, 2028]);
	assert.deepEqual(buildMonthlySeries(rows, 2025, base2028).map((s) => s.month), [9, 10, 11, 12]);
	assert.deepEqual(buildMonthlySeries(rows, 2026, base2028).map((s) => s.month), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
	assert.deepEqual(buildMonthlySeries(rows, 2028, base2028).map((s) => s.month), [1, 2, 3, 4, 5, 6, 7, 8, 9]);
	assert.equal(firstMonth(2025, base2028), 9);
	assert.equal(firstMonth(2026, base2028), 1);
});

test('「月ごと」で、37か月より前の行は使わない（行があっても横軸にも年にも出さない）', () => {
	const base2028 = parseBaseDate('2028-09-15');
	const rows = [
		{ year: 2025, month: 8, distance: 999 },
		{ year: 2025, month: 9, distance: 10 },
	];

	assert.deepEqual(buildMonthlySeries(rows, 2025, base2028), [
		{ year: 2025, month: 9, distance: 10 },
		{ year: 2025, month: 10, distance: 0 },
		{ year: 2025, month: 11, distance: 0 },
		{ year: 2025, month: 12, distance: 0 },
	]);
	assert.deepEqual(monthlyYears([{ year: 2025, month: 8, distance: 999 }], base2028), []);
});

test('「月ごと」で、37か月の最初の月が1月なら、その年は1月から（基準日 2027-01）', () => {
	const base2027 = parseBaseDate('2027-01-10');
	const rows = monthlyRows('2024-01', 37); // 2024年1月〜2027年1月

	assert.deepEqual(monthlyYears(rows, base2027), [2024, 2025, 2026, 2027]);
	assert.equal(buildMonthlySeries(rows, 2024, base2027).length, 12);
});

test('「月ごと」で、データが37か月の途中の年から始まるなら、その年から選べて、その年は1月から', () => {
	const base2028 = parseBaseDate('2028-09-15');
	const rows = [{ year: 2027, month: 5, distance: 1 }];

	assert.deepEqual(monthlyYears(rows, base2028), [2027, 2028]);
	assert.equal(buildMonthlySeries(rows, 2027, base2028)[0].month, 1);
});

test('年のプルダウンは新しい年を上にする', () => {
	assert.deepEqual(yearOptions([2024, 2025, 2026]), [
		{ value: 2026, label: '2026年' },
		{ value: 2025, label: '2025年' },
		{ value: 2024, label: '2024年' },
	]);
});

test('最後の月は、基準日の年なら基準日の月、それ以外は12月（データの最新年は使わない）', () => {
	// 最後のデータが2024年、基準日が2026/03/15
	const series = buildYearlySeries([{ year: 2024, distance: 300, totalDistance: 400 }], base);
	const y2024 = series.find((s) => s.year === 2024);
	const y2026 = series.find((s) => s.year === 2026);

	assert.equal(lastMonth(2024, base), 12);
	assert.equal(selectedItemText(TAB_TOTAL, y2024, base).note, '(2024年12月まで)');
	assert.equal(selectedItemText(TAB_TOTAL, y2026, base).note, '(2026年3月まで)');
});

test('初期の選択は系列の末尾（「これまでの合計」「年ごと」は基準日の年、「月ごと」はその年の最後の月）', () => {
	const yearly = buildYearlySeries([{ year: 2024, distance: 1, totalDistance: 1 }], base);
	assert.equal(yearly[initialIndex(yearly)].year, 2026);

	const monthly2026 = buildMonthlySeries([], 2026, base);
	assert.equal(monthly2026[initialIndex(monthly2026)].month, 3);
	const monthly2025 = buildMonthlySeries([], 2025, base);
	assert.equal(monthly2025[initialIndex(monthly2025)].month, 12);

	assert.equal(initialIndex([]), -1);
});

test('グラフの種類は、「これまでの合計」が折れ線、「年ごと」「月ごと」が棒', () => {
	assert.equal(chartType(TAB_TOTAL), 'line');
	assert.equal(chartType(TAB_YEARLY), 'bar');
	assert.equal(chartType(TAB_MONTHLY), 'bar');
});

test('グラフの値とラベル', () => {
	const yearItem = { year: 2026, distance: 300, totalDistance: 400 };
	assert.equal(graphValue(TAB_TOTAL, yearItem), 400);
	assert.equal(graphValue(TAB_YEARLY, yearItem), 300);
	assert.equal(graphLabel(TAB_TOTAL, yearItem), '2026年');
	assert.equal(graphLabel(TAB_MONTHLY, { year: 2026, month: 1, distance: 0 }), '1月');
});

test('数値はカンマ区切り', () => {
	assert.equal(formatNumber(0), '0');
	assert.equal(formatNumber(999), '999');
	assert.equal(formatNumber(1234), '1,234');
	assert.equal(formatNumber(1234567), '1,234,567');
});

test('選んだ項目の表示の文言（距離は数値と単位に分ける）', () => {
	assert.deepEqual(
		selectedItemText(TAB_TOTAL, { year: 2025, distance: 300, totalDistance: 12500 }, base),
		{ label: 'これまでの合計距離', number: '12,500', unit: 'km', note: '(2025年12月まで)' });
	assert.deepEqual(
		selectedItemText(TAB_YEARLY, { year: 2025, distance: 1300, totalDistance: 12500 }, base),
		{ label: '2025年の距離', number: '1,300', unit: 'km', note: '' });
	assert.deepEqual(
		selectedItemText(TAB_MONTHLY, { year: 2026, month: 1, distance: 120 }, base),
		{ label: '2026年1月の距離', number: '120', unit: 'km', note: '' });
});
