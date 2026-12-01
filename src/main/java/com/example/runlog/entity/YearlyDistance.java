package com.example.runlog.entity;

import org.seasar.doma.Column;
import org.seasar.doma.Entity;
import org.seasar.doma.jdbc.entity.NamingType;

/**
 * 年ごとの走った距離（YEARLY_DISTANCE）の検索結果。
 * 画面に渡す列だけを持つ。ユーザーIDは画面に出さないので持たない。
 *
 * @param year          年（YEAR は SQL の予約語なので、列名は RUN_YEAR）
 * @param distance      その年に走った距離（km）
 * @param totalDistance その年までに走った距離の合計（km）
 */
@Entity(naming = NamingType.SNAKE_UPPER_CASE)
public record YearlyDistance(@Column(name = "RUN_YEAR") int year, long distance, long totalDistance) {
}
