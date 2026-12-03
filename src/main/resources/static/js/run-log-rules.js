/**
 * 走った距離の画面の表示ルール。
 *
 * グラフの描画（Chart.js）や DOM には依存させない。
 * 描画ライブラリを変えても、このファイルのルールはそのまま使える。
 *
 * サーバーから受け取るデータ
 *   年ごと: [{ year, distance, totalDistance }]  年の昇順
 *   月ごと: [{ year, month, distance }]          年・月の昇順
 *   基準日: "yyyy-MM-dd"
 *
 * 年ごとは、サーバーが基準日の年を含めて 20 年分にそろえて渡す。
 * - 20 年より古い行は届かない。totalDistance には 20 年より前の分も含まれる。
 * - 20 年の中に行がないユーザーには、20 年の最初の年に distance 0 の行が1つだけ届く。
 */

export const TAB_TOTAL = 'total';
export const TAB_YEARLY = 'yearly';
export const TAB_MONTHLY = 'monthly';

export const EMPTY_MESSAGE = 'まだ記録がありません';

/** "2026-11-26" → { year: 2026, month: 11, day: 26 } */
export function parseBaseDate(text) {
	const [year, month, day] = text.split('-').map(Number);
	return { year, month, day };
}

/**
 * 「これまでの合計」「年ごと」タブの系列。
 * - 範囲は「最初にデータがある年〜基準日の年」。基準日の年より後の行は使わない。
 * - 行のない年は、その年の距離を 0、合計距離を直前の年の値にする。
 * - 範囲に入る行が1件もなければ空配列。
 */
export function buildYearlySeries(rows, baseDate) {
	const inRange = rows.filter((row) => row.year <= baseDate.year);
	if (inRange.length === 0) {
		return [];
	}
	const byYear = new Map(inRange.map((row) => [row.year, row]));
	const firstYear = Math.min(...inRange.map((row) => row.year));

	const series = [];
	let lastTotal = 0;
	for (let year = firstYear; year <= baseDate.year; year++) {
		const row = byYear.get(year);
		if (row) {
			lastTotal = row.totalDistance;
			series.push({ year, distance: row.distance, totalDistance: row.totalDistance });
		} else {
			series.push({ year, distance: 0, totalDistance: lastTotal });
		}
	}
	return series;
}

/** 月ごとの記録を残す月数。基準日の月を含めて、さかのぼって 37 か月。 */
export const MONTHLY_KEEP_MONTHS = 37;

/**
 * 月ごとの記録が残っている最初の月（基準日の月の 36 か月前）。
 * 例: 基準日 2028-09 → { year: 2025, month: 9 }
 */
export function monthlyKeepStart(baseDate) {
	const index = baseDate.year * 12 + (baseDate.month - 1) - (MONTHLY_KEEP_MONTHS - 1);
	return { year: Math.floor(index / 12), month: (index % 12) + 1 };
}

/**
 * 「月ごと」タブで切り替えられる年。
 * - 範囲は「最初にデータがある年〜基準日の年」。
 * - 記録が残っている最初の月より前の行と、基準日の年月より後の行は使わない。
 * - 範囲に入る行が1件もなければ空配列。
 */
export function monthlyYears(rows, baseDate) {
	const inRange = rows.filter(
		(row) => !isBeforeKeepStart(row.year, row.month, baseDate) && !isAfterBaseMonth(row.year, row.month, baseDate));
	if (inRange.length === 0) {
		return [];
	}
	const firstYear = Math.min(...inRange.map((row) => row.year));
	const years = [];
	for (let year = firstYear; year <= baseDate.year; year++) {
		years.push(year);
	}
	return years;
}

/**
 * 「月ごと」タブで、指定した年の系列。
 * - 範囲は、その年の最初の月〜最後の月。
 *   記録が残っている最初の月より前の月と、基準日の年月より後の月は出さない。
 * - 行のない月は 0。
 */
