package com.example.runlog.service;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.List;

import org.junit.jupiter.api.Test;

import com.example.runlog.entity.YearlyDistance;

/** 基準日の年は 2027 年。20 年は 2008〜2027 年。 */
class YearlyDistanceWindowTest {

	private static final int BASE_YEAR = 2027;

	@Test
	void 二十年の最初の年は基準日の年を含めて20年さかのぼった年() {
		assertThat(YearlyDistanceWindow.firstKeepYear(BASE_YEAR)).isEqualTo(2008);
	}

	@Test
	void 二十年の最初の年の行は残りその前の年の行は外れる() {
		List<YearlyDistance> rows = List.of(
				new YearlyDistance(2007, 10, 10),
				new YearlyDistance(2008, 20, 30));

		assertThat(YearlyDistanceWindow.trim(rows, BASE_YEAR)).containsExactly(
				new YearlyDistance(2008, 20, 30));
	}

	@Test
	void 二十年の中に行がある人には距離0の行を作らない() {
		List<YearlyDistance> rows = List.of(
				new YearlyDistance(2007, 100, 100),
				new YearlyDistance(2015, 200, 300));

		assertThat(YearlyDistanceWindow.trim(rows, BASE_YEAR)).containsExactly(
				new YearlyDistance(2015, 200, 300));
	}

	@Test
	void 二十年の中に行がない人は古い行のうちいちばん新しい行の合計で二十年の最初の年に距離0の行を作る() {
		List<YearlyDistance> rows = List.of(
				new YearlyDistance(2005, 100, 100),
				new YearlyDistance(2007, 480, 3520));

		assertThat(YearlyDistanceWindow.trim(rows, BASE_YEAR)).containsExactly(
				new YearlyDistance(2008, 0, 3520));
	}

	@Test
	void 行がない人は空のまま() {
		assertThat(YearlyDistanceWindow.trim(List.of(), BASE_YEAR)).isEmpty();
	}

	@Test
	void 基準日の年より後の行しかない人も二十年の中に行がないとみなして距離0の行を作る() {
		// 今日の日付を過去に固定して画面を確かめるときに起きる
		List<YearlyDistance> rows = List.of(
				new YearlyDistance(2005, 100, 100),
				new YearlyDistance(2030, 5, 105));

		assertThat(YearlyDistanceWindow.trim(rows, BASE_YEAR)).containsExactly(
				new YearlyDistance(2008, 0, 100),
				new YearlyDistance(2030, 5, 105));
	}

	@Test
	void 古い記録を消す前と後で渡す内容が変わらない() {
		List<List<YearlyDistance>> beforeDeletion = List.of(
				List.of(new YearlyDistance(2007, 100, 100), new YearlyDistance(2015, 200, 300)),
				List.of(new YearlyDistance(2007, 480, 3520)),
				List.of(new YearlyDistance(2006, 50, 150)),
				List.of(new YearlyDistance(2008, 70, 70), new YearlyDistance(2026, 30, 100)),
				List.of(new YearlyDistance(2010, 10, 10), new YearlyDistance(2026, 5, 15)),
				List.of());

		for (List<YearlyDistance> before : beforeDeletion) {
			List<YearlyDistance> after = deleteOldRows(before);
			assertThat(YearlyDistanceWindow.trim(after, BASE_YEAR))
					.as("削除前 %s / 削除後 %s", before, after)
					.isEqualTo(YearlyDistanceWindow.trim(before, BASE_YEAR));
		}
	}

	/** 古い記録を消す処理と同じ条件。20 年より古く、もっと新しい年の行がある行を消す */
	private static List<YearlyDistance> deleteOldRows(List<YearlyDistance> rows) {
		int firstKeepYear = YearlyDistanceWindow.firstKeepYear(BASE_YEAR);
		return rows.stream()
				.filter(row -> !(row.year() < firstKeepYear
						&& rows.stream().anyMatch(other -> other.year() > row.year())))
				.toList();
	}

}
