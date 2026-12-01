package com.example.runlog.entity;

import org.seasar.doma.Column;
import org.seasar.doma.Entity;
import org.seasar.doma.jdbc.entity.NamingType;

/**
 * 月ごとの走った距離（MONTHLY_DISTANCE）の検索結果。
 * 画面に渡す列だけを持つ。ユーザーIDは画面に出さないので持たない。
 *
 * @param year     年（YEAR は SQL の予約語なので、列名は RUN_YEAR）
 * @param month    月（同じ理由で、列名は RUN_MONTH）
 * @param distance その月に走った距離（km）
 */
@Entity(naming = NamingType.SNAKE_UPPER_CASE)
public record MonthlyDistance(
		@Column(name = "RUN_YEAR") int year,
		@Column(name = "RUN_MONTH") int month,
		long distance) {
}