export function buildMonthlySeries(rows, year, baseDate) {
	const byMonth = new Map(rows.filter((row) => row.year === year).map((row) => [row.month, row.distance]));
	const series = [];
	for (let month = firstMonth(year, baseDate); month <= lastMonth(year, baseDate); month++) {
		series.push({ year, month, distance: byMonth.get(month) ?? 0 });
	}
	return series;
}

/**
 * その年の最初の月。「月ごと」タブの横軸の最初に使う。
 * 記録が残っている最初の月の年ならその月、それ以外は 1 月。
 * 37 か月より前の月は記録がないので、0 と出さないために横軸から外す。
 * 例: 基準日 2028-09 → 2025 年は 9 月から、2026 年は 1 月から
 */
export function firstMonth(year, baseDate) {
	const start = monthlyKeepStart(baseDate);
	return year === start.year ? start.month : 1;
}

/**
 * その年の最後の月。「◯年◯月まで」の表示と、「月ごと」タブの横軸の最後に使う。
 * 選んだ年が基準日の年なら基準日の月、それ以外は 12 月。
 * データの最新年は使わない（最後のデータが 2024 年でも、2024 年は 12 月までになる）。
 */
export function lastMonth(year, baseDate) {
	return year === baseDate.year ? baseDate.month : 12;
}

/**
 * 初期表示や年の切替のときに選ぶ項目の位置。どのタブも系列の末尾。
 * 「これまでの合計」「年ごと」は基準日の年、「月ごと」はその年の最後の月になる。
 */
export function initialIndex(series) {
	return series.length - 1;
}

/** グラフの種類。「これまでの合計」は折れ線、「年ごと」「月ごと」は棒。 */
export function chartType(tab) {
	return tab === TAB_TOTAL ? 'line' : 'bar';
}

/** 「月ごと」タブの年の選択肢（プルダウン用）。新しい年を上にする。 */
export function yearOptions(years) {
	return [...years].reverse().map((year) => ({ value: year, label: `${year}年` }));
}

/** グラフに出す値。「これまでの合計」は合計距離、それ以外はその年（月）の距離。 */
export function graphValue(tab, item) {
	return tab === TAB_TOTAL ? item.totalDistance : item.distance;
}

/** グラフのラベル。「これまでの合計」「年ごと」は「2026年」、「月ごと」は「1月」（ゼロ埋めしない）。 */
export function graphLabel(tab, item) {
	return tab === TAB_MONTHLY ? `${item.month}月` : `${item.year}年`;
}

/** 1234567 → "1,234,567" */
export function formatNumber(value) {
	return String(value).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

/**
 * 選んだ項目の表示の文言。距離は数値と単位（km）を分けて返す（単位を小さく表示するため）。
 *   これまでの合計: 「これまでの合計距離」「9,999」「km」「(2026年11月まで)」
 *   年ごと        : 「2026年の距離」「9,999」「km」
 *   月ごと        : 「2026年1月の距離」「9,999」「km」
 */
export function selectedItemText(tab, item, baseDate) {
	const number = formatNumber(graphValue(tab, item));
	const unit = 'km';
	switch (tab) {
		case TAB_TOTAL:
			return {
				label: 'これまでの合計距離',
				number,
				unit,
				note: `(${item.year}年${lastMonth(item.year, baseDate)}月まで)`,
			};
		case TAB_YEARLY:
			return { label: `${item.year}年の距離`, number, unit, note: '' };
		case TAB_MONTHLY:
			return { label: `${item.year}年${item.month}月の距離`, number, unit, note: '' };
		default:
			throw new Error(`unknown tab: ${tab}`);
	}
}

function isAfterBaseMonth(year, month, baseDate) {
	return year > baseDate.year || (year === baseDate.year && month > baseDate.month);
}

function isBeforeKeepStart(year, month, baseDate) {
	const start = monthlyKeepStart(baseDate);
	return year < start.year || (year === start.year && month < start.month);
}
