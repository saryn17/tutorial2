package com.example.runlog.service;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Optional;

import com.example.runlog.entity.YearlyDistance;

/**
 * 年ごとの距離を、画面に渡す 20 年分にそろえる。
 *
 * <p>年ごとの記録は、基準日の年を含めて 20 年分を残す（例: 基準日が 2027 年なら 2008〜2027 年）。
 * ただし古い記録を消す処理は、合計距離をなくさないよう、ユーザーごとにいちばん新しい年の行は消さない。
 * そのため DB には 20 年より古い行が残ることがある。1月1日、古い記録を消す処理が終わるまでの間も残る。
 *
 * <p>画面にはそのまま渡さず、ここで次のようにそろえる。
 * <ul>
 * <li>20 年より古い行は渡さない。</li>
 * <li>20 年の中に行が1つもないユーザーだけ、20 年より古い行のうちいちばん新しい行の合計距離で、
 * 「20 年の最初の年・距離 0」の行を1つ作る。</li>
 * </ul>
 * 20 年の中に行がある人には行を作らない。作ると、古い記録を消す前と後で渡す内容が変わってしまう。
 */
public final class YearlyDistanceWindow {

	/** 年ごとの記録を残す年数。基準日の年を含めて、さかのぼって 20 年。 */
	public static final int KEEP_YEARS = 20;

	private YearlyDistanceWindow() {
	}

	/** 20 年の最初の年。例: 基準日の年が 2027 → 2008 */
	public static int firstKeepYear(int baseYear) {
		return baseYear - (KEEP_YEARS - 1);
	}

	/**
	 * @param rows     DB から取った年ごとの距離（年の昇順）
	 * @param baseYear 基準日の年
	 * @return 画面に渡す年ごとの距離（年の昇順）
	 */
	public static List<YearlyDistance> trim(List<YearlyDistance> rows, int baseYear) {
		int firstKeepYear = firstKeepYear(baseYear);
		List<YearlyDistance> kept = rows.stream()
				.filter(row -> row.year() >= firstKeepYear)
				.toList();
		boolean hasRowInWindow = kept.stream().anyMatch(row -> row.year() <= baseYear);
		if (hasRowInWindow) {
			return kept;
		}

		Optional<YearlyDistance> latestOld = rows.stream()
				.filter(row -> row.year() < firstKeepYear)
				.max(Comparator.comparingInt(YearlyDistance::year));
		if (latestOld.isEmpty()) {
			return kept;
		}
		List<YearlyDistance> result = new ArrayList<>();
		result.add(new YearlyDistance(firstKeepYear, 0, latestOld.get().totalDistance()));
		result.addAll(kept);
		return List.copyOf(result);
	}

}
